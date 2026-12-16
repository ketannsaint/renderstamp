# RenderStamp

Programmatic PDF, image, Markdown and LinkedIn carousel rendering API with a
template Studio, Brand Kits, hosted forms, a remote MCP server for AI agents
and a static SEO site with free browser tools. Everything runs in **one
Cloudflare Worker** (Workers + D1 + R2 + Browser Run) with **Dodo Payments**
as Merchant of Record.

- 1 credit = 1 document of up to 10 PDF pages, or 1 image at @2x. Cached repeats are free.
- Plans: Free (100 credits), Starter $19 (2,000), Growth $79 (12,000), Scale $199 (50,000). Source of truth: `packages/shared/src/plans.ts`.
- Rebrand in one place: `packages/shared/src/brand.ts`.

---

## Contents

1. [Architecture](#architecture)
2. [Repository layout](#repository-layout)
3. [Prerequisites](#prerequisites)
4. [Local development](#local-development)
5. [Tests and checks](#tests-and-checks)
6. [Deploy to Cloudflare](#deploy-to-cloudflare)
7. [Configuration reference](#configuration-reference)
8. [Billing with Dodo Payments](#billing-with-dodo-payments)
9. [Static SEO site](#static-seo-site)
10. [Operations](#operations)
11. [Security model](#security-model)
12. [Troubleshooting](#troubleshooting)
13. [Roadmap (v1.1)](#roadmap-v11)

---

## Architecture

```text
                         https://<your-domain>
                                  |
                    Cloudflare Worker "renderstamp"
                                  |
        +-------------------------+---------------------------+
        |                                                     |
  Static assets (apps/worker/public)                Worker code (apps/worker/src)
  served with 0 Worker invocations                  only for run_worker_first routes
        |                                                     |
  /, /pricing, /docs, /tools/*, /vs/*,          /api/*      Studio API, auth, billing, webhooks
  /integrations/*, /privacy, /terms,            /v1/*       public REST API (API keys)
  /refund, *.md mirrors, /assets/*,             /mcp        remote MCP server (POST)
  sitemap.xml, robots.txt, /app/assets/*        /f/*        hosted forms
                                                /r/*        R2 CDN proxy (zero D1 queries)
                                                /app, /app/*   Studio SPA shell
                                                /openapi.json, /llms.txt, /llms-full.txt,
                                                /.well-known/mcp.json
                                                      |
                              +-----------+-----------+-----------+
                              |           |           |           |
                             D1          R2      Browser Run   Dodo / Resend
                         (accounts,  (ret-7d/,   (Quick Actions  (billing,
                          usage,      ret-90d/,   pdf and         email)
                          templates)  ret-365d/)  screenshot)
```

The routing table lives in `apps/worker/wrangler.jsonc` (`assets.run_worker_first`).
Anything not listed there is a static file and never runs Worker code.

## Repository layout

```text
renderstamp/
  packages/shared/          types, plans, brand, template compiler, Markdown engine,
                            sanitizer, QR, 60 built-in templates (used by Worker AND web)
  apps/worker/              Cloudflare Worker (Hono), D1 migrations, Vitest suite
    public/                 build output served as static assets (generated, see below)
  apps/web/                 Studio SPA (React + Vite + Tailwind) served at /app
    scripts/build-seo.ts    static SEO/AEO site generator
    scripts/submit-indexnow.ts
    src/seo/                SEO data, page templates, free tool browser runtime
  README.md, LAUNCH-CHECKLIST.md
```

`apps/worker/public/` is generated: `public/app/` by `vite build`, everything
else by `build-seo.ts`. Do not edit files there by hand.

## Prerequisites

- Node.js 22.13 or newer (the test suite uses the built-in `node:sqlite` without flags)
- pnpm 9 (`corepack enable` then `corepack prepare pnpm@9.15.0 --activate`)
- A Cloudflare account (the Free plan is enough to launch)
- Windows, macOS and Linux are all supported. Commands below are single-line so they work in PowerShell.

## Local development

```bash
pnpm install
```

Create `apps/worker/.dev.vars` (never commit it):

```ini
SESSION_SECRET=replace-with-at-least-32-random-characters
# Optional for local testing of billing and email:
# DODO_API_KEY=...
# DODO_WEBHOOK_SECRET=whsec_...
# RESEND_API_KEY=re_...
# Optional REST fallback for Browser Run when the local binding is unavailable:
# CF_API_TOKEN=...
```

Generate a secret with Node (works in PowerShell too):

```bash
node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
```

Create the local database, build everything and start the Worker:

```bash
pnpm --filter @rendercraft/worker db:migrate:local
pnpm run build
pnpm dev
```

- Site: `http://127.0.0.1:8787/` (static pages, free tools, docs)
- Studio: `http://127.0.0.1:8787/app/`
- Health: `http://127.0.0.1:8787/api/health`

For Studio UI work with hot reload, keep `pnpm dev` running and in a second
terminal run `pnpm --filter @rendercraft/web dev`, then open
`http://localhost:5173/app/` (the Vite dev server proxies API routes to the Worker).

In development, `POST /api/auth/magic-link` returns `dev_magic_link` in the
response so you can sign in without email.

## Tests and checks

```bash
pnpm test                                       # Vitest suite (real SQLite, offline)
pnpm typecheck                                  # all packages, strict TypeScript
pnpm --filter @rendercraft/web seo:check        # validate the SEO site without writing files
```

## Deploy to Cloudflare

Run these from `apps/worker` (`cd apps/worker`). `pnpm exec wrangler` uses the
Wrangler version pinned in the project.

### 1. Log in

```bash
pnpm exec wrangler login
```

### 2. Create the D1 database

```bash
pnpm exec wrangler d1 create renderstamp-db
```

Copy the printed `database_id` into `wrangler.jsonc` (replace `REPLACE_WITH_D1_ID`).

### 3. Create the R2 bucket and retention rules

```bash
pnpm exec wrangler r2 bucket create renderstamp-renders
pnpm exec wrangler r2 bucket lifecycle add renderstamp-renders --name expire-ret-7d --prefix "ret-7d/" --expire-days 7
pnpm exec wrangler r2 bucket lifecycle add renderstamp-renders --name expire-ret-90d --prefix "ret-90d/" --expire-days 90
pnpm exec wrangler r2 bucket lifecycle add renderstamp-renders --name expire-ret-365d --prefix "ret-365d/" --expire-days 365
pnpm exec wrangler r2 bucket lifecycle list renderstamp-renders
```

Rendered files are stored under `ret-<tier>/` by plan (Free 7 days, Starter
90 days, Growth and Scale 365 days). These three rules delete them
automatically; no cron job is needed. If Wrangler asks for confirmation,
answer yes.

### 4. Apply database migrations

```bash
pnpm exec wrangler d1 migrations apply renderstamp-db --remote
```

(Equivalent: `pnpm --filter @rendercraft/worker db:migrate:remote` from the repository root.)

### 5. Set secrets

```bash
pnpm exec wrangler secret put SESSION_SECRET
pnpm exec wrangler secret put DODO_API_KEY
pnpm exec wrangler secret put DODO_WEBHOOK_SECRET
pnpm exec wrangler secret put RESEND_API_KEY
```

Optional: `pnpm exec wrangler secret put CF_API_TOKEN` (Browser Run REST
fallback; also set `CF_ACCOUNT_ID` in `vars`). Each command prompts for the
value; it is never written to disk.

### 6. Set plain configuration

Edit `vars` in `apps/worker/wrangler.jsonc`: `APP_URL` (your public origin),
the six `DODO_PRODUCT_*` IDs, `DODO_ENV` (`test` or `live`),
`RESEND_FROM_EMAIL` and `MAX_DAILY_RENDERS`. Update
`packages/shared/src/brand.ts` (`url`, `domain`, emails, social links) to the
same domain so canonical URLs, the sitemap and the docs match.

### 7. Build and deploy

From the repository root:

```bash
pnpm run deploy
```

Use `pnpm run deploy`, **not** `pnpm deploy`: `pnpm deploy` is a built-in
pnpm command and does not run the project script. The script builds the
shared package, the Studio and the SEO site, then runs `wrangler deploy`.

### 8. Smoke test

```bash
curl -s https://<your-domain>/api/health
curl -s -o /dev/null -w "%{http_code}\n" https://<your-domain>/pricing
curl -s -X POST https://<your-domain>/mcp -H "Content-Type: application/json" -d "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"tools/list\"}"
```

On Windows PowerShell, use `curl.exe` for the first two and this for the MCP check:

```powershell
Invoke-RestMethod -Method Post -Uri https://<your-domain>/mcp -ContentType 'application/json' -Body '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

`LAUNCH-CHECKLIST.md` has the full go-live sequence.

## Configuration reference

| Name | Kind | Required | Purpose |
| --- | --- | --- | --- |
| `SESSION_SECRET` | secret | yes (production) | Session signing; at least 32 characters. The Worker refuses to start in production without it. |
| `DODO_API_KEY` | secret | for billing | Dodo Payments API key (test or live, matching `DODO_ENV`). |
| `DODO_WEBHOOK_SECRET` | secret | for billing | Webhook signing secret (`whsec_...`). |
| `RESEND_API_KEY` | secret | for email | Magic-link sign-in emails. |
| `CF_API_TOKEN` | secret | optional | Browser Run REST fallback when the `BROWSER` binding lacks Quick Actions. |
| `APP_URL` | var | yes | Public origin used in links, CDN URLs and checkout redirects. |
| `APP_ENV` | var | yes | `production` (the dev script overrides it to `development`). |
| `MAX_DAILY_RENDERS` | var | yes | Global daily render circuit breaker. 400 suits Workers Free; raise it (for example 50000) on Workers Paid. |
| `CF_ACCOUNT_ID` | var | optional | Account for the Browser Run REST fallback. |
| `DODO_ENV` | var | yes | `test` or `live`. |
| `DODO_PRODUCT_{STARTER,GROWTH,SCALE}_{MONTHLY,ANNUAL}` | var | for billing | Six Dodo product IDs; webhooks for any other product are ignored. |
| `DODO_PRODUCT_CREDITS_{300,1K,5K,25K}` | var | optional | One-time credit pack products ($9 / $19 / $79 / $299). Packs without an ID are hidden. |
| `RESEND_FROM_EMAIL` | var | for email | Verified sender, for example `RenderStamp <noreply@your-domain>`. |
| `INDEXNOW_KEY` | build env | optional | IndexNow key (or `apps/web/indexnow-key.txt`). |

Bindings (in `wrangler.jsonc`): `DB` (D1), `RENDERS_BUCKET` (R2), `BROWSER`
(Browser Run), `ASSETS` (static assets).

## Billing with Dodo Payments

1. In the Dodo dashboard (test mode first), create six subscription products: Starter, Growth and Scale, each monthly and annual ($19/$190, $79/$790, $199/$1,990).
2. Put their IDs in the six `DODO_PRODUCT_*` vars.
3. Add a webhook endpoint `https://<your-domain>/api/webhooks/dodo` with the subscription events (`subscription.active`, `.renewed`, `.plan_changed`, `.unpaused`, `.past_due`, `.paused`, `.on_hold`, `.cancelled`, `.expired`, `.failed`) and store its signing secret as `DODO_WEBHOOK_SECRET`.
4. Run a test checkout from `/app/billing`, confirm the plan changes, then repeat with live keys and `DODO_ENV=live`.
5. Credit packs (optional, recommended): create four one-time products, 300 credits ($9, the impulse starter pack), 1,000 credits ($19), 5,000 credits ($79) and 25,000 credits ($299), put their IDs in `DODO_PRODUCT_CREDITS_300`, `_1K`, `_5K` and `_25K`, and add `payment.succeeded` and `refund.succeeded` to the webhook events. Pack credits never expire and are used after the monthly credits.

Usage alerts: with `RESEND_API_KEY` set, the hourly Cron Trigger emails the workspace owner at 80% and 100% of the monthly credits, with links to upgrade or buy a pack (at most once per threshold per month).

Daily circuit breaker: at the default `MAX_DAILY_RENDERS=400` (Workers Free limits) everyone is capped. When you move to Workers Paid and raise it, paying workspaces are never blocked by it; only Free workspaces are.

Webhooks are verified with Standard Webhooks HMAC-SHA256, deduplicated by
`webhook-id`, and matched to a workspace by metadata, subscription ID,
customer ID or email.

## Static SEO site

`pnpm --filter @rendercraft/web build` runs `vite build` (Studio into
`public/app`) and then `build-seo.ts`, which writes:

| Output | Served at |
| --- | --- |
| `index.html`, `pricing.html`, `docs.html`, `tools.html`, `tools/<slug>.html`, `vs.html`, `vs/<slug>.html`, `integrations.html`, `integrations/<slug>.html`, `privacy.html`, `terms.html`, `refund.html` | `/`, `/pricing`, `/docs`, ... (no trailing slash) |
| `pricing.md`, `docs.md`, `mcp.md`, `vs/<slug>.md` | Markdown mirrors linked from `/llms.txt` |
| `assets/site.css`, `assets/free-tool-runtime.js`, `assets/previews/*.html`, `favicon.svg` | Shared assets |
| `sitemap.xml`, `robots.txt` | Crawlers |
| `_headers` | Security, cache and canonical headers for static responses (not served) |
| `<INDEXNOW_KEY>.txt` | IndexNow ownership proof (only when a key is configured) |

Pages are written as `<path>.html` (not `<path>/index.html`) because Workers
Static Assets' default `html_handling` serves `file.html` at `/file` but
redirects `/folder` to `/folder/`. This keeps every canonical URL a direct 200.

The generator fails the build (and writes nothing) on catalog errors,
duplicate or Worker-owned paths, broken internal links, invalid JSON-LD or
invalid Markdown mirrors. It never touches `public/app`, only rewrites files
whose content changed, and removes files it generated earlier that are no
longer produced (tracked in `apps/web/node_modules/.cache/renderstamp-seo`).

### IndexNow

```bash
node -e "console.log(require('node:crypto').randomBytes(16).toString('hex'))"
```

Save the key to `apps/web/indexnow-key.txt` (it is public by design, so it can
be committed), run `pnpm run deploy`, then:

```bash
pnpm --filter @rendercraft/web indexnow -- --dry-run
pnpm --filter @rendercraft/web indexnow
pnpm --filter @rendercraft/web indexnow -- --since 2026-12-14
```

The script checks that `https://<domain>/<key>.txt` is live before submitting
and retries rate-limited requests. Google does not use IndexNow; submit the
sitemap in Google Search Console.

## Operations

- **Logs:** `pnpm exec wrangler tail` (from `apps/worker`) or Workers Observability in the dashboard. Requests carry `X-Request-Id`.
- **Usage and cost:** Browser time per render is recorded from `X-Browser-Ms-Used` in `usage_monthly.browser_ms_total`.
- **Circuit breaker:** `MAX_DAILY_RENDERS` caps renders across all workspaces per UTC day.
- **Housekeeping:** a daily Cron Trigger (03:17 UTC, `triggers.crons` in `wrangler.jsonc`) deletes expired sessions, magic links, rate-limit windows, OAuth codes and tokens, and webhook ids older than 90 days. Logs appear under `source: "housekeeping"`.
- **Backups:** `pnpm exec wrangler d1 export renderstamp-db --remote --output backup.sql`.
- **Secret rotation:** `pnpm exec wrangler secret put <NAME>` updates the value for the live Worker; rotate any key that was exposed.
- **Rollback:** `pnpm exec wrangler rollback` returns to the previous Worker version.

## Security model

- API keys: 32 random bytes (`rc_live_...`), stored only as SHA-256, compared in constant time, accepted only in `Authorization: Bearer` or `X-API-Key` headers. Keys in query strings are rejected.
- Passwords and form passcodes: PBKDF2-SHA256, 100,000 iterations, 16-byte salt.
- Sessions: `rc_session` cookie, HttpOnly, Secure, SameSite=Lax, Path=/api, plus Origin checks on unsafe methods.
- Rendering: HTML sanitized, private-network URLs blocked inside Chromium, 512 KB payloads, 2400x2400 viewport, 15 s timeout, `redirect: "error"` on outbound webhooks.
- Quotas: atomic credit reservation in D1 with refunds on renderer failure.
- Static pages: strict Content-Security-Policy, no inline scripts, `_headers` hardening.

## Troubleshooting

| Symptom | Cause and fix |
| --- | --- |
| `/app` returns 503 "The Studio is not built" | Run `pnpm run build` (or `pnpm --filter @rendercraft/web build:studio`). |
| `/` returns 404 locally | The SEO site is not built yet: run `pnpm run build`. |
| Renders fail with `RENDER_FAILED` locally | Local Browser Run is unavailable on your machine; set `CF_ACCOUNT_ID` and `CF_API_TOKEN` to use the REST fallback, or test rendering after deploying. |
| `429 UPSTREAM_RATE_LIMITED` | Workers Free allows one Browser Run Quick Action every 10 seconds. Upgrade to Workers Paid for production traffic. |
| `pnpm deploy` prints pnpm help or deploys nothing | Use `pnpm run deploy`. |
| SEO build fails with "links to ..." | A template links to a page that is not generated; fix the link or the catalog entry named in the message. |
| PowerShell refuses to run `apply-batch*.ps1` | `powershell -ExecutionPolicy Bypass -File .\apply-batchX.ps1`. |

## Roadmap (v1.1)

- Batch 11: 8 more built-in templates (16 total)
- Batch 12: 8 more English and 12 localized (DE, ES, FR) free tools
- Batch 13: `n8n-nodes-renderstamp` community node and importable workflows
- Batch 14: OAuth 2.1 with PKCE for the Claude.ai and ChatGPT connector directories
