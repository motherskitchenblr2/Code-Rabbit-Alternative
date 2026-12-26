# Axiom — Session Compaction & Phase 2 Handoff Report

> **Ecosystem**: **Axiom** (*formerly Code-Rabbit-Alternative / Git-Fix*)  
> **Tagline**: *Principled AI Engineering. Verified Code, Self-Learning Memory.*  
> **Source Conversation (Phase 1)**: `f7ecbaa8-ccf7-4391-b125-8e40f171f686`  
> **Forked Conversation (Phase 2)**: `19f207b0-8664-4c46-bc56-a482e4f38010` (*"Axiom — Phase 2 (Forked from Phase 1)"*)  
> **Snapshot Date**: `2026-12-24 21:56 IST`  
> **Secrets Policy**: Zero raw tokens, API keys, passwords, or private keys included.

---

## 1. Quick-Start Context for Incoming Agent

1. Read `Docs/Development-Roadmap.md` for full chronological history, root causes, and security audit details.
2. **Primary Repo (Termux/Debian)**: `/data/data/com.termux/files/usr/var/lib/proot-distro/containers/debian/rootfs/root/Code-Rabbit-Alternative` (`origin/main` at **`4d843c0`**, synced `0/0`).
3. **Companion WebVM Repo**: `/data/data/com.termux/files/home/webvm` (`origin/main` at **`0d44059`**, synced `0/0`, unrelated 19-line unstaged `package-lock.json` diff left untouched).
4. **Cloudflare Deployment Method**: `wrangler` fails on Termux Android ARM64 (`Unsupported platform`). Deploy Worker scripts via **Cloudflare REST API v4** in Python using `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` from `~/.gemini/config/mcp_config.json` (`mcpServers.cloudflare.env`, never echo values!). Always include `"keep_bindings": ["secret_text"]` in `metadata` so Worker secrets remain intact.
5. **Standing Rules (`AGENTS.md`)**:
   - Respond in concise bullet points (**AI Guide V4**); put critical caveats under `### <u>Important Note!</u>`.
   - Include the **URLs** footer after every task involving a deployed app, backend, or repo.
   - Update **`Docs/Development-Roadmap.md`** after every completed task (grounded commits, failures, fixes, exact verification).
   - Never print raw secrets; delete any temporary cloned repos immediately after integrating.

---

## 2. Live Production Stack & Verified Health

| Surface | URL / ID | Version / Commit | Verified Status |
| :--- | :--- | :--- | :--- |
| Vercel Landing | `https://code-rabbit-alternative.vercel.app/` | `4d843c0` | `HTTP 200`, Axiom title + global security headers |
| Vercel Swarm WebUI | `https://code-rabbit-alternative.vercel.app/app` | `4d843c0` | `HTTP 200`, `COOP`/`COEP`, MOE + Tailscale + `ECO` Hub |
| Vercel Simulator | `https://code-rabbit-alternative.vercel.app/simulator` | `4d843c0` | `HTTP 200`, freeze & mobile overflow fixed |
| CF Pages React SPA | `https://git-fix.pages.dev` | `c653a79f` | `HTTP 200` |
| CF Pages WebVM | `https://git-fix-webvm.pages.dev` | `888035ad` / `0d44059` | `HTTP 200`, boots as `root` (`uid: 0`), `COOP`/`COEP`/`CORP` |
| CF Worker Backend | `https://code-rabbit-backend.mothers-kitchen.workers.dev` | **`v3.3.0`** | `HTTP 200` (`12/12` public routes `200`, `8/8` auth gates `401`) |
| CF D1 Database | `git-fix-db` (`0044a1d5-5923-46a5-8856-b4deea34a36a`) | Live | 10 core tables + lazy `moe_settings`, `moe_memory`, `axiom_vault_secrets`, `axiom_audit_events` |
| CF KV Namespace | `CODE_RABBIT_KV` (`b090e8f7739f4196a9309116c9b2cc04`) | Live | Login brute-force rate limit (`10` fails / `5 min` / IP → `429`) |
| Worker Secrets | `ADMIN_PASSWORD`, `GITHUB_WEBHOOK_SECRET`, `JWT_SECRET` | Preserved | Names only; values encrypted in Cloudflare |

