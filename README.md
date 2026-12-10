# Pluck Agent Starter: MCP + x402 Ecommerce / TikTok Shop Template

A clean, runnable starter for building agents on [Pluck](https://plucklive.com): pay-per-call APIs for ecommerce and TikTok Shop work (URL-to-Markdown, Shopify extraction, SEO/GEO audits, TikTok hook scoring, and more), an official MCP server, and x402 / MPP micropayments. Developer hub: [plucklive.com/agents](https://plucklive.com/agents).

No API key, no wallet, and no payment are needed to run the demo. The paid path is shown up to the live 402 payment challenge, and the README explains how to settle it when you are ready.

## Quick start

```bash
node agent.mjs
```

Requires Node 18 or newer. There are no dependencies to install. The script runs four live steps against [plucklive.com](https://plucklive.com) and writes everything it captured to `examples/sample-output.json`:

1. **MCP initialize**: handshake with the official Pluck MCP server.
2. **MCP tools/list**: lists every tool the server exposes.
3. **MCP tools/call**: scores a sample TikTok hook with `score_tiktok_hook` (free).
4. **x402 challenge**: requests a paid endpoint without paying and decodes the `402 Payment Required` challenge, showing the exact amount, asset, network, and payee a paying client would settle.

Live output from the run captured for this repo (10 December 2026):

```
$ node agent.mjs
== Step 1: MCP initialize ==
{"name": "pluck-mcp", "version": "1.2.0"}
== Step 2: MCP tools/list ==
22 tools: extract_url_markdown, detect_store_tech_stack, classify_buyer_intent, audit_seo_geo_meta, verify_email, inspect_domain_intel, inspect_github_repo, extract_reddit_thread, extract_shopify_product, check_tiktok_compliance, score_tiktok_hook, generate_tiktok_script, generate_objection_replies, audit_product_url, ask_product_host, batch_verify_emails, batch_extract_urls, full_store_audit, tiktok_campaign_pack, enrich_company, batch_enrich_companies, list_live_drops
== Step 3: MCP tools/call score_tiktok_hook (free) ==
{"score":1.79,"verdict":"strong","probabilities":{"0":0.06705478604770161,"1":0.26828949770770916,"2":0.4724253462069171,"3":0.19223037003767218},"engine":"gemini-decision-1","latencyMs":208,"x402Endpoint":"https://plucklive.com/api/x402/score-hook","proPassUrl":"https://plucklive.com/api/billing/instant?plan=pass"}
== Step 4: x402 challenge on /api/x402/domain-intel (no payment sent) ==
HTTP 402 Payment Required
x402 challenge: pay 2000 of 0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913 on eip155:8453 to 0xF6e3166Bf52751813215A0e2BF2f96B6f7DdC228 (scheme exact)
```

The full captured JSON is in [examples/sample-output.json](examples/sample-output.json).

## Use Pluck from Claude Code or Cursor (MCP)

```bash
claude mcp add --transport http pluck https://plucklive.com/api/mcp
```

That one line registers the official MCP server (`com.plucklive/pluck`) over Streamable HTTP. The same endpoint works in any MCP client that supports remote HTTP servers; `agent.mjs` shows the raw JSON-RPC calls if you want to talk to it without a client library.

## The endpoints

Pluck exposes the same capabilities three ways:

- **MCP tools** at `https://plucklive.com/api/mcp` (one tool per API).
- **Free previews** under `https://plucklive.com/api/v1/*` (rate limited, good for evaluation).
- **Paid routes** under `https://plucklive.com/api/x402/*`, priced per call from $0.002 (URL-to-Markdown, email verify, domain intel) up to $0.05 (full product pack). Prices and the full list live on the [agents page](https://plucklive.com/agents).

## Paying for a call (x402 / MPP)

Paid routes answer `402 Payment Required` with a standards-based challenge:

- **Base (x402 v2):** pay USDC on Base (chain 8453) by signing an EIP-3009 authorization and retrying with the payment header. Client libraries: `@x402/fetch` (TypeScript) or `@agentcash/cli`.
- **Tempo (MPP):** the same challenge is also offered as an MPP payment in the `WWW-Authenticate` header, payable in OUSD or USDC.e on Tempo.
- **No crypto:** a one-time $5 Pro key unlocks all endpoints and the MCP server; send it as the `x-pluck-key` header.

This starter stops at the challenge on purpose: it never signs or sends a payment. Wire your own funded wallet into a paying client when you want the data behind the wall.

## Files

- `agent.mjs`: the runnable demo (four live steps, zero dependencies).
- `examples/sample-output.json`: real JSON captured from plucklive.com by running the script.
- `LICENSE`: MIT.

## Note

Built as an open-source example for a Pluck Taskmarket bounty.
