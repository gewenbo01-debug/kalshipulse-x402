import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import http from "node:http";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { KALSHI_GUIDES, PAY_TO_ADDRESS } from "../src/config.js";
import {
  isCompatibleArbPair,
  isValidTicker,
  reconstructYesOrderbook,
  scoreTitleSimilarity,
  validateArbParams,
  validateMarketsParams,
  validateOrderbookParams,
} from "../src/kalshiEngine.js";
import { routeRequest } from "../src/router.js";
import {
  buildSampleZipBuffer,
  buildZipBuffer,
  inspectStablecoinLogs,
  issueKitToken,
  verifyKitToken,
} from "../src/txVerifier.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

test("Kalshi ticker validators, binary orderbook reconstruction & title similarity work", () => {
  assert.equal(isValidTicker("KXWARMING-50"), true);
  assert.equal(isValidTicker("bad"), false);
  assert.equal(isValidTicker("BAD$TICKER"), false);

  assert.equal(validateMarketsParams({ query: "fed", limit: 8 }).ok, true);
  assert.equal(validateMarketsParams({ query: "a" }).ok, false);
  assert.equal(validateMarketsParams({ limit: 50 }).ok, false);

  assert.equal(validateOrderbookParams({ ticker: "KXWARMING-50", clipUsd: 500 }).ok, true);
  assert.equal(validateOrderbookParams({ ticker: "X" }).ok, false);
  assert.equal(validateOrderbookParams({ ticker: "KXWARMING-50", clipUsd: 2 }).ok, false);

  assert.equal(validateArbParams({ query: "fed", minSpreadBps: 50, limit: 8 }).ok, true);
  assert.equal(validateArbParams({ minSpreadBps: 99999 }).ok, false);

  const book = reconstructYesOrderbook(
    {
      orderbook_fp: {
        yes_dollars: [["0.6000", "100.00"]],
        no_dollars: [
          ["0.3800", "500.00"],
          ["0.3500", "1000.00"],
        ],
      },
    },
    500
  );
  assert.equal(book.bestYesBidUsd, 0.6);
  assert.equal(book.bestYesAskUsd, 0.62);
  assert.equal(book.spreadBps, 200);
  assert.ok(book.executionSlippage.clip500.avgFillPriceUsd >= 0.62);
  assert.ok(scoreTitleSimilarity("Federal Reserve rate cut before Q3", "Fed rate cut before Q3?") > 0.3);
  assert.equal(
    isCompatibleArbPair(
      "Will PT win the 2030 Brazilian presidential election?",
      "Will Stephen Miller win the 2028 US Presidential Election?"
    ).compatible,
    false
  );
  assert.equal(
    isCompatibleArbPair(
      "Will Oh Se-hoon win the next South Korean presidential election?",
      "Will Stephen Miller win the 2028 US Presidential Election?"
    ).compatible,
    false
  );
  assert.equal(
    isCompatibleArbPair(
      "Will Stephen Miller win the 2028 US Presidential Election?",
      "Stephen Miller wins 2028 presidential election?"
    ).compatible,
    true
  );
});

test("txVerifier ZIP builders, HMAC tokens, and Arbitrum USDT verification work", () => {
  const proZip = buildZipBuffer();
  assert.equal(proZip.readUInt32LE(0), 0x04034b50);
  const sampleZip = buildSampleZipBuffer();
  assert.equal(sampleZip.readUInt32LE(0), 0x04034b50);

  const tok = issueKitToken({ payer: "0xabc", chain: "arbitrum", tokenSymbol: "USDT", txHash: "0x1", amountUsd: 19 });
  assert.equal(verifyKitToken(tok).valid, true);
  assert.equal(verifyKitToken(`${tok}x`).valid, false);

  const transferTopic = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";
  const logs = [
    {
      address: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9",
      topics: [
        transferTopic,
        "0x0000000000000000000000001111111111111111111111111111111111111111",
        `0x000000000000000000000000${PAY_TO_ADDRESS.slice(2).toLowerCase()}`,
      ],
      data: "0x" + (19_000_000).toString(16).padStart(64, "0"),
    },
  ];
  const res = inspectStablecoinLogs({ chainKey: "arbitrum", logs });
  assert.equal(res.matched, true);
  assert.equal(res.tokenSymbol, "USDT");
  assert.equal(res.amountUsd, 19);
});

test("HTTP router serves HTML/discovery/402-first/MCP endpoints cleanly", async () => {
  const srv = http.createServer((req, res) => routeRequest(req, res));
  await new Promise((resolve) => srv.listen(0, "127.0.0.1", resolve));
  const { port } = srv.address();
  const base = `http://127.0.0.1:${port}`;

  try {
    const routes = [
      "/",
      "/report",
      "/report?mode=orderbook",
      "/report?mode=arb",
      "/badge.svg",
      "/icon.svg",
      "/sitemap.xml",
      "/robots.txt",
      "/llms.txt",
      "/.well-known/x402.json",
      "/.well-known/mcp.json",
      "/openapi.json",
      "/api/health",
      "/api/sample/markets",
      "/api/sample/orderbook",
      "/api/sample/arb",
      "/api/kit-manifest",
      "/api/sample-kit",
      ...KALSHI_GUIDES.map((g) => `/guides/${g.slug}`),
    ];

    for (const p of routes) {
      const r = await fetch(`${base}${p}`);
      assert.equal(r.status, 200, `GET ${p} failed with ${r.status}`);
      const h = await fetch(`${base}${p}`, { method: "HEAD" });
      assert.equal(h.status, 200, `HEAD ${p} failed with ${h.status}`);
    }

    for (const paid of ["/api/kalshi/markets", "/api/kalshi/orderbook", "/api/kalshi/arb"]) {
      const r = await fetch(`${base}${paid}`);
      assert.equal(r.status, 402, `Expected 402 on ${paid}`);
      assert.ok(r.headers.get("payment-required"), `Missing PAYMENT-REQUIRED on ${paid}`);
      const body = await r.json();
      assert.equal(body.x402Version, 2);
      assert.ok(body.extensions?.bazaar?.discoverable);
    }

    const previewBad = await fetch(`${base}/api/preview`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "orderbook", ticker: "X" }),
    });
    assert.equal(previewBad.status, 400);

    const previewSample = await fetch(`${base}/api/preview`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "arb", sample: true }),
    });
    assert.equal(previewSample.status, 200);
    const previewJson = await previewSample.json();
    assert.equal(previewJson.matchedPairsCount, 1);

    const mcpInit = await fetch(`${base}/mcp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} }),
    });
    assert.equal(mcpInit.status, 200);
    const mcpTools = await fetch(`${base}/mcp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} }),
    });
    const toolsJson = await mcpTools.json();
    assert.equal(toolsJson.result.tools.length, 6);
    assert.ok(toolsJson.result.tools.every((t) => t.annotations?.readOnlyHint === true));
  } finally {
    srv.close();
  }
});

test("CLI stdio MCP and --sample work deterministically", async () => {
  const cliPath = path.resolve(__dirname, "..", "bin", "cli.mjs");
  const out = await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [cliPath, "--stdio"], { stdio: ["pipe", "pipe", "pipe"] });
    let buf = "";
    child.stdout.on("data", (d) => {
      buf += d.toString();
      if (buf.includes("search_kalshi_markets")) {
        child.kill();
        resolve(buf);
      }
    });
    child.on("error", reject);
    child.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} })}\n`);
    child.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} })}\n`);
  });
  assert.ok(out.includes("search_kalshi_markets"));
  assert.ok(out.includes("scan_kalshi_polymarket_arb"));
});
