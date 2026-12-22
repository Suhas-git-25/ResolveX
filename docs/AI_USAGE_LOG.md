# Code0 AI Development Usage Log

This log documents concrete AI-assisted development activities for the **Frigga Cloud Software Developer Intern** assessment, grounded in the repository's actual approved Code0 plans (`.code0/tasks/`) and verified code changes.

> Personal reflection prompts at the bottom are left intentionally open for the repository owner to fill in with their own observations—do not claim manual actions you did not perform.

---

## Activity 1 — Project Foundation & Modular Architecture (Phase 0)
- **Code0 Plan Reference:** `.code0/tasks/6b263b1e1e966c2ba1d4dccc.md`
- **Development Task:** Initialize the MERN project structure (`client/` with Vite + React, `server/` with Express + Mongoose), environment validation, `/api/v1/health` readiness endpoint, security middleware, and root npm scripts.
- **Prompt / Instruction Given:** Read and preserve the initial starter documentation, scaffold the React/Vite frontend and modular Express/Mongoose backend, configure MongoDB URI validation, health-check and security middleware, and add Phase 0 automated tests.
- **Files Generated / Modified:** `package.json`, `client/package.json`, `client/vite.config.js`, `client/src/App.jsx`, `client/src/components/ApiConnectionStatus.jsx`, `client/src/services/healthApi.js`, `server/src/app.js`, `server/src/server.js`, `server/src/config/{env,database,validation}.js`, `server/src/controllers/health{Controller,Response}.js`, `server/tests/{foundation,http}.test.js`.
- **How Code0 Assisted:** Generated clean vertical layering (routes → controllers → services → models), Helmet/CORS/rate-limiter wiring, and health API tests separating API reachability from DB connectivity.
- **Independent Review:** Verified `.gitignore` excludes `.env`, `node_modules/`, and `dist/`; checked graceful shutdown and that `/api/v1/health` returns HTTP `503` without leaking credentials when disconnected.
- **Testing:** Ran `foundation.test.js` and `http.test.js` (automated) plus `vite build`.
- **Problems Discovered & Corrections:** Later during local setup, `npm run dev` failed because `concurrently` wasn't installed in the root `node_modules`, and `client/.env` was missing locally. Created gitignored `client/.env` and updated setup docs to clearly show running `dev:server` and `dev:client` separately or installing root deps first.
- **Final Outcome:** Stable MERN foundation with clean health checks, validation, and passing foundation tests.

---

## Activity 2 — Authentication, Sessions & Role-Based Authorization (Phase 1)
- **Code0 Plan Reference:** `.code0/tasks/6b2643a718b0984e771357be.md`
- **Development Task:** Implement secure registration, login, logout, current-user lookup (`/auth/me`), HttpOnly JWT cookies, role-based access control (`user` / `admin`), CSRF `Origin` protection, and safe admin seeding.
- **Prompt / Instruction Given:** Implement ResolveX Phase 1 authentication and authorization per detailed requirements, preserving Phase 0 functionality without starting issue CRUD.
- **Files Generated / Modified:** `server/src/models/User.js`, `server/src/auth/{cookies,schemas,service}.js`, `server/src/controllers/authController.js`, `server/src/middleware/auth.js`, `server/scripts/seedAdmin.js`, `server/tests/auth.test.js`, `client/src/auth/{AuthContext,authState,authState.test}.*`, `client/src/components/AuthRoutes.jsx`, `client/src/pages/AuthPages.jsx`.
- **How Code0 Assisted:** Built bcrypt hashing (12 rounds), `select: false` for `passwordHash`, strict Zod `.strict()` registration/login schemas forcing `role: 'user'`, HttpOnly cookies, and `requireAuth` / `requireRole` / `requireSameOrigin` middleware.
- **Independent Review:** Confirmed public registration rejects `role: 'admin'` escalation and unknown fields, `passwordHash` never appears in responses, and `seedAdmin.js` refuses to promote an existing non-admin account.
- **Testing:** Ran `server/tests/auth.test.js` and `client/src/auth/authState.test.js` verifying duplicate emails (`409`), bad credentials (`401`), invalid/missing cookies (`401`), CSRF origin rejection (`403`), and role enforcement (`403`).
- **Problems Discovered & Corrections:**
  1. `authController.js` previously masked Zod validation details behind generic `'Request validation failed'`—updated to return the specific first field message.
  2. `server/.env.example` held a non-empty placeholder `JWT_SECRET`—cleared it and generated a 96-char random secret in local `server/.env`.
  3. Leftover CSS rule `.account > .signin, .account > .button-dark { display: none; }` hid header Sign in / Get Started buttons after the navbar consolidation—removed the rule so auth CTAs are clearly visible.
