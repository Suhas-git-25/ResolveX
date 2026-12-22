# ResolveX — Community Issue Reporting & Resolution Platform

![Stack](https://img.shields.io/badge/Stack-MERN-235d43?style=flat-square)
![Node](https://img.shields.io/badge/Node.js-%3E%3D22.12-339933?style=flat-square)
![React](https://img.shields.io/badge/React-19-61dafb?style=flat-square&logo=react&logoColor=111)
![Express](https://img.shields.io/badge/Express-5.3-000000?style=flat-square)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas%20%2F%20Mongoose%209-47A248?style=flat-square)
![Tests](https://img.shields.io/badge/Tests-86%20Automated-235d43?style=flat-square)
![Audit](https://img.shields.io/badge/npm%20audit-0%20vulnerabilities-success?style=flat-square)

**ResolveX** is a full-stack MERN community issue-reporting and resolution platform built for the **Frigga Cloud Software Developer Intern** assessment. Residents and team members can report problems, support existing reports through voting, discuss progress via comments, and track every state change on a chronological activity timeline. Administrators manage triage through a dedicated, role-protected dashboard with live database statistics, centralized status transitions, priority management, and user/department assignment.

- **GitHub Repository:** https://github.com/Suhas-git-25/ResolveX
- **Live Frontend (Vercel):** https://resolve-x-rho.vercel.app
- **Live Backend API (Render):** https://resolvex-fe6o.onrender.com/api/v1
- **API Health Check:** https://resolvex-fe6o.onrender.com/api/v1/health

---

## Problem Statement

In campuses, residential communities, and small organizations, operational issues (broken lights, network outages, water leaks, potholes) are often reported over informal chats or verbal messages. Reports get lost, ownership is unclear, duplicates pile up, and reporters cannot see whether any action is being taken. ResolveX replaces ad-hoc tracking with one structured, transparent, role-based workflow.

## Project Objectives

- Let community members report issues with structured validation in under two minutes.
- Provide searchable, filterable, paginated issue browsing with one-vote-per-user support.
- Enable public discussion threads with author/admin moderation.
- Enforce centralized, server-side status transitions (`open → under_review → in_progress → resolved / rejected`).
- Give administrators a live dashboard backed by MongoDB aggregations for triage, priority, and assignment.
- Record every material action in an append-only, server-authored `ActivityLog`.
- Demonstrate disciplined engineering and documented **Frigga Code0** usage with independent verification.

---

## Key Features

| Area | Features |
|---|---|
| **Authentication & RBAC** | Register, login, logout, HttpOnly JWT cookie sessions, bcrypt password hashing (12 rounds), strict `user` / `admin` roles, CSRF `Origin` check on unsafe methods, safe admin seed script (`seed:admin`) |
| **Issue Management** | Create, browse, search (title/description), filter (category, status, priority, location), paginate, edit own open issues, soft deletion (`isDeleted` + `deletedAt`), `My Issues` view |
| **Community Interactions** | One-vote-per-user toggle (`IssueVote` unique compound index), public comments (1–800 chars, author/admin delete), chronological append-only `ActivityLog` |
| **Admin Dashboard** | Live MongoDB `$facet` KPI cards (Total, Open, Under Review, In Progress, Resolved, Rejected, High & Urgent), inline SVG status donut & priority/category bar charts, recently reported & recently resolved lists |
| **Admin Triage** | Search, filter (category, status, priority, department), sort (`newest`, `oldest`, `priority`), centralized status transition validator with `resolvedAt` tracking, priority updates, user assignment/unassignment, department updates, comment moderation |
| **UX & Reliability** | Responsive landing page with live DB preview & **Get Started / Sign in** CTAs, sticky mobile-friendly navbar, global React `ErrorBoundary`, trimmed client + server validation, loading/empty/error states, confirmation dialogs |
| **Security & Quality** | Helmet headers, strict CORS + `CLIENT_ORIGIN` validation, `trust proxy` for Render, `express-rate-limit` (named export), `100kb` JSON payload limit, Zod `.strict()` schemas blocking mass assignment, safe user projections (`passwordHash` never exposed), `0` npm vulnerabilities |

---

## Technology Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 19, Vite 7, React Router 7, Axios |
| **Backend** | Node.js (>=22.12), Express 5, Mongoose 9 |
| **Database** | MongoDB Atlas (cloud) / local MongoDB |
| **Auth & Security** | JWT (`jsonwebtoken`), `bcryptjs`, `cookie-parser`, `helmet`, `cors`, `express-rate-limit`, Zod 4 |
| **Testing** | Node.js test runner (`node --test`), Supertest, `mongodb-memory-server` 12, Vitest 5, React Testing Library, jsdom |
| **Hosting (configured)** | MongoDB Atlas (DB), Render (`render.yaml`, API), Vercel (`client/vercel.json`, SPA) |
| **AI Assistant** | Frigga Code0 (documented in [docs/AI_USAGE_LOG.md](docs/AI_USAGE_LOG.md)) |

---

## Application Architecture

```mermaid
flowchart LR
  Browser["React + Vite SPA (Vercel)"] -- "HTTPS JSON + HttpOnly JWT Cookie" --> API["Express 5 API (Render)"]
  API --> MW["Helmet · CORS · Rate Limit · Auth · Role · Origin"]
  MW --> CTRL["Thin Controllers (Zod Validation)"]
  CTRL --> SVC["Services (Transitions · Aggregations · Transactions)"]
  SVC --> DB[("MongoDB Atlas (Mongoose 9)")]
```

Key architectural principles:
- **Zero client-side DB access:** All reads/writes flow through validated `/api/v1/*` endpoints.
- **Defense in depth:** Frontend route guards (`ProtectedRoute`, `AdminRoute`) improve UX, while `requireAuth`, `requireRole('admin')`, and `requireSameOrigin` enforce authorization server-side.
- **Normalized interaction collections:** `IssueVote`, `Comment`, and `ActivityLog` live in separate collections rather than unbounded arrays inside `Issue`.
- **Transaction-aware consistency:** Multi-document mutations use MongoDB transactions when supported (Atlas M0 / replica sets) and ordered writes with best-effort compensation on standalone servers.

---

## Project Folder Structure

```text
ResolveX/
├── client/                         # React + Vite frontend
│   ├── src/
│   │   ├── admin/                  # Admin state helpers & unit tests
│   │   ├── auth/                   # AuthContext, reducer, route guards & tests
│   │   ├── components/             # Shared UI (Feed, Vote, Comment, Timeline, ErrorBoundary)
│   │   │   └── admin/              # AdminLayout, Sidebar, Header, Charts, Controls
│   │   ├── issues/                 # Feed state helpers & unit tests
│   │   ├── pages/                  # Auth, CreateIssue, IssueDetails, MyIssues, Admin*
│   │   ├── services/               # Axios client, API wrappers & tests
│   │   └── test/                   # Vitest + RTL setup
│   ├── .env.example
│   ├── vercel.json                 # SPA rewrite for Vercel
│   ├── vite.config.js
│   └── vitest.config.js
├── server/                         # Express + Mongoose backend
│   ├── scripts/
│   │   ├── seedAdmin.js            # Idempotent admin account seeder
│   │   └── seedDemo.js             # Idempotent demo users, issues, votes, comments & activity
│   ├── src/
│   │   ├── admin/                  # Status transition policy, Zod schemas, dashboard service
│   │   ├── auth/                   # Cookie config, Zod schemas, bcrypt/JWT service
│   │   ├── config/                 # env.js, database.js, validation.js
│   │   ├── controllers/            # Thin HTTP controllers
│   │   ├── interactions/           # Votes, comments, append-only activity service
│   │   ├── issues/                 # Issue schemas & service
│   │   ├── middleware/             # auth, errorHandler, notFound, rateLimiters
│   │   ├── models/                 # User, Issue, IssueVote, Comment, ActivityLog
│   │   ├── routes/                 # health, auth, issues, comments, admin
│   │   ├── app.js
│   │   └── server.js               # Startup, DB connect logging & graceful shutdown
│   ├── tests/                      # foundation, http, auth, issues, interactions, admin, integration
│   ├── .env.example
│   └── package.json
├── docs/                           # PRD, Architecture, Data Model, API Spec, Setup, Test Plan, AI Log
├── prompts/PROMPTS.md
├── .code0/tasks/                   # Approved Code0 phase task records
├── render.yaml                     # Render backend Blueprint
├── package.json
└── README.md
```

---

## Installation & Local Development

### Prerequisites
- Node.js **22.12+** and npm
- MongoDB Atlas cluster (free M0 tier) or local MongoDB

### 1. Install dependencies
```bash
npm install --prefix server
npm install --prefix client
```

### 2. Configure environment variables
Copy the example templates (never commit `.env` files):

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

#### Backend (`server/.env`)
| Variable | Required | Default / Example | Description |
|---|---|---|---|
| `MONGODB_URI` | Yes | `mongodb+srv://...` | Atlas or local MongoDB URI (encode `@` as `%40`, omit `< >`) |
| `JWT_SECRET` | Yes (prod) | 32+ random chars | Signs JWT cookies (dev falls back locally if unset) |
| `PORT` | No | `5000` | Server port |
| `NODE_ENV` | No | `development` | Set `production` on Render |
| `CLIENT_ORIGIN` | Yes (prod) | `http://localhost:5173` | Allowed origin for CORS & CSRF `Origin` checks |
| `JWT_EXPIRES_IN` | No | `1d` | JWT expiry duration |
| `COOKIE_SAME_SITE` | No | `lax` | Use `none` for cross-site Vercel ↔ Render production |
| `COOKIE_SECURE` | No | `false` | Required `true` when `COOKIE_SAME_SITE=none` or in prod |
| `TRUST_PROXY` | No | `false` (dev) / `1` (prod) | Express `trust proxy` setting |
| `ADMIN_EMAIL` | Seed | — | Admin email for `seed:admin` |
| `ADMIN_PASSWORD` | Seed | — | Admin password for `seed:admin` |

#### Frontend (`client/.env`)
| Variable | Required | Example | Description |
|---|---|---|---|
| `VITE_API_BASE_URL` | Yes (prod) | `http://localhost:5000/api/v1` | Backend API base URL including `/api/v1` |
| `VITE_API_URL` | Alias | — | Supported fallback alias for `VITE_API_BASE_URL` |

### 3. Optional: Seed demo data
Populate your database idempotently with 8 realistic issues across all categories/statuses/priorities plus votes, comments, and activity history:

```bash
npm run seed:demo --prefix server
```

| Role | Demo Email | Demo Password |
|---|---|---|
| Admin | `admin@resolvex.demo` | `AdminDemo123!` |
| User | `maya@resolvex.demo` | `UserDemo123!` |
| User | `arjun@resolvex.demo` | `UserDemo123!` |

*(For production, run `npm run seed:admin --prefix server` with strong `ADMIN_EMAIL` and `ADMIN_PASSWORD` values instead of public demo credentials.)*

### 4. Run locally
Start backend and frontend in separate terminals:

```bash
# Terminal 1 — Express API (http://localhost:5000)
npm run dev:server

# Terminal 2 — Vite React client (http://localhost:5173)
npm run dev:client
```

*(Install root dev dependencies with `npm install` if you want to run both together via `npm run dev`.)*

---

## API Overview (`/api/v1`)

| Domain | Method | Endpoint | Auth | Purpose |
|---|---|---|---|---|
| **Health** | `GET` | `/health` | Public | API & database readiness (`200` / `503`) |
| **Auth** | `POST` | `/auth/register` | Public | Register user account (`role` forced to `user`) |
| | `POST` | `/auth/login` | Public | Authenticate & issue HttpOnly JWT cookie |
| | `GET` | `/auth/me` | User | Return current authenticated user |
| | `POST` | `/auth/logout` | User | Clear auth cookie |
| **Issues** | `GET` | `/issues` | Public | List, search, filter & paginate active issues |
| | `GET` | `/issues/mine` | User | List authenticated user's reports |
| | `POST` | `/issues` | User | Create issue (status `open`, priority `medium`) |
| | `GET` | `/issues/:id` | Public | Get issue details with safe reporter/assignee names |
| | `PATCH` | `/issues/:id` | Owner / Admin | Edit open issue (owner) or moderate (admin) |
| | `DELETE` | `/issues/:id` | Owner / Admin | Soft-delete issue |
| **Community** | `GET` | `/issues/:id/votes` | User | Vote count and current user's vote state |
| | `POST` | `/issues/:id/vote` | User | Toggle one vote per user per issue |
| | `GET` | `/issues/:id/comments` | Public | List paginated public comments |
| | `POST` | `/issues/:id/comments` | User | Add public comment (1–800 chars) |
| | `DELETE` | `/comments/:commentId` | Author / Admin | Delete comment |
| | `GET` | `/issues/:id/activity` | User | Chronological paginated activity timeline |
| **Admin** | `GET` | `/admin/dashboard` | Admin | Live aggregated KPIs, breakdowns & recent issues |
| | `GET` | `/admin/issues` | Admin | Search, filter (`department`, etc.), sort & paginate |
| | `GET` | `/admin/issues/:id` | Admin | Admin issue details |
| | `PATCH` | `/admin/issues/:id/status` | Admin | Transition status via centralized policy |
| | `PATCH` | `/admin/issues/:id/priority` | Admin | Update priority |
| | `PATCH` | `/admin/issues/:id/assign` | Admin | Assign, reassign, or unassign user (+ optional dept) |
| | `PATCH` | `/admin/issues/:id/department` | Admin | Update or clear responsible department |
| | `GET` | `/admin/users` | Admin | Safe assignable user directory (no `passwordHash`) |

Full contract and transition policy: [docs/API_SPEC.md](docs/API_SPEC.md).

---

## Testing & Verification

```bash
# Run full suite (backend + frontend unit + Vitest React tests)
npm test

# Production client build
npm run build

# Security audits
npm audit --prefix server
npm audit --prefix client
```

**Latest recorded verification:**
- **Backend (`server/tests/`):** 66 tests across `foundation`, `http`, `auth`, `issues`, `interactions`, `admin`, and end-to-end `integration` (last clean full run: **66/66 passed**; note: after the UI-only landing page update, one local re-run hit a disk-space guard on `C:` with ~40 MB free for MongoDB's 500 MB minimum—no backend API logic changed).
- **Frontend unit tests (`node --test`):** **12/12 passed**
- **Frontend React tests (`vitest run`):** **8/8 passed**
- **Production build (`vite build`):** **Succeeded** (`client/dist`)
- **Security audits:** **0 vulnerabilities** in both `server` and `client`

---

## Deployment

Deployed live on:
- **Database:** MongoDB Atlas (M0 free tier)
- **Backend:** Render (`https://resolvex-fe6o.onrender.com`, configured via [render.yaml](render.yaml), `rootDir: server`, `healthCheckPath: /api/v1/health`)
- **Frontend:** Vercel (`https://resolve-x-rho.vercel.app`, configured via [client/vercel.json](client/vercel.json) SPA fallback rewrites)

Complete step-by-step instructions and troubleshooting live in [docs/SETUP.md](docs/SETUP.md).

---

## Screenshots

Real full-page captures from the live deployment (`https://resolve-x-rho.vercel.app`):

### Landing Page
![ResolveX Landing Page](docs/screenshots/landing.png)

### Issue Feed & Filters
![ResolveX Issue Feed](docs/screenshots/issue-feed.png)

### Issue Details, Voting, Comments & Activity Timeline
![ResolveX Issue Details](docs/screenshots/issue-details.png)

### Admin Dashboard & Live Charts
![ResolveX Admin Dashboard](docs/screenshots/admin-dashboard.png)

### Admin Issue Management Table
![ResolveX Admin Issue Management](docs/screenshots/admin-issues.png)

---

## Documentation

- [docs/PRD.md](docs/PRD.md) — Product requirements & acceptance criteria
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — System architecture, security & deployment topology
- [docs/DATA_MODEL.md](docs/DATA_MODEL.md) — MongoDB collections, schemas & indexes
- [docs/API_SPEC.md](docs/API_SPEC.md) — REST API contract & status transition policy
- [docs/IMPLEMENTATION_PLAN.md](docs/IMPLEMENTATION_PLAN.md) — Phase-by-phase build status
- [docs/TEST_PLAN.md](docs/TEST_PLAN.md) — Verification matrix & automated test coverage
- [docs/SETUP.md](docs/SETUP.md) — Local setup, env vars, Atlas/Render/Vercel deployment & troubleshooting
- [docs/AUTHENTICATION.md](docs/AUTHENTICATION.md) — Cookie & JWT auth details
- [docs/AI_USAGE_LOG.md](docs/AI_USAGE_LOG.md) — **Frigga Code0 usage log & independent engineering record**
- [prompts/PROMPTS.md](prompts/PROMPTS.md) — Development prompt notes

---

## Future Enhancements

- Similar-issue suggestion endpoint (`GET /api/v1/issues/similar`) using keyword/text-search overlap before submission.
- Image/attachment uploads via signed object storage (e.g., S3 / Cloudinary).
- Internal admin-only notes (`visibility: 'internal'`) and real-time updates/notifications.
- Department entity management and CSV/PDF reporting exports.
- CI pipeline (GitHub Actions) running tests, build, and `npm audit` on every push.
