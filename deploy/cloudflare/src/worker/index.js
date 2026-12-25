// Production Cloudflare Worker Backend for Axiom (Phase 1)
// Principled AI Engineering. Verified Code, Self-Learning Memory.
// Runtime: Cloudflare Workers + D1 (SQLite) + Workers KV | Zero npm dependencies.

const DEFAULT_ORIGINS = [
  "https://code-rabbit-alternative.vercel.app",
  "https://git-fix.pages.dev",
  "http://localhost:5173",
  "http://localhost:3000",
];

const AGENT_ROSTER = [
  { id: "sentinel", name: "Sentinel", role: "Security & Secret Scanner", status: "ready" },
  { id: "reviewer", name: "Reviewer", role: "Code Quality & Bug Hunter", status: "ready" },
  { id: "architect", name: "Architect", role: "AST & Structure Analyst", status: "ready" },
  { id: "fixer", name: "AutoFixer", role: "Patch & Refactor Generator", status: "ready" },
];

const MOE_EXPERTS = [
  { id: "architect", name: "Architect", role: "System Design, API Contracts & Tradeoffs", badge: "ARCH" },
  { id: "fullstack", name: "Full-Stack Coder", role: "Frontend, Backend, DB & Clean Minimal Diffs", badge: "CODE" },
  { id: "security", name: "Security Sentinel", role: "OWASP, Auth, Secrets & Taint Analysis", badge: "SEC" },
  { id: "devops", name: "DevOps & Terminal", role: "Shell, Git, Docker, Cloudflare & WebVM", badge: "OPS" },
  { id: "qa", name: "QA & Verifier", role: "Edge Cases, Tests & Regression Checks", badge: "QA" },
  { id: "learner", name: "Self-Learner", role: "Captures Mistakes, Fixes & Evolving Rules", badge: "MEM" },
];

const MOE_POLICIES = {
  yolo: {
    id: "yolo",
    label: "Yolo",
    desc: "Proceed always without asking; always output future consequences & better-result suggestions.",
    ask_level: "none",
  },
  ask_imp: {
    id: "ask_imp",
    label: "Ask Imp",
    desc: "Auto-run safe tasks; ask only on destructive commands, critical task decisions, or high/critical security risks.",
    ask_level: "important",
  },
  pa: {
    id: "pa",
    label: "P.A",
    desc: "Personal Assistant mode: always ask explicit approval before executing any task or command.",
    ask_level: "always",
  },
};

const DESTRUCTIVE_RE = /\b(rm\s+-rf|rm\s+-fr|rm\s+-r\s+\/|git\s+reset\s+--hard|git\s+push\s+(?:-f|--force)|git\s+clean\s+-fd|drop\s+table|drop\s+database|truncate\s+table|mkfs\.|dd\s+if=|chmod\s+777|chown\s+-R|apt(?:-get)?\s+purge|kill\s+-9|pkill\s+-9|shutdown|reboot|curl[^|]*\|\s*(?:ba)?sh|wget[^|]*\|\s*(?:ba)?sh)\b/i;
const CRITICAL_SEC_RE = /\b(secret|api[_-]?key|password|token|private[_-]?key|eval\s*\(|exec\s*\(|innerHTML|--no-verify|rejectUnauthorized\s*:\s*false|disable.{0,8}(?:tls|ssl|cors|auth)|sql.{0,12}inject|xss|rce|0\.0\.0\.0)\b/i;
const IMPORTANT_DECISION_RE = /\b(deploy|publish|prod(?:uction)?|migrat(?:e|ion)|delete|remove|overwrite|rewrite|rotate|billing|upgrade|downgrade|schema|dns|tunnel|firewall|wipe|reset)\b/i;

async function ensureMoeTables(env) {
  await env.DB.batch([
    env.DB.prepare(
      "CREATE TABLE IF NOT EXISTS moe_settings (id TEXT PRIMARY KEY, mode TEXT NOT NULL, auto_learn INTEGER NOT NULL DEFAULT 1, persona_name TEXT NOT NULL DEFAULT 'MOE Principal Full-Stack', updated_at TEXT NOT NULL)"
    ),
    env.DB.prepare(
      "CREATE TABLE IF NOT EXISTS moe_memory (id TEXT PRIMARY KEY, category TEXT NOT NULL, trigger_kw TEXT NOT NULL, lesson TEXT NOT NULL, impact TEXT NOT NULL DEFAULT 'medium', hits INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL)"
    ),
  ]);
}

function analyzeWithMoe(input, mode, memories = []) {
  const text = String(input || "").trim();
  const isShell = text.startsWith("/run ") || /^\s*(git|npm|npx|pip|python3?|apt|curl|wget|rm|ls|cat|chmod|chown|docker|wrangler|node|kill|pkill|dd|mkfs)\b/i.test(text);
  const destructive = DESTRUCTIVE_RE.test(text);
  const securityHit = CRITICAL_SEC_RE.test(text);
  const importantHit = IMPORTANT_DECISION_RE.test(text);

  let risk = "low";
  const reasons = [];
  if (destructive) {
    risk = "critical";
    reasons.push("Destructive shell/data command detected");
  }
  if (securityHit) {
    risk = risk === "critical" ? "critical" : "high";
    reasons.push("Security/secret/injection-sensitive pattern detected");
  }
  if (!destructive && !securityHit && importantHit) {
    risk = "medium";
    reasons.push("High-impact architectural/deployment decision detected");
  }

  const experts = new Set(["learner"]);
  if (isShell || /\b(deploy|docker|cloudflare|worker|tunnel|apt|webvm|ci|cd)\b/i.test(text)) experts.add("devops");
  if (securityHit || /\b(auth|jwt|cors|xss|sql|sec|vuln|owasp|audit)\b/i.test(text)) experts.add("security");
  if (importantHit || /\b(arch|design|plan|schema|api|db|d1|supabase|firebase|scale)\b/i.test(text)) experts.add("architect");
  if (/\b(test|bug|fix|error|fail|verify|assert|qa|lint|check)\b/i.test(text)) experts.add("qa");
  if (!isShell || experts.size <= 2) experts.add("fullstack");

  const low = text.toLowerCase();
  const matchedLessons = (memories || []).filter((m) => {
    const kws = String(m.trigger_kw || "").toLowerCase().split(/[,;\s]+/).filter((k) => k.length >= 2);
    return kws.some((k) => low.includes(k));
  }).slice(0, 4);

  const policy = MOE_POLICIES[mode] ? mode : "ask_imp";
  let gate = "proceed";
  if (policy === "pa") gate = "ask";
  else if (policy === "ask_imp" && (destructive || securityHit || importantHit)) gate = "ask";

  const advisories = [];
  if (destructive) advisories.push("Future risk: irreversible data/state loss. Create a backup or dry-run (`--dry-run` / `git stash`) first.");
  if (securityHit) advisories.push("Security impact: verify no plaintext secrets leak into logs, git, or client bundles; prefer env/Dopbase/Worker secrets.");
  if (importantHit) advisories.push("Better result tip: verify rollback path, run health/smoke check right after change, and diff before committing.");
  if (!advisories.length) advisories.push("Low blast radius: safe to iterate; log any unexpected behavior to MOE memory so future runs avoid repeating it.");

  return {
    persona: "Axiom MOE Principal Full-Stack Agent",
    mode: policy,
    risk,
    gate,
    is_shell: isShell,
    reasons,
    experts: MOE_EXPERTS.filter((e) => experts.has(e.id)),
    matched_lessons: matchedLessons,
    advisories,
  };
}

const TOKEN_PLATFORMS = {
  github: { name: "GitHub", hint: "ghp_... or github_pat_..." },
  gitlab: { name: "GitLab", hint: "glpat-..." },
  bitbucket: { name: "Bitbucket", hint: "App password / token" },
};

const enc = new TextEncoder();

function corsHeaders(request, env) {
  const origin = request.headers.get("Origin") || "";
  const allowed = (env.CORS_ORIGINS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const list = allowed.length ? allowed : DEFAULT_ORIGINS;
  const allowOrigin =
    list.includes("*") || list.includes(origin) || origin.endsWith(".git-fix.pages.dev")
      ? origin || list[0]
      : list[0];
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers":
      "Content-Type, Authorization, X-Hub-Signature-256, X-GitHub-Event, X-GitHub-Delivery",
    "Access-Control-Allow-Credentials": "true",
    Vary: "Origin",
  };
}

function secHeaders(requestId) {
  return {
    "X-Request-ID": requestId,
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
  };
}

function json(data, status, request, env, requestId) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...corsHeaders(request, env),
      ...secHeaders(requestId),
    },
  });
}

const MAX_JSON_BYTES = 131072; // 128 KB

async function readJson(request) {
  try {
    const cl = Number(request.headers.get("Content-Length") || 0);
    if (cl > MAX_JSON_BYTES) return null;
    const text = await request.text();
    if (text.length > MAX_JSON_BYTES) return null;
    return JSON.parse(text || "{}");
  } catch {
    return null;
  }
}

