#!/usr/bin/env node
/**
 * KalshiPulse x402 CLI & local stdio MCP server.
 */

import readline from "node:readline";
import { CANONICAL_URL, DEFAULT_TICKER } from "../src/config.js";
import {
  getSampleArb,
  getSampleMarkets,
  getSampleOrderbook,
  runCrossVenueArb,
  runMarketsSearch,
  runOrderbookLookup,
} from "../src/kalshiEngine.js";
import { handleMcpRequest } from "../src/mcp.js";

function runStdioMcp() {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on("line", async (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      const rpc = JSON.parse(trimmed);
      const res = await handleMcpRequest(rpc, { baseUrl: CANONICAL_URL, headers: {} });
      if (res !== null) process.stdout.write(`${JSON.stringify(res)}\n`);
    } catch (err) {
      process.stdout.write(
        `${JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: err.message } })}\n`
      );
    }
  });
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes("--stdio")) {
    runStdioMcp();
    return;
  }

  if (args.includes("--sample")) {
    console.log(
      JSON.stringify(
        { markets: getSampleMarkets(), orderbook: getSampleOrderbook(), arb: getSampleArb() },
        null,
        2
      )
    );
    return;
  }

  const mIdx = args.indexOf("--markets");
  if (mIdx >= 0) {
    const query = args[mIdx + 1] && !args[mIdx + 1].startsWith("--") ? args[mIdx + 1] : "";
    console.log(JSON.stringify(await runMarketsSearch({ query, limit: 5 }), null, 2));
    return;
  }

  const oIdx = args.indexOf("--orderbook");
  if (oIdx >= 0) {
    const ticker = args[oIdx + 1] && !args[oIdx + 1].startsWith("--") ? args[oIdx + 1] : DEFAULT_TICKER;
    console.log(JSON.stringify(await runOrderbookLookup({ ticker, clipUsd: 500 }), null, 2));
    return;
  }

  const aIdx = args.indexOf("--arb");
  if (aIdx >= 0) {
    const query = args[aIdx + 1] && !args[aIdx + 1].startsWith("--") ? args[aIdx + 1] : "";
    console.log(JSON.stringify(await runCrossVenueArb({ query, minSpreadBps: 20, limit: 5 }), null, 2));
    return;
  }

  console.log(`KalshiPulse x402 CLI (${CANONICAL_URL})
Usage:
  kalshipulse-x402 --sample
  kalshipulse-x402 --markets [query]
  kalshipulse-x402 --orderbook [ticker]
  kalshipulse-x402 --arb [query]
  kalshipulse-x402 --stdio`);
}

main().catch((err) => {
  console.error(JSON.stringify({ error: err.message }));
  process.exit(1);
});
