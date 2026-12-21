# Local Setup

## Prerequisites
- Node.js 22.12 or newer and npm
- A local MongoDB instance or managed MongoDB connection URL
- Git

## Install dependencies
From the repository root:

```bash
npm install --prefix server
npm install --prefix client
```

## Configure environment
Copy `server/.env.example` to `server/.env` and set `MONGODB_URI` to a valid MongoDB connection URL (percent-encoding special characters such as `@` as `%40` and removing `<` `>` placeholder brackets) plus a random 32+ character `JWT_SECRET`. For MongoDB Atlas, ensure your current IP is added under **Security → Network Access**. Copy `client/.env.example` to `client/.env` and set `VITE_API_BASE_URL` to the API base URL. Keep `.env` files and credentials out of version control. `CLIENT_ORIGIN` defaults to `http://localhost:5173`; the client API base URL defaults to `http://localhost:5000/api/v1`.

## Run the applications
Start both services together from the repository root:

```bash
npm run dev
```

Alternatively, start only one service with `npm run dev:server` or `npm run dev:client`.

The backend defaults to port 5000. Vite prints the client URL when it starts. The client reads `VITE_API_BASE_URL` from `client/.env`; the example value is `http://localhost:5000/api/v1`. Confirm `GET http://localhost:5000/api/v1/health` returns API and database status after the server starts. A disconnected database returns HTTP 503 without exposing connection details.

## Verify
From the repository root:

```bash
npm test
npm run build
```

The test command runs the backend test suite, frontend state/API unit tests, and React component tests (Vitest). The build command creates the production frontend bundle in `client/dist`.

## Environment Variables

### Backend (`server/.env`)
| Variable | Required | Example / Default | Purpose |
|---|---|---|---|
| `MONGODB_URI` | Yes | `mongodb+srv://...` or `mongodb://127.0.0.1:27017/resolve_x` | MongoDB Atlas or local connection URL (encode `@` as `%40`, omit `< >`) |
| `JWT_SECRET` | Yes (prod) | Random 32+ char string | Signs JWT authentication cookies |
| `PORT` | No | `5000` | HTTP port (`process.env.PORT` on Render) |
| `NODE_ENV` | No | `development` / `production` | Enables secure cookie & proxy defaults in production |
| `CLIENT_ORIGIN` | Yes (prod) | `http://localhost:5173` | Allowed frontend origin for CORS and CSRF `Origin` checks (trailing `/` normalized) |
| `JWT_EXPIRES_IN` | No | `1d` | JWT expiry duration |
| `COOKIE_SAME_SITE` | No | `lax` (dev) / `none` (cross-site prod) | Auth cookie `SameSite` policy |
| `COOKIE_SECURE` | No | `false` (dev) / `true` (prod) | Required `true` when `COOKIE_SAME_SITE=none` |
| `TRUST_PROXY` | No | `false` (dev) / `1` (prod) | Express `trust proxy` setting behind Render/reverse proxy |
| `ADMIN_EMAIL` | Seed only | — | Initial admin email for `npm run seed:admin --prefix server` |
| `ADMIN_PASSWORD` | Seed only | — | Initial admin password for `npm run seed:admin --prefix server` |

### Frontend (`client/.env`)
| Variable | Required | Example / Default | Purpose |
|---|---|---|---|
| `VITE_API_BASE_URL` | Yes (prod) | `http://localhost:5000/api/v1` | Backend API base URL including `/api/v1` |
| `VITE_API_URL` | Optional alias | — | Supported fallback if `VITE_API_BASE_URL` is unset |

## Demo Data & Accounts
Populate your database idempotently with 8 realistic issues, votes, comments, and activity logs:

```bash
npm run seed:demo --prefix server
```

- **Admin:** `admin@resolvex.demo` / `AdminDemo123!`
- **User:** `maya@resolvex.demo` / `UserDemo123!`
- **User:** `arjun@resolvex.demo` / `UserDemo123!`

*(Use `npm run seed:admin --prefix server` with strong `ADMIN_EMAIL` / `ADMIN_PASSWORD` in production instead of demo credentials.)*

## MongoDB Atlas Setup
1. Create a free **M0** cluster and a database user with a strong password.
2. Under **Security → Network Access**, add your current IP for local dev. For Render deployment, add Render's outbound IPs (or `0.0.0.0/0` only if dynamic egress is required).
3. Copy the SRV connection string, remove `<` `>` around the password, percent-encode special characters (e.g., `@` → `%40`), and optionally append `/resolve_x` before `?`.

## Backend Deployment (Render)
1. Push your branch to GitHub (confirm no `.env` files are committed).
2. In Render, create a new **Web Service** (or use the included `render.yaml` Blueprint):
   - **Root Directory:** `server`
   - **Build Command:** `npm ci`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/v1/health`
3. Configure environment variables: `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `CLIENT_ORIGIN` (your exact Vercel HTTPS origin), `COOKIE_SAME_SITE=none`, `COOKIE_SECURE=true`, `JWT_EXPIRES_IN=1d`, and optionally `ADMIN_EMAIL` / `ADMIN_PASSWORD`.
4. After the first deploy succeeds, run `npm run seed:admin` from the Render Shell if you want to create the initial admin account.
5. Verify `<your-render-url>/api/v1/health` returns `200 OK` with `"database": "connected"`.

## Frontend Deployment (Vercel)
1. In Vercel, import the repository and set:
   - **Root Directory:** `client`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
2. Add environment variable `VITE_API_BASE_URL` (or `VITE_API_URL`) set to `<your-render-url>/api/v1`.
3. `client/vercel.json` is included so refreshing nested/protected routes (`/admin`, `/issues/:id`, `/my-issues`, `/login`) serves `index.html` instead of `404`.
4. Copy the final Vercel origin (`https://<your-app>.vercel.app`) back into Render's `CLIENT_ORIGIN` environment variable and redeploy the backend.

## Post-Deployment Verification Checklist
- `GET <backend>/api/v1/health` returns `200` with `"database": "connected"`.
- Frontend shows **API connected** indicator.
- Register, log in, refresh a protected page (`/my-issues`), create an issue, vote, comment, and log out.
- Log in as seeded admin, open `/admin`, verify dashboard stats, filter issues, change status/priority/assignment, and confirm activity records persist.
- Confirm invalid requests return `400`/`401`/`403`/`404` without stack traces.

## Troubleshooting
- **`MongoParseError: Invalid connection string`:** Remove `<` `>` around the password and percent-encode `@` as `%40`.
- **`SSL alert number 80` / `tlsv1 alert internal error`:** Your IP address is not whitelisted in MongoDB Atlas **Network Access**.
- **Logged out immediately on refresh in production:** Confirm Render has `COOKIE_SAME_SITE=none`, `COOKIE_SECURE=true`, and `CLIENT_ORIGIN` matches the exact Vercel HTTPS origin (no trailing slash).
- **CORS or `Origin is not allowed` (403):** Confirm `CLIENT_ORIGIN` on Render matches the browser URL exactly.
- **404 on refreshing `/admin` or `/issues/:id`:** Confirm `client/vercel.json` is present in the deployed `client` root directory.
- **Slow first request on Render free tier:** Free instances sleep after inactivity; the client uses a `15s` timeout to accommodate wake-up latency.
