/**
 * Core configuration for KalshiPulse x402
 * (US CFTC Kalshi Prediction Markets, L2 Orderbook Depth & Cross-Venue Polymarket Arbitrage Radar).
 */

export const SERVICE_ID = "kalshipulse-x402";
export const SERVICE_NAME = "KalshiPulse x402";
export const SERVICE_VERSION = "1.0.0";
export const CANONICAL_URL = "https://kalshi.psyverse.fun";
export const GITHUB_REPO_URL = "https://github.com/gewenbo01-debug/kalshipulse-x402";
export const GLAMA_CONNECTOR_URL =
  "https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/kalshipulse-x402";
export const GLAMA_BADGE_URL =
  "https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/kalshipulse-x402/badges/score.svg";
export const HUB_URL = "https://sovereign-ai.psyverse.fun";

export const PAY_TO_ADDRESS = "0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C";
export const BASE_USDC_ADDRESS = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
export const FACILITATOR_URL = process.env.X402_FACILITATOR_URL || "https://facilitator.payai.network";
export const PAYMENT_PORTAL = "https://psyverse.fun/payment";
export const PAYPAL_URL = "https://paypal.me/gewenbo888/19";

export const LICENSE_SIGNING_SECRET =
  process.env.KALSHIPULSE_LICENSE_SECRET || "kalshipulse-x402-quant-secret-2026";

export const PRICING = {
  marketsAtomic: "2000", // $0.002 USDC on Base
  orderbookAtomic: "3000", // $0.003 USDC on Base
  arbAtomic: "5000", // $0.005 USDC on Base
  kitUsd: 19,
  kitAtomic: 19_000_000,
};

export const KALSHI_EVENTS_URL = "https://api.elections.kalshi.com/trade-api/v2/events";
export const KALSHI_MARKETS_URL = "https://api.elections.kalshi.com/trade-api/v2/markets";
export const POLYMARKET_GAMMA_URL = "https://gamma-api.polymarket.com/markets";

export const DEFAULT_QUERY = "fed";
export const DEFAULT_TICKER = "KXWARMING-50";
export const DEFAULT_ARB_QUERY = "president";
export const USER_AGENT = "KalshiPulse/1.0 (https://kalshi.psyverse.fun)";

export const SAMPLE_MARKETS_PRESET = [
  { ticker: "KXWARMING-50", label: "KXWARMING-50 · 2C Climate Threshold Before 2050" },
  { ticker: "KXELONMARS-99", label: "KXELONMARS-99 · Elon Musk Visits Mars Before 2099" },
  { ticker: "KXNEWPOPE-70-PPIZ", label: "KXNEWPOPE-70-PPIZ · Next Pope Market" },
  { ticker: "KXNEXTNATOSECGEN-99-KIOH", label: "KXNEXTNATOSECGEN-99-KIOH · Next NATO SecGen" },
];

