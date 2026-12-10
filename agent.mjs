#!/usr/bin/env node
/**
 * pluck-agent-starter: a runnable tour of Pluck's agent surface.
 *
 * Pluck (https://plucklive.com) sells pay-per-call APIs for ecommerce and
 * TikTok Shop work, plus an official MCP server. This script runs four real
 * steps against the live service, with no API key and no payment:
 *
 *   1. MCP handshake      POST https://plucklive.com/api/mcp  (initialize)
 *   2. MCP tool list      POST https://plucklive.com/api/mcp  (tools/list)
 *   3. MCP tool call      score_tiktok_hook via tools/call (free tool)
 *   4. x402 challenge     GET  /api/x402/domain-intel with no payment, and
 *                         decode the 402 Payment Required challenge so you
 *                         can see exactly what a paid call would cost.
 *
 * The paid step is deliberately NOT completed: settling an x402 challenge
 * needs a funded Base wallet. See README.md for the paying client options.
 *
 * Run:  node agent.mjs
 * Requires Node 18+ (global fetch). No dependencies.
 */

import { writeFile } from "node:fs/promises";

const MCP_URL = "https://plucklive.com/api/mcp";
const API = "https://plucklive.com";

const HOOK = "Stop buying bitter matcha, look at this emerald foam";
const PRODUCT = "Uji Matcha Powder";
const DOMAIN = "plucklive.com";

const captured = { generatedAt: new Date().toISOString(), steps: {} };

async function mcp(method, params) {
  const res = await fetch(MCP_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  const text = await res.text();
  // Streamable HTTP may answer as plain JSON or as an SSE stream.
  const line = text
    .split("\n")
    .find((l) => l.startsWith("data:"));
  return JSON.parse(line ? line.slice(5) : text);
}

console.log("== Step 1: MCP initialize ==");
const init = await mcp("initialize", {
  protocolVersion: "2025-03-26",
  capabilities: {},
  clientInfo: { name: "pluck-agent-starter", version: "1.0.0" },
});
console.log(JSON.stringify(init.result?.serverInfo ?? init, null, 2));
captured.steps.initialize = init.result ?? init;

console.log("\n== Step 2: MCP tools/list ==");
const list = await mcp("tools/list", {});
const tools = list.result?.tools ?? [];
console.log(`${tools.length} tools: ${tools.map((t) => t.name).join(", ")}`);
captured.steps.toolsList = tools.map((t) => t.name);

console.log("\n== Step 3: MCP tools/call score_tiktok_hook (free) ==");
const call = await mcp("tools/call", {
  name: "score_tiktok_hook",
  arguments: { hook: HOOK, product: PRODUCT },
});
const callText = call.result?.content?.find((c) => c.type === "text")?.text;
console.log(callText ?? JSON.stringify(call.result ?? call, null, 2));
try {
  captured.steps.scoreTiktokHook = JSON.parse(callText);
} catch {
  captured.steps.scoreTiktokHook = call.result ?? call;
}

console.log("\n== Step 4: x402 challenge on /api/x402/domain-intel (no payment sent) ==");
const paid = await fetch(`${API}/api/x402/domain-intel?domain=${DOMAIN}`);
console.log(`HTTP ${paid.status} ${paid.statusText}`);
const challengeHeader =
  paid.headers.get("payment-required") ?? paid.headers.get("www-authenticate");
if (challengeHeader && !challengeHeader.startsWith("Payment")) {
  try {
    const decoded = JSON.parse(
      Buffer.from(challengeHeader, "base64").toString("utf8"),
    );
    const first = decoded.accepts?.[0] ?? decoded;
    console.log(
      `x402 challenge: pay ${first.amount} of ${first.asset} on ${first.network} to ${first.payTo} (scheme ${first.scheme})`,
    );
    captured.steps.x402Challenge = decoded;
  } catch {
    console.log(`challenge header: ${challengeHeader.slice(0, 120)}...`);
    captured.steps.x402Challenge = { header: challengeHeader };
  }
} else {
  const body = await paid.text();
  console.log(body.slice(0, 300));
  captured.steps.x402Challenge = { status: paid.status, body: body.slice(0, 1000) };
}

await writeFile(
  new URL("./examples/sample-output.json", import.meta.url),
  JSON.stringify(captured, null, 2) + "\n",
);
console.log("\nFull captured output written to examples/sample-output.json");
