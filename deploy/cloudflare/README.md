# Git-Fix Backend — Cloudflare Tunnel Deployment

Deploys the Flask backend on Cloudflare Tunnel (free tier), proxied to the
frontend on Vercel.

## Architecture

```
Vercel Frontend (code-rabbit-alternative.vercel.app)
        │
        │  /api/*  (vercel.json rewrite)
        ▼
Cloudflare Tunnel (trycloudflare.com)
        │
        │  http://localhost:5002
        ▼
Flask + Waitress (local, port 5002)
```

## One-Command Deploy

```bash
chmod +x deploy/cloudflare/start-backend.sh
export SECRET_KEY="your-32-char-secret"
export GITHUB_WEBHOOK_SECRET="your-32-char-secret"
export CORS_ORIGINS="https://code-rabbit-alternative.vercel.app"
./deploy/cloudflare/start-backend.sh
```

The script prints the public trycloudflare.com URL. Update `vercel.json`
with that URL in the `/api/:path*` rewrite destination.

## Files

| File | Purpose |
|------|---------|
| `deploy/cloudflare/start-backend.sh` | Starts Flask + Waitress + cloudflared tunnel |
| `deploy/cloudflare/config.yml` | cloudflared named tunnel config (for authenticated deploys) |
| `vercel.json` | Frontend rewrite rules — proxies `/api/*` to Cloudflare Tunnel |
| `backend/.env` | Production environment variables for the Flask backend |

## Requirements

- Python 3.10+ with: `flask`, `flask-cors`, `flask-limiter`, `flask-talisman`, `waitress`, `python-dotenv`
- `cloudflared` binary: https://github.com/cloudflare/cloudflared/releases
- No credit card required — Cloudflare Tunnel free tier

## Notes

- `trycloudflare.com` URLs are ephemeral (change on each restart). For a
  permanent URL, run `cloudflared tunnel login`, create a named tunnel, and
  route a custom domain via `cloudflared tunnel route dns`.
- The backend stores data in SQLite by default (`sqlite:///./gitfix.db`).
  PostgreSQL/Redis/Qdrant are not configured for the free-tier deployment.
