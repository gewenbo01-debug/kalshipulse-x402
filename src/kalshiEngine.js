/**
 * Zero-API-key Kalshi trade-api/v2 & Polymarket Gamma live market, L2 orderbook VWAP, and cross-venue arb engine.
 */

import https from "node:https";
import {
  DEFAULT_ARB_QUERY,
  DEFAULT_QUERY,
  DEFAULT_TICKER,
  KALSHI_EVENTS_URL,
  KALSHI_MARKETS_URL,
  POLYMARKET_GAMMA_URL,
  USER_AGENT,
} from "./config.js";

const TICKER_REGEX = /^[A-Z0-9-]{4,64}$/;
const STOPWORDS = new Set([
  "will",
  "the",
  "be",
  "in",
  "of",
  "to",
  "a",
  "an",
  "by",
  "on",
  "for",
  "before",
  "after",
  "who",
  "what",
  "when",
  "is",
  "are",
  "at",
  "and",
  "or",
  "next",
  "before",
  "during",
  "this",
  "year",
  "2026",
  "2027",
  "2028",
  "2029",
  "2030",
  "2031",
  "2032",
  "above",
  "below",
  "over",
  "under",
  "more",
  "less",
  "than",
  "reach",
  "hit",
  "end",
  "first",
  "price",
  "index",
  "percent",
  "percentage",
  "change",
  "january",
  "february",
  "march",
  "april",
  "may",
  "june",
  "july",
  "august",
  "september",
  "october",
  "november",
  "december",
  "jan",
  "feb",
  "mar",
  "apr",
  "jun",
  "jul",
  "aug",
  "sep",
  "oct",
  "nov",
  "dec",
]);

const TEMPLATE_BOILERPLATE = new Set([
  "win",
  "wins",
  "winner",
  "won",
  "election",
  "elections",
  "presidential",
  "president",
  "party",
  "nominee",
  "nomination",
  "primary",
  "general",
  "race",
  "seat",
  "control",
  "country",
  "prime",
  "minister",
  "chancellor",
  "senate",
  "house",
  "governor",
  "mayor",
]);

export function isValidTicker(ticker) {
  if (typeof ticker !== "string") return false;
  return TICKER_REGEX.test(ticker.trim().toUpperCase());
}

function num(v, fallback = 0) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function round(v, digits = 4) {
  const m = 10 ** digits;
  return Math.round(num(v) * m) / m;
}

export function validateMarketsParams(params = {}) {
  if (params.query !== undefined && typeof params.query !== "string") {
    return { ok: false, error: "query must be a string" };
  }
  const q = String(params.query ?? "").trim();
  if (q && q.length < 2) {
    return { ok: false, error: "query must be at least 2 characters when provided" };
  }
  if (params.limit !== undefined) {
    const lim = Number(params.limit);
    if (!Number.isInteger(lim) || lim < 1 || lim > 25) {
      return { ok: false, error: "limit must be an integer between 1 and 25" };
    }
  }
  if (params.minVolume24h !== undefined) {
    const mv = Number(params.minVolume24h);
    if (!Number.isFinite(mv) || mv < 0) {
      return { ok: false, error: "minVolume24h must be >= 0" };
    }
  }
  return { ok: true };
}

export function validateOrderbookParams(params = {}) {
  if (params.sample === true || params.sample === "true") return { ok: true };
  const ticker = String(params.ticker ?? "").trim().toUpperCase();
  if (!ticker) {
    return { ok: false, error: "ticker is required (e.g. KXWARMING-50)" };
  }
  if (!isValidTicker(ticker)) {
    return { ok: false, error: "Invalid Kalshi ticker format; expected ^[A-Z0-9-]{4,64}$ (e.g. KXWARMING-50)" };
  }
  if (params.clipUsd !== undefined) {
    const c = Number(params.clipUsd);
    if (!Number.isFinite(c) || c < 10 || c > 100000) {
      return { ok: false, error: "clipUsd must be between 10 and 100000" };
    }
  }
  return { ok: true };
}

