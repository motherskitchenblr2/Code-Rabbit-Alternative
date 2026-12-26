# Axiom — Development Roadmap & Engineering Log

> **Ecosystem**: **Axiom** (*formerly Code-Rabbit-Alternative / Git-Fix*)  
> **Tagline**: *Principled AI Engineering. Verified Code, Self-Learning Memory.*  
> **Current Stage**: **Phase 1 — Experiment & Ground Test (Completed & Live)**  
> **Maintained By**: Axiom Engineering / AI Pair Programmer  
> **Last Updated**: `2026-12-25 12:17 IST`

> **Living Document Rule**: This file MUST be updated after every completed task (feature, fix, deployment, refactor, or audit) with grounded commit hashes, exact verification results, failures encountered, root causes, and open follow-ups. **Never record raw secrets, API tokens, passwords, or private keys here.**

---

## 1. Multi-Phase Ecosystem Roadmap

| Phase | Scope | Status |
| :--- | :--- | :--- |
| **Phase 1** | **Ground Test & Foundation**: Serverless Cloudflare Worker + D1 + KV backend, React SPA & static HTML frontends, real sandboxed WebVM (`root`), Tailscale connectivity controls, 6-expert MOE Agent with `Yolo / Ask Imp / P.A` policy + D1 Self-Learning Memory, Axiom rebrand, security audit & hardening. | **DONE (Live)** |
| **Phase 2** | *Pending user brief* (Suggested hardening backlog included in Section 6) | Planned |
| **Phase 3** | *Pending user brief* | Planned |
| **Phase 4** | *Pending user brief* | Planned |
| **Phase 5** | *Pending user brief* | Planned |

---

## 2. Live Architecture & Infrastructure Map

```mermaid
flowchart LR
    U[User Browser / Mobile] --> V[Vercel: /, /app, /simulator]
    U --> P[CF Pages: git-fix.pages.dev React SPA]
    U --> VM[CF Pages: git-fix-webvm.pages.dev Debian root]
    V -->|/api/* rewrite| W[CF Worker: code-rabbit-backend v3.2.0]
    P -->|/api/* proxy| W
    W --> D1[(CF D1: git-fix-db)]
    W --> KV[(CF KV: CODE_RABBIT_KV)]
    GH[GitHub Webhooks HMAC-SHA256] --> W
    VM -.->|BrowserPod Edge or Tailscale #authKey| NET[External Internet / Packages]
```

| Component | Platform | Live URL / Identifier | Notes |
| :--- | :--- | :--- | :--- |
| Landing / Swarm WebUI / Simulator | Vercel | `https://code-rabbit-alternative.vercel.app` (`/`, `/app`, `/simulator`) | Global security headers + `COOP`/`COEP` on `/app` |
| React SPA | Cloudflare Pages | `https://git-fix.pages.dev` | Deployment `3573d45f` (`frontend/dist`, all 10 audit bugs fixed) |
| Sandboxed Linux VM | Cloudflare Pages | `https://git-fix-webvm.pages.dev` | Deployment `a5827ac7` (`5464062`, boots as `root` `uid: 0`, `VITE_BP_APIKEY` wired directly) |
| Edge Backend API | Cloudflare Workers | `https://code-rabbit-backend.mothers-kitchen.workers.dev` | Live `v3.6.0` (all 10 audit bugs resolved, SSRF-safe `/test` probes, `FormData`+JSON sessions) |
| Database | Cloudflare D1 | `git-fix-db` (`0044a1d5-5923-46a5-8856-b4deea34a36a`) | 10 core tables + lazy `moe_settings` & `moe_memory` |
| Key-Value Store | Cloudflare KV | `CODE_RABBIT_KV` (`b090e8f7739f4196a9309116c9b2cc04`) | Login brute-force rate-limit tracking |
| Encrypted Worker Secrets | Cloudflare Secrets | `GITHUB_WEBHOOK_SECRET`, `JWT_SECRET`, `ADMIN_PASSWORD` | Preserved via `keep_bindings: ["secret_text"]` |
| Source Repositories | GitHub | `motherskitchenblr2/Code-Rabbit-Alternative` · `motherskitchenblr2/webvm` | Slugs preserved until formal repo/domain rename |

---

## 3. Complete Chronological Development Log

### 2026-12-19 — Initial Cleanup & Build Stabilization
- **`fbdb92b`** (`frontend/package-lock.json`): Resolved remaining `node-semver` vulnerability via `npm audit fix --legacy-peer-deps`.
- **`24e7a91`** (Ponytail audit): Removed over-engineered unused integrations (`azure_devops.py`, `bitbucket.py`, trimmed `gitlab.py` / `base.py`) and duplicate `landing.html` (`-1,724` lines).
- **`82246bf` & `2577c86`**: Added ESLint flat config (`frontend/eslint.config.js`) and fixed lockfile so `npm run build` and `npm run lint` pass cleanly.

### 2026-12-20 — Infrastructure Pivot: Tunnel → Fresh Serverless Cloudflare Worker
- **`d6287e7`**: Initial Cloudflare Tunnel deployment config (`config.yml`, `start-backend.sh`).
- **Decommissioned mistaken route**: Removed `api.mediahustles.online` DNS CNAME, deleted `gitfix-backend` tunnel (`b3e01c7e-3161-4f0b-9e89-a50d0f1b01fd`), removed `/root/.cloudflared/`, `/tmp/cloudflared*`, stopped stale Waitress process (port `5002`).
- **`622aff0`**: Replaced tunnel architecture with a fresh zero-dependency **Cloudflare Workers** backend (`deploy/cloudflare/src/worker/index.js`). Deleted legacy `build.sh`, `config.yml`, `start-backend.sh`, and `index.ts`.
- **`9ba872e`**: Fixed first half of `/simulator` freeze (premature `</script>` tag at line 1340, mismatched sample keys/IDs `usefree` / `sample-btn-deser`, and dead `localhost:5000` fetch).

