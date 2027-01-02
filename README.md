# AgentPilot

**Your AI. Your Rules. Your Control.**

AgentPilot is a full-stack AI agent observability, governance, and human-in-the-loop control platform built for teams running tool-using agents in production. It tracks execution traces, enforces deterministic safety policies **outside the model prompt**, pauses high-risk actions for human sign-off, analyzes runs with Gemini, and exposes a REST API + TypeScript SDK for real external agents.

---

## Core Workflow

```
Observe ──▶ Understand ──▶ Govern ──▶ Approve ──▶ Improve
```

1. **Observe** — Capture structured, OpenTelemetry-inspired runs and step-by-step tool events in **Trace Explorer**.
2. **Understand** — Summarize execution behavior, root causes, latency bottlenecks, and quality scores (0–100) in **Intelligence Lab**.
3. **Govern** — Evaluate tool calls against deterministic workspace rules (`allow`, `require_approval`, `block`) with zero LLM involvement in permission decisions.
4. **Approve** — Hold sensitive actions (outbound email, schema drops, high-value refunds) in **Approvals** until a human reviewer approves or rejects them.
5. **Improve** — Track repeatable **Evaluation Datasets**, score trends over time, and immutable **Audit Center** records.

---

## Live Features vs. Demo Mode vs. Roadmap

| Area | Status | Notes |
| --- | --- | --- |
| Supabase Auth (Password + 6-digit Email OTP) | **Live** | Sign up, login, resend cooldown, workspace profile sync |
| Overview, Agents, Trace Explorer, Audit Center | **Live** | Backed by Supabase PostgreSQL with RLS; falls back cleanly to demo data when signed out |
| Deterministic Guardrail Engine & Policy CRUD | **Live** | Pure rule matcher (`block > require_approval > allow`), starter policies, violation log |
| Human-in-the-Loop Approvals Queue | **Live** | Approve/reject updates linked runs, events, and audit logs; external agents can poll decisions |
| Intelligence & Evaluation Lab | **Live** | Server-side Gemini (`gemini-helium`) structured analysis + persisted evaluations & datasets (falls back to a clearly labeled rule-based summary if `GEMINI_API_KEY` is unset) |
| External Agent API, Hashed API Keys & SDK | **Live** | `POST /api/v1/ingest`, `GET /api/v1/approvals/:id`, SHA-256 `api_keys` CRUD, `sdk/agentpilot-client.ts` |
| Simulated Demo Agent | **Demo Mode** | Clearly labeled sandbox generator for testing policies without an external agent |
| Unauthenticated Landing / Preview Dashboard | **Demo Data** | Illustrative metrics shown before signing in |
| Optional SMS/Mobile OTP, SSO/SAML, Streaming WebSockets | **Planned** | Future enhancements (requires external SMS/IdP providers) |

> **Governance Principle:** AgentPilot never claims to control unintegrated agents automatically. Policy enforcement occurs strictly inside integrated execution paths that call `POST /api/v1/ingest` or wrap actions with `AgentPilotClient`.

---

## Architecture

```
┌───────────────────────────┐        ┌──────────────────────────────────────┐
│ React 19 + TypeScript     │        │ Express Server (server.ts)           │
│ Vite + Tailwind CSS v4    │◀──────▶│  • Security headers & CORS allowlist │
│ Recharts + Framer Motion  │  /api  │  • GET  /api/health                  │
└─────────────┬─────────────┘        │  • POST /api/intelligence/analyze    │
              │                      │  • POST /api/v1/ingest (Bearer key)  │
              │ Anon key + RLS       │  • GET  /api/v1/approvals/:id        │
              ▼                      └──────────┬──────────────────┬────────┘
┌───────────────────────────┐                   │ service_role     │ GEMINI_API_KEY
│ Supabase (PostgreSQL/Auth)│◀──────────────────┘                  ▼
│  workspaces, profiles,    │                            ┌──────────────────┐
│  agents, agent_runs,      │                            │ Gemini API       │
│  events, approvals,       │                            │ (gemini-helium)  │
│  guardrail_policies,      │                            └──────────────────┘
│  policy_violations,       │
│  audit_logs, evaluations, │        ┌──────────────────────────────────────┐
│  evaluation_datasets,     │        │ External Agents (cURL / TS SDK)      │
│  api_keys (SHA-256 only)  │        │  Authorization: Bearer ap_live_...   │
└───────────────────────────┘        └──────────────────────────────────────┘
```

---

## Local Setup

### 1. Clone & Install

```bash
git clone <your-repo-url>
cd agentpilot
npm install
```

### 2. Configure Environment Variables

```bash
cp .env.example .env
```

Fill in:

- **Client-side (`VITE_*`, public and RLS-protected):** `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`
- **Server-only (never prefix with `VITE_`):** `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY` (optional), `ALLOWED_ORIGINS`, `APP_URL`

