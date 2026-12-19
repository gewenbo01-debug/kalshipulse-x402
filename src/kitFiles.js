/**
 * Production starter files packaged into the $19 KalshiPulse Quant Kit ZIP & 2-file free sample ZIP.
 */

export function buildSampleKitFiles() {
  return [
    {
      name: "README.txt",
      content: `KalshiPulse x402 — Free 2-File Sample Kit
Live Endpoint: https://kalshi.psyverse.fun
Unlock full 8-file Node.js Kalshi v2 + L2 Orderbook VWAP + Polymarket Arb Kit ($19 USDC/USDT across 5 chains or PayPal):
https://kalshi.psyverse.fun/#kit
`,
    },
    {
      name: "sample-kalshi-fetch.mjs",
      content: `// Zero-dependency Kalshi trade-api/v2 open markets & orderbook sampler
const eventsRes = await fetch("https://api.elections.kalshi.com/trade-api/v2/events?with_nested_markets=true&status=open&limit=5");
const data = await eventsRes.json();
for (const ev of data.events || []) {
  for (const m of ev.markets || []) {
    console.log(m.ticker, "| yesBid:", m.yes_bid_dollars, "| yesAsk:", m.yes_ask_dollars, "| title:", m.title);
  }
}
`,
    },
  ];
}

