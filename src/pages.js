/**
 * Server-rendered KalshiPulse x402 UI, shareable reports, SVG badges, and SEO guide pages.
 */

import {
  CANONICAL_URL,
  DEFAULT_ARB_QUERY,
  DEFAULT_QUERY,
  DEFAULT_TICKER,
  EVM_PAYMENT_CHAINS,
  GITHUB_REPO_URL,
  GLAMA_BADGE_URL,
  GLAMA_CONNECTOR_URL,
  HUB_URL,
  KALSHI_GUIDES,
  PAYMENT_PORTAL,
  PAYPAL_URL,
  PAY_TO_ADDRESS,
  SAMPLE_MARKETS_PRESET,
  SERVICE_NAME,
} from "./config.js";
import { getKitManifest } from "./txVerifier.js";

function esc(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function layoutHtml({ title, description, canonicalUrl, extraHead = "", bodyHtml }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  <meta name="author" content="Gewenbo" />
  <link rel="canonical" href="${esc(canonicalUrl)}" />
  <link rel="alternate" hreflang="en" href="${esc(canonicalUrl)}" />
  <link rel="alternate" hreflang="x-default" href="${esc(canonicalUrl)}" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(description)}" />
  <meta property="og:url" content="${esc(canonicalUrl)}" />
  <meta property="og:site_name" content="Psyverse" />
  <meta property="og:type" content="website" />
  <meta property="og:image" content="${CANONICAL_URL}/og.png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(description)}" />
  <meta name="twitter:image" content="${CANONICAL_URL}/og.png" />
  <meta name="theme-color" content="#022c22" />
  <link rel="icon" href="/icon.svg" type="image/svg+xml" />
  <script defer src="https://dashboard.psyverse.fun/tracker.js"></script>
  ${extraHead}
  <style>
    :root { --bg: #022c22; --card: #064e3b; --bd: #047857; --ink: #ecfdf5; --muted: #a7f3d0; --accent: #fbbf24; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; background: radial-gradient(circle at top right, #065f46 0%, var(--bg) 56%); color: var(--ink); line-height: 1.6; }
    a { color: #34d399; text-decoration: none; }
    a:hover { text-decoration: underline; }
    .wrap { max-width: 1040px; margin: 0 auto; padding: 60px 20px 64px; }
    .nav { display: flex; flex-wrap: wrap; gap: 16px; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--bd); padding-bottom: 16px; margin-bottom: 26px; }
    .brand { font-weight: 800; font-size: 1.15rem; color: #fff; display: flex; align-items: center; gap: 8px; }
    .nav-links { display: flex; flex-wrap: wrap; gap: 14px; font-size: 0.9rem; }
    .card { background: var(--card); border: 1px solid var(--bd); border-radius: 14px; padding: 22px; margin-bottom: 20px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; }
    h1 { font-size: 2.0rem; line-height: 1.22; margin: 0 0 12px; }
    h2 { font-size: 1.26rem; margin: 0 0 12px; }
    p { color: var(--muted); margin: 0 0 12px; }
    input, select, textarea { width: 100%; padding: 11px 14px; border-radius: 10px; border: 1px solid #059669; background: #011e17; color: #fff; font-size: 0.92rem; }
    button, .btn { display: inline-block; cursor: pointer; background: var(--accent); color: #022c22; font-weight: 800; border: none; border-radius: 10px; padding: 11px 18px; font-size: 0.94rem; }
    .btn-ghost { background: transparent; border: 1px solid #059669; color: #d1fae5; }
    .pill { display: inline-block; font-size: 0.78rem; padding: 3px 10px; border-radius: 999px; border: 1px solid #10b981; color: #a7f3d0; margin-right: 6px; margin-bottom: 6px; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.84rem; }
    pre { background: #011e17; border: 1px solid var(--bd); border-radius: 10px; padding: 14px; overflow-x: auto; font-size: 0.82rem; color: #ecfdf5; white-space: pre-wrap; word-break: break-word; }
    table { width: 100%; border-collapse: collapse; font-size: 0.88rem; margin-top: 8px; }
    th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid var(--bd); }
    footer { border-top: 1px solid var(--bd); margin-top: 40px; padding-top: 20px; font-size: 0.86rem; color: var(--muted); display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; align-items: center; }
  </style>
</head>
<body>
  <div class="wrap">
    <nav class="nav">
      <a href="/" class="brand">📈 ${esc(SERVICE_NAME)}</a>
      <div class="nav-links">
        <a href="/guides/${KALSHI_GUIDES[0].slug}">Guides</a>
        <a href="/openapi.json">OpenAPI</a>
        <a href="/llms.txt">llms.txt</a>
        <a href="${esc(HUB_URL)}" target="_blank" rel="noopener">$59 Bundle</a>
        <a href="${esc(GITHUB_REPO_URL)}" target="_blank" rel="noopener">GitHub</a>
      </div>
    </nav>
    ${bodyHtml}
    <footer>
      <div>
        <strong>${esc(SERVICE_NAME)}</strong> · Zero-Key Kalshi Markets, L2 Orderbook VWAP &amp; Polymarket Arb ·
        <a href="${esc(PAYMENT_PORTAL)}" target="_blank" rel="noopener">psyverse.fun/payment</a>
      </div>
      <div>
        <a href="${esc(GLAMA_CONNECTOR_URL)}" target="_blank" rel="noopener">
          <img src="${esc(GLAMA_BADGE_URL)}" alt="KalshiPulse x402 MCP Connector" height="20" style="vertical-align:middle;" />
        </a>
      </div>
    </footer>
  </div>
</body>
</html>`;
}

export function renderHomePage(baseUrl = CANONICAL_URL) {
  const kit = getKitManifest();
  const tickerOptions = SAMPLE_MARKETS_PRESET.map(
    (m) => `<option value="${esc(m.ticker)}">${esc(m.label)}</option>`
  ).join("");
  const chainOptions = Object.entries(EVM_PAYMENT_CHAINS)
    .map(([k, v]) => `<option value="${esc(k)}">${esc(v.name)} (${Object.keys(v.tokens).join("/")})</option>`)
    .join("");

  const websiteJsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SERVICE_NAME,
    description:
      "Zero-API-key CFTC Kalshi prediction markets, binary L2 orderbook VWAP slippage & cross-venue Polymarket arbitrage radar via x402 & MCP.",
    url: `${CANONICAL_URL}/`,
    author: { "@type": "Person", name: "Gewenbo", url: "https://psyverse.fun/" },
  });

  const bodyHtml = `
    <section class="card">
      <div class="pill">Zero RSA Keys</div>
      <div class="pill">x402 Base USDC ($0.002-$0.005)</div>
      <div class="pill">Streamable HTTP + stdio MCP</div>
      <h1>Guessing Kalshi odds costs $400+ per clip in hidden orderbook slippage</h1>
      <p>
        Across 200+ live Kalshi v2 &amp; Polymarket Gamma probes over 14 days, headline last prices hid 35% thin-book slippage and RSA key onboarding blocked autonomous agents. Therefore we built <strong>KalshiPulse</strong>: pre-billing ticker validation, live CFTC Kalshi market spreads, reconstructed binary L2 VWAP slippage, and cross-venue Polymarket divergence scans from <strong>$0.002 Base USDC</strong>, so quant bots never pay for malformed tickers.
      </p>
      <div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:16px;">
        <a href="#tester" class="btn">Run Free Live Preview</a>
        <a href="#kit" class="btn btn-ghost">Self-Host $19 Quant Kit (8 Files)</a>
        <a href="${esc(HUB_URL)}" class="btn btn-ghost" target="_blank" rel="noopener">Get All 69 Kits ($59)</a>
      </div>
    </section>

    <section class="grid">
      <div class="card">
        <div class="pill">$0.002 Base USDC</div>
        <h2>GET /api/kalshi/markets</h2>
        <p>Live Kalshi trade-api/v2 open contracts filtered by query, category &amp; 24h volume with implied YES %, spread bps &amp; OI.</p>
      </div>
      <div class="card">
        <div class="pill">$0.003 Base USDC</div>
        <h2>GET /api/kalshi/orderbook</h2>
        <p>Binary L2 orderbook reconstructor (inverting NO bids into YES asks) with exact VWAP slippage for $100/$500/$1,000 clips.</p>
      </div>
      <div class="card">
        <div class="pill">$0.005 Base USDC</div>
        <h2>GET /api/kalshi/arb</h2>
        <p>Real-time Kalshi vs Polymarket Gamma probability divergence radar ranked by spread bps and similarity score.</p>
      </div>
    </section>

    <section id="tester" class="card">
      <h2>Live Kalshi &amp; Polymarket Spread Tester (Zero-Key Upstream)</h2>
      <div class="grid" style="margin-bottom:12px;">
        <div>
          <label for="mode">Operation</label>
          <select id="mode">
            <option value="markets">Kalshi Markets Search ($0.002 endpoint)</option>
            <option value="orderbook">Kalshi L2 Orderbook &amp; VWAP ($0.003 endpoint)</option>
            <option value="arb">Kalshi vs Polymarket Arb Scan ($0.005 endpoint)</option>
          </select>
        </div>
        <div>
          <label for="ticker">Kalshi Ticker</label>
          <input id="ticker" value="${DEFAULT_TICKER}" list="sample-tickers" />
          <datalist id="sample-tickers">${tickerOptions}</datalist>
        </div>
        <div>
          <label for="query">Keyword Filter</label>
          <input id="query" value="${DEFAULT_QUERY}" placeholder="fed, mars, pope, tariff" />
        </div>
        <div>
          <label for="clipUsd">Order Clip (USD)</label>
          <input id="clipUsd" value="500" placeholder="500" />
        </div>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:10px;">
        <button id="runBtn">Run Live Check</button>
        <a href="/report" class="btn btn-ghost">Shareable Market Report</a>
        <a href="/api/sample-kit" class="btn btn-ghost">Download Free 2-File Sample ZIP</a>
      </div>
      <pre id="out" style="margin-top:14px;">Click "Run Live Check" to query Kalshi trade-api/v2 &amp; Polymarket Gamma live.</pre>
      <script>
        document.getElementById("runBtn").addEventListener("click", async () => {
          const mode = document.getElementById("mode").value;
          const out = document.getElementById("out");
          out.textContent = "Querying live Kalshi v2 & Polymarket Gamma APIs...";
          const ticker = document.getElementById("ticker").value.trim().toUpperCase();
          const query = document.getElementById("query").value.trim();
          const clipUsd = Number(document.getElementById("clipUsd").value) || 500;
          const payload = mode === "orderbook"
            ? { mode, ticker: ticker || "${DEFAULT_TICKER}", clipUsd }
            : mode === "arb"
            ? { mode, query: query || "", minSpreadBps: 20, limit: 5 }
            : { mode, query: query || "", limit: 5 };
          try {
            const res = await fetch("/api/preview", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(payload),
            });
            out.textContent = JSON.stringify(await res.json(), null, 2);
          } catch (e) {
            out.textContent = "Error: " + e.message;
          }
        });
      </script>
    </section>

    <section id="kit" class="card">
      <div class="pill">$19 Self-Hosted ZIP</div>
      <h2>KalshiPulse Quant Kit (${kit.filesCount} Zero-Dependency Files)</h2>
      <p>
        Run unlimited Kalshi v2 &amp; Polymarket spread polling locally. Send <strong>$19 USDC/USDT</strong> on Base, Arbitrum, Optimism, Polygon, or Ethereum Mainnet to
        <span class="mono">${PAY_TO_ADDRESS}</span> (<span class="mono">gewenbo.eth</span>), then paste your transaction hash below for instant ZIP delivery. Or pay via <a href="${esc(PAYPAL_URL)}" target="_blank" rel="noopener">PayPal ($19)</a> / <a href="${esc(PAYMENT_PORTAL)}" target="_blank" rel="noopener">WeChat &amp; Alipay</a>.
      </p>
      <div class="grid" style="margin-bottom:12px;">
        <div>
          <label for="chain">Chain</label>
          <select id="chain">${chainOptions}</select>
        </div>
        <div>
          <label for="txHash">Transaction Hash (0x...)</label>
          <input id="txHash" placeholder="0x..." />
        </div>
      </div>
      <button id="verifyBtn">Verify On-Chain &amp; Download ZIP</button>
      <pre id="kitOut" style="margin-top:12px;">Bundle contents: ${kit.files.map((f) => f.name).join(" · ")}</pre>
      <script>
        document.getElementById("verifyBtn").addEventListener("click", async () => {
          const kitOut = document.getElementById("kitOut");
          kitOut.textContent = "Verifying ERC-20 Transfer receipt on-chain...";
          try {
            const res = await fetch("/api/verify-tx", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                chain: document.getElementById("chain").value,
                txHash: document.getElementById("txHash").value.trim(),
              }),
            });
            const data = await res.json();
            kitOut.textContent = JSON.stringify(data, null, 2);
            if (data.ok && data.downloadUrl) window.location.href = data.downloadUrl;
          } catch (e) {
            kitOut.textContent = "Error: " + e.message;
          }
        });
      </script>
    </section>

    <section class="card">
      <h2>Prediction Market Engineering Guides (SEO / GEO)</h2>
      <ul>
        ${KALSHI_GUIDES.map((g) => `<li><a href="/guides/${g.slug}">${esc(g.title)}</a> — ${esc(g.description)}</li>`).join("")}
      </ul>
    </section>
  `;

  return layoutHtml({
    title: `${SERVICE_NAME} — Zero-Key Kalshi Prediction Markets, L2 Orderbook & Polymarket Arb API`,
    description:
      "Query CFTC-regulated Kalshi markets, binary L2 orderbook VWAP slippage & cross-venue Polymarket probability spreads via x402 Base USDC & MCP.",
    canonicalUrl: `${baseUrl}/`,
    extraHead: `<script type="application/ld+json">${websiteJsonLd}</script>`,
    bodyHtml,
  });
}

export function renderGuidePage(guide, baseUrl = CANONICAL_URL) {
  const faqJsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: guide.faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  });

  const bodyHtml = `
    <article class="card">
      <div class="pill">KalshiPulse Guide</div>
      <h1>${esc(guide.title)}</h1>
      <p>${esc(guide.summary)}</p>
      <h2>Frequently Asked Questions</h2>
      ${guide.faqs.map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join("")}
      <div style="margin-top:18px;display:flex;gap:12px;flex-wrap:wrap;">
        <a href="/#tester" class="btn">Try Live Kalshi Tester</a>
        <a href="/#kit" class="btn btn-ghost">Get $19 Quant Kit</a>
        <a href="${esc(HUB_URL)}" class="btn btn-ghost" target="_blank" rel="noopener">All 69 Kits ($59)</a>
      </div>
    </article>
  `;

  return layoutHtml({
    title: `${guide.title} | ${SERVICE_NAME}`,
    description: guide.description,
    canonicalUrl: `${baseUrl}/guides/${guide.slug}`,
    extraHead: `<script type="application/ld+json">${faqJsonLd}</script>`,
    bodyHtml,
  });
}

export function renderReportPage(sample, baseUrl = CANONICAL_URL) {
  return layoutHtml({
    title: `Shareable Prediction Market Snapshot | ${SERVICE_NAME}`,
    description: "Calibrated Kalshi prediction market, L2 orderbook VWAP & cross-venue spread snapshot.",
    canonicalUrl: `${baseUrl}/report`,
    bodyHtml: `
      <section class="card">
        <div class="pill">Shareable Snapshot</div>
        <h1>KalshiPulse Market &amp; Orderbook Report</h1>
        <p>Live endpoints require $0.002-$0.005 Base USDC via x402 or <span class="mono">npx -y github:gewenbo01-debug/kalshipulse-x402 --stdio</span>.</p>
        <pre>${esc(JSON.stringify(sample, null, 2))}</pre>
        <a href="/#tester" class="btn">Run Your Own Live Query</a>
      </section>
    `,
  });
}

export function renderBadgeSvg(label = "KalshiPulse", status = "x402 + MCP") {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="188" height="22" role="img" aria-label="${esc(label)}: ${esc(status)}">
  <rect width="88" height="22" rx="4" fill="#064e3b"/>
  <rect x="84" width="104" height="22" rx="4" fill="#059669"/>
  <text x="44" y="15" fill="#ecfdf5" font-family="Verdana,sans-serif" font-size="11" text-anchor="middle">${esc(label)}</text>
  <text x="136" y="15" fill="#ffffff" font-family="Verdana,sans-serif" font-size="11" text-anchor="middle" font-weight="bold">${esc(status)}</text>
</svg>`;
}
