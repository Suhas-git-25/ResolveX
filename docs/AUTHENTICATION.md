# Authentication deployment notes

ResolveX issues a signed JWT in the `resolvex_auth` HttpOnly cookie. The browser cannot read the token; the frontend sends it with credentialed API requests. Keep `CLIENT_ORIGIN` exact. The API checks it on unsafe requests as a CSRF defense, and CORS allows credentials only from that origin.

Use `SameSite=Lax` and `COOKIE_SECURE=true` in production. For a cross-site frontend/API deployment, set `COOKIE_SAME_SITE=none` and `COOKIE_SECURE=true` and serve both over HTTPS. Set a unique random `JWT_SECRET` of at least 32 characters. `JWT_EXPIRES_IN` controls token lifetime.

To create the first administrator, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in the server environment, then run `npm run seed:admin --prefix server`. The seed creates only a missing account. It does not reset an existing admin password and refuses to promote an existing regular user. Clear the seed credentials after use.