### 2026-12-22 — Backend v3.0.0, Frozen Simulator Fix & Repo Hygiene
- **`b8f4e6b`**: Upgraded Worker backend to **`v3.0.0`** with **D1 SQLite** persistence (10 tables: `events`, `providers`, `mcp_servers`, `tokens`, `webhooks`, `agent_sessions`, `scans`, `api_keys`, `auth_sessions`, `stats`), **KV** binding, JWT auth, HMAC-SHA256 webhook verification, and React SPA API parity.
- **`af546b8`**: Fixed second half of `/simulator` freeze by moving `.neon-overlay` from `<body>` to `::after` pseudo-element.
- **`1682008`**: Removed broken symlink `Landing.html`, orphan script `fix_checkout.py`, and 5 zero-import dependencies (`axios`, `zustand`, `date-fns`, `clsx`, `tailwind-merge`) from `frontend/package.json`.
- **Cloudflare Pages React SPA deploy**: Built `frontend/dist` (`tsc && vite build`, 2212 modules, exit `0`) and deployed via Direct Upload API v4 to `https://git-fix.pages.dev` (`c653a79f`) with `_redirects` and `_headers`.

### 2026-12-23 — Frontend Audit, Header Fixes & Real WebVM Integration
- **`dd96305` & `009e255`**: Added inline SVG favicons to `index.html`, `app.html`, `simulator.html`; added `.catch()` to clipboard promises; fixed broken `<img src="">` in `app.html`; eliminated 1280px horizontal header overflow on `/` and `/app`.
- **WebVM deployment**: Cloned `motherskitchenblr2/webvm`, configured `config_public_terminal.js` to boot as **`root` (`uid: 0, gid: 0, HOME=/root, USER=root, cwd: "/root"`)** so `apt` runs cleanly, added `static/_headers` (`COOP: same-origin`, `COEP: require-corp`, `CORP: cross-origin`), deployed to `https://git-fix-webvm.pages.dev` (`888035ad`).
- **`0a2e697`**: Added WebVM links and `/webvm` rewrite in `vercel.json`.
- **`c572157`**: Replaced dummy `#terminal-stdout` drawer in Swarm Chat and added 4th **Terminal** tab in Editing Hub; enabled `COOP: same-origin` and `COEP: credentialless` for `/app` in `vercel.json`.

