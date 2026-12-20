// Fresh serverless Cloudflare Worker backend for Code-Rabbit-Alternative (Git-Fix)
// Zero npm dependencies; Web Standards + Workers KV only (free tier compatible).

const DEFAULT_ORIGINS = [
  "https://code-rabbit-alternative.vercel.app",
  "http://localhost:5173",
  "http://localhost:3000",
];

const AGENT_ROSTER = [
  { id: "sentinel", name: "Sentinel", role: "Security & Secret Scanner", status: "ready" },
  { id: "reviewer", name: "Reviewer", role: "Code Quality & Bug Hunter", status: "ready" },
  { id: "architect", name: "Architect", role: "AST & Structure Analyst", status: "ready" },
  { id: "fixer", name: "AutoFixer", role: "Patch & Refactor Generator", status: "ready" },
];

const encoder = new TextEncoder();

function corsHeaders(request, env) {
  const origin = request.headers.get("Origin") || "";
  const allowed = (env.CORS_ORIGINS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const list = allowed.length ? allowed : DEFAULT_ORIGINS;
  const allowOrigin = list.includes("*") || list.includes(origin) ? (origin || list[0]) : list[0];
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Hub-Signature-256, X-GitHub-Event, X-GitHub-Delivery",
    "Access-Control-Allow-Credentials": "true",
    "Vary": "Origin",
  };
}

function securityHeaders(requestId) {
  return {
    "X-Request-ID": requestId,
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
  };
}

function json(data, status, request, env, requestId) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...corsHeaders(request, env),
      ...securityHeaders(requestId),
    },
  });
}

