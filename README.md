# KalshiPulse x402 · US Prediction Markets, L2 Orderbook VWAP & Polymarket Arb

[![KalshiPulse x402 MCP](https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/kalshipulse-x402/badges/score.svg)](https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/kalshipulse-x402)
[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-gewenbo01-debug-kalshipulse-x402-96e4ae67/badge.svg)](https://www.tensorblock.co/mcp/servers/github-gewenbo01-debug-kalshipulse-x402-96e4ae67)


Zero-API-key CFTC-regulated Kalshi prediction markets (`trade-api/v2`), reconstructed binary L2 YES/NO orderbook VWAP slippage ($100/$500/$1,000 clips), and cross-venue Kalshi vs Polymarket Gamma probability divergence radar via Base USDC **x402** & **MCP**.

## Links

- **Live:** [kalshi.psyverse.fun](https://kalshi.psyverse.fun)
- **GitHub:** [github.com/gewenbo01-debug/kalshipulse-x402](https://github.com/gewenbo01-debug/kalshipulse-x402)
- **MCP Endpoint:** `https://kalshi.psyverse.fun/mcp`
- **All-69 Sovereign AI Bundle ($59):** [sovereign-ai.psyverse.fun](https://sovereign-ai.psyverse.fun)
- **Payment Portal:** [psyverse.fun/payment](https://psyverse.fun/payment)

## Paid x402 Endpoints (Base USDC `eip155:8453`)

| Endpoint | Price | Capability |
|---|---|---|
| `GET /api/kalshi/markets` | `$0.002` | Live Kalshi open prediction markets, implied YES %, spread bps & 24h volume |
| `GET /api/kalshi/orderbook` | `$0.003` | Reconstructed binary L2 orderbook + VWAP slippage for $100/$500/$1,000 clips |
| `GET /api/kalshi/arb` | `$0.005` | Cross-venue Kalshi vs Polymarket Gamma probability divergence scanner |

## CLI & Local stdio MCP

```bash
npx -y github:gewenbo01-debug/kalshipulse-x402 --markets fed
npx -y github:gewenbo01-debug/kalshipulse-x402 --orderbook KXWARMING-50
npx -y github:gewenbo01-debug/kalshipulse-x402 --arb president
npx -y github:gewenbo01-debug/kalshipulse-x402 --stdio
```

## About

Part of the [Psyverse](https://psyverse.fun) portfolio by [Gewenbo](https://psyverse.fun).
