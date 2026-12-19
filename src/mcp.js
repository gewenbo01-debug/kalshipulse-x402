/**
 * Streamable HTTP & stdio MCP Server for KalshiPulse x402.
 */

import { CANONICAL_URL, PRICING, SERVICE_ID, SERVICE_NAME, SERVICE_VERSION } from "./config.js";
import {
  getSampleArb,
  getSampleMarkets,
  getSampleOrderbook,
  runCrossVenueArb,
  runMarketsSearch,
  runOrderbookLookup,
  validateArbParams,
  validateMarketsParams,
  validateOrderbookParams,
} from "./kalshiEngine.js";
import { buildPaymentRequiredBody, extractPaymentHeader, verifyAndSettleX402 } from "./x402.js";

const TOOL_LIST = [
  {
    name: "search_kalshi_markets",
    description:
      "Search live CFTC-regulated Kalshi open prediction markets by keyword, category, series, or minVolume24h with implied YES probabilities & spread bps (or pass sample=true).",
    annotations: {
      title: "Kalshi Markets Search",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        query: { type: "string", minLength: 2, maxLength: 100, description: "Search keyword e.g. fed, inflation, bitcoin" },
        category: { type: "string", maxLength: 60, description: "Optional Kalshi category e.g. Economics, Elections" },
        series: { type: "string", maxLength: 40, description: "Optional series ticker e.g. KXFED" },
        minVolume24h: { type: "number", minimum: 0, description: "Minimum 24h contracts volume" },
        limit: { type: "integer", minimum: 1, maximum: 25, description: "Results 1..25 (default 8)" },
        sample: { type: "boolean", description: "Return calibrated offline sample without network calls" },
      },
    },
  },
  {
    name: "get_kalshi_orderbook",
    description:
      "Reconstruct a Kalshi binary L2 YES/NO orderbook (inverting NO bids into YES asks) and compute VWAP slippage bps for $100/$500/$1,000 clips (or pass sample=true).",
    annotations: {
      title: "Kalshi L2 Orderbook & VWAP",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        ticker: { type: "string", minLength: 4, maxLength: 64, description: "Kalshi market ticker e.g. KXWARMING-50" },
        clipUsd: { type: "number", minimum: 10, maximum: 100000, description: "Custom clip USD size (default 500)" },
        sample: { type: "boolean", description: "Return calibrated offline sample without network calls" },
      },
    },
  },
  {
    name: "scan_kalshi_polymarket_arb",
    description:
      "Scan open Kalshi events vs Polymarket Gamma markets for YES probability divergences in bps with similarity scoring (or pass sample=true).",
    annotations: {
      title: "Kalshi vs Polymarket Arb Radar",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        query: { type: "string", maxLength: 100, description: "Optional topic filter e.g. fed, bitcoin, tariff" },
        minSpreadBps: { type: "number", minimum: 0, maximum: 5000, description: "Minimum probability spread in bps (default 50)" },
        limit: { type: "integer", minimum: 1, maximum: 20, description: "Max matched pairs 1..20 (default 8)" },
        sample: { type: "boolean", description: "Return calibrated offline sample without network calls" },
      },
    },
  },
  {
    name: "get_kalshipulse_health",
    description: "Check KalshiPulse x402 service health, upstream APIs & pricing metadata.",
    annotations: {
      title: "KalshiPulse Service Health",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: { type: "object", additionalProperties: false, properties: {} },
  },
  {
    name: "preview_kalshi_sample",
    description: "Return deterministic offline samples for markets, L2 orderbook VWAP, or cross-venue arb spreads.",
    annotations: {
      title: "KalshiPulse Sample Preview",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        mode: { type: "string", enum: ["markets", "orderbook", "arb"], description: "Sample dataset to return" },
      },
    },
  },
  {
    name: "get_kalshipulse_pricing",
    description: "Return Base USDC x402 per-call pricing and $19 5-chain self-hosted KalshiPulse Quant Kit details.",
    annotations: {
      title: "KalshiPulse Pricing & Kit Info",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: { type: "object", additionalProperties: false, properties: {} },
  },
];

export const MCP_TOOLS = TOOL_LIST;

function jsonContent(obj) {
  return { content: [{ type: "text", text: JSON.stringify(obj, null, 2) }] };
}