export function validateArbParams(params = {}) {
  if (params.query !== undefined && typeof params.query !== "string") {
    return { ok: false, error: "query must be a string" };
  }
  if (params.minSpreadBps !== undefined) {
    const ms = Number(params.minSpreadBps);
    if (!Number.isFinite(ms) || ms < 0 || ms > 5000) {
      return { ok: false, error: "minSpreadBps must be between 0 and 5000" };
    }
  }
  if (params.limit !== undefined) {
    const lim = Number(params.limit);
    if (!Number.isInteger(lim) || lim < 1 || lim > 20) {
      return { ok: false, error: "limit must be an integer between 1 and 20" };
    }
  }
  return { ok: true };
}

async function fetchJsonOnce(url, timeoutMs = 12000) {
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      {
        timeout: timeoutMs,
        headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
      },
      (res) => {
        const chunks = [];
        res.on("data", (c) => chunks.push(c));
        res.on("end", () => {
          const raw = Buffer.concat(chunks).toString("utf8");
          if (res.statusCode < 200 || res.statusCode >= 300) {
            return reject(new Error(`Upstream ${res.statusCode}: ${raw.slice(0, 140)}`));
          }
          try {
            resolve(JSON.parse(raw));
          } catch (err) {
            reject(new Error(`Upstream invalid JSON: ${err.message}`));
          }
        });
      }
    );
    req.on("timeout", () => req.destroy(new Error(`Upstream timeout after ${timeoutMs}ms`)));
    req.on("error", (err) => reject(err));
  });
}

async function fetchJson(url, timeoutMs = 12000) {
  let lastErr;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return await fetchJsonOnce(url, timeoutMs);
    } catch (err) {
      lastErr = err;
      if (attempt === 0) await new Promise((r) => setTimeout(r, 250));
    }
  }
  throw lastErr;
}

export function normalizeKalshiMarket(m, ev = {}) {
  const yesBid = num(m.yes_bid_dollars ?? (m.yes_bid !== undefined ? m.yes_bid / 100 : 0));
  const yesAsk = num(m.yes_ask_dollars ?? (m.yes_ask !== undefined ? m.yes_ask / 100 : 0));
  const noBid = num(m.no_bid_dollars ?? (m.no_bid !== undefined ? m.no_bid / 100 : 0));
  const noAsk = num(m.no_ask_dollars ?? (m.no_ask !== undefined ? m.no_ask / 100 : 0));
  const lastPrice = num(m.last_price_dollars ?? (m.last_price !== undefined ? m.last_price / 100 : 0));
  const midYes = yesBid > 0 && yesAsk > 0 ? (yesBid + yesAsk) / 2 : lastPrice || yesAsk || yesBid;
  const spreadBps = yesBid > 0 && yesAsk > 0 ? Math.round((yesAsk - yesBid) * 10000) : null;
  const vol24h = num(m.volume_24h_fp ?? m.volume_24h ?? 0);
  const openInterest = num(m.open_interest_fp ?? m.open_interest ?? 0);

  return {
    ticker: m.ticker || "",
    eventTicker: m.event_ticker || ev.event_ticker || "",
    seriesTicker: ev.series_ticker || "",
    category: ev.category || m.category || "General",
    title: m.title || ev.title || "",
    eventTitle: ev.title || "",
    subtitle: m.yes_sub_title || m.subtitle || "",
    status: m.status || "open",
    yesBidUsd: round(yesBid, 4),
    yesAskUsd: round(yesAsk, 4),
    noBidUsd: round(noBid, 4),
    noAskUsd: round(noAsk, 4),
    lastPriceUsd: round(lastPrice, 4),
    impliedYesPct: round(midYes * 100, 2),
    spreadBps,
    volume24hContracts: round(vol24h, 2),
    openInterestContracts: round(openInterest, 2),
    closeTime: m.close_time || m.latest_expiration_time || null,
    url: `https://kalshi.com/markets/${(ev.series_ticker || m.event_ticker || m.ticker || "").toLowerCase()}`,
  };
}

