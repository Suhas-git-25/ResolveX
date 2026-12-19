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

## 3. Suggested repository structure
```text
resolve-x/
├── client/
│   ├── public/
│   └── src/
│       ├── api/              # Axios instance and API functions
│       ├── assets/
│       ├── components/       # Shared UI components
│       ├── context/          # Auth context
│       ├── hooks/
│       ├── layouts/
│       ├── pages/
│       ├── routes/           # ProtectedRoute, AdminRoute
│       ├── utils/
│       ├── App.jsx
│       └── main.jsx
├── server/
│   ├── src/
│   │   ├── config/           # DB and environment configuration
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── validators/
│   │   ├── utils/
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/
│   └── package.json
├── docs/
├── prompts/
├── .gitignore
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
- For a simple assessment MVP, store the token in memory or use a carefully configured httpOnly cookie. If using localStorage for simplicity, explicitly acknowledge the XSS trade-off and never store passwords.
- `protect` middleware verifies token and loads the user.
- `requireRole("admin")` enforces admin access server-side. Hiding admin buttons in React is not security.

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
- `/dashboard` — admin only
- `/admin/issues/:id` — admin management view

Reusable components:
- Navbar, IssueCard, StatusBadge, PriorityBadge, FilterBar, SearchInput, Pagination, CommentList, CommentForm, ActivityTimeline, ProtectedRoute, EmptyState, ErrorState, LoadingState.

## 9. Deployment topology
- React client: static hosting (for example, Vercel or Netlify).
- Express API: Node-compatible hosting.
- MongoDB: managed MongoDB service.
- Configure production client origin in backend CORS.
- Set environment variables in hosting dashboards; do not commit secrets.
- Use HTTPS in production.