### 2026-12-24 — Mobile Enterprise UI, Phase 1 Auth Gate, Tailscale, MOE Agent, Axiom Rebrand & Deep Security Audit
- **`cdedc6a` & `08813a4`**: Fixed collapsed WebVM iframe (`0px` / `150px` → `551px` on mobile) by restoring `flex` in `switchHub()` and wrapping iframes in `relative flex-1 min-h-0` + `absolute inset-0`.
- **`6fbe00d`**: Worker **`v3.1.0`** — enforced JWT auth gate (`401`) on `/api/v1/admin/*`, `/api/v1/integrations/*`, `/api/v1/agents/sessions*`, and `POST .../scan`; added KV-backed login rate limiting (`10` fails / `5 min` / IP → `429`); enabled `HEAD /api/v1/health`.
- **`a3c37a8`**: Added Terms & Conditions footer bar with spacing below Swarm Chat input, dedicated mobile `#m-hub-btn-terminal` tab, and hid `#terminal-drawer` / top toggle below `md`.
- **`73c2ba8`**: Enterprise mobile UI upgrade — fixed bottom thumb-zone tab bar (`Chat · Editor · Terminal · TODO · More`, `52px`), native `<dialog id="mobile-actions-sheet">`, `44px` tap targets, upgraded tiny `9px/10px` text to `11px` (`tinyTextNodes: 0`), fixed `/simulator` mobile horizontal overflow (`812px` → `492px`).
- **`c6d4aae`**: Replaced hardcoded fake `"ephemeral container"` chat runner output with honest WebVM launcher card (`Copy Command` using XSS-safe `data-cmd` + `Open Real WebVM →`); added sticky mobile CTA bar on `index.html`.
- **`4111f36`**: Added **WebVM Tailscale Settings** native `<dialog id="tailscale-settings-dialog">` (**Manual / Auto / Disable** modes, `authKey` password field, optional Headscale `controlUrl`, localStorage-only storage) + 1-click **`Connect TS`** button + `#ts-mode-badge`. Fixed `setEditorView('terminal')` and `DOMContentLoaded` to call `getWebVmUrl(false)` and `refreshTsModeBadge()` so **Auto** mode activates on initial load.
- **`a763c2b`**: Built **MOE Principal Full-Stack Agent** (6 experts: `ARCH`, `CODE`, `SEC`, `OPS`, `QA`, `MEM`) with unified **`Yolo | Ask Imp | P.A`** policy toggle synced across Header, Swarm Chat, Editing Hub Terminal toolbar, Desktop Terminal Drawer, Mobile `More` sheet, and Auto-Fix. Added native `<dialog id="moe-settings-dialog">`, `<dialog id="moe-approval-dialog">`, `<dialog id="terminal-guard-dialog">`, and **Self-Learning Memory** (local `localStorage` + optional Cloudflare D1 sync via lazy-created `moe_settings` & `moe_memory` tables). Upgraded Worker to **`v3.2.0`** (`+748/-39` lines). Verified `node --check` + `5/5` Worker MOE assertions.
- **`638493f`**: Rebranded entire ecosystem from `Code-Rabbit-Alternative` / `Git-Fix` to **`Axiom`** (*"Principled AI Engineering. Verified Code, Self-Learning Memory."*) across 7 files (`index.html`, `app.html`, `simulator.html`, `wrangler.toml`, `worker/index.js`, `deploy/cloudflare/README.md`, `SECURITY_AUDIT.md`). Preserved live GitHub URLs, Vercel domain, Worker name, `CORS_ORIGINS`, `CODE_RABBIT_KV`, `localStorage` keys, and `.coderabbit.yaml` filename to avoid breaking production.
- **`f6e23ed`**: Deep `/security-audit` & fixes across 6 files (see Section 5). Verified `10/10` Worker security assertions, Python `py_compile`, `vercel.json` JSON validation, HTML JS syntax, and `0` `target="_blank"` links missing `rel="noopener noreferrer"`.
- **Live Worker Deployment (`2026-12-24 21:15 IST`)**: Deployed `code-rabbit-backend` **`v3.2.0`** (`HTTP 200`, `success: true`, `modified_on: 2026-12-24T15:45:10.774523Z`) via Cloudflare REST API v4 using MCP token, preserving all 9 bindings. Live verification: `/api/v1/health` → `v3.2.0` `healthy`, `/api/v1/moe/persona` → `Axiom MOE Principal Full-Stack Agent`, `/api/self-improvement/status` → `active` (`d1`, `ask_imp`), all 5 private routes → `HTTP 401`, Vercel `/app` → all security headers live.
- **`32aca7a` (Axiom repo)**: Created `Docs/Development-Roadmap.md` and saved Section 5 permanent update rule in `AGENTS.md`.
- **`0d44059` (`webvm` repo)**: Committed & pushed `config_public_terminal.js` (`uid: 0`, `gid: 0`, `HOME=/root`, `USER=root`) and `static/_headers` (`COOP`, `COEP`, `CORP`, `nosniff`, `Referrer-Policy`). Skipped unrelated 19-line `package-lock.json` diff.
- **Standalone Ecosystem Integration — Worker `v3.3.0` & Swarm WebUI Hub (5 Engines, Zero External Repo Links)**:
  - Cloned & inspected 5 compact repos (`git-ctx` 55 KB, `github-guardian` 622 KB, `second-brain-os` 1.1 MB, `SkillSpector` 7.6 MB, `dopbase` 24 MB) and fetched `OmniRoute`'s core free-tier configs (`4.4 KB` via API — aborted full 1.19 GB clone to avoid bloat!).
  - Distilled and embedded all 5 engines directly inside `deploy/cloudflare/src/worker/index.js` (`v3.3.0`) and `app.html` (`#axiom-ecosystem-dialog`, header `ECO` button, mobile menu trigger):
    1. **Router** *(from `OmniRoute`)*: `GET/POST /api/v1/ecosystem/router[/pick]` — 16 ToS-safe free-tier providers (~1.58B+ monthly tokens), 17 proxy-prohibited providers excluded.
    2. **Digest** *(from `git-ctx`)*: `POST /api/v1/ecosystem/digest` — strips comments/blanks/duplicates, returns Markdown/JSON + estimated token savings %.
    3. **Inspect + Merge Gate** *(from `SkillSpector` + `github-guardian`)*: `POST /api/v1/ecosystem/inspect` — 6 static risk rules (`exfiltration`, `remote pipe-to-sh`, `prompt injection`, `MCP tool poisoning`, `destructive actions`, `eval/deser`) + Metric Integrity Gate (`APPROVE`/`BLOCK`).
    4. **Vault & Audit Ledger** *(from `dopbase`)*: Auth-gated `GET/POST/DELETE /api/v1/ecosystem/vault` + `GET /api/v1/ecosystem/audit` — lazy `axiom_vault_secrets` (`AES-256-GCM` encrypted values + masked metadata) and append-only `axiom_audit_events`.
    5. **Second-Brain Curator** *(from `second-brain-os`)*: `POST /api/v1/ecosystem/curate` — read-only `keep`/`merge`/`archive` proposals over `moe_memory` (never auto-deletes).
  - Updated `wrangler.toml` `APP_VERSION` `3.0.0` → `3.3.0`.
  - **Debris Cleanup**: Deleted entire temporary clone directory (`scratch/eco_src`) right after integrating & verifying — zero stray cloned repos remain.
- **Complete System Error Sweep (`2026-12-24 21:52 IST`)**:
  - **Bug Found & Fixed**: `backend/autofix/manager.py:133-152` had `SyntaxError` caused by unescaped single quotes inside single-quoted raw regex strings (`_fix_hardcoded_secret`) + duplicate pattern entry + broken concatenation. Rewrote with triple-quoted raw strings & verified `64/64` Python files pass `py_compile`.
  - **Full Matrix Verified**:
    - HTML/JS (`index.html`, `app.html`, `simulator.html`): `0` JS errors, `0` duplicate IDs, `0` missing `onclick` handlers.
    - Live apps (`vercel /`, `/app`, `/simulator`, `git-fix.pages.dev`, `git-fix-webvm.pages.dev`): `5/5 HTTP 200`.
    - Live Worker `v3.3.0`: `12/12` public GET/POST endpoints `HTTP 200`; `8/8` auth gates `HTTP 401`.
    - Configs: `vercel.json`, `frontend/package.json`, `worker/index.js` valid.
- **Session Fork & Handoff (`2026-12-24 21:56 IST`)**:
  - Forked Phase 1 (`f7ecbaa8-ccf7-4391-b125-8e40f171f686`) into new Phase 2 conversation `19f207b0-8664-4c46-bc56-a482e4f38010` (*"Axiom — Phase 2 (Forked from Phase 1)"*).
  - Created `Docs/Compaction_Handoff.md` summarizing live state, commits, API surface, verification baseline, and Phase 2 backlog (zero raw secrets).