- **Final Outcome:** Secure cookie-based auth & RBAC verified on both backend and frontend.

---

## Activity 3 — Issue Management CRUD, Search, Filtering & Soft Delete (Phase 2)
- **Code0 Plan Reference:** `.code0/tasks/6b26496b1e966c2ba1d4ecad.md`
- **Development Task:** Implement the `Issue` model, strict validation, create/list/detail/edit/soft-delete APIs, search/filter/pagination, and frontend `IssueFeed`, `CreateIssue`, `IssueDetails`, and `MyIssues` pages.
- **Prompt / Instruction Given:** Implement ResolveX Phase 2 issue management: issue model and APIs, authorization and soft deletion, frontend pages, and tests while preserving Phases 0–1.
- **Files Generated / Modified:** `server/src/models/Issue.js`, `server/src/issues/{schemas,service}.js`, `server/src/controllers/issueController.js`, `server/src/routes/issueRoutes.js`, `server/tests/issues.test.js`, `client/src/components/{IssueFeed,IssueCard,FilterBar,SearchBar,Pagination}.jsx`, `client/src/pages/{CreateIssue,IssueDetails,MyIssues}.jsx`, `client/src/services/issueApi.js`, `client/src/issues/feedState.*`.
- **How Code0 Assisted:** Implemented regex-escaped safe search, whitelisted query parameters, soft deletion (`isDeleted`, `deletedAt`), owner-only editing while `open`, and responsive feed/detail components.
- **Independent Review:** Verified regular users cannot alter `status`, `priority`, `assignedTo`, `department`, or `reporter`, and soft-deleted issues are excluded from list and detail queries.
- **Testing:** Ran `server/tests/issues.test.js` (17 tests) and `client/src/issues/feedState.test.js`.
- **Problems Discovered & Corrections:** Added client-side trimmed validation + character counters on `CreateIssue.jsx` and `IssueDetails.jsx` (previously spaces-only titles bypassed native HTML `minLength`), synced `SearchBar` state on external resets, and exposed `assignedTo`, `department`, and `resolvedAt` on public issue details.
- **Final Outcome:** Complete issue lifecycle working end-to-end with strict server-side validation.

---

## Activity 4 — Voting, Public Comments & Append-Only Activity Log (Phase 3)
- **Code0 Plan Reference:** `.code0/tasks/6b264e241b66acaa64ce6e4c.md`
- **Development Task:** Implement normalized `IssueVote`, `Comment`, and append-only `ActivityLog` collections with optional MongoDB transaction support, safe actor projections, and frontend interaction components.
- **Prompt / Instruction Given:** Implement Phase 3 community interactions and activity tracking (votes, public comments, chronological activity timeline, tests, and docs) preserving Phases 0–2.
- **Files Generated / Modified:** `server/src/models/{IssueVote,Comment,ActivityLog}.js`, `server/src/interactions/{activityService,schemas,service}.js`, `server/src/controllers/interactionController.js`, `server/src/routes/commentRoutes.js`, `server/tests/interactions.test.js`, `client/src/components/{VoteButton,VoteCount,CommentForm,CommentList,CommentCard,ActivityTimeline}.jsx`.
- **How Code0 Assisted:** Designed unique compound index `{ issue: 1, user: 1 }` on `IssueVote` to prevent duplicate votes under concurrency, `withOptionalTransaction()` with standalone compensation fallback, and server-only activity authoring.
- **Independent Review:** Verified deleted issues reject votes/comments, comment creation cannot set `visibility: 'internal'`, only comment author or admin can delete comments, and `ActivityLog` has no public mutation endpoints.
- **Testing:** Ran `server/tests/interactions.test.js` (21 tests covering concurrent voting, toggling, moderation, visibility, and chronological activity).
- **Problems Discovered & Corrections:** Assignment activity logs previously recorded `{ assignment: 'changed' }` instead of structured `{ from, to }` details—upgraded in Phase 4 to log exact assignee display names and department transitions so `ActivityTimeline.jsx` renders clear diffs.
- **Final Outcome:** Normalized, race-safe community interactions with full audit trail.

---