export const EVM_PAYMENT_CHAINS = {
  base: {
    name: "Base Mainnet",
    chainId: 8453,
    rpcUrl: "https://mainnet.base.org",
    rpcUrls: ["https://mainnet.base.org", "https://base-rpc.publicnode.com", "https://1rpc.io/base"],
    tokens: { USDC: { address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", decimals: 6 } },
    explorer: "https://basescan.org/tx/",
  },
  arbitrum: {
    name: "Arbitrum One",
    chainId: 42161,
    rpcUrl: "https://arb1.arbitrum.io/rpc",
    rpcUrls: ["https://arb1.arbitrum.io/rpc", "https://arbitrum-one-rpc.publicnode.com", "https://1rpc.io/arb"],
    tokens: {
      USDC: { address: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831", decimals: 6 },
      USDT: { address: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9", decimals: 6 },
    },
    explorer: "https://arbiscan.io/tx/",
  },
  optimism: {
    name: "Optimism",
    chainId: 10,
    rpcUrl: "https://mainnet.optimism.io",
    rpcUrls: ["https://mainnet.optimism.io", "https://optimism-rpc.publicnode.com", "https://1rpc.io/op"],
    tokens: {
      USDC: { address: "0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85", decimals: 6 },
      USDT: { address: "0x94b008aA00579c1307B0EF2c499aD98a8ce58e58", decimals: 6 },
    },
    explorer: "https://optimistic.etherscan.io/tx/",
  },
  polygon: {
    name: "Polygon PoS",
    chainId: 137,
    rpcUrl: "https://polygon-bor-rpc.publicnode.com",
    rpcUrls: ["https://polygon-bor-rpc.publicnode.com", "https://1rpc.io/matic", "https://polygon-rpc.com"],
    tokens: {
      USDC: { address: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359", decimals: 6 },
      USDT: { address: "0xc2132D05D31c914a87C6611C10748AEb04B58e8F", decimals: 6 },
    },
    explorer: "https://polygonscan.com/tx/",
  },
  ethereum: {
    name: "Ethereum Mainnet",
    chainId: 1,
    rpcUrl: "https://ethereum-rpc.publicnode.com",
    rpcUrls: ["https://ethereum-rpc.publicnode.com", "https://1rpc.io/eth", "https://cloudflare-eth.com"],
    tokens: {
      USDC: { address: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", decimals: 6 },
      USDT: { address: "0xdAC17F958D2ee523a2206206994597C13D831ec7", decimals: 6 },
    },
    explorer: "https://etherscan.io/tx/",
  },
};

export const KALSHI_GUIDES = [
  {
    slug: "kalshi-prediction-market-api-without-rsa-key",
    title: "Zero-Key Kalshi Prediction Market Odds & Spread API ($0.002)",
    description:
      "Query live CFTC-regulated Kalshi YES/NO bid-ask odds, 24h volume, open interest & implied probabilities via Base USDC x402 & MCP without RSA key setup.",
    summary:
      "Standard Kalshi trading integrations require RSA keypairs, onboarding approvals, and complex cursor pagination just to read market probabilities. KalshiPulse queries Kalshi trade-api/v2 public endpoints live, filters out noisy combo parlays by default, and returns implied probabilities and bid-ask spreads in bps for $0.002/call.",
    faqs: [
      {
        q: "Does KalshiPulse require a Kalshi account or RSA private key?",
        a: "No. KalshiPulse reads official public Kalshi v2 market, event, and L2 orderbook endpoints and charges only $0.002-$0.005 Base USDC per call via x402.",
      },
      {
        q: "How are Kalshi prices normalized?",
        a: "Kalshi v2 exposes yes_bid_dollars, yes_ask_dollars, no_bid_dollars, and no_ask_dollars on a 0.00-1.00 scale. KalshiPulse computes impliedYesPct, spreadBps, and midPriceUsd automatically.",
      },
    ],
  },
  {
    slug: "kalshi-l2-orderbook-vwap-slippage-api",
    title: "Kalshi L2 Orderbook Depth & VWAP Slippage Estimator ($0.003)",
    description:
      "Reconstruct Kalshi binary YES/NO orderbook liquidity and compute exact VWAP execution prices for $100, $500, and $1,000 clips before placing orders.",
    summary:
      "Headline last-trade prices hide thin prediction market books where a $500 clip moves the odds by 800+ bps. KalshiPulse converts complementary NO bids into YES asks (1 - price), calculates exact depth across all price levels, and returns VWAP slippage estimates for $100, $500, and $1,000 orders.",
    faqs: [
      {
        q: "Why does KalshiPulse invert NO bids into YES asks?",
        a: "In a binary contract where YES + NO = $1.00, a resting bid to buy NO at $0.28 is economically identical to an offer to sell YES at $0.72. Reconstructing both sides reveals the true executable book.",
      },
      {
        q: "What happens if an agent passes a malformed Kalshi ticker?",
        a: "KalshiPulse validates ticker syntax (^[A-Z0-9-]{4,64}$) before x402 settlement and returns HTTP 400 immediately so agents never pay for invalid tickers.",
      },
    ],
  },
  {
    slug: "kalshi-vs-polymarket-cross-venue-arbitrage-api",
    title: "Kalshi vs Polymarket Cross-Venue Probability Spread Radar ($0.005)",
    description:
      "Detect real-time YES probability divergences in bps between CFTC-regulated Kalshi and on-chain Polymarket Gamma markets via x402 & MCP.",
    summary:
      "Prediction market macro, election, and crypto price contracts frequently diverge by 150-600 bps between Kalshi (USD CFTC) and Polymarket (Polygon USDC). KalshiPulse aligns open events across both venues, filters by token-overlap similarity, and ranks top probability spreads.",
    faqs: [
      {
        q: "How does KalshiPulse match markets across Kalshi and Polymarket?",
        a: "It normalizes titles, strips stopwords, scores token overlap (Jaccard + key entity anchors), and pairs open contracts with live YES mid-probabilities to compute spreadBps.",
      },
      {
        q: "Does KalshiPulse execute trades automatically?",
        a: "No. All endpoints and MCP tools are strictly read-only intelligence (readOnlyHint: true) for quant research, alerts, and pre-trade routing.",
      },
    ],
  },
  {
    slug: "kalshi-macro-fed-cpi-odds-mcp-server",
    title: "Streamable HTTP & stdio MCP Server for Kalshi Macro & Event Odds",
    description:
      "Connect Claude Desktop, Cursor, or autonomous trading agents to live Kalshi prediction markets and Polymarket spreads via MCP.",
    summary:
      "Equip coding and research agents with 6 read-only MCP tools over Streamable HTTP (https://kalshi.psyverse.fun/mcp) or zero-install npx stdio CLI.",
    faqs: [
      {
        q: "How do I run KalshiPulse locally in Claude Desktop or Cursor?",
        a: "Use npx -y github:gewenbo01-debug/kalshipulse-x402 --stdio in your MCP server configuration.",
      },
    ],
  },
  {
    slug: "self-host-kalshi-polymarket-arb-scanner-node",
    title: "Self-Hosted Node.js Kalshi + Polymarket Quant Scanner Kit ($19)",
    description:
      "Own the complete zero-dependency Kalshi v2 orderbook reconstructor, VWAP slippage engine, and Polymarket divergence scanner with 5-chain USDC/USDT delivery.",
    summary:
      "High-frequency prediction market monitors need zero-latency local polling without per-call metering. Unlock the 8-file Node.js Quant Starter Kit for $19 one-time via Base, Arbitrum, Optimism, Polygon, Ethereum, or PayPal.",
    faqs: [
      {
        q: "What is included in the $19 KalshiPulse Quant Kit?",
        a: "8 zero-dependency Node.js production files: Kalshi v2 event/market client, binary L2 orderbook VWAP calculator, Polymarket Gamma cross-venue matcher, x402 paywall middleware, MCP server, and CLI.",
      },
    ],
  },
];