### 2026-12-24 — Phase 2 Architecture & Live Health Review (Read-Only)
- **Overall Status**: Edge core healthy & fast (`200`), zero crashes; **5 real integration/architecture defects identified**.
- **Verified Live Checks**:
  - Vercel (`/`, `/app`, `/simulator`, `/api/v1/health` rewrite): `200`, all security headers + `COOP`/`COEP` on `/app`.
  - CF Pages WebVM (`git-fix-webvm.pages.dev`): `200` (`0.13s`), `COOP`/`COEP`/`CORP` intact.
  - CF Worker `v3.3.0`: `8/8` public GET `200`, `router/pick` & `curate` `200`, `moe/analyze`/`digest`/`inspect` `400` validation on `{}`, `10/10` protected GET `401`, webhook fail-closed (`401`).
  - Static: `64/64` Python `py_compile` clean, `worker/index.js` `node --check` OK, `backend/.env` gitignored, `0` open GitHub issues/PRs.
- **Defects / Gaps Found**:
  1. **BROKEN**: `https://git-fix.pages.dev/api/v1/health` serves SPA `index.html` (`text/html`), not Worker JSON — relative `fetch('/api/...')` calls fail on CF Pages (`frontend/public/_redirects` missing).
  2. **BROKEN**: 6 `SelfImprovement.tsx` endpoints missing in Worker (`dashboard` confirmed live **`404`**, plus `errors/recent`, `errors/reflexes`, `goals`, `learning/lessons`, `memory`).
  3. **SECURITY/DESIGN**: `worker/index.js:733,1219` encrypts Vault secrets with `env.JWT_SECRET` (+ `"axiom-local-fallback"` string) instead of dedicated `VAULT_KEY`, and has no decrypt endpoint.
  4. **PIPELINE GAP**: `/api/v1/status` reports `events_processed: 25`, `reviews_created: 0`, `comments_dispatched: 0` (webhook logs events only; no review dispatch).
  5. **DRIFT**: `git-fix.pages.dev` still serves stale Dec 22 **`Git-Fix`** build; `backend/integrations/{azure_devops,bitbucket}.py` remain imported despite earlier `24e7a91` note; `app.html:417,1778` retains legacy `"OpenCode Swarm Workspace"` text & simulated fallback; `cf_get_worker_details` MCP returns empty-body JSON error.
- **Next / Open Items**: Fix CF Pages `/api/*` proxy + missing routes, split `VAULT_KEY`, decide single frontend (Vercel HTML vs React SPA), resolve Dependabot #34, rotate chat credentials, and clean 5 deploy scripts' hardcoded Termux paths.

### 2026-12-24 — Option B Consolidation: Single Axiom React SPA & Worker v3.4.0
- **Worker `v3.4.0` Hardening & API Parity (`deploy/cloudflare/src/worker/index.js`, `wrangler.toml`)**:
  - Split Vault AES-256-GCM encryption onto dedicated **`VAULT_KEY`** secret (`HTTP 201`, preserved existing 3 secrets); removed hardcoded `"axiom-local-fallback"` string (now fail-closed `503`).
  - Added 6 missing `/api/self-improvement/*` routes (`dashboard`, `learning/lessons`, `errors/reflexes`, `errors/recent`, `goals`, `memory`) + enriched `/status` backed by D1 `moe_memory`.
  - Wired actionable `pull_request` webhooks (`opened`/`synchronize`/`reopened`) to create lazy `edge_reviews` rows and increment `reviews_created`; added auth-gated `GET /api/v1/reviews`.
- **Single Axiom React SPA (`frontend/`)**:
  - Added `public/_headers` (`COOP`/`COEP`/`HSTS`/`nosniff`/`DENY`), `public/_redirects` (`/* /index.html 200`), `public/favicon.svg`.
  - Added `src/lib/api.ts` (`installApiBase()`): routes relative `/api/*` straight to the live Worker on CF Pages (since Pages `_redirects` cannot proxy external URLs), preserving relative `/api/*` on Vercel & localhost.
  - Guarded `WebSocketContext.tsx` polling with `if (!token) return` (stops pre-login `401` spam); fixed `skillProgress` tier-index bug in `SelfImprovement.tsx`.
  - Rebranded `Git-Fix` → **`Axiom`** across `index.html`, `Layout.tsx`, `MobileNav.tsx` (`text-[11px]`), `Login.tsx`.
  - Ported 4 public pages (zero new deps): `Workspace.tsx` (WebVM `root` + Tailscale `<dialog>`), `MoeHub.tsx` (6 experts, `Yolo/Ask Imp/P.A`, Terminal Guard, local memory), `Ecosystem.tsx` (5 Worker engines), `Simulator.tsx` (live `inspect` + `digest`).
- **Deploy Scripts Cleanup**: Replaced 5 hardcoded `/data/data/com.termux/files/home/Code-Rabbit-Alternative` `chmod +x` lines with `chmod +x "$0"` / comment in `pages.yml`.
- **Backend Role Clarified**: `backend/` (64/64 Python clean) retained as offline/CI heavy engine (PyTorch ML, AST scan, autofix, tests) — CF Worker is the sole live API.
- **Failures / Bugs Hit**:
  - `tsc` error `TS2339: Property 'env' does not exist on type 'ImportMeta'` in `src/lib/api.ts` → fixed with `/// <reference types="vite/client" />`.
  - CF Pages edge cache briefly served old `1552B` `Git-Fix` HTML for `/assets/*` right after deploy → re-checked immutable `c54f579a.git-fix.pages.dev` & prod `git-fix.pages.dev?cb=999` (all `200`, JS `972329B`, CSS `48889B`, SVG `553B`).
- **Verification**:
  - Worker `v3.4.0` deploy: `200 success=True`; `VAULT_KEY`: `201`; `/api/v1/health` → `v3.4.0` `healthy` (`vault_key: "configured"`); `7/7` `/api/self-improvement/*` → `200`; `/api/v1/reviews` → `401`.
  - Worker CORS preflight for `https://git-fix.pages.dev` → `204` (`allow-credentials: true`).
  - Frontend build: `tsc && vite build` OK (`2217 modules`); CF Pages deploy **`c54f579a`** live (`200`).
  - Python: `64/64` `py_compile` clean.