async function runPaidMcpTool({ id, headers, baseUrl, amountAtomic, resourcePath, description, runner }) {
  const paymentHeader = extractPaymentHeader(headers);
  if (!paymentHeader) {
    return {
      jsonrpc: "2.0",
      id,
      result: jsonContent({
        paymentRequired: true,
        x402: buildPaymentRequiredBody({
          amountAtomic,
          resourceUrl: `${baseUrl}${resourcePath}`,
          description,
        }),
      }),
    };
  }
  const settled = await verifyAndSettleX402({
    paymentPayload: paymentHeader,
    amountAtomic,
    resourceUrl: `${baseUrl}${resourcePath}`,
    description,
  });
  if (!settled.ok) {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        isError: true,
        ...jsonContent({
          error: "Payment verification failed",
          reason: settled.reason,
          x402: buildPaymentRequiredBody({
            amountAtomic,
            resourceUrl: `${baseUrl}${resourcePath}`,
            description,
          }),
        }),
      },
    };
  }
  return { jsonrpc: "2.0", id, result: jsonContent({ ...(await runner()), x402_settlement: settled.settlement }) };
}

export async function handleMcpRequest(rpc, { baseUrl = CANONICAL_URL, headers = {} } = {}) {
  if (!rpc || typeof rpc !== "object") {
    return { jsonrpc: "2.0", id: null, error: { code: -32600, message: "Invalid JSON-RPC request" } };
  }
  const { id, method, params } = rpc;
  if (method === "notifications/initialized" || method === "notifications/cancelled") {
    return null;
  }
  if (method === "initialize") {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2025-03-26",
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: SERVICE_ID, title: SERVICE_NAME, version: SERVICE_VERSION },
      },
    };
  }
  if (method === "ping") return { jsonrpc: "2.0", id, result: {} };
  if (method === "tools/list") return { jsonrpc: "2.0", id, result: { tools: TOOL_LIST } };

  if (method === "tools/call") {
    const toolName = params?.name;
    const args = params?.arguments || {};

    if (toolName === "get_kalshipulse_health") {
      return {
        jsonrpc: "2.0",
        id,
        result: jsonContent({
          ok: true,
          service: SERVICE_ID,
          canonicalUrl: CANONICAL_URL,
          upstreams: ["Kalshi trade-api/v2", "Polymarket Gamma API"],
          tools: TOOL_LIST.length,
        }),
      };
    }

    if (toolName === "get_kalshipulse_pricing") {
      return {
        jsonrpc: "2.0",
        id,
        result: jsonContent({
          x402Endpoints: [
            { path: "/api/kalshi/markets", usd: 0.002 },
            { path: "/api/kalshi/orderbook", usd: 0.003 },
            { path: "/api/kalshi/arb", usd: 0.005 },
          ],
          selfHostedKitUsd: PRICING.kitUsd,
          checkoutUrl: `${CANONICAL_URL}/#kit`,
        }),
      };
    }

    if (toolName === "preview_kalshi_sample") {
      const m = args.mode || "markets";
      const data = m === "orderbook" ? getSampleOrderbook() : m === "arb" ? getSampleArb() : getSampleMarkets();
      return { jsonrpc: "2.0", id, result: jsonContent(data) };
    }

    if (toolName === "search_kalshi_markets") {
      const chk = validateMarketsParams(args);
      if (!chk.ok) return { jsonrpc: "2.0", id, result: { isError: true, ...jsonContent({ error: chk.error }) } };
      if (args.sample) return { jsonrpc: "2.0", id, result: jsonContent(getSampleMarkets()) };
      return runPaidMcpTool({
        id,
        headers,
        baseUrl,
        amountAtomic: PRICING.marketsAtomic,
        resourcePath: "/api/kalshi/markets",
        description: "Kalshi v2 live prediction markets search",
        runner: () => runMarketsSearch(args),
      });
    }

    if (toolName === "get_kalshi_orderbook") {
      const chk = validateOrderbookParams(args);
      if (!chk.ok) return { jsonrpc: "2.0", id, result: { isError: true, ...jsonContent({ error: chk.error }) } };
      if (args.sample) return { jsonrpc: "2.0", id, result: jsonContent(getSampleOrderbook()) };
      return runPaidMcpTool({
        id,
        headers,
        baseUrl,
        amountAtomic: PRICING.orderbookAtomic,
        resourcePath: "/api/kalshi/orderbook",
        description: "Kalshi binary L2 orderbook & VWAP slippage",
        runner: () => runOrderbookLookup(args),
      });
    }

    if (toolName === "scan_kalshi_polymarket_arb") {
      const chk = validateArbParams(args);
      if (!chk.ok) return { jsonrpc: "2.0", id, result: { isError: true, ...jsonContent({ error: chk.error }) } };
      if (args.sample) return { jsonrpc: "2.0", id, result: jsonContent(getSampleArb()) };
      return runPaidMcpTool({
        id,
        headers,
        baseUrl,
        amountAtomic: PRICING.arbAtomic,
        resourcePath: "/api/kalshi/arb",
        description: "Kalshi vs Polymarket cross-venue probability divergence scan",
        runner: () => runCrossVenueArb(args),
      });
    }

    return { jsonrpc: "2.0", id, error: { code: -32601, message: `Unknown tool: ${toolName}` } };
  }

  return { jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${method}` } };
}
