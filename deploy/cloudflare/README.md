# Axiom — Cloudflare Workers Backend (Phase 1)

*Principled AI Engineering. Verified Code, Self-Learning Memory.*

> Note: Existing live Worker/KV/domain slugs remain unchanged until the GitHub repo and Vercel project are renamed.

Serverless, always-on free-tier backend deployed on **Cloudflare Workers** + **Workers KV**, proxied by the Vercel frontend via `vercel.json`.

## Live URL

- **Backend API**: `https://code-rabbit-backend.mothers-kitchen.workers.dev`
- **Health Check**: `https://code-rabbit-backend.mothers-kitchen.workers.dev/api/v1/health`

## Architecture

```
Vercel Frontend (code-rabbit-alternative.vercel.app)
        │
        │  /api/*  (vercel.json rewrite)
        ▼
Cloudflare Worker (code-rabbit-backend.mothers-kitchen.workers.dev)
        │
        ▼
Workers KV (CODE_RABBIT_KV)
```

## Files

| File | Purpose |
|------|---------|
| `deploy/cloudflare/src/worker/index.js` | Zero-dependency ES module Worker (CORS, security headers, HMAC-SHA256 webhook verification, KV-backed API) |
| `deploy/cloudflare/wrangler.toml` | Worker configuration and `CODE_RABBIT_KV` binding |
| `vercel.json` | Proxies `/api/:path*` to the live Worker URL |

## Deploy / Update

```bash
cd deploy/cloudflare
wrangler deploy
```

## Secrets

Set `GITHUB_WEBHOOK_SECRET` in Cloudflare (required to enforce HMAC-SHA256 verification on `/api/v1/webhook` and `/api/v1/github/webhook`):

```bash
wrangler secret put GITHUB_WEBHOOK_SECRET
```