---

## 3. Phase 1 Deliverables (Completed)

| Commit | Summary |
| :--- | :--- |
| `622aff0` | Replaced mistaken Cloudflare Tunnel (`api.mediahustles.online`) with fresh serverless Worker backend |
| `9ba872e`, `af546b8` | Fixed both stacked `/simulator` freeze bugs (premature `</script>` + `.neon-overlay` on `<body>`) |
| `b8f4e6b` | Upgraded Worker to `v3.0.0` (D1 + KV + JWT + HMAC + React SPA parity) |
| `1682008` | Removed dead `Landing.html` symlink, orphan `fix_checkout.py`, and 5 unused frontend deps |
| `dd96305`, `009e255` | Inline SVG favicons, clipboard `.catch()`, broken `img src`, 1280px header overflow fix |
| `0a2e697`, `c572157`, `cdedc6a`, `08813a4` | Embedded real Cloudflare WebVM (`root`) in Swarm Chat + Editing Hub; fixed `0px`/`150px` iframe height |
| `6fbe00d` | Worker `v3.1.0`: enforced JWT auth gates, KV login rate limit, `HEAD /api/v1/health` |
| `a3c37a8`, `73c2ba8`, `c6d4aae` | Enterprise mobile UI (52px bottom nav, `<dialog>` sheet, `44px` targets, `/simulator` overflow fix, honest WebVM launcher) |
| `4111f36` | WebVM Tailscale Settings dialog (**Manual / Auto / Disable**) + 1-click `Connect TS` |
| `a763c2b` | 6-expert **MOE Principal Agent** + synced **`Yolo / Ask Imp / P.A`** policy + Self-Learning Memory + Terminal Guard |
| `638493f` | Ecosystem rebrand to **Axiom** (preserving live URLs, repo slug, Worker/KV bindings & `.coderabbit.yaml` filename) |
| `f6e23ed` | Deep `/security-audit` fixes (fail-closed webhook HMAC, auth-gated `/events` & `/github/repos`, DOM XSS fix, `weights_only=True` `torch.load`, attachment traversal guard, `isSafeHttpUrl`, `timingSafeEq` username, `128 KB` JSON cap, Vercel global headers, `rel="noopener noreferrer"`) |
| `32aca7a`, `4317a33` | Created `Docs/Development-Roadmap.md` + standing update rule in `AGENTS.md` |
| `0d44059` (`webvm`) | Pushed `root` boot config (`config_public_terminal.js`) & `static/_headers` |
| `aa82b23` | Worker `v3.3.0` + `app.html` `ECO` Hub: integrated **5 standalone engines** (zero external repo links): Router (`OmniRoute`), Digest (`git-ctx`), Inspect + Merge Gate (`SkillSpector` + `github-guardian`), Vault & Audit Ledger (`dopbase`), Read-only Curator (`second-brain-os`). Deleted all cloned debris (`scratch/eco_src`). |
| `4d843c0` | Fixed `SyntaxError` in `backend/autofix/manager.py:131-152` (`64/64` Python clean) + full live verification sweep |

---

## 4. Key API Endpoints (Worker `v3.3.0`)