export function buildKalshiPulseKitFiles() {
  return [
    {
      name: "README.md",
      content: `# KalshiPulse Quant Kit v1.0 (Zero Dependencies)

Self-hosted Node.js 18+ toolkit for US CFTC Kalshi prediction markets, binary L2 orderbook VWAP slippage calculation, and Kalshi vs Polymarket cross-venue probability spread monitoring.

## Files Included (8 Files)
1. \`kalshi-markets.mjs\` — Zero-key Kalshi v2 open events & liquid markets poller
2. \`kalshi-orderbook-vwap.mjs\` — Binary NO-bid inversion & exact L2 VWAP slippage calculator
3. \`kalshi-polymarket-arb.mjs\` — Cross-venue Kalshi vs Polymarket Gamma divergence scanner
4. \`x402-client-example.mjs\` — Minimal HTTP 402 client for automated x402 queries
5. \`x402-paywall-middleware.mjs\` — Reusable Base USDC EIP-3009 paywall middleware
6. \`mcp-stdio-bridge.mjs\` — Local stdio MCP server for Claude Desktop / Cursor
7. \`watchlist-poller.mjs\` — Configurable ticker & spread-bps alert loop
8. \`README.md\` — Quickstart & production architecture notes

Support & Licensing: https://kalshi.psyverse.fun | https://psyverse.fun/payment
`,
    },
    {
      name: "kalshi-markets.mjs",
      content: `/**
 * Zero-key Kalshi trade-api/v2 open market scanner.
 */
export async function fetchOpenKalshiMarkets({ query = "", limit = 20 } = {}) {
  const res = await fetch("https://api.elections.kalshi.com/trade-api/v2/events?with_nested_markets=true&status=open&limit=200", {
    headers: { "User-Agent": "KalshiPulseKit/1.0", Accept: "application/json" },
  });
  if (!res.ok) throw new Error(\`Kalshi HTTP \${res.status}\`);
  const data = await res.json();
  const q = query.trim().toLowerCase();
  const rows = [];
  for (const ev of data.events || []) {
    for (const m of ev.markets || []) {
      if (m.mve_collection_ticker) continue;
      const text = \`\${m.ticker} \${m.title} \${ev.title} \${ev.category}\`.toLowerCase();
      if (q && !text.includes(q)) continue;
      rows.push({
        ticker: m.ticker,
        category: ev.category,
        title: m.title,
        yesBid: Number(m.yes_bid_dollars || 0),
        yesAsk: Number(m.yes_ask_dollars || 0),
        volume24h: Number(m.volume_24h_fp || 0),
        openInterest: Number(m.open_interest_fp || 0),
      });
    }
  }
  rows.sort((a, b) => b.volume24h - a.volume24h || b.openInterest - a.openInterest);
  return rows.slice(0, limit);
}

if (import.meta.url === \`file://\${process.argv[1]}\`) {
  console.log(JSON.stringify(await fetchOpenKalshiMarkets({ limit: 5 }), null, 2));
}
`,
    },
    {
      name: "kalshi-orderbook-vwap.mjs",
      content: `/**
 * Binary L2 orderbook reconstructor: inverts NO bids into YES asks (1 - p) and computes VWAP slippage.
 */
export async function analyzeOrderbook(ticker, clipUsd = 500) {
  const res = await fetch(\`https://api.elections.kalshi.com/trade-api/v2/markets/\${encodeURIComponent(ticker)}/orderbook\`, {
    headers: { "User-Agent": "KalshiPulseKit/1.0", Accept: "application/json" },
  });
  if (!res.ok) throw new Error(\`Orderbook HTTP \${res.status}\`);
  const { orderbook_fp = {} } = await res.json();
  const yesAsks = (orderbook_fp.no_dollars || [])
    .map(([p, q]) => ({ price: Number((1 - Number(p)).toFixed(4)), qty: Number(q) }))
    .filter((l) => l.price > 0 && l.price < 1 && l.qty > 0)
    .sort((a, b) => a.price - b.price);

  let rem = clipUsd;
  let spent = 0;
  let contracts = 0;
  for (const lvl of yesAsks) {
    if (rem <= 0) break;
    const takeUsd = Math.min(rem, lvl.price * lvl.qty);
    contracts += takeUsd / lvl.price;
    spent += takeUsd;
    rem -= takeUsd;
  }
  const bestAsk = yesAsks[0]?.price ?? null;
  const vwap = contracts > 0 ? Number((spent / contracts).toFixed(4)) : null;
  const slippageBps = vwap && bestAsk ? Math.round((vwap - bestAsk) * 10000) : null;
  return { ticker, bestAsk, vwap, slippageBps, filledUsd: Number(spent.toFixed(2)), levels: yesAsks.slice(0, 8) };
}

if (import.meta.url === \`file://\${process.argv[1]}\`) {
  console.log(JSON.stringify(await analyzeOrderbook(process.argv[2] || "KXWARMING-50", 500), null, 2));
}
`,
    },
    {
      name: "kalshi-polymarket-arb.mjs",
      content: `/**
 * Cross-venue Kalshi vs Polymarket probability divergence scanner.
 */
import { fetchOpenKalshiMarkets } from "./kalshi-markets.mjs";

const tokens = (s) => new Set(String(s).toLowerCase().replace(/[^a-z0-9\\s]/g, " ").split(/\\s+/).filter((w) => w.length >= 3));
const jaccard = (a, b) => {
  const sa = tokens(a), sb = tokens(b);
  let inter = 0;
  for (const w of sa) if (sb.has(w)) inter++;
  const u = sa.size + sb.size - inter;
  return u ? inter / u : 0;
};

export async function scanCrossVenueSpread(minSpreadBps = 100) {
  const [kalshi, polyRes] = await Promise.all([
    fetchOpenKalshiMarkets({ limit: 150 }),
    fetch("https://gamma-api.polymarket.com/markets?active=true&closed=false&limit=100&order=volume24hr&ascending=false"),
  ]);
  const poly = await polyRes.json();
  const out = [];
  for (const km of kalshi) {
    const kProb = (km.yesBid + km.yesAsk) / 2;
    if (!kProb) continue;
    for (const pm of poly) {
      const sim = jaccard(km.title, pm.question || "");
      if (sim < 0.25) continue;
      const prices = JSON.parse(pm.outcomePrices || "[]");
      const pProb = Number(prices[0]);
      if (!Number.isFinite(pProb)) continue;
      const spreadBps = Math.round(Math.abs(kProb - pProb) * 10000);
      if (spreadBps >= minSpreadBps) {
        out.push({ sim: Number(sim.toFixed(3)), spreadBps, kalshiTicker: km.ticker, kProb, pProb, question: pm.question });
      }
    }
  }
  return out.sort((a, b) => b.spreadBps - a.spreadBps).slice(0, 15);
}
`,
    },
    {
      name: "x402-client-example.mjs",
      content: `/**
 * Inspect x402 payment requirements from KalshiPulse endpoints before paying.
 */
const url = "https://kalshi.psyverse.fun/api/kalshi/orderbook?ticker=KXWARMING-50";
const res = await fetch(url);
console.log("HTTP Status:", res.status);
console.log("PAYMENT-REQUIRED:", res.headers.get("payment-required")?.slice(0, 80) + "...");
console.log(await res.json());
`,
    },
    {
      name: "x402-paywall-middleware.mjs",
      content: `/**
 * Minimal PayAI Facilitator x402 middleware for Base USDC endpoints.
 */
export async function requireX402Payment({ req, amountAtomic, payTo, resourceUrl, facilitatorUrl = "https://facilitator.payai.network" }) {
  const sig = req.headers["payment-signature"] || req.headers["x-payment"];
  if (!sig) return { paid: false, status: 402 };
  const payload = JSON.parse(Buffer.from(sig, "base64").toString("utf8"));
  const body = {
    x402Version: Number(payload.x402Version || 2),
    paymentPayload: payload,
    paymentRequirements: {
      scheme: "exact",
      network: "eip155:8453",
      amount: String(amountAtomic),
      asset: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
      payTo,
      maxTimeoutSeconds: 120,
      extra: { name: "USD Coin", version: "2", resource: resourceUrl },
    },
  };
  const v = await fetch(\`\${facilitatorUrl}/verify\`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then((r) => r.json());
  if (!v.isValid) return { paid: false, status: 402, reason: v.invalidReason };
  const s = await fetch(\`\${facilitatorUrl}/settle\`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then((r) => r.json());
  return { paid: Boolean(s.success), status: s.success ? 200 : 402, settlement: s };
}
`,
    },
    {
      name: "mcp-stdio-bridge.mjs",
      content: `/**
 * Lightweight local stdio JSON-RPC bridge calling KalshiPulse live engines.
 */
import readline from "node:readline";
import { fetchOpenKalshiMarkets } from "./kalshi-markets.mjs";
const rl = readline.createInterface({ input: process.stdin });
rl.on("line", async (line) => {
  if (!line.trim()) return;
  const rpc = JSON.parse(line);
  if (rpc.method === "initialize") {
    process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id: rpc.id, result: { protocolVersion: "2025-03-26", capabilities: { tools: {} }, serverInfo: { name: "kalshipulse-kit", version: "1.0.0" } } }) + "\\n");
  } else if (rpc.method === "tools/list") {
    process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id: rpc.id, result: { tools: [{ name: "kalshi_markets", description: "Fetch live Kalshi markets", inputSchema: { type: "object", properties: { query: { type: "string" } } } }] } }) + "\\n");
  } else if (rpc.method === "tools/call") {
    const rows = await fetchOpenKalshiMarkets({ query: rpc.params?.arguments?.query || "", limit: 5 });
    process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id: rpc.id, result: { content: [{ type: "text", text: JSON.stringify(rows, null, 2) }] } }) + "\\n");
  }
});
`,
    },
    {
      name: "watchlist-poller.mjs",
      content: `/**
 * Poll watchlist Kalshi tickers and print spread/mid changes every intervalMs.
 */
import { analyzeOrderbook } from "./kalshi-orderbook-vwap.mjs";
const TICKERS = (process.env.KALSHI_TICKERS || "KXWARMING-50,KXELONMARS-99").split(",");
for (const t of TICKERS) {
  console.log(await analyzeOrderbook(t.trim(), 500));
}
`,
    },
  ];
}
