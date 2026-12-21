# ResolveX — Implementation Plan

Build in small vertical slices. Run the app and verify each phase before moving on.

## Phase 0 — Project foundation
- Create `client` with Vite React.
- Create `server` with Express.
- Add environment configuration and `.gitignore`.
- Add `/api/v1/health` endpoint.
- Connect Mongoose to MongoDB.
- Add README setup steps.
**Exit check:** client loads, API health endpoint responds, database connection succeeds.

## Phase 1 — Authentication
- User model and password hashing.
- Register/login endpoints.
- Auth middleware and `/auth/me`.
- React auth context and login/register forms.
- Protected routes.
**Exit check:** register, login, refresh/session strategy and logout behavior work; password hash never appears in API response.

## Phase 2 — Issue CRUD and feed
- Issue model and validation.
- Create/list/detail endpoints.
- Search, filters and pagination.
- Feed, report form and issue detail UI.
**Exit check:** create issue, see it in feed, filter it, open detail; invalid data is rejected server-side.

## Phase 3 — Votes, comments and activity
- Vote toggle service.
- Comment model and endpoints.
- Activity log model and creation service.
- UI for voting, comments and activity timeline.
**Exit check:** vote toggles once per user; comments persist; activity history is chronological.

## Phase 4 — Admin workflow
- Admin role and authorization middleware.
- Status/priority/assignment endpoints.
- Admin dashboard and issue management view.
- Enforce status transition rules.
**Exit check:** user role cannot access admin APIs; admin changes persist and create activity records.

## Phase 5 — Similar issue suggestions
- Implement baseline keyword/text-search matching.
- Return top 3–5 likely matches.
- Show suggestions before final submission.
- Explain that suggestions are approximate.
**Exit check:** similar seeded issues appear; user can continue creating a report.

## Phase 6 — Quality and submission
- Automated tests for critical services and API routes.
- Manual end-to-end test using `TEST_PLAN.md`.
- Fix console/network/server errors.
- Add seed script with demo data and a demo admin.
- Add screenshots and Code0 activity log.
- Deploy frontend, backend and database.
**Exit check:** a reviewer can follow README instructions and complete a reporter-to-admin workflow.

## Suggested 4-day schedule
- Day 1: foundation, database, auth, basic UI.
- Day 2: issue CRUD, filters, detail page.
- Day 3: comments, votes, admin workflow, activity timeline.
- Day 4: similar suggestions, tests, polish, README and deployment.

## Scope control
If time is short, prioritize in this order:
1. Authentication and roles.
2. Issue create/list/detail.
3. Admin status updates.
4. Validation and error handling.
5. Comments and votes.
6. Activity timeline.
7. Similar suggestions.
8. Dashboard charts and optional image upload.