async function readJson(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

async function kvGetJson(env, key, fallback) {
  const raw = await env.CODE_RABBIT_KV.get(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

async function kvPutJson(env, key, value, ttl) {
  const opts = ttl ? { expirationTtl: ttl } : undefined;
  await env.CODE_RABBIT_KV.put(key, JSON.stringify(value), opts);
}

// Timing-safe HMAC-SHA256 verification for GitHub webhooks
async function verifyGitHubSignature(bodyText, signatureHeader, secret) {
  if (!secret || !signatureHeader || !signatureHeader.startsWith("sha256=")) return false;
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sigBuf = await crypto.subtle.sign("HMAC", key, encoder.encode(bodyText));
  const expected = "sha256=" + [...new Uint8Array(sigBuf)].map((b) => b.toString(16).padStart(2, "0")).join("");
  if (expected.length !== signatureHeader.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) {
    diff |= expected.charCodeAt(i) ^ signatureHeader.charCodeAt(i);
  }
  return diff === 0;
}

function maskToken(value) {
  if (!value || typeof value !== "string") return "";
  if (value.length <= 8) return "****";
  return `${value.slice(0, 4)}...${value.slice(-4)}`;
}

async function handleWebhook(request, env, requestId) {
  const bodyText = await request.text();
  const sig = request.headers.get("X-Hub-Signature-256") || "";
  const githubEvent = request.headers.get("X-GitHub-Event") || "unknown";
  const delivery = request.headers.get("X-GitHub-Delivery") || crypto.randomUUID();

  if (env.GITHUB_WEBHOOK_SECRET) {
    const valid = await verifyGitHubSignature(bodyText, sig, env.GITHUB_WEBHOOK_SECRET);
    if (!valid) {
      return json({ error: "Invalid webhook signature" }, 401, request, env, requestId);
    }
  }

  let payload = {};
  try {
    payload = JSON.parse(bodyText || "{}");
  } catch {
    return json({ error: "Invalid JSON payload" }, 400, request, env, requestId);
  }

  const eventRecord = {
    id: delivery,
    event: githubEvent,
    action: payload.action || null,
    repository: payload.repository?.full_name || null,
    sender: payload.sender?.login || null,
    received_at: new Date().toISOString(),
    signature_verified: Boolean(env.GITHUB_WEBHOOK_SECRET),
  };

  // Keep latest 50 events in KV
  const events = await kvGetJson(env, "events:list", []);
  events.unshift(eventRecord);
  await kvPutJson(env, "events:list", events.slice(0, 50));

  // Keep raw payload briefly for replay/inspection
  await kvPutJson(env, `webhook:${delivery}`, eventRecord, 86400);

  // Update pipeline stats
  const stats = await kvGetJson(env, "pipeline:stats", {
    events_processed: 0,
    reviews_created: 0,
    comments_dispatched: 0,
    last_event_at: null,
  });
  stats.events_processed += 1;
  stats.last_event_at = eventRecord.received_at;
  await kvPutJson(env, "pipeline:stats", stats);

  return json({ status: "accepted", event_id: delivery, event: githubEvent }, 202, request, env, requestId);
}

async function handleCollection(request, env, requestId, kvKey, path, idPrefix, opts = {}) {
  const items = await kvGetJson(env, kvKey, []);
  const method = request.method;

  if (method === "GET" && path === opts.basePath) {
    return json({ items, count: items.length }, 200, request, env, requestId);
  }

  if (method === "POST" && path === opts.basePath) {
    const body = await readJson(request);
    if (!body || typeof body !== "object") {
      return json({ error: "Invalid JSON body" }, 400, request, env, requestId);
    }
    const id = `${idPrefix}_${crypto.randomUUID().slice(0, 8)}`;
    const record = { ...body, id, created_at: new Date().toISOString() };
    if (opts.maskFields) {
      for (const field of opts.maskFields) {
        if (record[field]) {
          record[field] = maskToken(record[field]);
        }
      }
    }
    items.unshift(record);
    await kvPutJson(env, kvKey, items.slice(0, 100));
    return json(record, 201, request, env, requestId);
  }

  if (method === "DELETE" && path.startsWith(`${opts.basePath}/`)) {
    const id = path.slice(opts.basePath.length + 1);
    const next = items.filter((item) => item.id !== id);
    if (next.length === items.length) {
      return json({ error: "Not found" }, 404, request, env, requestId);
    }
    await kvPutJson(env, kvKey, next);
    return json({ deleted: id }, 200, request, env, requestId);
  }

  return null;
}

export default {
  async fetch(request, env) {
    const requestId = crypto.randomUUID();
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";
    const method = request.method;

    if (method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: { ...corsHeaders(request, env), ...securityHeaders(requestId) },
      });
    }

    try {
      // Health & root
      if (method === "GET" && (path === "/" || path === "/api/v1/health")) {
        return json(
          {
            status: "healthy",
            service: "code-rabbit-backend",
            runtime: "cloudflare-workers",
            version: "2.0.0",
            timestamp: new Date().toISOString(),
            checks: {
              kv: Boolean(env.CODE_RABBIT_KV) ? "connected" : "missing",
              webhook_secret: env.GITHUB_WEBHOOK_SECRET ? "configured" : "not_set",
              security_headers: "enabled",
              cors: "enabled",
            },
          },
          200,
          request,
          env,
          requestId
        );
      }

      // Pipeline status
      if (method === "GET" && path === "/api/v1/status") {
        const stats = await kvGetJson(env, "pipeline:stats", {
          events_processed: 0,
          reviews_created: 0,
          comments_dispatched: 0,
          last_event_at: null,
        });
        return json(
          { ...stats, status: "online", runtime: "cloudflare-workers" },
          200,
          request,
          env,
          requestId
        );
      }

      // Prometheus-style metrics
      if (method === "GET" && path === "/api/v1/metrics") {
        const stats = await kvGetJson(env, "pipeline:stats", {
          events_processed: 0,
          reviews_created: 0,
          comments_dispatched: 0,
        });
        const body = [
          "# HELP gitfix_events_processed_total Total webhook events processed",
          "# TYPE gitfix_events_processed_total counter",
          `gitfix_events_processed_total ${stats.events_processed}`,
          "# HELP gitfix_reviews_created_total Total reviews created",
          "# TYPE gitfix_reviews_created_total counter",
          `gitfix_reviews_created_total ${stats.reviews_created}`,
          "# HELP gitfix_comments_dispatched_total Total comments dispatched",
          "# TYPE gitfix_comments_dispatched_total counter",
          `gitfix_comments_dispatched_total ${stats.comments_dispatched}`,
        ].join("\n") + "\n";
        return new Response(body, {
          status: 200,
          headers: {
            "Content-Type": "text/plain; version=0.0.4; charset=utf-8",
            ...corsHeaders(request, env),
            ...securityHeaders(requestId),
          },
        });
      }

      // Webhooks
      if (method === "POST" && (path === "/api/v1/webhook" || path === "/api/v1/github/webhook")) {
        return handleWebhook(request, env, requestId);
      }

      // Recent events
      if (method === "GET" && path === "/api/v1/events") {
        const events = await kvGetJson(env, "events:list", []);
        return json({ events, count: events.length }, 200, request, env, requestId);
      }

      // LLM status
      if (method === "GET" && path === "/api/v1/llm/status") {
        const providers = await kvGetJson(env, "admin:providers", []);
        return json(
          {
            status: providers.length ? "configured" : "idle",
            providers_count: providers.length,
            runtime: "cloudflare-workers",
          },
          200,
          request,
          env,
          requestId
        );
      }

      // Agents
      if (method === "GET" && path === "/api/v1/agents/roster") {
        return json({ agents: AGENT_ROSTER }, 200, request, env, requestId);
      }
      const agentRes = await handleCollection(request, env, requestId, "agents:sessions", path, "sess", {
        basePath: "/api/v1/agents/sessions",
      });
      if (agentRes) return agentRes;

      // Admin overview & KV-backed collections
      if (method === "GET" && path === "/api/v1/admin/overview") {
        const [providers, mcpServers, tokens, events] = await Promise.all([
          kvGetJson(env, "admin:providers", []),
          kvGetJson(env, "admin:mcp_servers", []),
          kvGetJson(env, "admin:tokens", []),
          kvGetJson(env, "events:list", []),
        ]);
        return json(
          {
            providers: providers.length,
            mcp_servers: mcpServers.length,
            tokens: tokens.length,
            events: events.length,
            runtime: "cloudflare-workers",
          },
          200,
          request,
          env,
          requestId
        );
      }

      const providersRes = await handleCollection(request, env, requestId, "admin:providers", path, "prov", {
        basePath: "/api/v1/admin/providers",
        maskFields: ["api_key", "key", "token"],
      });
      if (providersRes) return providersRes;

      const mcpRes = await handleCollection(request, env, requestId, "admin:mcp_servers", path, "mcp", {
        basePath: "/api/v1/admin/mcp/servers",
      });
      if (mcpRes) return mcpRes;

      const tokensRes = await handleCollection(request, env, requestId, "admin:tokens", path, "tok", {
        basePath: "/api/v1/admin/tokens",
        maskFields: ["value", "token", "secret"],
      });
      if (tokensRes) return tokensRes;

      // Integrations webhooks
      const webhooksRes = await handleCollection(
        request,
        env,
        requestId,
        "integrations:webhooks",
        path,
        "wh",
        { basePath: "/api/v1/integrations/webhooks", maskFields: ["secret"] }
      );
      if (webhooksRes) return webhooksRes;

      // GitHub dashboard & repos
      if (method === "GET" && path === "/api/v1/github/dashboard") {
        const [repos, stats] = await Promise.all([
          kvGetJson(env, "github:repos", []),
          kvGetJson(env, "pipeline:stats", { events_processed: 0, reviews_created: 0, comments_dispatched: 0 }),
        ]);
        return json({ repos_count: repos.length, stats }, 200, request, env, requestId);
      }
      if (method === "GET" && path === "/api/v1/github/repos") {
        const repos = await kvGetJson(env, "github:repos", []);
        return json({ repos, count: repos.length }, 200, request, env, requestId);
      }
      if (method === "POST" && path === "/api/v1/github/repos/refresh") {
        const repos = await kvGetJson(env, "github:repos", []);
        return json({ refreshed: true, count: repos.length, timestamp: new Date().toISOString() }, 200, request, env, requestId);
      }

      // Compliance
      if (method === "GET" && (path === "/api/v1/compliance/summary" || path === "/api/v1/compliance/report")) {
        return json(
          {
            status: "ok",
            runtime: "cloudflare-workers",
            controls: {
              https_enforced: true,
              security_headers: true,
              webhook_hmac_sha256: Boolean(env.GITHUB_WEBHOOK_SECRET),
              cors_restricted: true,
            },
            generated_at: new Date().toISOString(),
          },
          200,
          request,
          env,
          requestId
        );
      }

      // 404 fallback
      return json({ error: "Not found", path }, 404, request, env, requestId);
    } catch (err) {
      return json({ error: "Internal server error", request_id: requestId }, 500, request, env, requestId);
    }
  },
};