- **Next / Open Items**: Vercel (`code-rabbit-alternative.vercel.app`) still serves old static HTML safely until you approve switching `vercel.json` to `frontend/dist` & retiring `app.html`/`index.html`/`simulator.html`; Dependabot alert #34 (`1 high`), `HttpOnly` cookie migration, atomic WAF/DO rate limit, credential rotation, and `webvm/package-lock.json` diff remain open.

### 2026-12-24 — Admin Password Rotation (No Raw Secrets Logged)
- **Rotated**: Cloudflare Worker `code-rabbit-backend` secret **`ADMIN_PASSWORD`** (`HTTP 200`, 28-char URL-safe CSPRNG value).
- **Local Vault Storage**: Dopbase server was offline, so saved outside git at `~/.config/axiom/admin_password` (`dir 0700`, `file 0600`).
- **Lockout Found & Cleared**: `POST /api/v1/auth/login` was rate-limited (`429`, 1 stale `rl:login:*` KV key); cleared via Cloudflare KV REST API (`200`).
- **Next / Open Items**: Confirm live `200` login after KV cache propagation (≤60s); still rotate any previously shared CF API token and resolve Dependabot #34.

### 2026-12-25 — Admin ID & Password Modal + Worker v3.5.0 Credential Rotation API
- **Worker `v3.5.0` (`deploy/cloudflare/src/worker/index.js`, `wrangler.toml`)**:
  - Added D1 `admin_credentials` table storing **PBKDF2-SHA256** (100,000 iterations, random 16-byte salt) password hash — never plaintext.
  - Added `GET /api/v1/auth/credentials/status` (store source + `cf_sync_configured` boolean) and `POST /api/v1/auth/credentials` (requires `current_username` + `current_password`, KV rate-limited `10/5m → 429`, validates ID `3–64` no spaces & password `12–128`, revokes all `auth_sessions`, writes `axiom_audit_events`).
  - Added optional Cloudflare Worker secret auto-sync (`syncAdminSecretToCloudflare`): overwrites `ADMIN_PASSWORD` secret via REST API v4 when least-privilege `CF_SYNC_TOKEN` + `CF_ACCOUNT_ID` secrets are set on the Worker; otherwise reports honest D1-only status.
  - Updated `POST /api/v1/auth/login` to verify D1 PBKDF2 credentials first, falling back to `env.ADMIN_USERNAME`/`env.ADMIN_PASSWORD` only before first rotation.
- **UI Modal (`frontend/src/components/AdminCredsModal.tsx`)**:
  - Native `<dialog>` modal wired into both **`/login`** (`Login.tsx`) and **`/simulator` (`Sim` tab)** (`Simulator.tsx`). Shows live store source & CF auto-sync status, clears password inputs on close/submit, clears stale local JWTs on success.
- **Verification**:
  - Worker `v3.5.0` deploy: `200 success=True`; `/api/v1/health` → `v3.5.0` (`cf_secret_sync: "not_configured"`); `/api/v1/auth/credentials/status` → `200`; bad current password → `401`; cleared test KV counter.
  - Frontend build: `tsc && vite build` OK (`2218` modules); CF Pages deploy **`386293d1`** live (`200`).
- **Next / Open Items**: To enable automatic overwriting of Cloudflare Worker `ADMIN_PASSWORD` secret from the modal, add a least-privilege **`CF_SYNC_TOKEN`** (`Workers Scripts:Edit` only) + **`CF_ACCOUNT_ID`** as Worker secrets (kept unset by default to avoid putting a broad account token inside the Worker).

### 2026-12-25 — Fix Logout Flow & Mobile Header Auth State (4 Stacked Bugs)
- **Root Causes Found**:
  1. `AdminCredsModal.tsx`: wiped `localStorage` without calling `logout()`, leaving React `AuthContext.user` stale in memory.
  2. `Layout.tsx` mobile header: always rendered the user avatar (`U`) even when `user === null` (missing `Sign In` guard).
  3. `Layout.tsx`: `Logout` never navigated to `/login`, and `<div className="fixed inset-0 z-40">` inside the `backdrop-blur` sticky header intercepted mobile taps → replaced with `pointerdown` outside-click refs + `navigate('/login', { replace: true })`.
  4. `AuthContext.tsx`: `/api/v1/auth/me` returned `{ user: { username, role } }`, while client ran `setUser(userData)` instead of `setUser(data?.user ?? data)` + added best-effort server session revoke on `logout()`.
- **Verification**: `tsc && vite build` OK (`2218` modules); CF Pages deploy **`e265d8d1`** live (`200`).
- **Next / Open Items**: Hard-refresh `git-fix.pages.dev` on mobile if cached; Dependabot #34, optional `CF_SYNC_TOKEN`, Vercel cutover, and CF API token rotation remain open.