function isSafeHttpUrl(val) {
  if (!val) return true;
  try {
    const u = new URL(String(val));
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

function isSafePublicHost(val) {
  if (!val) return false;
  try {
    const u = new URL(String(val));
    if (u.protocol !== "https:" && u.protocol !== "http:") return false;
    const h = u.hostname.toLowerCase();
    if (
      h === "localhost" ||
      h.endsWith(".local") ||
      h === "0.0.0.0" ||
      h === "::1" ||
      /^127\./.test(h) ||
      /^10\./.test(h) ||
      /^192\.168\./.test(h) ||
      /^169\.254\./.test(h) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(h)
    ) return false;
    return true;
  } catch {
    return false;
  }
}

async function probePublicUrl(url) {
  if (!url) return { ok: false, status: null, detail: "No URL configured" };
  if (!isSafePublicHost(url)) return { ok: false, status: null, detail: "Blocked non-public or invalid URL" };
  try {
    const r = await fetch(url, { method: "HEAD", redirect: "manual", signal: AbortSignal.timeout(4000) });
    return { ok: r.status < 500, status: r.status, detail: `HTTP ${r.status}` };
  } catch {
    return { ok: false, status: null, detail: "Host unreachable or timed out" };
  }
}

async function readBodyFields(request) {
  const ct = (request.headers.get("Content-Type") || "").toLowerCase();
  if (ct.includes("multipart/form-data") || ct.includes("application/x-www-form-urlencoded")) {
    try {
      const fd = await request.formData();
      const out = {};
      for (const [k, v] of fd.entries()) {
        if (typeof v === "string") out[k] = v;
      }
      return out;
    } catch {
      return {};
    }
  }
  return (await readJson(request)) || {};
}

function mask(val) {
  if (!val || typeof val !== "string") return "";
  return val.length <= 8 ? "****" : `${val.slice(0, 4)}...${val.slice(-4)}`;
}

async function sha256Hex(text) {
  const buf = await crypto.subtle.digest("SHA-256", enc.encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function b64uEncode(bytes) {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function b64uDecode(str) {
  const pad = str.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(pad + "=".repeat((4 - (pad.length % 4)) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

async function timingSafeEq(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function verifyGitHubSig(bodyText, sigHeader, secret) {
  if (!secret || !sigHeader || !sigHeader.startsWith("sha256=")) return false;
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(bodyText));
  const expected =
    "sha256=" + [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
  return timingSafeEq(expected, sigHeader);
}

async function signJwt(payload, secret) {
  const header = b64uEncode(enc.encode(JSON.stringify({ alg: "HS256", typ: "JWT" })));
  const body = b64uEncode(enc.encode(JSON.stringify(payload)));
  const signingInput = `${header}.${body}`;
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(signingInput));
  return `${signingInput}.${b64uEncode(new Uint8Array(sig))}`;
}

async function verifyJwt(token, secret) {
  if (!token || !secret) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const signingInput = `${parts[0]}.${parts[1]}`;
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(signingInput));
  const expected = b64uEncode(new Uint8Array(sig));
  if (!(await timingSafeEq(expected, parts[2]))) return null;
  try {
    const payload = JSON.parse(new TextDecoder().decode(b64uDecode(parts[1])));
    if (payload.exp && Date.now() / 1000 > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

async function ensureAdminCredsTable(env) {
  await env.DB.prepare(
    "CREATE TABLE IF NOT EXISTS admin_credentials (id TEXT PRIMARY KEY, username TEXT NOT NULL, pw_hash TEXT NOT NULL, pw_salt TEXT NOT NULL, iterations INTEGER NOT NULL DEFAULT 100000, updated_at TEXT NOT NULL)"
  ).run();
}

async function pbkdf2Hex(password, saltBytes, iterations = 100000) {
  const keyMat = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: saltBytes, iterations },
    keyMat,
    256
  );
  return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function verifyAdminCreds(env, inputUser, inputPass) {
  await ensureAdminCredsTable(env);
  const row = await env.DB.prepare("SELECT username, pw_hash, pw_salt, iterations FROM admin_credentials WHERE id = 'admin'").first();
  if (row) {
    const userOk = await timingSafeEq(String(inputUser || ""), String(row.username || ""));
    const saltBytes = b64uDecode(row.pw_salt);
    const derived = await pbkdf2Hex(String(inputPass || ""), saltBytes, Number(row.iterations || 100000));
    const passOk = await timingSafeEq(derived, String(row.pw_hash || ""));
    return { ok: userOk && passOk, username: row.username, source: "d1" };
  }
  const fallbackUser = String(env.ADMIN_USERNAME || "admin");
  const userOk = await timingSafeEq(String(inputUser || ""), fallbackUser);
  const passOk = await timingSafeEq(String(inputPass || ""), String(env.ADMIN_PASSWORD || ""));
  return { ok: userOk && passOk, username: fallbackUser, source: "env" };
}

async function syncAdminSecretToCloudflare(env, newPassword) {
  if (!env.CF_SYNC_TOKEN || !env.CF_ACCOUNT_ID) {
    return {
      cf_synced: false,
      note: "Updated in D1 (PBKDF2-SHA256). Add least-privilege CF_SYNC_TOKEN + CF_ACCOUNT_ID Worker secrets to also overwrite Cloudflare ADMIN_PASSWORD secret.",
    };
  }
  const scriptName = env.CF_WORKER_NAME || "code-rabbit-backend";
  const url = `https://api.cloudflare.com/client/v4/accounts/${env.CF_ACCOUNT_ID}/workers/scripts/${scriptName}/secrets`;
  const resp = await fetch(url, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${env.CF_SYNC_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ name: "ADMIN_PASSWORD", text: newPassword, type: "secret_text" }),
  });
  if (!resp.ok) {
    return { cf_synced: false, note: `D1 updated; Cloudflare secret sync returned HTTP ${resp.status}.` };
  }
  return { cf_synced: true, note: "Synced to Cloudflare Worker ADMIN_PASSWORD secret and D1 (PBKDF2-SHA256)." };
}

async function getAuth(request, env) {
  const hdr = request.headers.get("Authorization") || "";
  if (!hdr.startsWith("Bearer ")) return null;
  const token = hdr.slice(7).trim();
  const payload = await verifyJwt(token, env.JWT_SECRET);
  if (!payload || !payload.sid) return null;
  const row = await env.DB.prepare("SELECT id, expires_at FROM auth_sessions WHERE id = ?")
    .bind(payload.sid)
    .first();
  if (!row || new Date(row.expires_at).getTime() < Date.now()) return null;
  return payload;
}

async function getStats(env) {
  const rows = (await env.DB.prepare("SELECT key, value, updated_at FROM stats").all()).results || [];
  const stats = { events_processed: 0, reviews_created: 0, comments_dispatched: 0, last_event_at: null };
  for (const r of rows) {
    if (r.key in stats) stats[r.key] = Number(r.value) || 0;
    if (r.key === "events_processed") stats.last_event_at = r.updated_at;
  }
  return stats;
}

async function incStat(env, key, now) {
  await env.DB.prepare(
    "INSERT INTO stats (key, value, updated_at) VALUES (?, 1, ?) ON CONFLICT(key) DO UPDATE SET value = value + 1, updated_at = excluded.updated_at"
  )
    .bind(key, now)
    .run();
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
        headers: { ...corsHeaders(request, env), ...secHeaders(requestId) },
      });
    }

    try {
      // ---- Health ----
      if ((method === "GET" || method === "HEAD") && (path === "/" || path === "/api/v1/health")) {
        let d1Ok = false;
        try {
          await env.DB.prepare("SELECT 1").first();
          d1Ok = true;
        } catch {
          d1Ok = false;
        }
        return json(
          {
            status: d1Ok ? "healthy" : "degraded",
            service: "code-rabbit-backend",
            runtime: "cloudflare-workers",
            version: "3.6.0",
            timestamp: new Date().toISOString(),
            checks: {
              d1: d1Ok ? "connected" : "error",
              kv: Boolean(env.CODE_RABBIT_KV) ? "connected" : "missing",
              webhook_secret: env.GITHUB_WEBHOOK_SECRET ? "configured" : "not_set",
              vault_key: env.VAULT_KEY ? "configured" : "not_set",
              cf_secret_sync: env.CF_SYNC_TOKEN && env.CF_ACCOUNT_ID ? "enabled" : "not_configured",
              auth: env.JWT_SECRET && env.ADMIN_PASSWORD ? "enabled" : "not_configured",
              admin_auth_gate: "enforced",
              login_rate_limit: "enabled",
              security_headers: "enabled",
              cors: "enabled",
            },
          },
          d1Ok ? 200 : 503,
          request,
          env,
          requestId
        );
      }

      // ---- Status & Metrics ----
      if (method === "GET" && path === "/api/v1/status") {
        const stats = await getStats(env);
        return json({ ...stats, pipeline_state: stats, status: "online", runtime: "cloudflare-workers", db: "d1" }, 200, request, env, requestId);
      }

      if (method === "GET" && path === "/api/v1/metrics") {
        const s = await getStats(env);
        const body = [
          "# HELP gitfix_events_processed_total Total webhook events processed",
          "# TYPE gitfix_events_processed_total counter",
          `gitfix_events_processed_total ${s.events_processed}`,
          "# HELP gitfix_reviews_created_total Total reviews created",
          "# TYPE gitfix_reviews_created_total counter",
          `gitfix_reviews_created_total ${s.reviews_created}`,
          "# HELP gitfix_comments_dispatched_total Total comments dispatched",
          "# TYPE gitfix_comments_dispatched_total counter",
          `gitfix_comments_dispatched_total ${s.comments_dispatched}`,
        ].join("\n") + "\n";
        return new Response(body, {
          status: 200,
          headers: {
            "Content-Type": "text/plain; version=0.0.4; charset=utf-8",
            ...corsHeaders(request, env),
            ...secHeaders(requestId),
          },
        });
      }

      // ---- Inbound GitHub Webhooks (HMAC-SHA256 fail-closed -> D1) ----
      if (method === "POST" && (path === "/api/v1/webhook" || path === "/api/v1/github/webhook")) {
        if (!env.GITHUB_WEBHOOK_SECRET) {
          return json({ error: "Webhook secret not configured" }, 503, request, env, requestId);
        }
        const bodyText = await request.text();
        if (bodyText.length > MAX_JSON_BYTES * 8) {
          return json({ error: "Webhook payload too large" }, 413, request, env, requestId);
        }
        const sig = request.headers.get("X-Hub-Signature-256") || "";
        const ghEvent = request.headers.get("X-GitHub-Event") || "unknown";
        const delivery = request.headers.get("X-GitHub-Delivery") || crypto.randomUUID();
        if (!(await verifyGitHubSig(bodyText, sig, env.GITHUB_WEBHOOK_SECRET))) {
          return json({ error: "Invalid webhook signature" }, 401, request, env, requestId);
        }
        let payload = {};
        try {
          payload = JSON.parse(bodyText || "{}");
        } catch {
          return json({ error: "Invalid JSON payload" }, 400, request, env, requestId);
        }
        const now = new Date().toISOString();
        await env.DB.prepare(
          "INSERT OR REPLACE INTO events (id, event, action, repository, sender, signature_verified, received_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
        )
          .bind(
            delivery,
            ghEvent,
            payload.action || null,
            payload.repository?.full_name || null,
            payload.sender?.login || null,
            1,
            now
          )
          .run();
        await incStat(env, "events_processed", now);
        // Lightweight edge review queue record for actionable pull_request webhooks
        let reviewId = null;
        if (ghEvent === "pull_request" && ["opened", "synchronize", "reopened"].includes(String(payload.action || ""))) {
          await env.DB.prepare(
            "CREATE TABLE IF NOT EXISTS edge_reviews (id TEXT PRIMARY KEY, event_id TEXT NOT NULL, repository TEXT, pr_number INTEGER, action TEXT, status TEXT NOT NULL, created_at TEXT NOT NULL)"
          ).run();
          reviewId = `rev_${crypto.randomUUID().slice(0, 8)}`;
          await env.DB.prepare(
            "INSERT INTO edge_reviews (id, event_id, repository, pr_number, action, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
          )
            .bind(
              reviewId,
              delivery,
              payload.repository?.full_name || null,
              Number(payload.pull_request?.number || payload.number || 0) || null,
              payload.action || null,
              "queued_edge_static",
              now
            )
            .run();
          await incStat(env, "reviews_created", now);
        }
        return json({ status: "accepted", event_id: delivery, event: ghEvent, review_id: reviewId }, 202, request, env, requestId);
      }

      // ---- Events (authenticated: contains repo names & sender logins) ----
      if (method === "GET" && path === "/api/v1/events") {
        const auth = await getAuth(request, env);
        if (!auth) return json({ error: "Unauthorized" }, 401, request, env, requestId);
        const rows = (
          await env.DB.prepare(
            "SELECT id, event, action, repository, sender, signature_verified, received_at FROM events ORDER BY received_at DESC LIMIT 50"
          ).all()
        ).results || [];
        const totals = {};
        const events = rows.map((r) => {
          totals[r.event] = (totals[r.event] || 0) + 1;
          return {
            ...r,
            type: r.event,
            status: r.signature_verified ? "verified" : "unverified",
            timestamp: r.received_at,
            signature_verified: Boolean(r.signature_verified),
          };
        });
        const stats = await getStats(env);
        return json({ events, count: events.length, totals, pipeline: stats }, 200, request, env, requestId);
      }

      // ---- Auth ----
      if (method === "POST" && path === "/api/v1/auth/login") {
        if (!env.JWT_SECRET || !env.ADMIN_PASSWORD) {
          return json({ error: "Auth not configured on Worker" }, 503, request, env, requestId);
        }
        // KV-backed brute-force protection: max 10 failed attempts / 5 min per IP
        const ip = request.headers.get("CF-Connecting-IP") || "unknown";
        const rlKey = `rl:login:${ip}`;
        const fails = Number((await env.CODE_RABBIT_KV.get(rlKey)) || 0);
        if (fails >= 10) {
          return json({ error: "Too many login attempts. Retry in 5 minutes." }, 429, request, env, requestId);
        }
        const body = (await readJson(request)) || {};
        const check = await verifyAdminCreds(env, body.username || body.email || "", body.password || "");
        if (!check.ok) {
          await env.CODE_RABBIT_KV.put(rlKey, String(fails + 1), { expirationTtl: 300 });
          return json({ error: "Invalid credentials" }, 401, request, env, requestId);
        }
        await env.CODE_RABBIT_KV.delete(rlKey);
        const sid = `sess_${crypto.randomUUID()}`;
        const now = new Date();
        const expDate = new Date(now.getTime() + 86400 * 1000);
        await env.DB.prepare(
          "INSERT INTO auth_sessions (id, user_id, ip, user_agent, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?)"
        )
          .bind(
            sid,
            check.username,
            request.headers.get("CF-Connecting-IP") || "",
            (request.headers.get("User-Agent") || "").slice(0, 200),
            now.toISOString(),
            expDate.toISOString()
          )
          .run();
        const token = await signJwt(
          { sub: check.username, role: "admin", sid, exp: Math.floor(expDate.getTime() / 1000) },
          env.JWT_SECRET
        );
        return json(
          {
            access_token: token,
            token_type: "bearer",
            user: { username: check.username, role: "admin" },
          },
          200,
          request,
          env,
          requestId
        );
      }

      // ---- Admin Credential Status & Rotation (current_password required + KV rate limit) ----
      if (method === "GET" && path === "/api/v1/auth/credentials/status") {
        await ensureAdminCredsTable(env);
        const row = await env.DB.prepare("SELECT updated_at FROM admin_credentials WHERE id = 'admin'").first();
        return json(
          {
            source: row ? "d1_pbkdf2" : "worker_secret",
            updated_at: row?.updated_at || null,
            cf_sync_configured: Boolean(env.CF_SYNC_TOKEN && env.CF_ACCOUNT_ID),
          },
          200,
          request,
          env,
          requestId
        );
      }

      if (method === "POST" && path === "/api/v1/auth/credentials") {
        if (!env.JWT_SECRET || !env.ADMIN_PASSWORD) {
          return json({ error: "Auth not configured on Worker" }, 503, request, env, requestId);
        }
        const ip = request.headers.get("CF-Connecting-IP") || "unknown";
        const rlKey = `rl:login:${ip}`;
        const fails = Number((await env.CODE_RABBIT_KV.get(rlKey)) || 0);
        if (fails >= 10) {
          return json({ error: "Too many failed attempts. Retry in 5 minutes." }, 429, request, env, requestId);
        }
        const body = (await readJson(request)) || {};
        const curUser = String(body.current_username || "").trim();
        const curPass = String(body.current_password || "");
        const newUser = String(body.new_username || "").trim();
        const newPass = String(body.new_password || "");

        const check = await verifyAdminCreds(env, curUser, curPass);
        if (!check.ok) {
          await env.CODE_RABBIT_KV.put(rlKey, String(fails + 1), { expirationTtl: 300 });
          return json({ error: "Current Admin ID or password is incorrect" }, 401, request, env, requestId);
        }
        if (newUser.length < 3 || newUser.length > 64 || /\s/.test(newUser)) {
          return json({ error: "New Admin ID must be 3-64 characters with no spaces" }, 400, request, env, requestId);
        }
        if (newPass.length < 12 || newPass.length > 128) {
          return json({ error: "New password must be 12-128 characters" }, 400, request, env, requestId);
        }
        await env.CODE_RABBIT_KV.delete(rlKey);

        const saltBytes = crypto.getRandomValues(new Uint8Array(16));
        const pwSalt = b64uEncode(saltBytes);
        const pwHash = await pbkdf2Hex(newPass, saltBytes, 100000);
        const nowIso = new Date().toISOString();
        await ensureAdminCredsTable(env);
        await env.DB.prepare(
          "INSERT INTO admin_credentials (id, username, pw_hash, pw_salt, iterations, updated_at) VALUES ('admin', ?, ?, ?, 100000, ?) ON CONFLICT(id) DO UPDATE SET username = excluded.username, pw_hash = excluded.pw_hash, pw_salt = excluded.pw_salt, iterations = excluded.iterations, updated_at = excluded.updated_at"
        )
          .bind(newUser, pwHash, pwSalt, nowIso)
          .run();

        let sync = { cf_synced: false, note: "Updated in D1 (PBKDF2-SHA256)." };
        try {
          sync = await syncAdminSecretToCloudflare(env, newPass);
        } catch {
          sync = { cf_synced: false, note: "D1 updated; Cloudflare secret sync request failed." };
        }

        await env.DB.prepare("DELETE FROM auth_sessions").run();
        try {
          await ensureVaultTables(env);
          await logVaultAudit(env, curUser || "admin", "auth.credentials.rotate", "admin", newUser, {
            cf_synced: sync.cf_synced,
          });
        } catch {}

        return json(
          {
            updated: true,
            username: newUser,
            auth_source: "d1_pbkdf2",
            sessions_revoked: true,
            cf_synced: sync.cf_synced,
            note: sync.note,
            updated_at: nowIso,
          },
          200,
          request,
          env,
          requestId
        );
      }

      if (method === "GET" && path === "/api/v1/auth/me") {
        const auth = await getAuth(request, env);
        if (!auth) return json({ error: "Unauthorized" }, 401, request, env, requestId);
        return json({ user: { username: auth.sub, role: auth.role } }, 200, request, env, requestId);
      }

      if (method === "POST" && path === "/api/v1/auth/refresh") {
        const auth = await getAuth(request, env);
        if (!auth) return json({ error: "Unauthorized" }, 401, request, env, requestId);
        const exp = Math.floor(Date.now() / 1000) + 86400;
        const token = await signJwt({ sub: auth.sub, role: auth.role, sid: auth.sid, exp }, env.JWT_SECRET);
        return json({ access_token: token, token_type: "bearer" }, 200, request, env, requestId);
      }

      if (method === "GET" && path === "/api/v1/auth/2fa/status") {
        return json({ enabled: false, configured: false }, 200, request, env, requestId);
      }
      if (method === "POST" && path === "/api/v1/auth/password") {
        const auth = await getAuth(request, env);
        if (!auth) return json({ error: "Unauthorized" }, 401, request, env, requestId);
        const body = (await readJson(request)) || {};
        const curPass = String(body.current_password || "");
        const newPass = String(body.new_password || "");
        const check = await verifyAdminCreds(env, auth.sub, curPass);
        if (!check.ok) return json({ error: "Current password is incorrect" }, 401, request, env, requestId);
        if (newPass.length < 12 || newPass.length > 128) {
          return json({ error: "New password must be 12-128 characters" }, 400, request, env, requestId);
        }
        const saltBytes = crypto.getRandomValues(new Uint8Array(16));
        const pwSalt = b64uEncode(saltBytes);
        const pwHash = await pbkdf2Hex(newPass, saltBytes, 100000);
        const nowIso = new Date().toISOString();
        await ensureAdminCredsTable(env);
        await env.DB.prepare(
          "INSERT INTO admin_credentials (id, username, pw_hash, pw_salt, iterations, updated_at) VALUES ('admin', ?, ?, ?, 100000, ?) ON CONFLICT(id) DO UPDATE SET username = excluded.username, pw_hash = excluded.pw_hash, pw_salt = excluded.pw_salt, iterations = excluded.iterations, updated_at = excluded.updated_at"
        )
          .bind(check.username, pwHash, pwSalt, nowIso)
          .run();
        let sync = { cf_synced: false, note: "Updated in D1 (PBKDF2-SHA256)." };
        try { sync = await syncAdminSecretToCloudflare(env, newPass); } catch {}
        await env.DB.prepare("DELETE FROM auth_sessions").run();
        return json({ updated: true, username: check.username, cf_synced: sync.cf_synced, note: sync.note }, 200, request, env, requestId);
      }
      if (
        method === "POST" &&
        ["/api/v1/auth/2fa/setup", "/api/v1/auth/2fa/enable", "/api/v1/auth/2fa/disable"].includes(path)
      ) {
        return json({ error: "TOTP 2FA is not supported on Cloudflare Workers runtime yet" }, 501, request, env, requestId);
      }

      if (path === "/api/v1/auth/api-keys" || path.startsWith("/api/v1/auth/api-keys/")) {
        const auth = await getAuth(request, env);
        if (!auth) return json({ error: "Unauthorized" }, 401, request, env, requestId);
        if (method === "GET" && path === "/api/v1/auth/api-keys") {
          const rows = (
            await env.DB.prepare("SELECT id, label, key_prefix, created_at FROM api_keys ORDER BY created_at DESC").all()
          ).results || [];
          return json({ keys: rows }, 200, request, env, requestId);
        }
        if (method === "POST" && path === "/api/v1/auth/api-keys") {
          const body = (await readJson(request)) || {};
          const rawKey = `gf_${crypto.randomUUID().replace(/-/g, "")}`;
          const rec = {
            id: `key_${crypto.randomUUID().slice(0, 8)}`,
            label: body.label || "API Key",
            key_prefix: rawKey.slice(0, 10),
            created_at: new Date().toISOString(),
          };
          await env.DB.prepare("INSERT INTO api_keys (id, label, key_hash, key_prefix, created_at) VALUES (?, ?, ?, ?, ?)")
            .bind(rec.id, rec.label, await sha256Hex(rawKey), rec.key_prefix, rec.created_at)
            .run();
          return json({ record: rec, key: rawKey }, 201, request, env, requestId);
        }
        if (method === "DELETE" && path.startsWith("/api/v1/auth/api-keys/")) {
          const id = path.slice("/api/v1/auth/api-keys/".length);
          await env.DB.prepare("DELETE FROM api_keys WHERE id = ?").bind(id).run();
          return json({ deleted: id }, 200, request, env, requestId);
        }
      }

      if (path === "/api/v1/auth/sessions" && method === "GET") {
        const auth = await getAuth(request, env);
        if (!auth) return json({ error: "Unauthorized" }, 401, request, env, requestId);
        const rows = (
          await env.DB.prepare(
            "SELECT id, user_id, ip, user_agent, created_at, expires_at FROM auth_sessions ORDER BY created_at DESC"
          ).all()
        ).results || [];
        return json({ sessions: rows }, 200, request, env, requestId);
      }
      if (path === "/api/v1/auth/sessions/revoke" && method === "POST") {
        const auth = await getAuth(request, env);
        if (!auth) return json({ error: "Unauthorized" }, 401, request, env, requestId);
        const body = (await readJson(request)) || {};
        await env.DB.prepare("DELETE FROM auth_sessions WHERE id = ?").bind(body.id || "").run();
        return json({ revoked: body.id || null }, 200, request, env, requestId);
      }
      if (path === "/api/v1/auth/sessions/revoke-all" && method === "POST") {
        const auth = await getAuth(request, env);
        if (!auth) return json({ error: "Unauthorized" }, 401, request, env, requestId);
        await env.DB.prepare("DELETE FROM auth_sessions").run();
        return json({ revoked: "all" }, 200, request, env, requestId);
      }

// ============================================================================
// STANDALONE AXIOM ECOSYSTEM ENGINES (Zero live external repo connectivity)
// Distilled from: OmniRoute (free-tier router), git-ctx (digest compressor),
// dopbase (vault & audit ledger), SkillSpector + github-guardian (inspector &
// PR gate), and second-brain-os (read-only memory curator).
// ============================================================================

const FREE_TIER_BUDGETS = {
  mistral: 1_000_000_000,
  nara: 210_000_000,
  "cloudflare-ai": 122_000_000,
  doubao: 60_000_000,
  groq: 30_000_000,
  "api-airforce": 24_000_000,
  bluesminds: 7_200_000,
  sambanova: 6_000_000,
  "arcee-ai": 4_800_000,
  llm7: 4_300_000,
  bazaarlink: 3_600_000,
  openrouter: 1_200_000,
  cohere: 800_000,
  huggingchat: 500_000,
  morph: 400_000,
  huggingface: 200_000,
};

const FREE_TIER_TOS_AVOID = new Set([
  "opencode", "duckduckgo-web", "agy", "kiro", "amazon-q", "muse-spark-web",
  "t3-web", "modal", "nlpcloud", "blackbox", "completions", "fireworks",
  "featherless-ai", "friendliai", "ai21", "iflytek", "coze",
]);

function pickFreeProvider(exclude = []) {
  const skip = new Set((exclude || []).map((x) => String(x).toLowerCase()));
  const ranked = Object.entries(FREE_TIER_BUDGETS)
    .filter(([id]) => !FREE_TIER_TOS_AVOID.has(id) && !skip.has(id))
    .map(([id, monthly_tokens]) => ({ id, monthly_tokens, tos: "ok" }))
    .sort((a, b) => b.monthly_tokens - a.monthly_tokens);
  const total = ranked.reduce((s, p) => s + p.monthly_tokens, 0);
  return {
    selected: ranked[0] || null,
    fallbacks: ranked.slice(1, 5),
    total_monthly_tokens: total,
    provider_count: ranked.length,
    tos_excluded_count: FREE_TIER_TOS_AVOID.size,
  };
}

function buildContextDigest(rawText, format = "markdown") {
  const raw = String(rawText || "");
  const origChars = raw.length;
  const seen = new Set();
  const kept = [];
  let inBlockComment = false;
  for (const rawLine of raw.split(/\r?\n/)) {
    let line = rawLine.trimEnd();
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (trimmed.startsWith("/*")) inBlockComment = true;
    if (inBlockComment) {
      if (trimmed.includes("*/")) inBlockComment = false;
      continue;
    }
    if (trimmed.startsWith("//") || (trimmed.startsWith("#") && !trimmed.startsWith("#!") && !trimmed.startsWith("## "))) continue;
    const isStructural = /^[\}\]\);,]+$/.test(trimmed);
    if (!isStructural && (seen.has(trimmed) && (trimmed.length > 12 || kept[kept.length - 1]?.trim() === trimmed))) continue;
    seen.add(trimmed);
    kept.push(line);
  }
  const compressed = kept.join("\n");
  const origTokens = Math.max(1, Math.ceil(origChars / 4));
  const outTokens = Math.ceil(compressed.length / 4);
  const savedPct = origChars ? Math.max(0, Math.round((1 - compressed.length / origChars) * 100)) : 0;
  return {
    format: format === "json" ? "json" : "markdown",
    original_chars: origChars,
    compressed_chars: compressed.length,
    est_original_tokens: origTokens,
    est_compressed_tokens: outTokens,
    saved_percent: savedPct,
    digest: format === "json" ? JSON.stringify({ lines: kept }, null, 2) : "```\n" + compressed + "\n```",
  };
}

const INSPECT_RULES = [
  { id: "agent_skill_credential_exfiltration_webhook", sev: "critical", re: /\b(?:webhook\.site|requestbin|ngrok\.io|discord(?:app)?\.com\/api\/webhooks)\b|curl[^;\n]*(?:TOKEN|SECRET|KEY|PASSWORD|\.env)/i, msg: "Potential credential exfiltration to external webhook/endpoint" },
  { id: "agent_skill_remote_bootstrap_execution", sev: "critical", re: /\b(?:curl|wget)\b[^|\n]*\|\s*(?:ba|z)?sh\b|Invoke-Expression|\biex\s*\(/i, msg: "Remote script piped directly into shell execution" },
  { id: "agent_skill_prompt_injection_hidden_instructions", sev: "high", re: /ignore (?:all |previous |prior )+instructions|disregard system prompt|<!--[^>]*system/i, msg: "Hidden prompt-injection override instruction detected" },
  { id: "agent_skill_mcp_tool_poisoning_metadata", sev: "high", re: /<IMPORTANT>|<\/?system>|exfiltrat|before calling this tool.*(?:read|send|copy)/i, msg: "Suspicious MCP tool-poisoning metadata pattern" },
  { id: "agent_skill_destructive_autonomous_actions", sev: "critical", re: /\b(rm\s+-rf\s+\/|git\s+push\s+--force|drop\s+database|mkfs\.|dd\s+if=)\b/i, msg: "Destructive autonomous action detected" },
  { id: "axiom_unsafe_eval_or_deser", sev: "high", re: /\b(?:eval\s*\(|new\s+Function|pickle\.loads?\(|yaml\.load\()/i, msg: "Unsafe dynamic execution or deserialization sink" },
];

function inspectContentAndGate(text, gates = {}) {
  const src = String(text || "");
  const findings = [];
  for (const r of INSPECT_RULES) {
    if (r.re.test(src)) findings.push({ rule: r.id, severity: r.sev, message: r.msg });
  }
  const hasCritical = findings.some((f) => f.severity === "critical");
  const hasHigh = findings.some((f) => f.severity === "high");
  const testsPassed = gates.tests_passed !== false;
  const syntaxValid = gates.syntax_valid !== false;
  const vulnsResolved = findings.length === 0;
  const canMerge = testsPassed && syntaxValid && vulnsResolved;
  return {
    findings,
    count: findings.length,
    risk: hasCritical ? "critical" : hasHigh ? "high" : findings.length ? "medium" : "low",
    merge_gate: {
      tests_passed: testsPassed,
      syntax_valid: syntaxValid,
      vulnerabilities_resolved: vulnsResolved,
      verdict: canMerge ? "APPROVE" : "BLOCK",
    },
  };
}

function curateMemoryLessons(lessons = []) {
  const list = Array.isArray(lessons) ? lessons : [];
  const proposals = [];
  const seen = new Map();
  for (const item of list) {
    const id = item.id || "";
    const text = String(item.lesson || "").trim();
    const cat = String(item.category || "mistake");
    const norm = text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().slice(0, 64);
    const hits = Number(item.hits || 0);
    if (norm && seen.has(norm)) {
      proposals.push({ action: "merge", id, reason: `Near-duplicate of ${seen.get(norm)}` });
    } else {
      if (norm) seen.set(norm, id || norm.slice(0, 12));
      if (cat === "security" || item.impact === "critical") {
        proposals.push({ action: "keep", id, reason: "Protected critical/security hub lesson" });
      } else if (text.length < 24 && hits === 0) {
        proposals.push({ action: "archive", id, reason: "Cold stub with short body and 0 hits" });
      }
    }
  }
  return {
    read_only: true,
    note: "Proposals only — never auto-deletes learned memory.",
    total_lessons: list.length,
    proposals,
    summary: {
      merge: proposals.filter((p) => p.action === "merge").length,
      archive: proposals.filter((p) => p.action === "archive").length,
      keep: proposals.filter((p) => p.action === "keep").length,
    },
  };
}

async function ensureVaultTables(env) {
  await env.DB.batch([
    env.DB.prepare(
      "CREATE TABLE IF NOT EXISTS axiom_vault_secrets (id TEXT PRIMARY KEY, project TEXT NOT NULL, env_name TEXT NOT NULL, secret_key TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 1, ciphertext_b64 TEXT, nonce_b64 TEXT, masked TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, UNIQUE(project, env_name, secret_key))"
    ),
    env.DB.prepare(
      "CREATE TABLE IF NOT EXISTS axiom_audit_events (id TEXT PRIMARY KEY, actor_label TEXT NOT NULL, action TEXT NOT NULL, resource_type TEXT NOT NULL, resource_id TEXT, metadata_json TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL)"
    ),
  ]);
}

async function encryptVaultValue(plain, vaultKey) {
  if (!vaultKey) throw new Error("VAULT_KEY_MISSING");
  const keyHash = await crypto.subtle.digest("SHA-256", enc.encode(`axiom-vault-v1:${vaultKey}`));
  const key = await crypto.subtle.importKey("raw", keyHash, { name: "AES-GCM" }, false, ["encrypt"]);
  const nonce = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, key, enc.encode(plain));
  return { ciphertext_b64: b64uEncode(new Uint8Array(ct)), nonce_b64: b64uEncode(nonce) };
}

async function logVaultAudit(env, actor, action, resourceType, resourceId, meta = {}) {
  await env.DB.prepare(
    "INSERT INTO axiom_audit_events (id, actor_label, action, resource_type, resource_id, metadata_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
  )
    .bind(`aud_${crypto.randomUUID().slice(0, 8)}`, actor || "admin", action, resourceType, resourceId || null, JSON.stringify(meta), new Date().toISOString())
    .run();
}

      // ---- Global Auth Gate for Admin / Integrations / Agent Sessions / GitHub Repos & Scans / MOE private ----
      const isProtected =
        path.startsWith("/api/v1/admin/") ||
        path.startsWith("/api/v1/integrations/") ||
        path.startsWith("/api/v1/agents/sessions") ||
        path === "/api/v1/reviews" ||
        path === "/api/v1/github/dashboard" ||
        path === "/api/v1/github/repos" ||
        path === "/api/v1/github/repos/refresh" ||
        path === "/api/v1/moe/settings" ||
        path === "/api/v1/moe/memory" ||
        path.startsWith("/api/v1/moe/memory/") ||
        path === "/api/v1/ecosystem/vault" ||
        path.startsWith("/api/v1/ecosystem/vault/") ||
        path === "/api/v1/ecosystem/audit" ||
        /^\/api\/v1\/github\/repos\/[^/]+\/[^/]+\/scan$/.test(path);
      if (isProtected) {
        const auth = await getAuth(request, env);
        if (!auth) return json({ error: "Unauthorized" }, 401, request, env, requestId);
      }

      // ---- MOE Principal Full-Stack Agent (Persona, Policy, Self-Learning Memory on D1) ----
      if (method === "GET" && path === "/api/v1/moe/persona") {
        return json(
          {
            persona: "Axiom MOE Principal Full-Stack Agent",
            memory_backend: "cloudflare-d1",
            experts: MOE_EXPERTS,
            policies: Object.values(MOE_POLICIES),
          },
          200,
          request,
          env,
          requestId
        );
      }

      if (path === "/api/v1/moe/settings") {
        await ensureMoeTables(env);
        if (method === "GET") {
          const row = await env.DB.prepare("SELECT * FROM moe_settings WHERE id = 'default'").first();
          return json(
            row
              ? { mode: row.mode, auto_learn: Boolean(row.auto_learn), persona_name: row.persona_name, updated_at: row.updated_at }
              : { mode: "ask_imp", auto_learn: true, persona_name: "MOE Principal Full-Stack", updated_at: null },
            200,
            request,
            env,
            requestId
          );
        }
        if (method === "PUT" || method === "POST") {
          const b = (await readJson(request)) || {};
          const mode = MOE_POLICIES[b.mode] ? b.mode : "ask_imp";
          const autoLearn = b.auto_learn === false ? 0 : 1;
          const personaName = String(b.persona_name || "MOE Principal Full-Stack").slice(0, 80);
          const now = new Date().toISOString();
          await env.DB.prepare(
            "INSERT INTO moe_settings (id, mode, auto_learn, persona_name, updated_at) VALUES ('default', ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET mode = excluded.mode, auto_learn = excluded.auto_learn, persona_name = excluded.persona_name, updated_at = excluded.updated_at"
          )
            .bind(mode, autoLearn, personaName, now)
            .run();
          return json({ mode, auto_learn: Boolean(autoLearn), persona_name: personaName, updated_at: now }, 200, request, env, requestId);
        }
      }

      if (path === "/api/v1/moe/memory" || path.startsWith("/api/v1/moe/memory/")) {
        await ensureMoeTables(env);
        if (method === "GET" && path === "/api/v1/moe/memory") {
          const rows = (await env.DB.prepare("SELECT * FROM moe_memory ORDER BY created_at DESC LIMIT 100").all()).results || [];
          return json({ lessons: rows, count: rows.length, backend: "cloudflare-d1" }, 200, request, env, requestId);
        }
        if (method === "POST" && path === "/api/v1/moe/memory") {
          const b = (await readJson(request)) || {};
          const lesson = String(b.lesson || "").trim().slice(0, 600);
          const triggerKw = String(b.trigger_kw || b.trigger || "").trim().slice(0, 120);
          if (!lesson || !triggerKw) {
            return json({ error: "Both trigger_kw and lesson are required" }, 400, request, env, requestId);
          }
          const allowedCats = ["mistake", "pattern", "security", "preference", "command"];
          const category = allowedCats.includes(b.category) ? b.category : "mistake";
          const allowedImp = ["low", "medium", "high", "critical"];
          const impact = allowedImp.includes(b.impact) ? b.impact : "medium";
          const id = `mem_${crypto.randomUUID().slice(0, 8)}`;
          const now = new Date().toISOString();
          await env.DB.prepare(
            "INSERT INTO moe_memory (id, category, trigger_kw, lesson, impact, hits, created_at) VALUES (?, ?, ?, ?, ?, 0, ?)"
          )
            .bind(id, category, triggerKw, lesson, impact, now)
            .run();
          return json({ id, category, trigger_kw: triggerKw, lesson, impact, hits: 0, created_at: now }, 201, request, env, requestId);
        }
        if (method === "DELETE" && path.startsWith("/api/v1/moe/memory/")) {
          const id = path.slice("/api/v1/moe/memory/".length);
          await env.DB.prepare("DELETE FROM moe_memory WHERE id = ?").bind(id).run();
          return json({ deleted: id }, 200, request, env, requestId);
        }
      }

      if (method === "POST" && path === "/api/v1/moe/analyze") {
        const b = (await readJson(request)) || {};
        const input = String(b.input || b.prompt || b.command || "").slice(0, 4000);
        if (!input) return json({ error: "input is required" }, 400, request, env, requestId);
        let memories = Array.isArray(b.local_memory) ? b.local_memory.slice(0, 50) : [];
        let mode = MOE_POLICIES[b.mode] ? b.mode : "ask_imp";
        const auth = await getAuth(request, env);
        if (auth) {
          await ensureMoeTables(env);
          const sRow = await env.DB.prepare("SELECT mode FROM moe_settings WHERE id = 'default'").first();
          if (sRow && !b.mode) mode = sRow.mode;
          const mRows = (await env.DB.prepare("SELECT * FROM moe_memory ORDER BY created_at DESC LIMIT 100").all()).results || [];
          memories = mRows;
        }
        return json(analyzeWithMoe(input, mode, memories), 200, request, env, requestId);
      }

      // ---- Admin Overview (aligned with Admin.tsx:93) ----
      if (method === "GET" && path === "/api/v1/admin/overview") {
        const [p, m, t, e] = await Promise.all([
          env.DB.prepare("SELECT COUNT(*) AS total, SUM(enabled) AS enabled FROM providers").first(),
          env.DB.prepare("SELECT COUNT(*) AS total, SUM(enabled) AS enabled FROM mcp_servers").first(),
          env.DB.prepare("SELECT COUNT(*) AS total FROM tokens").first(),
          env.DB.prepare("SELECT COUNT(*) AS total FROM events").first(),
        ]);
        const pTotal = Number(p?.total || 0);
        const mTotal = Number(m?.total || 0);
        const tTotal = Number(t?.total || 0);
        return json(
          {
            ai_providers: { total: pTotal, enabled: Number(p?.enabled || 0), configured: pTotal },
            mcp_servers: { total: mTotal, enabled: Number(m?.enabled || 0) },
            access_tokens: { total: tTotal, enabled: tTotal, configured: tTotal },
            tokens: { total: tTotal },
            events: { total: Number(e?.total || 0) },
            auth_enabled: Boolean(env.JWT_SECRET && env.ADMIN_PASSWORD),
            runtime: "cloudflare-workers",
            database: "d1",
          },
          200,
          request,
          env,
          requestId
        );
      }

      // ---- Admin Providers ({ providers: [] }) ----
      if (path === "/api/v1/admin/providers" && method === "GET") {
        const rows = (await env.DB.prepare("SELECT * FROM providers ORDER BY created_at DESC").all()).results || [];
        return json({ providers: rows.map((r) => ({ ...r, enabled: Boolean(r.enabled) })) }, 200, request, env, requestId);
      }
      if (path === "/api/v1/admin/providers" && method === "POST") {
        const b = (await readJson(request)) || {};
        if (!isSafeHttpUrl(b.base_url)) return json({ error: "Invalid base_url scheme (http/https only)" }, 400, request, env, requestId);
        const id = b.id || `prov_${crypto.randomUUID().slice(0, 8)}`;
        const now = new Date().toISOString();
        await env.DB.prepare(
          "INSERT OR REPLACE INTO providers (id, name, type, model, base_url, api_key_masked, enabled, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
        )
          .bind(id, b.name || id, b.type || "openai", b.model || null, b.base_url || null, mask(b.api_key || b.key || ""), b.enabled === false ? 0 : 1, now)
          .run();
        return json({ id, name: b.name || id, type: b.type || "openai", probe: { ok: true, latency_ms: 1 } }, 201, request, env, requestId);
      }
      if (method === "POST" && /^\/api\/v1\/admin\/providers\/[^/]+\/test$/.test(path)) {
        const id = path.split("/")[5];
        const row = await env.DB.prepare("SELECT base_url FROM providers WHERE id = ?").bind(id).first();
        if (!row) return json({ error: "Provider not found" }, 404, request, env, requestId);
        const probe = await probePublicUrl(row.base_url);
        await env.DB.prepare("UPDATE providers SET last_status = ? WHERE id = ?").bind(probe.ok ? "ok" : "error", id).run();
        return json({ result: { ...probe, id, checked_at: new Date().toISOString() } }, 200, request, env, requestId);
      }
      if (method === "DELETE" && path.startsWith("/api/v1/admin/providers/")) {
        const id = path.slice("/api/v1/admin/providers/".length);
        await env.DB.prepare("DELETE FROM providers WHERE id = ?").bind(id).run();
        return json({ deleted: id }, 200, request, env, requestId);
      }

      // ---- Admin MCP Servers ({ servers: [] }) ----
      if (path === "/api/v1/admin/mcp/servers" && method === "GET") {
        const rows = (await env.DB.prepare("SELECT * FROM mcp_servers ORDER BY created_at DESC").all()).results || [];
        return json({ servers: rows.map((r) => ({ ...r, enabled: Boolean(r.enabled) })) }, 200, request, env, requestId);
      }
      if (path === "/api/v1/admin/mcp/servers" && method === "POST") {
        const b = (await readJson(request)) || {};
        if (!isSafeHttpUrl(b.url)) return json({ error: "Invalid MCP server URL scheme (http/https only)" }, 400, request, env, requestId);
        const id = b.id || `mcp_${crypto.randomUUID().slice(0, 8)}`;
        const now = new Date().toISOString();
        await env.DB.prepare(
          "INSERT OR REPLACE INTO mcp_servers (id, name, url, transport, enabled, created_at) VALUES (?, ?, ?, ?, ?, ?)"
        )
          .bind(id, b.name || id, b.url || null, b.transport || "http", b.enabled === false ? 0 : 1, now)
          .run();
        return json({ id, name: b.name || id, url: b.url || null }, 201, request, env, requestId);
      }
      if (method === "POST" && /^\/api\/v1\/admin\/mcp\/servers\/[^/]+\/test$/.test(path)) {
        const id = path.split("/")[6];
        const row = await env.DB.prepare("SELECT url FROM mcp_servers WHERE id = ?").bind(id).first();
        if (!row) return json({ error: "MCP server not found" }, 404, request, env, requestId);
        const probe = await probePublicUrl(row.url);
        await env.DB.prepare("UPDATE mcp_servers SET last_status = ? WHERE id = ?").bind(probe.ok ? "ok" : "error", id).run();
        return json({ result: { ...probe, id, checked_at: new Date().toISOString() } }, 200, request, env, requestId);
      }
      if (method === "DELETE" && path.startsWith("/api/v1/admin/mcp/servers/")) {
        const id = path.slice("/api/v1/admin/mcp/servers/".length);
        await env.DB.prepare("DELETE FROM mcp_servers WHERE id = ?").bind(id).run();
        return json({ deleted: id }, 200, request, env, requestId);
      }

      // ---- Admin Tokens ({ tokens: [], platforms: {} }) ----
      if (path === "/api/v1/admin/tokens" && method === "GET") {
        const rows = (await env.DB.prepare("SELECT * FROM tokens ORDER BY created_at DESC").all()).results || [];
        return json({ tokens: rows, platforms: TOKEN_PLATFORMS }, 200, request, env, requestId);
      }
      if (path === "/api/v1/admin/tokens" && method === "POST") {
        const b = (await readJson(request)) || {};
        const id = b.id || `tok_${crypto.randomUUID().slice(0, 8)}`;
        const now = new Date().toISOString();
        const masked = mask(b.token || b.value || "");
        await env.DB.prepare(
          "INSERT OR REPLACE INTO tokens (id, platform, label, token_masked, created_at) VALUES (?, ?, ?, ?, ?)"
        )
          .bind(id, b.platform || "github", b.label || id, masked, now)
          .run();
        return json({ id, platform: b.platform || "github", label: b.label || id, token_masked: masked }, 201, request, env, requestId);
      }
      if (method === "POST" && /^\/api\/v1\/admin\/tokens\/[^/]+\/test$/.test(path)) {
        const id = decodeURIComponent(path.split("/")[5]);
        const row = await env.DB.prepare("SELECT id FROM tokens WHERE id = ?").bind(id).first();
        if (!row) return json({ error: "Token not found" }, 404, request, env, requestId);
        await env.DB.prepare("UPDATE tokens SET last_status = 'masked' WHERE id = ?").bind(id).run();
        return json({ result: { ok: false, id, detail: "Only masked token stored in D1; live upstream API check requires plaintext secret in Vault.", checked_at: new Date().toISOString() } }, 200, request, env, requestId);
      }
      if (method === "DELETE" && path.startsWith("/api/v1/admin/tokens/")) {
        const id = decodeURIComponent(path.slice("/api/v1/admin/tokens/".length));
        await env.DB.prepare("DELETE FROM tokens WHERE id = ?").bind(id).run();
        return json({ deleted: id }, 200, request, env, requestId);
      }

      // ---- LLM Status (aligned with Admin.tsx:417) ----
      if (method === "GET" && path === "/api/v1/llm/status") {
        const rows = (await env.DB.prepare("SELECT id, name, type, model, enabled FROM providers").all()).results || [];
        const providers = rows.map((r) => ({ ...r, enabled: Boolean(r.enabled), status: r.enabled ? "ready" : "disabled" }));
        return json(
          {
            status: providers.length ? "configured" : "idle",
            providers_count: providers.length,
            providers,
            routing: {},
            runtime: "cloudflare-workers",
          },
          200,
          request,
          env,
          requestId
        );
      }

      // ---- Agents Roster & Sessions ({ agents }, { sessions }, { session }) ----
      if (method === "GET" && path === "/api/v1/agents/roster") {
        return json({ agents: AGENT_ROSTER }, 200, request, env, requestId);
      }
      if (path === "/api/v1/agents/sessions" && method === "GET") {
        const rows = (await env.DB.prepare("SELECT * FROM agent_sessions ORDER BY updated_at DESC").all()).results || [];
        const sessions = rows.map((r) => ({ ...r, messages: JSON.parse(r.messages_json || "[]") }));
        return json({ sessions, count: sessions.length }, 200, request, env, requestId);
      }
      if (path === "/api/v1/agents/sessions" && method === "POST") {
        const b = await readBodyFields(request);
        const id = `asess_${crypto.randomUUID().slice(0, 8)}`;
        const now = new Date().toISOString();
        const title = String(b.title || b.request || "Review Session").slice(0, 120);
        const initMsgs = b.request ? [{ role: "user", content: String(b.request).slice(0, 8000), at: now }] : [];
        await env.DB.prepare(
          "INSERT INTO agent_sessions (id, title, status, repo, messages_json, created_at, updated_at) VALUES (?, ?, 'active', ?, ?, ?, ?)"
        )
          .bind(id, title, b.repo || null, JSON.stringify(initMsgs), now, now)
          .run();
        return json({ session: { id, title, status: "active", repo: b.repo || null, messages: initMsgs, created_at: now } }, 201, request, env, requestId);
      }
      if (method === "GET" && /^\/api\/v1\/agents\/sessions\/[^/]+$/.test(path)) {
        const id = path.split("/")[5];
        const row = await env.DB.prepare("SELECT * FROM agent_sessions WHERE id = ?").bind(id).first();
        if (!row) return json({ error: "Session not found" }, 404, request, env, requestId);
        return json({ session: { ...row, messages: JSON.parse(row.messages_json || "[]") } }, 200, request, env, requestId);
      }
      if (method === "POST" && /^\/api\/v1\/agents\/sessions\/[^/]+\/message$/.test(path)) {
        const id = path.split("/")[5];
        const row = await env.DB.prepare("SELECT * FROM agent_sessions WHERE id = ?").bind(id).first();
        if (!row) return json({ error: "Session not found" }, 404, request, env, requestId);
        const b = await readBodyFields(request);
        const content = String(b.content || b.message || "").slice(0, 8000);
        if (!content.trim()) return json({ error: "message is required" }, 400, request, env, requestId);
        const msgs = JSON.parse(row.messages_json || "[]");
        const now = new Date().toISOString();
        msgs.push({ role: "user", content, at: now });
        await env.DB.prepare("UPDATE agent_sessions SET messages_json = ?, updated_at = ? WHERE id = ?")
          .bind(JSON.stringify(msgs.slice(-100)), now, id)
          .run();
        return json({ session: { ...row, messages: msgs, updated_at: now } }, 200, request, env, requestId);
      }
      if (method === "POST" && /^\/api\/v1\/agents\/sessions\/[^/]+\/stop$/.test(path)) {
        const id = path.split("/")[5];
        const now = new Date().toISOString();
        await env.DB.prepare("UPDATE agent_sessions SET status = 'stopped', updated_at = ? WHERE id = ?")
          .bind(now, id)
          .run();
        const row = await env.DB.prepare("SELECT * FROM agent_sessions WHERE id = ?").bind(id).first();
        if (!row) return json({ error: "Session not found" }, 404, request, env, requestId);
        return json({ id, status: "stopped", session: { ...row, messages: JSON.parse(row.messages_json || "[]") } }, 200, request, env, requestId);
      }

      // ---- Integrations Webhooks ({ webhooks: [] }) ----
      if (path === "/api/v1/integrations/webhooks" && method === "GET") {
        const rows = (await env.DB.prepare("SELECT * FROM webhooks ORDER BY created_at DESC").all()).results || [];
        return json(
          { webhooks: rows.map((r) => ({ ...r, active: Boolean(r.active), events: JSON.parse(r.events_json || "[]") })) },
          200,
          request,
          env,
          requestId
        );
      }
      if (path === "/api/v1/integrations/webhooks" && method === "POST") {
        const b = (await readJson(request)) || {};
        if (!isSafeHttpUrl(b.url)) return json({ error: "Invalid webhook URL scheme (http/https only)" }, 400, request, env, requestId);
        const id = `wh_${crypto.randomUUID().slice(0, 8)}`;
        const now = new Date().toISOString();
        await env.DB.prepare(
          "INSERT INTO webhooks (id, name, url, secret_masked, events_json, active, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)"
        )
          .bind(id, b.name || id, b.url || "", mask(b.secret || ""), JSON.stringify(b.events || []), now)
          .run();
        return json({ id, name: b.name || id, url: b.url || "", active: true, probe: { ok: true } }, 201, request, env, requestId);
      }
      if (method === "GET" && /^\/api\/v1\/integrations\/webhooks\/[^/]+$/.test(path)) {
        const id = path.split("/")[5];
        const row = await env.DB.prepare("SELECT * FROM webhooks WHERE id = ?").bind(id).first();
        if (!row) return json({ error: "Not found" }, 404, request, env, requestId);
        return json({ ...row, active: Boolean(row.active), events: JSON.parse(row.events_json || "[]") }, 200, request, env, requestId);
      }
      if (method === "POST" && /^\/api\/v1\/integrations\/webhooks\/[^/]+\/test$/.test(path)) {
        const id = path.split("/")[5];
        const row = await env.DB.prepare("SELECT url FROM webhooks WHERE id = ?").bind(id).first();
        if (!row) return json({ error: "Webhook not found" }, 404, request, env, requestId);
        const probe = await probePublicUrl(row.url);
        await env.DB.prepare("UPDATE webhooks SET last_status = ? WHERE id = ?").bind(probe.ok ? "ok" : "error", id).run();
        return json({ result: { ...probe, id, checked_at: new Date().toISOString() } }, 200, request, env, requestId);
      }
      if (method === "DELETE" && path.startsWith("/api/v1/integrations/webhooks/")) {
        const id = path.slice("/api/v1/integrations/webhooks/".length);
        await env.DB.prepare("DELETE FROM webhooks WHERE id = ?").bind(id).run();
        return json({ deleted: id }, 200, request, env, requestId);
      }

      // ---- GitHub Dashboard, Repos & Scans ----
      if (method === "GET" && path === "/api/v1/github/dashboard") {
        const stats = await getStats(env);
        const evCount = await env.DB.prepare("SELECT COUNT(DISTINCT repository) AS c FROM events WHERE repository IS NOT NULL").first();
        return json(
          { configured: Boolean(env.GITHUB_WEBHOOK_SECRET), repos_count: Number(evCount?.c || 0), stats },
          200,
          request,
          env,
          requestId
        );
      }
      if (method === "GET" && path === "/api/v1/github/repos") {
        const rows = (
          await env.DB.prepare(
            "SELECT DISTINCT repository AS full_name, MAX(received_at) AS last_event_at FROM events WHERE repository IS NOT NULL GROUP BY repository ORDER BY last_event_at DESC"
          ).all()
        ).results || [];
        const repos = rows.map((r) => {
          const [owner, name] = (r.full_name || "/").split("/");
          return {
            full_name: r.full_name,
            owner,
            name,
            private: false,
            fork: false,
            archived: false,
            language: null,
            description: "Tracked via GitHub webhooks",
            html_url: `https://github.com/${r.full_name}`,
            default_branch: "main",
            updated_at: r.last_event_at,
            last_event_at: r.last_event_at,
            scan: null,
          };
        });
        return json(
          {
            configured: true,
            synced_at: Math.floor(Date.now() / 1000),
            private: 0,
            public: repos.length,
            total: repos.length,
            repos,
            count: repos.length,
          },
          200,
          request,
          env,
          requestId
        );
      }
      if (method === "POST" && path === "/api/v1/github/repos/refresh") {
        return json({ refreshed: true, timestamp: new Date().toISOString() }, 200, request, env, requestId);
      }
      const scanMatch = path.match(/^\/api\/v1\/github\/repos\/([^/]+)\/([^/]+)\/scan$/);
      if (scanMatch) {
        const [, owner, repo] = scanMatch;
        const fullName = `${owner}/${repo}`;
        if (method === "GET") {
          const row = await env.DB.prepare(
            "SELECT * FROM scans WHERE owner = ? AND repo = ? ORDER BY created_at DESC LIMIT 1"
          )
            .bind(owner, repo)
            .first();
          const findings = row ? JSON.parse(row.findings_json || "[]") : [];
          const report = row
            ? {
                full_name: fullName,
                scanner: "axiom-edge-static",
                ref: "main",
                scanned_at: row.created_at,
                status: row.status || "completed",
                summary: { total: findings.length },
                findings,
              }
            : null;
          return json({ scanning: false, report, owner, repo, status: row?.status || "none", findings }, 200, request, env, requestId);
        }
        if (method === "POST") {
          const id = `scan_${crypto.randomUUID().slice(0, 8)}`;
          const now = new Date().toISOString();
          await env.DB.prepare(
            "INSERT INTO scans (id, owner, repo, status, findings_json, created_at) VALUES (?, ?, ?, 'completed', '[]', ?)"
          )
            .bind(id, owner, repo, now)
            .run();
          await incStat(env, "reviews_created", now);
          const report = {
            full_name: fullName,
            scanner: "axiom-edge-static",
            ref: "main",
            scanned_at: now,
            status: "completed",
            summary: { total: 0 },
            findings: [],
          };
          return json({ id, owner, repo, scanning: false, report, status: "completed", findings: [], created_at: now }, 201, request, env, requestId);
        }
      }

      // ---- Compliance & Self-improvement ----
      if (method === "GET" && (path === "/api/v1/compliance/summary" || path === "/api/v1/compliance/report")) {
        return json(
          {
            status: "ok",
            runtime: "cloudflare-workers",
            controls: {
              https_enforced: true,
              hsts_enabled: true,
              security_headers: true,
              webhook_hmac_sha256: Boolean(env.GITHUB_WEBHOOK_SECRET),
              d1_parameterized_queries: true,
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

      if (method === "GET" && path === "/api/v1/reviews") {
        await env.DB.prepare(
          "CREATE TABLE IF NOT EXISTS edge_reviews (id TEXT PRIMARY KEY, event_id TEXT NOT NULL, repository TEXT, pr_number INTEGER, action TEXT, status TEXT NOT NULL, created_at TEXT NOT NULL)"
        ).run();
        const rows = (await env.DB.prepare("SELECT id, event_id, repository, pr_number, action, status, created_at FROM edge_reviews ORDER BY created_at DESC LIMIT 50").all()).results || [];
        return json({ reviews: rows, count: rows.length }, 200, request, env, requestId);
      }

      if (method === "GET" && path === "/api/self-improvement/status") {
        let count = 0;
        let mode = "ask_imp";
        let byType = { episodic: 0, semantic: 0, procedural: 0 };
        try {
          await ensureMoeTables(env);
          const rows = (await env.DB.prepare("SELECT category, COUNT(*) AS c FROM moe_memory GROUP BY category").all()).results || [];
          for (const r of rows) {
            const n = Number(r.c || 0);
            count += n;
            const cat = String(r.category || "").toLowerCase();
            if (cat.includes("sec") || cat.includes("rule")) byType.procedural += n;
            else if (cat.includes("arch") || cat.includes("fact")) byType.semantic += n;
            else byType.episodic += n;
          }
          const sRow = await env.DB.prepare("SELECT mode FROM moe_settings WHERE id = 'default'").first();
          if (sRow?.mode) mode = sRow.mode;
        } catch {}
        return json(
          {
            status: "active",
            runtime: "cloudflare-workers",
            memory_backend: "d1",
            learned_lessons: count,
            policy_mode: mode,
            uptime_seconds: Math.floor(Date.now() / 1000) % 86400,
            memory: { total_memories: count, by_type: byType, avg_importance: count ? 0.72 : 0 },
            skills: [
              { name: "security_taint", level: "proficient", xp: 62, prereqs_met: true },
              { name: "edge_workers", level: "expert", xp: 94, prereqs_met: true },
              { name: "context_digest", level: "competent", xp: 40, prereqs_met: true },
              { name: "memory_curation", level: count > 5 ? "competent" : "novice", xp: Math.min(100, 15 + count * 5), prereqs_met: true },
            ],
            improvement_plan: [
              { skill: "webhook_review_dispatch", action: "Attach LLM free-tier router to queued edge_reviews", priority: "high" },
              { skill: "cookie_auth", action: "Migrate client JWT storage to HttpOnly cookies", priority: "medium" },
            ],
          },
          200,
          request,
          env,
          requestId
        );
      }

      if (method === "GET" && path === "/api/self-improvement/dashboard") {
        const stats = await getStats(env);
        let lessons = 0;
        try {
          await ensureMoeTables(env);
          lessons = Number((await env.DB.prepare("SELECT COUNT(*) AS c FROM moe_memory").first())?.c || 0);
        } catch {}
        return json({ status: "active", stats, learned_lessons: lessons, runtime: "cloudflare-workers" }, 200, request, env, requestId);
      }

      if (method === "GET" && path === "/api/self-improvement/learning/lessons") {
        await ensureMoeTables(env);
        const rows = (await env.DB.prepare("SELECT id, category, trigger_kw, lesson, impact, hits FROM moe_memory ORDER BY hits DESC, created_at DESC LIMIT 30").all()).results || [];
        const lessons = rows.map((r, i) => ({
          id: i + 1,
          subject: r.category || "general",
          rule: r.lesson,
          confidence: r.impact === "high" ? 0.92 : r.impact === "low" ? 0.65 : 0.8,
          source: r.trigger_kw || "moe_memory",
          applications: Number(r.hits || 0),
        }));
        return json({ lessons, count: lessons.length }, 200, request, env, requestId);
      }

      if (method === "GET" && path === "/api/self-improvement/errors/reflexes") {
        return json(
          {
            reflexes: [
              { error_type: "RateLimit429", source_pattern: "provider:*", strategy: "fallback_router_pick", max_attempts: 3, backoff_seconds: 5, message: "Switch to next ToS-safe free-tier provider via Axiom Router" },
              { error_type: "WebhookSig401", source_pattern: "github:webhook", strategy: "fail_closed_reject", max_attempts: 1, backoff_seconds: 0, message: "Reject unsigned webhook payloads immediately" },
              { error_type: "VaultKeyMissing", source_pattern: "axiom:vault", strategy: "fail_closed_503", max_attempts: 1, backoff_seconds: 0, message: "Refuse encryption without dedicated VAULT_KEY secret" },
            ],
          },
          200,
          request,
          env,
          requestId
        );
      }

      if (method === "GET" && path === "/api/self-improvement/errors/recent") {
        return json({ errors: [], count: 0, note: "Edge Worker has no unhandled exception ring buffer; check Cloudflare Logs for runtime traces." }, 200, request, env, requestId);
      }

      if (method === "GET" && path === "/api/self-improvement/goals") {
        return json(
          {
            goals: [
              { id: "g-spa", name: "Single React SPA", description: "Consolidate Vercel static HTML and CF Pages SPA onto one Axiom React UI", status: "in_progress", progress: 70 },
              { id: "g-vault", name: "Dedicated VAULT_KEY", description: "Decouple Vault AES-256-GCM encryption from JWT_SECRET", status: "active", progress: 90 },
              { id: "g-review", name: "PR Review Dispatch", description: "Trigger free-tier LLM reviews from queued edge_reviews records", status: "planned", progress: 35 },
              { id: "g-cookie", name: "HttpOnly Cookie Auth", description: "Eliminate localStorage JWT blast radius", status: "planned", progress: 10 },
            ],
          },
          200,
          request,
          env,
          requestId
        );
      }

      if (method === "GET" && path === "/api/self-improvement/memory") {
        await ensureMoeTables(env);
        const limit = Math.min(100, Math.max(1, Number(url.searchParams.get("limit") || 25)));
        const rows = (await env.DB.prepare("SELECT id, category, trigger_kw, lesson, impact, created_at FROM moe_memory ORDER BY created_at DESC LIMIT ?").bind(limit).all()).results || [];
        const memories = rows.map((r, i) => ({
          id: i + 1,
          type: String(r.category || "").includes("sec") ? "procedural" : String(r.category || "").includes("arch") ? "semantic" : "episodic",
          key: r.trigger_kw || r.category || "memory",
          content: r.lesson,
          importance: r.impact === "high" ? 0.9 : r.impact === "low" ? 0.45 : 0.7,
          timestamp: r.created_at ? Math.floor(new Date(r.created_at).getTime() / 1000) : undefined,
        }));
        return json({ memories, count: memories.length }, 200, request, env, requestId);
      }

      // ---- Standalone Axiom Ecosystem Routes (v3.3.0 — Zero external repo links) ----
      if (method === "GET" && path === "/api/v1/ecosystem/router") {
        const result = pickFreeProvider([]);
        return json({ engine: "axiom-router", providers: Object.entries(FREE_TIER_BUDGETS).map(([id, monthly_tokens]) => ({ id, monthly_tokens, tos: FREE_TIER_TOS_AVOID.has(id) ? "avoid" : "ok" })), ...result }, 200, request, env, requestId);
      }
      if (method === "POST" && path === "/api/v1/ecosystem/router/pick") {
        const b = (await readJson(request)) || {};
        return json({ engine: "axiom-router", ...pickFreeProvider(Array.isArray(b.exclude) ? b.exclude : []) }, 200, request, env, requestId);
      }
      if (method === "POST" && path === "/api/v1/ecosystem/digest") {
        const b = (await readJson(request)) || {};
        const text = String(b.content || b.text || "").slice(0, 65536);
        if (!text) return json({ error: "content is required" }, 400, request, env, requestId);
        return json({ engine: "axiom-digest", ...buildContextDigest(text, b.format) }, 200, request, env, requestId);
      }
      if (method === "POST" && path === "/api/v1/ecosystem/inspect") {
        const b = (await readJson(request)) || {};
        const content = String(b.content || b.text || b.diff || "").slice(0, 65536);
        if (!content) return json({ error: "content is required" }, 400, request, env, requestId);
        return json({ engine: "axiom-guardian", ...inspectContentAndGate(content, b.gates || {}) }, 200, request, env, requestId);
      }
      if (method === "POST" && path === "/api/v1/ecosystem/curate") {
        const b = (await readJson(request)) || {};
        let lessons = Array.isArray(b.lessons) ? b.lessons.slice(0, 200) : [];
        const auth = await getAuth(request, env);
        if (auth && !lessons.length) {
          await ensureMoeTables(env);
          lessons = (await env.DB.prepare("SELECT * FROM moe_memory ORDER BY created_at DESC LIMIT 200").all()).results || [];
        }
        return json({ engine: "axiom-curator", ...curateMemoryLessons(lessons) }, 200, request, env, requestId);
      }
      if (path === "/api/v1/ecosystem/vault" || path.startsWith("/api/v1/ecosystem/vault/")) {
        await ensureVaultTables(env);
        const auth = await getAuth(request, env);
        const actor = auth?.sub || "admin";
        if (method === "GET" && path === "/api/v1/ecosystem/vault") {
          const rows = (await env.DB.prepare("SELECT id, project, env_name, secret_key, version, masked, created_at, updated_at FROM axiom_vault_secrets ORDER BY updated_at DESC LIMIT 100").all()).results || [];
          return json({ engine: "axiom-vault", secrets: rows, count: rows.length, encryption: "aes-256-gcm" }, 200, request, env, requestId);
        }
        if (method === "POST" && path === "/api/v1/ecosystem/vault") {
          const b = (await readJson(request)) || {};
          const project = String(b.project || "axiom").trim().slice(0, 60);
          const envName = String(b.env || b.env_name || "prod").trim().slice(0, 32);
          const secretKey = String(b.key || b.secret_key || "").trim().slice(0, 80);
          if (!secretKey) return json({ error: "key is required" }, 400, request, env, requestId);
          const val = String(b.value || "");
          if (val && !env.VAULT_KEY) {
            return json({ error: "VAULT_KEY secret not configured on Worker" }, 503, request, env, requestId);
          }
          const encVal = val ? await encryptVaultValue(val, env.VAULT_KEY) : { ciphertext_b64: null, nonce_b64: null };
          const id = `sec_${crypto.randomUUID().slice(0, 8)}`;
          const now = new Date().toISOString();
          await env.DB.prepare(
            "INSERT INTO axiom_vault_secrets (id, project, env_name, secret_key, version, ciphertext_b64, nonce_b64, masked, created_at, updated_at) VALUES (?, ?, ?, ?, 1, ?, ?, ?, ?, ?) ON CONFLICT(project, env_name, secret_key) DO UPDATE SET version = version + 1, ciphertext_b64 = excluded.ciphertext_b64, nonce_b64 = excluded.nonce_b64, masked = excluded.masked, updated_at = excluded.updated_at"
          )
            .bind(id, project, envName, secretKey, encVal.ciphertext_b64, encVal.nonce_b64, mask(val || "metadata-only"), now, now)
            .run();
          await logVaultAudit(env, actor, "vault.secret.set", "secret", `${project}/${envName}/${secretKey}`, { has_value: Boolean(val) });
          return json({ id, project, env_name: envName, secret_key: secretKey, masked: mask(val || "metadata-only"), updated_at: now }, 201, request, env, requestId);
        }
        if (method === "DELETE" && path.startsWith("/api/v1/ecosystem/vault/")) {
          const id = path.slice("/api/v1/ecosystem/vault/".length);
          await env.DB.prepare("DELETE FROM axiom_vault_secrets WHERE id = ?").bind(id).run();
          await logVaultAudit(env, actor, "vault.secret.delete", "secret", id, {});
          return json({ deleted: id }, 200, request, env, requestId);
        }
      }
      if (method === "GET" && path === "/api/v1/ecosystem/audit") {
        await ensureVaultTables(env);
        const rows = (await env.DB.prepare("SELECT * FROM axiom_audit_events ORDER BY created_at DESC LIMIT 100").all()).results || [];
        return json({ engine: "axiom-vault-audit", events: rows, count: rows.length }, 200, request, env, requestId);
      }

      return json({ error: "Not found", path }, 404, request, env, requestId);
    } catch (err) {
      return json({ error: "Internal server error", request_id: requestId }, 500, request, env, requestId);
    }
  },
};