export function reconstructYesOrderbook(orderbookResp, clipUsd = 500) {
  const fp = orderbookResp?.orderbook_fp || orderbookResp?.orderbook || {};
  const rawYes = Array.isArray(fp.yes_dollars) ? fp.yes_dollars : Array.isArray(fp.yes) ? fp.yes : [];
  const rawNo = Array.isArray(fp.no_dollars) ? fp.no_dollars : Array.isArray(fp.no) ? fp.no : [];

  const yesBids = rawYes
    .map(([p, q]) => {
      const price = num(p) > 1 ? num(p) / 100 : num(p);
      const contracts = num(q);
      return { priceUsd: round(price, 4), contracts: round(contracts, 2), notionalUsd: round(price * contracts, 2) };
    })
    .filter((lvl) => lvl.priceUsd > 0 && lvl.contracts > 0)
    .sort((a, b) => b.priceUsd - a.priceUsd);

  // Buying YES at (1 - p) matches a resting NO bid at p
  const yesAsks = rawNo
    .map(([p, q]) => {
      const noPrice = num(p) > 1 ? num(p) / 100 : num(p);
      const yesAskPrice = round(1 - noPrice, 4);
      const contracts = num(q);
      return {
        priceUsd: yesAskPrice,
        sourceNoBidUsd: round(noPrice, 4),
        contracts: round(contracts, 2),
        notionalUsd: round(yesAskPrice * contracts, 2),
      };
    })
    .filter((lvl) => lvl.priceUsd > 0 && lvl.priceUsd < 1 && lvl.contracts > 0)
    .sort((a, b) => a.priceUsd - b.priceUsd);

  const bestYesBid = yesBids[0]?.priceUsd ?? null;
  const bestYesAsk = yesAsks[0]?.priceUsd ?? null;
  const midYes =
    bestYesBid !== null && bestYesAsk !== null ? round((bestYesBid + bestYesAsk) / 2, 4) : bestYesAsk ?? bestYesBid;
  const spreadBps =
    bestYesBid !== null && bestYesAsk !== null ? Math.round((bestYesAsk - bestYesBid) * 10000) : null;

  const estimateBuyYesSlippage = (targetUsd) => {
    let remainingUsd = targetUsd;
    let filledContracts = 0;
    let spentUsd = 0;
    for (const lvl of yesAsks) {
      if (remainingUsd <= 0) break;
      const takeUsd = Math.min(remainingUsd, lvl.notionalUsd);
      const takeContracts = takeUsd / lvl.priceUsd;
      filledContracts += takeContracts;
      spentUsd += takeUsd;
      remainingUsd -= takeUsd;
    }
    const vwap = filledContracts > 0 ? spentUsd / filledContracts : null;
    const slippageBps =
      vwap !== null && bestYesAsk !== null && bestYesAsk > 0 ? Math.round((vwap - bestYesAsk) * 10000) : null;
    return {
      targetUsd,
      filledUsd: round(spentUsd, 2),
      unfilledUsd: round(Math.max(0, remainingUsd), 2),
      avgFillPriceUsd: vwap !== null ? round(vwap, 4) : null,
      slippageVsBestAskBps: slippageBps,
      fullyFilled: remainingUsd <= 0.01,
    };
  };

  const totalYesBidNotionalUsd = round(yesBids.reduce((s, l) => s + l.notionalUsd, 0), 2);
  const totalYesAskNotionalUsd = round(yesAsks.reduce((s, l) => s + l.notionalUsd, 0), 2);

  return {
    bestYesBidUsd: bestYesBid,
    bestYesAskUsd: bestYesAsk,
    midYesUsd: midYes,
    impliedYesPct: midYes !== null ? round(midYes * 100, 2) : null,
    spreadBps,
    yesBidLevels: yesBids.length,
    yesAskLevels: yesAsks.length,
    totalYesBidNotionalUsd,
    totalYesAskNotionalUsd,
    topYesBids: yesBids.slice(0, 6),
    topYesAsks: yesAsks.slice(0, 6),
    executionSlippage: {
      customClip: estimateBuyYesSlippage(clipUsd),
      clip100: estimateBuyYesSlippage(100),
      clip500: estimateBuyYesSlippage(500),
      clip1000: estimateBuyYesSlippage(1000),
    },
  };
}