## Activity 5 — Admin Dashboard, Centralized Transitions & Deployment Hardening (Phases 4–6)
- **Development Task:** Build the role-protected Admin Dashboard & Issue Management console, centralize status transitions, resolve all `npm audit` vulnerabilities, write full workflow integration tests, fix MongoDB Atlas connectivity, and prepare Render/Vercel deployment configs.
- **Files Generated / Modified:** `server/src/admin/{statusTransitions,schemas,service}.js`, `server/src/controllers/adminController.js`, `server/src/routes/adminRoutes.js`, `server/scripts/seedDemo.js`, `server/tests/{admin,integration}.test.js`, `client/src/components/admin/*.jsx`, `client/src/pages/{AdminDashboard,AdminIssueManagement,AdminIssueDetails}.jsx`, `client/src/components/ErrorBoundary.jsx`, `client/src/pages/{admin,polish}.test.jsx`, `render.yaml`, `client/vercel.json`.
- **How Code0 / Assistant Helped:** Implemented MongoDB `$facet` aggregations, inline SVG charts (zero extra chart bundle bloat), centralized status transition guards shared by both `/admin/issues/:id/status` and `/issues/:id`, Vitest + RTL test setup, and production deployment configs.
- **Independent Review & Debugging:**
  - **MongoDB Atlas connection failure:** Diagnosed two distinct issues hidden by generic startup logging—(1) placeholder `<...>` brackets and unencoded `@` in `MONGODB_URI` causing `MongoParseError`, and (2) Atlas Network Access IP whitelist rejection (`SSL alert number 80`). Fixed URI encoding, added credential-syntax validation in `validation.js`, and added URI-redacted startup error logging in `server.js`.
  - **Security audit remediation:** Upgraded `mongodb-memory-server` to `^12.1.0` and added `"overrides": { "minimatch": "^11.0.20" }` in `server/package.json`, reducing total vulnerabilities from **5 (2 moderate, 3 critical)** to **0** in both `server` and `client`.
  - **Deployment readiness:** Added `trust proxy`, `validateClientOrigin` trailing-slash normalization, cross-site cookie docs (`SameSite=None; Secure`), `100kb` JSON body limit, `CastError` handling, `resolveApiBaseUrl()` supporting `VITE_API_BASE_URL` / `VITE_API_URL`, and `client/vercel.json` SPA rewrites.
- **Testing:** Verified 66 backend tests (including full 10-step User + 10-step Admin integration test in `integration.test.js`), 12 frontend `node --test` unit tests, 8 Vitest/RTL component tests, `vite build`, live Atlas connection, and demo seeding (`seedDemo.js`).
- **Final Outcome:** Feature-complete, zero-vulnerability MERN application pushed to `main` and ready for Render & Vercel deployment.

---

## Personal Reflection
- **Where Code0 saved the most time:** Scaffolding repetitive vertical slices consistently across Phases 0–4—Express routes, Zod validation schemas, Mongoose indexes, React form/list boilerplate, and thorough test suites—while keeping the architecture clean and modular.
- **One suggestion I rejected or changed and why:** Avoided adding a heavy third-party charting library on the Admin Dashboard and built lightweight inline SVG/CSS charts instead, keeping the client bundle smaller and avoiding unnecessary dependencies/vulnerabilities. Similarly, instead of running `npm audit fix --force` blindly, I upgraded only `mongodb-memory-server` and pinned `minimatch` via `overrides`, verifying compatibility with `nodemon` and tests.
- **One bug I caught during manual testing:** Three real issues surfaced during hands-on testing: (1) a leftover CSS rule (`.account > .signin, .account > .button-dark { display: none; }`) hid the Sign in and Get Started buttons in the consolidated header; (2) MongoDB Atlas rejected the connection due to placeholder `<...>` brackets, an unencoded `@`, and missing IP whitelist entries; and (3) production sign-in initially failed on Vercel because Render's `CLIENT_ORIGIN` was still set to `http://localhost:5173` and a hardcoded `PORT=5000` overrode Render's port `10000`. Also spotted `"All categorys"` / `"All statuss"` / `"All prioritys"` dropdown typos during screenshot review.
- **What I understand better now:** How cross-site cookie authentication works in real deployments (`SameSite=None; Secure`, exact `CLIENT_ORIGIN` matching for CORS + CSRF checks, and `trust proxy` behind Render), why centralized server-side authorization and status-transition guards matter more than UI restrictions, and how to design normalized MongoDB collections (`IssueVote`, `Comment`, `ActivityLog`) with unique indexes and aggregation pipelines.
- **Known limitation of AI-assisted development:** AI tools can generate clean individual files quickly, yet still miss integration mismatches across environments—such as leftover CSS rules from earlier phases, swallowed database error messages, deployment port/origin mismatches, or stale documentation. Independent testing, live smoke tests, and reading diffs remain essential before shipping.