### 2026-12-25 — Full Feature & Tab-Conflict Audit (Read-Only)
- **Scope**: All React SPA routes/tabs (`frontend/src/`) vs live Worker `v3.5.0` endpoints & JSON contracts.
- **Critical / Broken Bugs Found (10)**:
  1. **`Simulator.tsx` (`Sim`) FALSE-PASS**: Worker `inspect` returns `{ risk, findings[].message, merge_gate.verdict }`; UI reads `gate.decision` & `risk_score` → HIGH-risk `eval()` `BLOCK` renders green `DONE`.
  2. **`Simulator.tsx` Digest hidden**: Worker returns `{ saved_percent, compressed_chars }`; UI checks `savings_pct` & `digest_chars`.
  3. **Worker `digest` dedup (`index.js:802`)**: `trimmed.length > 12` skips short duplicate lines (`const a = 1;`).
  4. **`Admin.tsx:366` crash risk**: Worker `/admin/overview` returns `tokens` without `access_tokens` → `overview.access_tokens.configured` throws `TypeError`.
  5. **`Repositories.tsx:165`**: Worker `/github/repos` omits `configured: true`, so page always renders unconfigured state.
  6. **`ScanResults.tsx:88`**: Worker returns `{ status, findings }`; UI reads `data.scanning` & `data.report`.
  7. **`Dashboard.tsx:150,176`**: Worker `/events` omits `pipeline`/`totals` and uses `received_at` (UI expects `timestamp`); `/status` is flat (UI expects `pipeline_state`).
  8. **`Settings.tsx:787`**: `/api/v1/auth/password` & `/2fa/{setup,enable,disable}` still return `501` despite Worker `v3.5.0` PBKDF2 rotation on `/auth/credentials`.
  9. **`AgentTeam.tsx:343`**: sends multipart `FormData` (`buildForm`) to Worker `/agents/sessions/:id/message`, which calls `readJson()` → stores empty `""`.
  10. **Worker `/test` routes**: `providers/mcp/tokens/webhooks` `/test` unconditionally mark `last_status='ok'` (no real probe).
- **Tab / Nav Conflicts Found (5)**:
  1. `MobileNav.tsx` `.slice(0, 5)` silently drops `Settings` when logged in; 7 routes (`/self-improvement`, `/repositories`, `/analytics`, `/agents`, `/admin`, `/settings`) have no mobile entry point.
  2. Desktop header crowds 11 nav items into `h-16` with `overflow-x-auto`.
  3. Password-change conflict: working `AdminCredsModal` on `/login` & `/simulator` vs broken `501` password form in `Settings.tsx`.
  4. `/moe` (`localStorage` memory) vs `/self-improvement` (D1 `moe_memory`) duplicate memory with no live sync.
  5. `/ecosystem` (`Inspect`/`Digest`) duplicates `/simulator`; `/admin` (`tokens`) duplicates `/ecosystem` (`Vault`).
- **Next / Open Items**: Awaiting approval to patch all 10 functional bugs + consolidate nav/tabs cleanly in one pass.

### 2026-12-25 — BrowserPod API Key Imported Safely (No Raw Secrets Logged)
- **Stored Locally**: Read from `/storage/emulated/0/Download/api-key.txt` (stripped CR/LF) into gitignored root `.env` (`mode 0600`, `len=68`, `BROWSERPOD_API_KEY`, verified ignored by `.gitignore:9`, untracked).
- **Stored Encrypted in Cloudflare**: Uploaded as Worker secret **`BROWSERPOD_API_KEY`** on `code-rabbit-backend` (`HTTP 201`; 5 encrypted secrets total, all existing preserved).
- **Next / Open Items**: Delete plaintext `/storage/emulated/0/Download/api-key.txt` once verified; wire `BROWSERPOD_API_KEY` only after user shares exact BrowserPod SDK/endpoint requirements (WebVM currently uses interactive BrowserPod OAuth).

### 2026-12-25 — WebVM Direct BrowserPod API Key (`webvm` `5464062`, CF Pages `a5827ac7`)
- **Fixed**: Updated `webvm/.gitignore` (`.env`, `.env.*`, `!.env.example`), saved `VITE_BP_APIKEY` (`len=68`, never printed) to `webvm/.env` (`chmod 600`), synced `VITE_BP_APIKEY` (`secret_text`) to CF Pages `git-fix-webvm` production env (`200`).
- **Code (`webvm/src/lib/network.js`)**: Passes `import.meta.env.VITE_BP_APIKEY` directly into `CheerpX.PortalNetwork({ apiKey })` instead of `bpauth.html` / GitHub OAuth popup; keeps OAuth fallback only when unset, and never clears `envBrowserPodKey` on portal errors.
- **Failure Hit & Fixed**: Server restart interrupted post-build notification so old `888035ad` build remained live (`"Origin not allowed"`); deployed built `61`-file `webvm/build/` via Cloudflare Pages Direct Upload API v4 → **`a5827ac7`**.
- **Verification**: Live `git-fix-webvm.pages.dev` → `200`, `COOP`/`COEP`/`CORP` intact, `_app/immutable/chunks/Bvs00X3U.js` → `200` (`LIVE_HAS_KEY: True`, `ROOT_CONFIG_IN_BUILD: True`, zero raw values printed); `.env` verified ignored & untracked; `webvm` pushed **`5464062`**.
- **Next / Open Items**: Hard-refresh `git-fix-webvm.pages.dev` and test BrowserPod connect + `apt update`; **do not delete** `/storage/emulated/0/Download/api-key.txt` until user confirms live connection.

### 2026-12-25 — All 10 Audited SPA/Worker Bugs Fixed (Worker `v3.6.0`, CF Pages `3573d45f`)
- **Fixed & Verified (10/10)**:
  1. `Simulator.tsx`: fixed **false-pass security UI bug** (`merge_gate.verdict`, `risk`, `count`, `findings[].message` instead of `gate.decision`/`risk_score`).
  2. `Simulator.tsx`: fixed hidden digest banner (`saved_percent`, `compressed_chars` instead of `savings_pct`/`digest_chars`).
  3. `worker/index.js` `buildContextDigest()`: dedupes short repeated lines (`const a = 1;`) while preserving structural braces (`}`, `]`, `)`).
  4. `worker/index.js` `/api/v1/admin/overview` + `Admin.tsx`: added `access_tokens` + `auth_enabled` (plus null-safe fallback) — eliminates `TypeError` crash.
  5. `worker/index.js` `/api/v1/github/repos`: returns full `Repo` shape with `configured: true`, `synced_at`, `private`, `public`, `total`, `html_url`, `default_branch`.
  6. `worker/index.js` `/api/v1/github/repos/:owner/:repo/scan`: returns `{ scanning: false, report: { full_name, scanner, ref, scanned_at, status, summary, findings } }`.
  7. `worker/index.js` `/api/v1/status` & `/api/v1/events`: added `pipeline_state`, `pipeline`, `totals`, `type`, `status`, `timestamp` for `Dashboard.tsx`.
  8. `worker/index.js` `POST /api/v1/auth/password` + `Settings.tsx`: wired to live D1 PBKDF2-SHA256 rotation (12-char min, revokes old sessions, optional CF sync); `/2fa/*` returns honest `501`.
  9. `worker/index.js` `readBodyFields()`: accepts both JSON and `multipart/form-data` on `POST /api/v1/agents/sessions` & `.../message` (fixes empty `""` saves) and returns `{ session }` on `/stop`.
  10. `worker/index.js` `/test` endpoints: replaced blind `ok` stubs with SSRF-guarded `HEAD` probes (`isSafePublicHost()`, 4s timeout) for providers/MCP/webhooks and honest `unverified_masked` for masked tokens.
