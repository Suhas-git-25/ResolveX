# ResolveX — Architecture

## 1. Architecture style
A conventional three-tier MERN application:
1. React single-page application.
2. Express REST API running on Node.js.
3. MongoDB accessed through Mongoose.

The browser never connects directly to MongoDB. All data access passes through authenticated/validated API routes.

## 2. High-level diagram
```text
[ React + Vite ]
       |
       | HTTPS / JSON / JWT
       v
[ Express API ]
       |
       +--> Routes
       +--> Middleware (auth, role, validation, errors)
       +--> Controllers (HTTP concerns)
       +--> Services (business rules)
       +--> Mongoose Models
                  |
                  v
              [ MongoDB ]
```

## 3. Actual repository structure
```text
ResolveX/
├── client/
│   └── src/
│       ├── admin/            # Admin state helpers & unit tests
│       ├── auth/             # AuthContext, authState reducer & tests
│       ├── components/       # Shared UI & ErrorBoundary
│       │   └── admin/        # AdminLayout, Sidebar, Header, Charts, Controls
│       ├── issues/           # Feed state helpers & tests
│       ├── pages/            # Route pages & Vitest component tests
│       ├── services/         # Axios client, API wrappers & tests
│       ├── test/             # Vitest + RTL setup
│       ├── App.jsx
│       ├── main.jsx
│       └── styles.css
├── server/
│   ├── scripts/              # seedAdmin.js, seedDemo.js
│   ├── src/
│   │   ├── admin/            # statusTransitions.js, schemas.js, service.js
│   │   ├── auth/             # cookies.js, schemas.js, service.js
│   │   ├── config/           # env.js, database.js, validation.js
│   │   ├── controllers/      # Thin HTTP controllers
│   │   ├── interactions/     # Votes, comments, append-only activityService.js
│   │   ├── issues/           # schemas.js, service.js
│   │   ├── middleware/       # auth.js, errorHandler.js, notFound.js, rateLimiters.js
│   │   ├── models/           # User, Issue, IssueVote, Comment, ActivityLog
│   │   ├── routes/           # health, auth, issues, comments, admin
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/
│   └── package.json
├── docs/
├── prompts/
├── .code0/tasks/
├── render.yaml
├── .gitignore
├── package.json
└── README.md
```

## 4. Backend request lifecycle
1. Request enters Express.
2. Apply security and parsing middleware.
3. Route matches HTTP method and path.
4. Authentication middleware verifies JWT where required.
5. Role middleware checks authorization for admin routes.
6. Validator checks request parameters/body/query.
7. Controller calls a service.
8. Service applies business rules and accesses Mongoose models.
9. Controller returns a consistent JSON response.
10. Central error middleware handles thrown errors.

Keep controllers thin. Put status-transition rules, vote toggling and activity creation in services.

## 5. API conventions
- Base path: `/api/v1`
- JSON request and response bodies.
- Use correct HTTP status codes.
- List endpoints return pagination metadata.
- Errors use a consistent shape:
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    { "field": "title", "message": "Title must be at least 8 characters" }
  ]
}
```
- Successful responses:
```json
{
  "success": true,
  "message": "Issue created",
  "data": {}
}
```

## 6. Authentication design
- Register/login returns a signed JWT.
- JWT secret and expiry are environment variables.
- Passwords are hashed using bcrypt.
- Tokens are issued exclusively in `HttpOnly` cookies (`resolvex_auth`) with `SameSite=Lax` locally and `SameSite=None; Secure` for cross-site production (`CLIENT_ORIGIN` enforced). Never stored in `localStorage`.
- `requireAuth` middleware verifies the cookie JWT and loads the active user from MongoDB.
- `requireRole('admin')` enforces admin access server-side. Hiding admin buttons in React is not security.

## 7. Error handling
Create typed application errors with `statusCode` and optional field errors. A final Express error middleware should:
- Return known operational errors with safe messages.
- Log unexpected errors server-side.
- Avoid exposing stack traces in production.
- Handle malformed JSON, duplicate key errors, invalid ObjectIds and Mongoose validation errors.

## 8. Frontend design
Recommended pages:
- `/login`, `/register`
- `/` — public issue feed
- `/issues/new`
- `/issues/:id`
- `/my-issues`
- `/admin` — admin dashboard (protected by `AdminRoute`)
- `/admin/issues` — admin issue management table, filters, sorting, and pagination
- `/admin/issues/:id` — admin issue detail view with status transitions, priority, assignment, department, comment moderation, and activity timeline

Admin components:
- `AdminLayout`, `AdminSidebar`, `AdminHeader`, `DashboardStatistics`, `RecentIssues`, `IssueStatusSelector`, `IssuePrioritySelector`, `IssueAssignment`.

Backend admin module (`server/src/admin/`):
- `statusTransitions.js` centralizes allowed transitions and is shared by both `/api/v1/admin/issues/:id/status` and `/api/v1/issues/:id`.
- `schemas.js` enforces strict Zod validation for all admin queries and mutations.
- `service.js` executes MongoDB `$facet` aggregations for live dashboard statistics, priority-ranked sorting via `$switch`, safe user projections, `resolvedAt` management, and server-authored `ActivityLog` entries.

Phase 5 hardening:
- Global React `ErrorBoundary` (`client/src/components/ErrorBoundary.jsx`) wraps the application root.
- Single consolidated responsive `Header` replaces the previous stacked bars on public routes, with a collapsible mobile navigation menu.
- Backend enforces a `100kb` JSON payload limit, maps Mongoose `CastError` to HTTP `400`, preserves non-duplicate `409` messages, uses the named `rateLimit` export from `express-rate-limit`, and guards shutdown with a 10s forced-exit timer.

Reusable components:
- Navbar, IssueCard, StatusBadge, PriorityBadge, FilterBar, SearchInput, Pagination, CommentList, CommentForm, ActivityTimeline, ProtectedRoute, EmptyState, ErrorState, LoadingState.

## 9. Deployment topology
- React client: Vercel (`client/vercel.json` handles SPA fallback rewrites). Uses `VITE_API_BASE_URL` (or `VITE_API_URL` alias) with a `15s` timeout for cloud cold starts.
- Express API: Render (`render.yaml`, `rootDir: server`, Node `>=22.12.0`, health check `/api/v1/health`). Sets `trust proxy` to `1` in production for accurate client IP rate limiting and proxy-aware HTTPS.
- MongoDB: MongoDB Atlas via `MONGODB_URI` (supports local MongoDB and Atlas identically).
- Cross-site auth: Production Vercel ↔ Render deployments set `COOKIE_SAME_SITE=none` and `COOKIE_SECURE=true`, with `CLIENT_ORIGIN` validated and normalized to an exact `http://` or `https://` origin.
- Set all secrets in hosting dashboards; do not commit `.env` files.

## 10. Activity consistency

Issue changes, votes, comments, and their activity records run inside a MongoDB transaction when the connected deployment supports transactions. On a standalone MongoDB server, services write the domain record first and append the activity event immediately afterward. Vote and comment writes are compensated if their event write fails; issue creation is hidden with a soft-delete marker, issue edits are conditionally restored, and soft deletion is reverted when possible. A process crash between a standalone domain write and its event can still leave a successful change without a timeline event; no event is emitted for an operation that failed before its domain write.