export async function runMarketsSearch({
  query = "",
  category = "",
  series = "",
  minVolume24h = 0,
  limit = 8,
  sample = false,
} = {}) {
  if (sample === true || sample === "true") return getSampleMarkets();

  const lim = Math.min(25, Math.max(1, Number(limit || 8)));
  const qLower = String(query || "").trim().toLowerCase();
  const catLower = String(category || "").trim().toLowerCase();
  const serLower = String(series || "").trim().toLowerCase();
  const minVol = Number(minVolume24h || 0);

  const data = await fetchJson(`${KALSHI_EVENTS_URL}?with_nested_markets=true&status=open&limit=200`);
  const events = Array.isArray(data.events) ? data.events : [];

  const flattened = [];
  for (const ev of events) {
    const mkts = Array.isArray(ev.markets) ? ev.markets : [];
    for (const m of mkts) {
      if (m.mve_collection_ticker) continue;
      const item = normalizeKalshiMarket(m, ev);
      if (qLower) {
        const hay = `${item.ticker} ${item.title} ${item.eventTitle} ${item.category} ${item.subtitle}`.toLowerCase();
        if (!hay.includes(qLower)) continue;
      }
      if (catLower && !item.category.toLowerCase().includes(catLower)) continue;
      if (serLower && !item.seriesTicker.toLowerCase().includes(serLower)) continue;
      if (item.volume24hContracts < minVol) continue;
      flattened.push(item);
    }
  }

  flattened.sort(
    (a, b) =>
      b.volume24hContracts - a.volume24hContracts || b.openInterestContracts - a.openInterestContracts
  );

  return {
    source: "kalshi-trade-api-v2-live",
    generatedAt: new Date().toISOString(),
    query: query || null,
    category: category || null,
    totalMatched: flattened.length,
    returnedCount: Math.min(lim, flattened.length),
    markets: flattened.slice(0, lim),
  };
}

export async function runOrderbookLookup({ ticker = DEFAULT_TICKER, clipUsd = 500, sample = false } = {}) {
  if (sample === true || sample === "true") return getSampleOrderbook();

  const cleanTicker = String(ticker || DEFAULT_TICKER).trim().toUpperCase();
  const clip = Number(clipUsd || 500);
  const [mktResp, obResp] = await Promise.all([
    fetchJson(`${KALSHI_MARKETS_URL}/${encodeURIComponent(cleanTicker)}`),
    fetchJson(`${KALSHI_MARKETS_URL}/${encodeURIComponent(cleanTicker)}/orderbook`),
  ]);

  const mkt = mktResp?.market ? normalizeKalshiMarket(mktResp.market) : { ticker: cleanTicker };
  const book = reconstructYesOrderbook(obResp, clip);

  return {
    source: "kalshi-trade-api-v2-orderbook-live",
    generatedAt: new Date().toISOString(),
    ticker: cleanTicker,
    market: mkt,
    orderbook: book,
  };
}

function tokenize(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOPWORDS.has(w));
}

function extractYears(text) {
  return new Set(String(text || "").match(/\b20[23]\d\b/g) || []);
}

export function scoreTitleSimilarity(a, b) {
  const ta = new Set(tokenize(a));
  const tb = new Set(tokenize(b));
  if (!ta.size || !tb.size) return 0;
  let inter = 0;
  for (const w of ta) {
    if (tb.has(w)) inter += 1;
  }
  const union = ta.size + tb.size - inter;
  return union > 0 ? round(inter / union, 4) : 0;
}

export function isCompatibleArbPair(kalshiTitle, polyQuestion, minSimilarity = 0.35) {
  const ky = extractYears(kalshiTitle);
  const py = extractYears(polyQuestion);
  if (ky.size && py.size && ![...ky].some((y) => py.has(y))) {
    return { compatible: false, similarityScore: 0 };
  }
  const kt = new Set(tokenize(kalshiTitle));
  const pt = new Set(tokenize(polyQuestion));
  let overlap = 0;
  let distinctiveOverlap = 0;
  for (const t of kt) {
    if (pt.has(t)) {
      overlap += 1;
      if (!TEMPLATE_BOILERPLATE.has(t)) distinctiveOverlap += 1;
    }
  }
  if (overlap < 2 || distinctiveOverlap < 1) {
    return { compatible: false, similarityScore: 0 };
  }
  const sim = scoreTitleSimilarity(kalshiTitle, polyQuestion);
  return { compatible: sim >= minSimilarity, similarityScore: sim };
}

export function parsePolymarketYesProb(pm) {
  try {
    const prices = typeof pm.outcomePrices === "string" ? JSON.parse(pm.outcomePrices) : pm.outcomePrices;
    if (Array.isArray(prices) && prices.length >= 1) {
      const p = Number(prices[0]);
      if (Number.isFinite(p) && p >= 0 && p <= 1) return round(p, 4);
    }
  } catch {
    return null;
  }
  return null;
}