- **Verification**: `node --check` OK; Worker unit asserts (digest dedup + SSRF guard) OK; `tsc && vite build` OK (`2218` modules); Worker `v3.6.0` deploy `200` (`/health` `v3.6.0`, `/status` includes `pipeline_state` with `events_processed: 64`, `reviews_created: 3`, `/digest` `saved_percent: 56`, `/auth/password` `401` gate, `/2fa/setup` `501`); CF Pages deploy **`3573d45f`** live (`200`).
- **Untouched**: `webvm` / BrowserPod deployment (`a5827ac7`) untouched; no secrets logged or committed.
- **Next / Open Items**: Tab/nav consolidation (`MobileNav` *More* dialog so `Settings` + 6 routes are reachable on mobile, deduplicate `/moe` vs `/self-improvement` memory & `/ecosystem` vs `/simulator`), Dependabot #34, optional `CF_SYNC_TOKEN`, Vercel cutover, and CF API token rotation.

---

## 4. Detailed Failures, Root Causes & Bug Fixes Log

| # | Area / Symptom | Root Cause | Resolution & Fix | Verification |
| :--- | :--- | :--- | :--- | :--- |
| 1 | Wrong Cloudflare Tunnel (`api.mediahustles.online → 127.0.0.1:500`) | Pre-existing tunnel config belonged to another project | Deleted tunnel, CNAME, local creds & Waitress process; built fresh serverless Worker (`622aff0`) | Tunnel gone; Worker live |
| 2 | `wrangler` failed on Termux (`Unsupported platform: android arm64 LE`) | `workerd` binary lacks Android ARM64 build | Switched to direct Cloudflare REST API v4 uploads via Python `urllib` (zero npm deps) | Worker `v3.2.0` & Pages deployed (`HTTP 200`) |
| 3 | `/tmp/live_sim.html: Permission denied` | Termux `/tmp` is non-writable by app UID | Used conversation scratch directory (`.../brain/<id>/scratch/`) | Scripts wrote & ran cleanly |
| 4 | `cloudflared` DNS error on `[::1]:53` | Termux DNS resolver path mismatch | Ran inside Debian proot (later tunnel removed entirely) | Resolved |
| 5 | `pkill -f "cloudflared"` killed its own shell | Pattern matched the running subshell command line | Used bracket trick (`[c]loudflared` / `[w]aitress`) | Process stopped cleanly |
| 6 | `/simulator` page completely frozen | **2 stacked bugs**: (1) premature `</script>` at line 1340 left lines 1341–1699 as raw text; (2) `.neon-overlay` applied `position: fixed; pointer-events: none` on `<body>` | Fixed script tag & sample IDs (`9ba872e`), moved `.neon-overlay` to `::after` (`af546b8`) | Verified interactive in headless Chromium |
| 7 | Embedded WebVM iframe height `0px` / `150px` on mobile | `switchHub()` removed `hidden` without adding `flex`; iframe lacked absolute fill wrapper | Added `flex` toggle in `switchHub()` + `relative flex-1 min-h-0` / `absolute inset-0` (`cdedc6a`, `08813a4`) | Mobile iframe rendered at `551px` |
| 8 | `apt upgrade` → `Permission denied` inside WebVM | `config_public_terminal.js` booted CheerpX as `user` (`uid: 1000`); plus user browser cached old build | Switched image config to `uid: 0, gid: 0, HOME=/root, USER=root` (`888035ad`); provided Android Chrome hard-refresh steps | Live `git-fix-webvm.pages.dev` boots as `root` |
| 9 | WebVM `apt` stuck at `0% [Working]` with Networking modal | CheerpX cannot open raw browser TCP/UDP sockets directly; Cloudflare Worker cannot act as a raw TCP/UDP relay | Integrated **BrowserPod Edge** guidance + **Tailscale/Headscale** 1-click connect & settings dialog (`4111f36`) | Live on `/app` |
| 10 | Chat `/run pip install` printed `"ephemeral container"` | Hardcoded fake mock string in `app.html:getSimulatedCommandOutput()` | Replaced with honest card containing XSS-safe `data-cmd` **Copy Command** + **Open Real WebVM →** (`c6d4aae`) | Live on `/app` |
| 11 | `app.html` Tailscale `Auto` mode didn't connect on first open | `setEditorView('terminal')` used `frame.dataset.src` directly instead of `getWebVmUrl(false)`; `DOMContentLoaded` never called `refreshTsModeBadge()` | Patched both call sites before committing `4111f36` | `node --check` + live markers verified |
| 12 | `urllib` JSONDecodeError hitting `/auth/login` immediately after secret put | Default Python UA blocked / brief secret propagation delay | Added custom `User-Agent` header + waited ~3s propagation | `401` → `200` confirmed |
| 13 | First Worker curl check showed `v3.1.0` & `idle` right after deploy | Cloudflare global edge propagation (~2–5s) | Re-checked with `?cb=1` after 3s | Returned `v3.2.0` & `active` |
| 14 | Unrelated `edit_file` target mismatches (`index.html`, `worker/index.js`) | Slight whitespace/indent mismatch & overlapping edit spans | Read exact line windows first, re-applied cleanly | All edits applied cleanly |
| 15 | Hardcoded `chmod +x /data/data/com.termux/...` paths inside 5 build scripts | Pre-existing author local paths discovered during Axiom audit | Documented as backlog item (not blindly altered during branding pass) | Tracked in Section 6 |
| 16 | `OmniRoute` full shallow clone stalled at 548 MB+ (579k objects) | Repo size is 1.19 GB on GitHub | Aborted clone immediately, wiped partial dir, fetched only `freeTierProviders.ts` & `freeTierCatalog.ts` (`4.4 KB`) via GitHub API | Zero disk bloat; deleted all temp clones |
| 17 | `backend/autofix/manager.py:133` `SyntaxError: invalid syntax` | Unescaped `'` inside single-quoted raw regex strings + broken quote concat on line 149 | Rewrote regex literals using triple-quoted raw strings (`r'''...'''`) and escaped `{{8,}}` inside f-string | `64/64` Python files pass `py_compile` |

