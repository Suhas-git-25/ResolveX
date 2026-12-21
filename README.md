# ResolveX — Issue Reporting & Resolution Platform

ResolveX is a full-stack issue tracking platform for communities, campuses, apartments, and organizations. People can report problems, discover and support existing reports, follow progress, and communicate with the team responsible for resolving them.

## Product goals
- Make issue reporting simple and transparent.
- Reduce duplicate reports by surfacing similar issues.
- Give administrators a clear workflow for triage and resolution.
- Keep an auditable history of important changes.

## Stack
- Frontend: React, Vite, React Router, Axios
- Backend: Node.js, Express, Mongoose
- Database: MongoDB
- Backend tests: Node test runner and Supertest

## Quick start
Install dependencies in both applications:

```bash
npm install --prefix server
npm install --prefix client
```

Copy `server/.env.example` to `server/.env`, set `MONGODB_URI` and a random `JWT_SECRET` of at least 32 characters, and adjust `CLIENT_ORIGIN` if needed. Do not commit `.env` files or real credentials. See `docs/AUTHENTICATION.md` for cookie settings and the optional admin seed.

Copy `client/.env.example` to `client/.env` and set `VITE_API_BASE_URL` to the API base URL (by default, `http://localhost:5000/api/v1`).

Start both services together with:

```bash
npm run dev
```

Or run either service in a separate terminal:

```bash
npm run dev:server
npm run dev:client
```

The API listens on port 5000 by default and the Vite client prints its local URL. The API health check is `GET http://localhost:5000/api/v1/health`.

The frontend reads its API base URL from `VITE_API_BASE_URL` in `client/.env`; the example value is `http://localhost:5000/api/v1`. Its connection indicator checks the health endpoint and reports API reachability and database availability separately.

## Checks

```bash
npm test
npm run build
```

`npm test` runs the backend test suite, frontend state/API unit tests, and React component tests (Vitest + React Testing Library). `npm run build` creates the production client bundle in `client/dist`.

## Phase 4 — Admin Dashboard & Issue Administration
Authenticated administrators can open `/admin` to view live database-backed statistics and charts (total, open, under review, in progress, resolved, rejected, high & urgent, plus category/priority breakdowns and recently reported/resolved issues), manage issues at `/admin/issues` (search, category/status/priority/department filters, newest/oldest/priority sorting, pagination), and triage individual reports at `/admin/issues/:id` with centralized status transitions, priority updates, user assignment/unassignment, department updates, comment moderation, and activity timeline review. All `/api/v1/admin/*` endpoints enforce server-side authentication and `admin` role authorization.

## Phase 5 — UI/UX Polish, Security Hardening & Integration Testing
- Unified sticky responsive navigation bar with mobile menu drawer and live route links (no dead placeholder buttons).
- Client-side trimmed form validation and character counters across authentication, issue creation/editing, and comments.
- Global React `ErrorBoundary` fallback, `100kb` JSON body limit, `CastError` handling, specific Zod auth validation errors, and graceful shutdown timeout protection.
- Full end-to-end integration test (`server/tests/integration.test.js`) covering both the complete user journey and admin triage journey.
- Both `server` and `client` report **0 npm audit vulnerabilities** (`mongodb-memory-server` upgraded to `^12.1.0`, `minimatch` overridden to `^11.0.20`).

## Phase 6 — Cloud Database & Deployment Configuration
- **MongoDB Atlas:** Reads `MONGODB_URI` from environment; logs successful connection (`database: <name>`) and sanitized failures; validates URI format (`@` / `< >` checks).
- **Render backend ([render.yaml](render.yaml)):** Sets `trust proxy` in production, enforces explicit normalized `CLIENT_ORIGIN`, supports `healthCheckPath: /api/v1/health`, cross-site secure cookies (`COOKIE_SAME_SITE=none`, `COOKIE_SECURE=true`), and graceful shutdown with a 10s forced-exit guard.
- **Vercel frontend ([client/vercel.json](client/vercel.json)):** SPA fallback rewrite for nested/protected routes; supports `VITE_API_BASE_URL` or `VITE_API_URL` (trailing slashes normalized) with a `15s` request timeout for cold starts.
- See [docs/SETUP.md](docs/SETUP.md) for the complete MongoDB Atlas, Render, and Vercel deployment checklist and troubleshooting guide.

## Project documentation
- `docs/PRD.md` — requirements and acceptance criteria
- `docs/ARCHITECTURE.md` — system architecture and design decisions
- `docs/DATA_MODEL.md` — MongoDB collections and indexes
- `docs/API_SPEC.md` — REST API contract
- `docs/IMPLEMENTATION_PLAN.md` — phased build plan
- `docs/TEST_PLAN.md` — test scenarios
- `docs/AI_USAGE_LOG.md` — Code0 activity record
- `docs/SETUP.md` — local setup instructions
- `prompts/PROMPTS.md` — staged prompts for Code0

## MVP scope
Build authentication, issue reporting, issue listing/filtering, comments, voting, role-based admin actions, and activity history. Defer real-time updates, email, and advanced analytics until the MVP is stable.

Phase 3 adds one-vote-per-user toggling, public comments, and a server-authored chronological activity timeline. Votes use a unique issue/user index. MongoDB transactions are used when supported; standalone deployments use ordered writes with best-effort compensation and a documented crash window between a domain write and its activity event.