- **Public**: `GET/HEAD /api/v1/health`, `GET /api/v1/status`, `GET /api/v1/metrics`, `GET /api/v1/agents/roster`, `GET /api/v1/compliance/summary`, `GET /api/v1/moe/persona`, `GET /api/self-improvement/status`, `POST /api/v1/moe/analyze`, `GET /api/v1/ecosystem/router`, `POST /api/v1/ecosystem/router/pick`, `POST /api/v1/ecosystem/digest`, `POST /api/v1/ecosystem/inspect`, `POST /api/v1/ecosystem/curate`.
- **Webhook (HMAC-SHA256 fail-closed)**: `POST /api/v1/webhook`, `POST /api/v1/github/webhook`.
- **Auth**: `POST /api/v1/auth/login`, `GET /api/v1/auth/me`, `POST /api/v1/auth/refresh`, `/api/v1/auth/api-keys*`, `/api/v1/auth/sessions*`.
- **Protected (`401` without Bearer JWT)**: `/api/v1/admin/*`, `/api/v1/integrations/*`, `/api/v1/agents/sessions*`, `GET /api/v1/events`, `GET /api/v1/github/dashboard`, `GET /api/v1/github/repos`, `POST /api/v1/github/repos/refresh`, `GET/POST /api/v1/github/repos/:owner/:repo/scan`, `/api/v1/moe/settings`, `/api/v1/moe/memory*`, `/api/v1/ecosystem/vault*`, `GET /api/v1/ecosystem/audit`.

---

## 5. Verification Baseline (at Snapshot Time)

- `index.html`, `app.html`, `simulator.html`: `0` JS errors (`node --check`), `0` duplicate IDs, `0` missing `onclick` handlers, `0` `target="_blank"` missing `rel="noopener noreferrer"`.
- Python (`backend/`): **`64/64`** files pass `py_compile`.
- Worker `index.js`: `node --input-type=module --check` OK; `10/10` security assertions + `5/5` ecosystem engine suites passed.
- Live checks: `5/5` web apps `HTTP 200`; `12/12` public Worker endpoints `HTTP 200`; `8/8` protected gates `HTTP 401`.
- Cloned debris: `scratch/eco_src` verified **deleted**. (Raw 388-repo GitHub inventory retained only in Phase 1 scratch: `.../scratch/all_repos.json`.)

---

## 6. Critical Open Items & Phase 2 Backlog

1. **GitHub Dependabot Alert (`1 high`)**: Review & patch `/security/dependabot/34` on `motherskitchenblr2/Code-Rabbit-Alternative`.
2. **Infrastructure Slug Rename** *(when approved)*: Rename GitHub repo, Vercel project, Worker name, and update `CORS_ORIGINS` / README links atomically.
3. **Token & Secret Rotation**: Rotate any API tokens or Admin passwords pasted in earlier chat history.
4. **Client Auth Hardening**: Migrate `localStorage` JWTs to `HttpOnly; Secure; SameSite=Strict` cookies.
5. **Atomic Rate Limiting**: Upgrade KV login rate limiter to a Cloudflare WAF Rule or Durable Object counter.
6. **Hardcoded Build-Script Paths**: Clean dead `/data/data/com.termux/files/home/Code-Rabbit-Alternative` `chmod +x` lines in 5 deploy scripts (`deploy/linux/install.sh`, `deploy/termux/install.sh`, `deploy/vercel/vercel-build.sh`, `deploy/github-pages/build.sh`, `deploy/github-pages/.github/workflows/pages.yml`).
7. **Stack Consolidation**: Decide whether to unify static HTML UI (`Vercel`) and React SPA (`git-fix.pages.dev`).
8. **`webvm/package-lock.json`**: Decide whether to commit or discard the unrelated 19-line unstaged deletion.
9. **WebVM Networking Reminder**: CheerpX has no raw TCP/UDP internet access directly; use **BrowserPod Edge** (free signup) or **Tailscale/Headscale** via the **Connect TS** button in `/app`.

---

## 7. Repository URLs

- **Axiom Repo**: `https://github.com/motherskitchenblr2/Code-Rabbit-Alternative`
- **WebVM Repo**: `https://github.com/motherskitchenblr2/webvm`
- **Roadmap**: `https://github.com/motherskitchenblr2/Code-Rabbit-Alternative/blob/main/Docs/Development-Roadmap.md`
- **This Handoff**: `https://github.com/motherskitchenblr2/Code-Rabbit-Alternative/blob/main/Docs/Compaction_Handoff.md`