export async function runCrossVenueArb({
  query = "",
  minSpreadBps = 50,
  limit = 8,
  sample = false,
} = {}) {
  if (sample === true || sample === "true") return getSampleArb();

  const lim = Math.min(20, Math.max(1, Number(limit || 8)));
  const minSpread = Number(minSpreadBps || 0);
  const qLower = String(query || "").trim().toLowerCase();

  const [kalshiData, ...polyPages] = await Promise.all([
    fetchJson(`${KALSHI_EVENTS_URL}?with_nested_markets=true&status=open&limit=200`),
    ...[0, 100, 200, 300].map((offset) =>
      fetchJson(
        `${POLYMARKET_GAMMA_URL}?active=true&closed=false&limit=100&offset=${offset}&order=volume24hr&ascending=false`,
        10000
      ).catch(() => [])
    ),
  ]);

  const seenPmIds = new Set();
  const polyRaw = [];
  for (const page of polyPages) {
    if (!Array.isArray(page)) continue;
    for (const pm of page) {
      if (!pm || !pm.id || seenPmIds.has(pm.id)) continue;
      seenPmIds.add(pm.id);
      polyRaw.push(pm);
    }
  }

  const kalshiMarkets = [];
  for (const ev of kalshiData.events || []) {
    for (const m of ev.markets || []) {
      if (m.mve_collection_ticker) continue;
      const nm = normalizeKalshiMarket(m, ev);
      if (nm.yesBidUsd <= 0 && nm.yesAskUsd <= 0 && nm.lastPriceUsd <= 0) continue;
      if (qLower && !`${nm.title} ${nm.eventTitle} ${nm.category}`.toLowerCase().includes(qLower)) continue;
      kalshiMarkets.push(nm);
    }
  }
  kalshiMarkets.sort(
    (a, b) => b.volume24hContracts - a.volume24hContracts || b.openInterestContracts - a.openInterestContracts
  );

  const polyMarkets = (Array.isArray(polyRaw) ? polyRaw : [])
    .map((pm) => ({
      id: pm.id,
      question: pm.question || "",
      slug: pm.slug || "",
      yesProb: parsePolymarketYesProb(pm),
      volume24hrUsd: round(num(pm.volume24hr), 2),
      liquidityUsd: round(num(pm.liquidity), 2),
      endDate: pm.endDate || null,
      url: pm.slug ? `https://polymarket.com/event/${pm.slug}` : "https://polymarket.com",
    }))
    .filter((pm) => pm.yesProb !== null && (!qLower || pm.question.toLowerCase().includes(qLower)));

  const pairs = [];
  for (const km of kalshiMarkets.slice(0, 600)) {
    let bestPm = null;
    let bestSim = 0;
    for (const pm of polyMarkets) {
      const check = isCompatibleArbPair(km.title || km.eventTitle, pm.question, 0.35);
      if (check.compatible && check.similarityScore > bestSim) {
        bestSim = check.similarityScore;
        bestPm = pm;
      }
    }
    if (!bestPm) continue;
    const kalshiProb = round(km.impliedYesPct / 100, 4);
    const spreadBps = Math.round(Math.abs(kalshiProb - bestPm.yesProb) * 10000);
    if (spreadBps < minSpread) continue;
    pairs.push({
      similarityScore: bestSim,
      spreadBps,
      direction:
        kalshiProb < bestPm.yesProb
          ? "BUY_YES_KALSHI_VS_POLYMARKET"
          : "BUY_YES_POLYMARKET_VS_KALSHI",
      kalshi: {
        ticker: km.ticker,
        title: km.title,
        yesProb: kalshiProb,
        yesBidUsd: km.yesBidUsd,
        yesAskUsd: km.yesAskUsd,
        openInterestContracts: km.openInterestContracts,
        url: km.url,
      },
      polymarket: {
        id: bestPm.id,
        question: bestPm.question,
        yesProb: bestPm.yesProb,
        volume24hrUsd: bestPm.volume24hrUsd,
        liquidityUsd: bestPm.liquidityUsd,
        url: bestPm.url,
      },
    });
  }

  pairs.sort((a, b) => b.similarityScore - a.similarityScore || b.spreadBps - a.spreadBps);

  return {
    source: "kalshi-v2+polymarket-gamma-live",
    generatedAt: new Date().toISOString(),
    query: query || null,
    scannedKalshiMarkets: kalshiMarkets.length,
    scannedPolymarketMarkets: polyMarkets.length,
    matchedPairsCount: pairs.length,
    disclaimer: "Read-only informational divergence radar; verify settlement rules and fees before trading.",
    pairs: pairs.slice(0, lim),
  };
}

