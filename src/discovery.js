/**
 * Discovery descriptors for KalshiPulse x402:
 * /.well-known/x402.json, /.well-known/mcp.json, /openapi.json, /llms.txt
 */

import {
  BASE_USDC_ADDRESS,
  CANONICAL_URL,
  DEFAULT_ARB_QUERY,
  DEFAULT_QUERY,
  DEFAULT_TICKER,
  GITHUB_REPO_URL,
  HUB_URL,
  PAYMENT_PORTAL,
  PAY_TO_ADDRESS,
  PRICING,
  SERVICE_ID,
  SERVICE_NAME,
  SERVICE_VERSION,
} from "./config.js";
import { getSampleArb, getSampleMarkets, getSampleOrderbook } from "./kalshiEngine.js";

function buildAccept(amountAtomic, description, resourceUrl) {
  return [
    {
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
    },
  ];
}

export function buildX402Catalog(baseUrl = CANONICAL_URL) {
  const endpoints = [
    {
      method: "GET",
      url: `${baseUrl}/api/kalshi/markets`,
      pricing: "$0.002 USDC (Base)",
      description:
        "Zero-key Kalshi trade-api/v2 prediction markets search with implied YES probability, spread bps & 24h volume ($0.002 Base USDC)",
      accepts: buildAccept(
        PRICING.marketsAtomic,
        "Kalshi v2 live prediction market odds & spread search ($0.002 Base USDC)",
        `${baseUrl}/api/kalshi/markets`
      ),
    },
    {
      method: "GET",
      url: `${baseUrl}/api/kalshi/orderbook`,
      pricing: "$0.003 USDC (Base)",
      description:
        "Kalshi binary L2 YES/NO orderbook reconstruction & VWAP slippage estimator for $100/$500/$1,000 clips ($0.003 Base USDC)",
      accepts: buildAccept(
        PRICING.orderbookAtomic,
        "Kalshi binary L2 orderbook depth & VWAP slippage ($0.003 Base USDC)",
        `${baseUrl}/api/kalshi/orderbook`
      ),
    },
    {
      method: "GET",
      url: `${baseUrl}/api/kalshi/arb`,
      pricing: "$0.005 USDC (Base)",
      description:
        "Cross-venue Kalshi vs Polymarket Gamma live probability divergence & spread scanner in bps ($0.005 Base USDC)",
      accepts: buildAccept(
        PRICING.arbAtomic,
        "Kalshi vs Polymarket cross-venue probability spread radar ($0.005 Base USDC)",
        `${baseUrl}/api/kalshi/arb`
      ),
    },
  ];

  return {
    version: "x402/2",
    x402Version: 2,
    service: `${SERVICE_NAME} — Kalshi Prediction Markets, L2 Orderbook VWAP & Polymarket Arbitrage Radar`,
    payTo: PAY_TO_ADDRESS,
    network: "eip155:8453",
    sampleUrl: `${baseUrl}/api/sample/markets`,
    resources: [
      `${baseUrl}/api/kalshi/markets`,
      `${baseUrl}/api/kalshi/orderbook`,
      `${baseUrl}/api/kalshi/arb`,
    ],
    accepts: endpoints[0].accepts,
    endpoints,
    discovery: {
      mcp: `${baseUrl}/mcp`,
      mcpManifest: `${baseUrl}/.well-known/mcp.json`,
      openapi: `${baseUrl}/openapi.json`,
      llms: `${baseUrl}/llms.txt`,
    },
    hub: HUB_URL,
  };
}

export function buildMcpManifest(baseUrl = CANONICAL_URL) {
  return {
    name: SERVICE_ID,
    displayName: SERVICE_NAME,
    version: SERVICE_VERSION,
    description:
      "Zero-API-key US CFTC Kalshi prediction markets, binary L2 orderbook VWAP slippage & cross-venue Polymarket arb radar.",
    url: baseUrl,
    remotes: [{ type: "streamable-http", url: `${baseUrl}/mcp` }],
    x402: {
      network: "eip155:8453",
      asset: BASE_USDC_ADDRESS,
      payTo: PAY_TO_ADDRESS,
      endpoints: [
        { path: "/api/kalshi/markets", method: "GET", priceUsd: "0.002", amountAtomic: PRICING.marketsAtomic },
        { path: "/api/kalshi/orderbook", method: "GET", priceUsd: "0.003", amountAtomic: PRICING.orderbookAtomic },
        { path: "/api/kalshi/arb", method: "GET", priceUsd: "0.005", amountAtomic: PRICING.arbAtomic },
      ],
    },
    repository: GITHUB_REPO_URL,
  };
}

