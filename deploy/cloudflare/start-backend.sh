#!/usr/bin/env bash
# =============================================================================
# Git-Fix Backend Startup Script for Cloudflare Tunnel
# Deploys Flask backend + Cloudflare Tunnel on free tier
# =============================================================================
set -euo pipefail

BACKEND_DIR="$(cd "$(dirname "$0")/../.." && pwd)/backend"
CLOUDFLARED="/tmp/cloudflared"
PORT="${PORT:-5002}"

# Required environment variables (set these before running):
#   SECRET_KEY           - Flask secret key (min 32 chars)
#   GITHUB_WEBHOOK_SECRET - GitHub webhook secret (min 32 chars)
#   CORS_ORIGINS         - Comma-separated allowed origins (e.g. https://code-rabbit-alternative.vercel.app)

echo "=== Git-Fix Backend + Cloudflare Tunnel ==="
echo "Backend directory: $BACKEND_DIR"
echo "Port: $PORT"
echo ""

# Validate required env
if [ -z "${SECRET_KEY:-}" ]; then
  echo "WARNING: SECRET_KEY not set. Generating random key (not persistent across restarts)."
  export SECRET_KEY=$(python -c "import secrets; print(secrets.token_hex(32))")
fi

if [ -z "${GITHUB_WEBHOOK_SECRET:-}" ]; then
  echo "WARNING: GITHUB_WEBHOOK_SECRET not set. Using random fallback."
  export GITHUB_WEBHOOK_SECRET=$(python -c "import secrets; print(secrets.token_hex(32))")
fi

export APP_ENV="${APP_ENV:-production}"
export FLASK_DEBUG="${FLASK_DEBUG:-false}"
export FLASK_ENV="${FLASK_ENV:-production}"
export FORCE_HTTPS="${FORCE_HTTPS:-false}"
export CORS_ORIGINS="${CORS_ORIGINS:-https://code-rabbit-alternative.vercel.app}"
export LOG_FORMAT="${LOG_FORMAT:-%(asctime)s %(levelname)s %(name)s [%(request_id)s] %(message)s}"

# Start Flask backend with Waitress (production WSGI server)
echo "Starting Flask backend on http://127.0.0.1:$PORT ..."
cd "$BACKEND_DIR"
nohup python -m waitress --host=127.0.0.1 --port="$PORT" app:app \
  > /tmp/gitfix-backend.log 2>&1 &
BACKEND_PID=$!
echo "Backend PID: $BACKEND_PID"

# Wait for backend to be ready
echo "Waiting for backend to be ready..."
for i in $(seq 1 30); do
  if curl -s "http://127.0.0.1:$PORT/api/v1/health" > /dev/null 2>&1; then
    echo "Backend is healthy!"
    break
  fi
  sleep 1
done

# Start Cloudflare Tunnel
if [ -x "$CLOUDFLARED" ]; then
  echo "Starting Cloudflare Tunnel..."
  nohup "$CLOUDFLARED" tunnel --url "http://localhost:$PORT" \
    > /tmp/cloudflared.log 2>&1 &
  TUNNEL_PID=$!
  echo "Cloudflare Tunnel PID: $TUNNEL_PID"
  sleep 8
  
  # Extract tunnel URL from log
  TUNNEL_URL=$(grep -o "https://[a-z-]*\.trycloudflare\.com" /tmp/cloudflared.log | tail -1)
  if [ -n "$TUNNEL_URL" ]; then
    echo ""
    echo "=========================================="
    echo "  BACKEND DEPLOYED ON CLOUDFLARE TUNNEL"
    echo "=========================================="
    echo "  Public URL: $TUNNEL_URL"
    echo "  Health:     $TUNNEL_URL/api/v1/health"
    echo "  Local:      http://127.0.0.1:$PORT"
    echo "=========================================="
    echo ""
    echo "Update vercel.json to point /api rewrites to: $TUNNEL_URL"
    echo ""
  else
    echo "WARNING: Could not extract tunnel URL. Check /tmp/cloudflared.log"
  fi
else
  echo "WARNING: cloudflared binary not found at $CLOUDFLARED"
  echo "Download it: https://github.com/cloudflare/cloudflared/releases"
fi

echo ""
echo "Backend running with PID $BACKEND_PID"
echo "Logs: /tmp/gitfix-backend.log"
echo "Tunnel logs: /tmp/cloudflared.log"
echo ""
echo "To stop: kill $BACKEND_PID [and tunnel PID]"