---

## 5. Security Audit Register (`f6e23ed`)

| Severity | Finding | File(s) | Fix Applied | Verified |
| :--- | :--- | :--- | :--- | :--- |
| **HIGH** | Unsafe `torch.load()` pickle deserialization (RCE risk on untrusted checkpoints) | `backend/ml/models.py:359-367` | Added `map_location="cpu", weights_only=True` | `py_compile` OK |
| **HIGH** | GitHub webhook HMAC verification failed open when secret was unset | `deploy/cloudflare/src/worker/index.js:373-386` | Fail-closed: `503` if secret unset, `413` if `> 1 MB`, `401` on invalid HMAC | Worker test passed + deployed |
| **HIGH** | Unauthenticated disclosure of tracked repos, GitHub senders, events & scans | `deploy/cloudflare/src/worker/index.js` | Auth-gated `/events`, `/github/dashboard`, `/github/repos`, `/github/repos/refresh`, `GET .../scan` | `401` locally & live |
| **HIGH** | DOM XSS via HTML-escaped JS string inside `onclick="setActiveOllamaModel('${escapeHtml(tag)}')"` | `app.html:2456`, `app.html:2355` | Replaced with `data-tag` + `this.dataset.tag`; escaped `agent` in `addNewTodo` | `node --check` OK |
| **MEDIUM** | Attachment route lacked `session_id` validation & canonical containment check | `backend/agents/api.py:143-150` | Enforced `os.path.basename` equality + `path.resolve().is_relative_to(base_dir)` | `py_compile` OK |
| **MEDIUM** | Missing URL scheme validation, non-timing-safe username compare, unbounded JSON body | `deploy/cloudflare/src/worker/index.js` | Added `isSafeHttpUrl()` (`http`/`https` only), `timingSafeEq()` on username, `128 KB` JSON cap | `10/10` Worker assertions |
| **MEDIUM** | Missing global security headers on Vercel routes | `vercel.json` | Added `/(.*)` block: `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `HSTS`, `Permissions-Policy` (kept `COOP`/`COEP` on `/app`) | Valid JSON + live `curl -I` |
| **LOW** | 14 `target="_blank"` links missing `rel="noopener noreferrer"` | `app.html:230`, `index.html` | Added `rel="noopener noreferrer"` to all 14 links | Automated check: `0` missing |

---

## 6. Open Backlog & Needs-Validation Items (For Phase 2+)

1. **GitHub Dependabot Alert (`1 high`)**: Review and patch `/security/dependabot/34` in `motherskitchenblr2/Code-Rabbit-Alternative`.
2. **Infrastructure Slug Rename** *(when ready)*: Rename GitHub repo, Vercel project (`code-rabbit-alternative.vercel.app`), Worker name (`code-rabbit-backend`), and update `CORS_ORIGINS` / `README` URLs in one atomic pass.
3. **Token & Secret Rotation**: Rotate any Cloudflare API tokens or Admin passwords previously shared in chat transcripts.
4. **Client Token Storage Hardening**: Migrate `localStorage` JWTs to `HttpOnly; Secure; SameSite=Strict` cookies to reduce XSS blast radius.
5. **Atomic Rate Limiting**: Upgrade KV login rate limiter (eventually consistent) to a Cloudflare WAF Rate-Limiting Rule or Durable Object counter.
6. **Hardcoded Paths in Build Scripts**: Remove dead `/data/data/com.termux/files/home/Code-Rabbit-Alternative` `chmod +x` lines from `deploy/linux/install.sh`, `deploy/termux/install.sh`, `deploy/vercel/vercel-build.sh`, `deploy/github-pages/build.sh`, and `deploy/github-pages/.github/workflows/pages.yml`.
7. **Stack Consolidation**: Decide whether to unify the diverging static HTML UI (`app.html`, `index.html`, `simulator.html` on Vercel) with the React SPA (`frontend/` on `git-fix.pages.dev`).
8. **Worker `wrangler.toml` Version Sync**: ~~Bump `APP_VERSION = "3.0.0"` in `wrangler.toml`~~ — already `3.3.0`; sync Mermaid diagram & `Docs/Development-Roadmap.md` tables instead.

---

## 7. Entry Template (Append After Every Completed Task)

```markdown
### YYYY-MM-DD — <Short Task Title> (`<commit-hash>`)
- **Implemented**: <Exact files & behavior added/changed>
- **Failures / Bugs Hit**: <Root cause & fix, or "None">
- **Verification**: <Commands run & exact observed results>
- **Next / Open Items**: <Anything deferred or needing validation>
```