### 3. Apply Supabase SQL Patches (in order)

Run each script in your **Supabase Dashboard → SQL Editor**:

1. `supabase/schema.sql`
2. `supabase/fix_profile_trigger.sql` *(idempotent profile bootstrap)*
3. `supabase/fix_table_grants.sql` *(least-privilege `authenticated` grants)*
4. `supabase/phase3_patch.sql` *(`agent_runs` & `events`)*
5. `supabase/phase4_patch.sql` *(deterministic `guardrail_policies`, `approvals`, `policy_violations`)*
6. `supabase/phase5_patch.sql` *(`evaluations` & `evaluation_datasets`)*
7. `supabase/phase6_patch.sql` *(hashed `api_keys` + `service_role` ingestion grants)*

In **Supabase Authentication → Email Templates**, include `{{ .Token }}` in your Sign Up / Magic Link templates so users receive the 6-digit OTP code directly inside the app.

### 4. Run, Build & Test

```bash
npm run dev      # Start Express + Vite on http://localhost:3000
npm run lint     # TypeScript check (tsc --noEmit)
npm test         # Run Vitest unit & validation tests
npm run build    # Production Vite build into dist/
npm start        # Run production Express server (Node 22+)
```

---

## External Agent Integration (REST API & TypeScript SDK)

1. Sign in to AgentPilot and open **Settings → API Keys**.
2. Click **Generate API Key**, pick scopes (`ingest:events`, `approvals:read`), and copy the `ap_live_...` key shown **once** in the confirmation modal.
3. Call `POST /api/v1/ingest` before executing sensitive tools:

```bash
curl -X POST "http://localhost:3000/api/v1/ingest" \
  -H "Authorization: Bearer $AGENTPILOT_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "agent_id": "billing-agent-prod",
    "agent_name": "Billing Support Agent",
    "run_id": "run-external-001",
    "event_type": "tool_request",
    "tool_name": "payments.refund",
    "action_name": "Refund order #1042",
    "status": "succeeded",
    "latency_ms": 145,
    "risk_level": "high",
    "metadata": { "order_id": "1042", "amount_usd": 240 }
  }'
```

The endpoint returns a deterministic decision (`allow`, `block`, or `require_approval` with `approval_id`). Use the zero-dependency SDK (`sdk/agentpilot-client.ts`) and runnable example (`sdk/example-agent.ts`):

```bash
AGENTPILOT_API_KEY="ap_live_..." AGENTPILOT_BASE_URL="http://localhost:3000" npx tsx sdk/example-agent.ts
```

When an action returns `require_approval`, `pilot.waitForApproval(approvalId)` polls `GET /api/v1/approvals/:id` until a human reviewer resolves it in **Approvals**.

---

## Deployment

### Backend on Render (`render.yaml`)
- Runtime: Node 22+, Build: `npm install && npm run build`, Start: `npm start`
- Health check: `/api/health`
- Set `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `ALLOWED_ORIGINS`, `APP_URL`, and `ENFORCE_FRAME_OPTIONS=true` in Render's Environment tab.

### Frontend on Vercel (`vercel.json`)
- Build: `npm run build`, Output: `dist`
- Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Vercel Project Settings.
- Add your Vercel domain to `ALLOWED_ORIGINS` on the backend and to Supabase **URL Configuration → Redirect URLs**.

---

## Security Safeguards

- **Hashed API Keys Only** — Plaintext `ap_live_` keys are generated with CSPRNG entropy, shown once, and never stored; Postgres holds only the SHA-256 `key_hash` and short display prefix, compared in constant time via `crypto.timingSafeEqual`.
- **Workspace Isolation (RLS)** — Every user-facing table enforces Row Level Security scoped to `auth.uid()` / workspace ownership, with `anon` revoked on private tables.
- **Server-Only Secrets** — `GEMINI_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY` stay strictly on the Express server and are never referenced in `src/` or `VITE_*` variables.
- **Automatic Redaction** — Secret patterns (`ap_live_`, `Bearer`, `sk_`, `sb_secret_`, `AIza`, JWTs, emails, SSNs) and private chain-of-thought keys (`chain_of_thought`, `thinking`, `reasoning_content`) are stripped before persistence and before Gemini calls.
- **Deterministic Governance** — Security decisions are evaluated solely by `evaluateActionPolicy` (priority: `block > require_approval > allow`), never delegated to an LLM.
- **Hardened Express Middleware** — `x-powered-by` disabled, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options: DENY` on `/api/*` (and globally when `ENFORCE_FRAME_OPTIONS=true`), strict `ALLOWED_ORIGINS` CORS allowlist, 256 KB JSON payload limit, and 60 req/min per-key rate limiting.

---

## License

MIT
