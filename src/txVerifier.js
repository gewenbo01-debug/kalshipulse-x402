/**
 * 5-Chain EVM USDC/USDT Transfer Verifier + HMAC-SHA256 Kit Token + Pure-Node ZIP Builder.
 */

import crypto from "node:crypto";
import { EVM_PAYMENT_CHAINS, LICENSE_SIGNING_SECRET, PAY_TO_ADDRESS, PRICING } from "./config.js";
import { buildKalshiPulseKitFiles, buildSampleKitFiles } from "./kitFiles.js";

const TRANSFER_TOPIC = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

export function buildZipBuffer(files = buildKalshiPulseKitFiles(), rootDir = "kalshipulse-quant-kit/") {
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const file of files) {
    const nameBuf = Buffer.from(`${rootDir}${file.name}`, "utf8");
    const dataBuf = Buffer.from(file.content, "utf8");
    const crc = crc32(dataBuf);

    const local = Buffer.alloc(30 + nameBuf.length);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(0, 8);
    local.writeUInt16LE(0, 10);
    local.writeUInt16LE(0x5421, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(dataBuf.length, 18);
    local.writeUInt32LE(dataBuf.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);
    nameBuf.copy(local, 30);

    const central = Buffer.alloc(46 + nameBuf.length);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(0, 10);
    central.writeUInt16LE(0, 12);
    central.writeUInt16LE(0x5421, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(dataBuf.length, 20);
    central.writeUInt32LE(dataBuf.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(0, 38);
    central.writeUInt32LE(offset, 42);
    nameBuf.copy(central, 46);

    localParts.push(local, dataBuf);
    centralParts.push(central);
    offset += local.length + dataBuf.length;
  }

  const centralBuf = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(centralBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralBuf, eocd]);
}

export function buildSampleZipBuffer() {
  return buildZipBuffer(buildSampleKitFiles(), "kalshipulse-sample-kit/");
}

export function getKitManifest() {
  const files = buildKalshiPulseKitFiles();
  return {
    product: "KalshiPulse Quant Kit",
    version: "1.0.0",
    priceUsd: PRICING.kitUsd,
    payTo: PAY_TO_ADDRESS,
    acceptedChains: Object.keys(EVM_PAYMENT_CHAINS),
    filesCount: files.length,
    files: files.map((f) => ({ name: f.name, bytes: Buffer.byteLength(f.content, "utf8") })),
  };
}

export function issueKitToken({ payer, chain, tokenSymbol, txHash, amountUsd }) {
  const payload = {
    v: 1,
    kit: "kalshipulse-quant-kit",
    payer,
    chain,
    tokenSymbol,
    txHash,
    amountUsd,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 30 * 86400,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", LICENSE_SIGNING_SECRET).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyKitToken(token) {
  if (!token || typeof token !== "string" || !token.includes(".")) {
    return { valid: false, reason: "Missing or malformed token" };
  }
  const [encoded, sig] = token.split(".");
  const expected = crypto.createHmac("sha256", LICENSE_SIGNING_SECRET).update(encoded).digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { valid: false, reason: "Invalid signature" };
  }
  try {
    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) {
      return { valid: false, reason: "Token expired" };
    }
    return { valid: true, payload };
  } catch {
    return { valid: false, reason: "Corrupt token payload" };
  }
}

export function inspectStablecoinLogs({ chainKey, logs = [], minUsd = PRICING.kitUsd }) {
  const chain = EVM_PAYMENT_CHAINS[chainKey];
  if (!chain) return { matched: false, reason: `Unsupported chain: ${chainKey}` };
  const targetPadded = `0x000000000000000000000000${PAY_TO_ADDRESS.slice(2).toLowerCase()}`;

  for (const log of logs) {
    const topics = Array.isArray(log.topics) ? log.topics.map((t) => t.toLowerCase()) : [];
    if (topics[0] !== TRANSFER_TOPIC || topics[2] !== targetPadded) continue;
    const contract = String(log.address || "").toLowerCase();
    for (const [symbol, tokenMeta] of Object.entries(chain.tokens)) {
      if (tokenMeta.address.toLowerCase() !== contract) continue;
      const rawVal = BigInt(log.data || "0x0");
      const amountUsd = Number(rawVal) / 10 ** tokenMeta.decimals;
      if (amountUsd >= minUsd) {
        const payer = topics[1] ? `0x${topics[1].slice(-40)}` : null;
        return { matched: true, tokenSymbol: symbol, amountUsd, payer };
      }
    }
  }
  return { matched: false, reason: `No >= $${minUsd} USDC/USDT transfer to ${PAY_TO_ADDRESS} found in receipt` };
}

async function fetchTxReceipt(chain, txHash) {
  const urls = chain.rpcUrls || [chain.rpcUrl];
  for (const url of urls) {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_getTransactionReceipt", params: [txHash] }),
      });
      if (!res.ok) continue;
      const data = await res.json();
      if (data && data.result) return data.result;
    } catch {
      continue;
    }
  }
  return null;
}

export async function verifyOnChainStablecoinOrder({ chain = "base", txHash = "" } = {}) {
  const chainKey = String(chain || "base").toLowerCase();
  const chainCfg = EVM_PAYMENT_CHAINS[chainKey];
  if (!chainCfg) {
    return { status: 400, ok: false, error: `Unsupported chain '${chain}'. Use base, arbitrum, optimism, polygon, or ethereum.` };
  }
  if (!/^0x[a-fA-F0-9]{64}$/.test(String(txHash).trim())) {
    return { status: 400, ok: false, error: "Invalid transaction hash format (expected 0x + 64 hex chars)" };
  }
  const receipt = await fetchTxReceipt(chainCfg, txHash.trim());
  if (!receipt) {
    return { status: 404, ok: false, error: "Transaction receipt not found yet on RPC" };
  }
  if (receipt.status !== "0x1") {
    return { status: 400, ok: false, error: "On-chain transaction reverted (status != 0x1)" };
  }
  const match = inspectStablecoinLogs({ chainKey, logs: receipt.logs || [] });
  if (!match.matched) {
    return { status: 402, ok: false, error: match.reason };
  }
  const downloadToken = issueKitToken({
    payer: match.payer,
    chain: chainKey,
    tokenSymbol: match.tokenSymbol,
    txHash: txHash.trim(),
    amountUsd: match.amountUsd,
  });
  return {
    status: 200,
    ok: true,
    chain: chainCfg.name,
    tokenSymbol: match.tokenSymbol,
    amountUsd: match.amountUsd,
    payer: match.payer,
    explorerUrl: `${chainCfg.explorer}${txHash.trim()}`,
    downloadUrl: `/api/download-kit?token=${encodeURIComponent(downloadToken)}`,
  };
}