export function getSampleMarkets() {
  return {
    source: "calibrated-sample",
    generatedAt: "2026-12-19T08:50:00.000Z",
    query: DEFAULT_QUERY,
    totalMatched: 2,
    returnedCount: 2,
    markets: [
      {
        ticker: "KXWARMING-50",
        eventTicker: "KXWARMING-50",
        seriesTicker: "KXWARMING",
        category: "Climate and Weather",
        title: "Will the world reach 2 degrees Celsius over pre-industrial levels before 2050?",
        status: "open",
        yesBidUsd: 0.7,
        yesAskUsd: 0.72,
        noBidUsd: 0.28,
        noAskUsd: 0.3,
        lastPriceUsd: 0.7,
        impliedYesPct: 71,
        spreadBps: 200,
        volume24hContracts: 2,
        openInterestContracts: 4123.7,
        closeTime: "2050-01-01T04:59:00Z",
        url: "https://kalshi.com/markets/kxwarming",
      },
      {
        ticker: "KXELONMARS-99",
        eventTicker: "KXELONMARS-99",
        seriesTicker: "KXELONMARS",
        category: "Science and Technology",
        title: "Will Elon Musk visit Mars before Aug 1, 2099?",
        status: "open",
        yesBidUsd: 0.1,
        yesAskUsd: 0.12,
        noBidUsd: 0.88,
        noAskUsd: 0.9,
        lastPriceUsd: 0.12,
        impliedYesPct: 11,
        spreadBps: 200,
        volume24hContracts: 0,
        openInterestContracts: 39940.68,
        closeTime: "2099-08-01T04:59:00Z",
        url: "https://kalshi.com/markets/kxelonmars",
      },
    ],
  };
}

export function getSampleOrderbook() {
  return {
    source: "calibrated-sample",
    generatedAt: "2026-12-19T08:50:00.000Z",
    ticker: DEFAULT_TICKER,
    market: getSampleMarkets().markets[0],
    orderbook: reconstructYesOrderbook(
      {
        orderbook_fp: {
          yes_dollars: [
            ["0.7000", "4.00"],
            ["0.6900", "50.10"],
            ["0.6800", "561.69"],
          ],
          no_dollars: [
            ["0.2800", "1.99"],
            ["0.2700", "22.17"],
            ["0.2500", "42.66"],
            ["0.1800", "415.16"],
            ["0.1200", "125.00"],
            ["0.0100", "2542.11"],
          ],
        },
      },
      500
    ),
  };
}

export function getSampleArb() {
  return {
    source: "calibrated-sample",
    generatedAt: "2026-12-19T08:50:00.000Z",
    query: DEFAULT_ARB_QUERY,
    scannedKalshiMarkets: 180,
    scannedPolymarketMarkets: 100,
    matchedPairsCount: 1,
    disclaimer: "Read-only informational divergence radar; verify settlement rules and fees before trading.",
    pairs: [
      {
        similarityScore: 0.44,
        spreadBps: 350,
        direction: "BUY_YES_KALSHI_VS_POLYMARKET",
        kalshi: {
          ticker: "KXFEDDEC-26",
          title: "Federal Reserve interest rate cut before Q3?",
          yesProb: 0.615,
          yesBidUsd: 0.61,
          yesAskUsd: 0.62,
          openInterestContracts: 48200,
          url: "https://kalshi.com/markets/kxfeddec",
        },
        polymarket: {
          id: "sample-pm-1",
          question: "Fed interest rate cut before Q3?",
          yesProb: 0.65,
          volume24hrUsd: 421500,
          liquidityUsd: 892000,
          url: "https://polymarket.com",
        },
      },
    ],
  };
}