export function buildOpenApiSpec(baseUrl = CANONICAL_URL) {
  const sampleMarkets = getSampleMarkets();
  const sampleOrderbook = getSampleOrderbook();
  const sampleArb = getSampleArb();
  return {
    openapi: "3.1.0",
    info: {
      title: SERVICE_NAME,
      version: SERVICE_VERSION,
      description:
        "Zero-API-key Kalshi prediction markets, L2 orderbook VWAP slippage & cross-venue Polymarket spread radar API.",
      contact: { name: "Psyverse", url: PAYMENT_PORTAL },
      "x-guidance": `1. Test FREE /api/health, /api/sample/markets, /api/sample/orderbook, /api/sample/arb, or /mcp first. 2. Paid x402 routes require EIP-3009 USDC on Base (eip155:8453) to ${PAY_TO_ADDRESS} via PAYMENT-SIGNATURE ($0.002-$0.005). 3. Unlock the $19 KalshiPulse Quant Kit ZIP via POST /api/verify-tx.`,
    },
    servers: [{ url: baseUrl }],
    paths: {
      "/api/health": {
        get: {
          operationId: "getHealth",
          summary: "Service health and endpoint pricing",
          security: [],
          responses: { "200": { description: "Healthy service status JSON" } },
        },
      },
      "/api/sample/markets": {
        get: {
          operationId: "getSampleMarkets",
          summary: "Free calibrated Kalshi markets sample",
          security: [],
          responses: { "200": { description: "Sample Kalshi markets JSON" } },
        },
      },
      "/api/sample/orderbook": {
        get: {
          operationId: "getSampleOrderbook",
          summary: "Free calibrated Kalshi binary L2 orderbook & VWAP sample",
          security: [],
          responses: { "200": { description: "Sample Kalshi orderbook JSON" } },
        },
      },
      "/api/sample/arb": {
        get: {
          operationId: "getSampleArb",
          summary: "Free calibrated Kalshi vs Polymarket probability spread sample",
          security: [],
          responses: { "200": { description: "Sample cross-venue spread JSON" } },
        },
      },
      "/api/kalshi/markets": {
        get: {
          operationId: "searchKalshiMarkets",
          summary: "Paid live Kalshi prediction market odds & spread search ($0.002 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.002", currency: "USD" },
          },
          parameters: [
            { name: "query", in: "query", schema: { type: "string", default: DEFAULT_QUERY } },
            { name: "category", in: "query", schema: { type: "string" } },
            { name: "limit", in: "query", schema: { type: "integer", default: 8 } },
          ],
          responses: {
            "200": { description: "Normalized Kalshi markets", content: { "application/json": { example: sampleMarkets } } },
            "402": { description: "x402 Payment Required" },
          },
        },
      },
      "/api/kalshi/orderbook": {
        get: {
          operationId: "getKalshiOrderbook",
          summary: "Paid Kalshi L2 orderbook depth & VWAP slippage estimator ($0.003 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.003", currency: "USD" },
          },
          parameters: [
            { name: "ticker", in: "query", schema: { type: "string", default: DEFAULT_TICKER } },
            { name: "clipUsd", in: "query", schema: { type: "number", default: 500 } },
          ],
          responses: {
            "200": { description: "Reconstructed L2 orderbook & slippage", content: { "application/json": { example: sampleOrderbook } } },
            "402": { description: "x402 Payment Required" },
          },
        },
      },
      "/api/kalshi/arb": {
        get: {
          operationId: "scanKalshiPolymarketArb",
          summary: "Paid Kalshi vs Polymarket cross-venue probability divergence scanner ($0.005 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.005", currency: "USD" },
          },
          parameters: [
            { name: "query", in: "query", schema: { type: "string", default: DEFAULT_ARB_QUERY } },
            { name: "minSpreadBps", in: "query", schema: { type: "number", default: 50 } },
            { name: "limit", in: "query", schema: { type: "integer", default: 8 } },
          ],
          responses: {
            "200": { description: "Matched Kalshi vs Polymarket spreads", content: { "application/json": { example: sampleArb } } },
            "402": { description: "x402 Payment Required" },
          },
        },
      },
      "/mcp": {
        post: {
          operationId: "callMcp",
          summary: "Streamable HTTP MCP endpoint",
          security: [],
          responses: { "200": { description: "JSON-RPC 2.0 MCP response" } },
        },
      },
    },
  };
}

export function buildLlmsTxt(baseUrl = CANONICAL_URL) {
  return `# ${SERVICE_NAME}
> Zero-API-key Kalshi prediction markets, binary L2 orderbook VWAP slippage & cross-venue Polymarket spread radar ($0.002-$0.005 Base USDC via x402 + MCP).

## Quick Links
- Homepage & Live Tester: ${baseUrl}/
- Streamable HTTP MCP: ${baseUrl}/mcp
- x402 Discovery: ${baseUrl}/.well-known/x402.json
- OpenAPI 3.1: ${baseUrl}/openapi.json
- Free Samples: ${baseUrl}/api/sample/markets | ${baseUrl}/api/sample/orderbook | ${baseUrl}/api/sample/arb
- $19 Self-Hosted Quant Kit: ${baseUrl}/#kit
- $59 Sovereign AI All-Kit Bundle: ${HUB_URL}
- Payment Portal: ${PAYMENT_PORTAL}
`;
}
