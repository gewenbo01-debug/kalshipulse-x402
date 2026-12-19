/**
 * x402 Payment Required (v2 + v1) verification and settlement via PayAI Facilitator on Base Mainnet.
 */

import {
  BASE_USDC_ADDRESS,
  DEFAULT_QUERY,
  FACILITATOR_URL,
  PAYMENT_PORTAL,
  PAY_TO_ADDRESS,
} from "./config.js";
import { getSampleMarkets } from "./kalshiEngine.js";

export function buildPaymentRequirements({ amountAtomic, resourceUrl, description }) {
  return {
    scheme: "exact",
    network: "eip155:8453",
    amount: String(amountAtomic),
    asset: BASE_USDC_ADDRESS,
    payTo: PAY_TO_ADDRESS,
    maxTimeoutSeconds: 120,
    extra: {
      name: "USD Coin",
      version: "2",
      resource: resourceUrl,
      description,
    },
  };
}

export function buildPaymentRequiredBody({
  amountAtomic,
  resourceUrl,
  description,
  bazaarMeta = null,
}) {
  const requirements = buildPaymentRequirements({ amountAtomic, resourceUrl, description });
  const priceUsd = (Number(amountAtomic) / 1e6).toFixed(4).replace(/0+$/, "").replace(/\.$/, "");
  const method = bazaarMeta?.method || "GET";
  const queryParams = bazaarMeta?.queryParams || { query: DEFAULT_QUERY };
  const bodyParams = bazaarMeta?.bodyParams || { query: DEFAULT_QUERY };
  const requiredParams = bazaarMeta?.requiredParams || [];
  const outputExample = bazaarMeta?.outputExample || getSampleMarkets();

  const inputSchemaProps =
    method === "GET"
      ? {
          queryParams: {
            type: "object",
            properties: Object.fromEntries(Object.keys(queryParams).map((k) => [k, { type: "string" }])),
            required: requiredParams,
          },
        }
      : {
          body: {
            type: "object",
            properties: Object.fromEntries(Object.keys(bodyParams).map((k) => [k, { type: "string" }])),
            required: requiredParams,
          },
        };

  return {
    x402Version: 2,
    error: "Payment Required",
    message: `This endpoint requires $${priceUsd} USDC on Base (eip155:8453) via x402.`,
    resource: {
      url: resourceUrl,
      description,
      mimeType: "application/json",
    },
    accepts: [requirements],
    extensions: {
      bazaar: {
        name: bazaarMeta?.name || "KalshiPulse x402",
        discoverable: true,
        category: "finance",
        tags: ["kalshi", "prediction-markets", "polymarket", "arbitrage", "orderbook", "quant", "x402"],
        info: {
          input: {
            type: "http",
            method,
            ...(method === "GET" ? { queryParams } : { bodyParams }),
            headers: {
              "PAYMENT-SIGNATURE": "x402 EIP-3009 USDC payment signature (Base mainnet)",
            },
          },
          output: {
            type: "json",
            example: outputExample,
          },
        },
        schema: {
          $schema: "https://json-schema.org/draft/2020-12/schema",
          type: "object",
          properties: {
            input: {
              type: "object",
              properties: {
                method: { type: "string", const: method },
                ...inputSchemaProps,
              },
              required: ["method", method === "GET" ? "queryParams" : "body"],
            },
            output: {
              type: "object",
              properties: {
                type: { type: "string", const: "json" },
                example: { type: "object" },
              },
              required: ["type"],
            },
          },
          required: ["input", "output"],
        },
      },
    },
    human_fallback: {
      payment_portal: PAYMENT_PORTAL,
      ens: "gewenbo.eth",
      wallet: PAY_TO_ADDRESS,
    },
  };
}

export function encodeBase64Json(obj) {
  return Buffer.from(JSON.stringify(obj), "utf8").toString("base64");
}

export function buildCompactPaymentHeader({ amountAtomic, resourceUrl, description }) {
  return encodeBase64Json({
    x402Version: 2,
    accepts: [buildPaymentRequirements({ amountAtomic, resourceUrl, description })],
  });
}

export function extractPaymentHeader(headers = {}) {
  const normalized = Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]));
  return normalized["payment-signature"] || normalized["x-payment"] || null;
}

export function parsePaymentPayload(rawHeader) {
  if (!rawHeader || typeof rawHeader !== "string") return null;
  try {
    return JSON.parse(Buffer.from(rawHeader.trim(), "base64").toString("utf8"));
  } catch {
    try {
      return JSON.parse(rawHeader);
    } catch {
      return null;
    }
  }
}

export async function verifyAndSettleX402({ paymentPayload, amountAtomic, resourceUrl, description }) {
  const decoded = typeof paymentPayload === "string" ? parsePaymentPayload(paymentPayload) : paymentPayload;
  if (!decoded || typeof decoded !== "object") {
    return { ok: false, reason: "Invalid base64/JSON payment payload" };
  }

  const reqs = buildPaymentRequirements({ amountAtomic, resourceUrl, description });
  const verifyReq = {
    x402Version: Number(decoded.x402Version || 2),
    paymentPayload: decoded,
    paymentRequirements: reqs,
  };

  try {
    const vRes = await fetch(`${FACILITATOR_URL}/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(verifyReq),
    });
    const vData = await vRes.json().catch(() => ({}));
    if (!vRes.ok || !vData.isValid) {
      return { ok: false, reason: vData.invalidReason || vData.error || `Verify failed (${vRes.status})` };
    }

    const sRes = await fetch(`${FACILITATOR_URL}/settle`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(verifyReq),
    });
    const sData = await sRes.json().catch(() => ({}));
    if (!sRes.ok || !sData.success) {
      return { ok: false, reason: sData.errorReason || sData.error || `Settle failed (${sRes.status})` };
    }

    return {
      ok: true,
      payer: vData.payer || sData.payer || null,
      settlement: sData,
    };
  } catch (err) {
    return { ok: false, reason: err?.message || "Facilitator request failed" };
  }
}
