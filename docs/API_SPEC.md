# ResolveX — REST API Specification

Base URL: `/api/v1`

Protected routes require the `resolvex_auth` HttpOnly cookie issued by login or registration. Unsafe requests must include the configured client `Origin`.

## Response conventions
Success:
```json
{ "success": true, "message": "OK", "data": {} }
```
Error:
```json
{ "success": false, "message": "Request failed", "errors": [] }
```

## Authentication
| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| POST | `/auth/register` | Public | Create reporter account |
| POST | `/auth/login` | Public | Authenticate |
| GET | `/auth/me` | User | Current user |
| POST | `/auth/logout` | User if cookie strategy | Clear auth cookie |

Register body: `{ "name": "...", "email": "...", "password": "..." }`  
Login body: `{ "email": "...", "password": "..." }`

Authentication responses contain `{ success, data: { user } }`; password hashes are never returned. Cookies use `SameSite=Lax`, `HttpOnly`, and `Secure` in production by default. Cross-site deployments may set `COOKIE_SAME_SITE=none` only with `COOKIE_SECURE=true`. CORS credentials are enabled only for `CLIENT_ORIGIN`; the server checks `Origin` for unsafe requests.

## Issues
| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| GET | `/issues` | Public or User | List/filter/paginate issues |
| GET | `/issues/mine` | User | List the authenticated user's reports |
| POST | `/issues` | User | Create issue |
| GET | `/issues/:id` | Public or User | Issue details |
| PATCH | `/issues/:id` | Owner/Admin | Edit permitted fields |
| DELETE | `/issues/:id` | Owner/Admin | Delete if allowed by PRD |
| POST | `/issues/:id/vote` | User | Toggle vote |
| GET | `/issues/:id/votes` | User | Return vote count and current user's vote state |
| GET | `/issues/:id/activity` | User | Read chronological paginated activity |

*(Note: Dedicated admin status/priority/assignment/department mutations live under `/api/v1/admin/issues/:id/*` below; admins may also edit those fields via `PATCH /api/v1/issues/:id`.)*

List query parameters:
- `page` (default 1)
- `limit` (default 10, max 50)
- `search`
- `status`
- `priority`
- `category`
- `location`

Create issue body:
```json
{
  "title": "Wi-Fi is unavailable in the library",
  "description": "The library network has been unavailable since this morning...",
  "category": "network",
  "location": "Central library, second floor"
}
```

Issue listing accepts only `page`, `limit`, `search`, `category`, `status`, `priority`, and `location`; page defaults to 1 and limit to 10 (maximum 50). Results are sorted newest first and return `data.issues` plus `data.pagination` (`page`, `limit`, `total`, `pages`). Search matches title and description; location is a case-insensitive substring filter. Lists and details omit soft-deleted issues and populate only the reporter's display name.

Issue creation requires an authenticated cookie. The server takes `reporter` from the authenticated identity and ignores no extra fields: `reporter`, `role`, status, priority, and any other unknown create properties are rejected. New issues start with status `open` and priority `medium`.

For `PATCH /issues/:id`, an owner may update title, description, category, and location only while the issue is open. Admins may also update status, priority, assignment, and department. Reporter identity cannot be changed. A regular user's attempt to update an admin-only or unknown field is rejected. Owners may soft-delete only their own open issues; admins may soft-delete any active issue. Deletion sets `isDeleted` and `deletedAt`; the document is retained.

Admin status body: `{ "status": "in_progress" }`  
Admin priority body: `{ "priority": "high" }`  
Assignment body: `{ "assignedTo": "<userObjectId or null>", "department": "IT Support" }`

## Comments
| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| GET | `/issues/:id/comments` | Public or User | List public comments |
| POST | `/issues/:id/comments` | User | Add comment |
| DELETE | `/comments/:commentId` | Author/Admin | Delete comment |

Comment body: `{ "body": "The issue is still occurring." }`

Comments are public by default. `POST /issues/:id/comments` accepts only `body` (1–800 trimmed characters); it derives `author` from the session and does not accept `visibility`. Ordinary comment reads return public comments with the safe author name. Delete is available at `DELETE /comments/:commentId` to the author or an admin.

Vote responses use `{ "success": true, "data": { "count": 3, "voted": true } }`. The compound unique `{ issue, user }` index prevents duplicate vote documents. A repeated POST removes the current user's vote. Vote and comment mutations reject missing or soft-deleted issues.

Activity records are server-created and append-only through the API. `GET /issues/:id/activity?page=1&limit=20` requires authentication and returns chronological records with safe actor names and pagination metadata. The server generates activity messages and changes; clients cannot create, update, or delete events.

## Similar issues *(Planned / Not yet implemented)*
| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| GET | `/issues/similar` | User | Find likely similar issues |

Query: `title=...&description=...`  
Return a ranked list with a similarity score only if the score is produced by a documented algorithm. Label it as an estimate, not an AI certainty.

## Admin dashboard & issue administration
All `/admin/*` routes require both `requireAuth` and `requireRole('admin')`. Mutation routes also require a valid client `Origin` (`requireSameOrigin`).

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| GET | `/admin/dashboard` | Admin | Real DB-aggregated status/priority/category counts, `highAndUrgent`, `recentlyReported`, and `recentlyResolved` |
| GET | `/admin/issues` | Admin | Search, filter (`category`, `status`, `priority`, `department`), sort (`newest`, `oldest`, `priority`), and paginate active issues |
| GET | `/admin/issues/:id` | Admin | Retrieve an active issue with populated `reporter` and `assignedTo` |
| PATCH | `/admin/issues/:id/status` | Admin | Update status via centralized transition policy (`{ "status": "under_review" }`) |
| PATCH | `/admin/issues/:id/priority` | Admin | Update priority (`{ "priority": "high" }`) |
| PATCH | `/admin/issues/:id/assign` | Admin | Assign, reassign, or unassign user (`{ "assignedTo": "<userId or null>", "department"?: "IT Support" }`) |
| PATCH | `/admin/issues/:id/department` | Admin | Update or clear responsible department (`{ "department": "Facilities" \| null }`) |
| GET | `/admin/users` | Admin | List assignable users with safe fields only (`_id`, `name`, `email`, `role`) |

Query parameters for `GET /admin/issues`: `page`, `limit` (max 50), `search`, `category`, `status`, `priority`, `department`, `sort` (`newest` | `oldest` | `priority`).

Query parameters for `GET /admin/users`: `search` (optional, matches name/email), `limit` (default 50, max 100). Password hashes and tokens are never returned.

## Status transition policy
Suggested MVP transitions:
- `open` → `under_review` or `rejected`
- `under_review` → `in_progress`, `rejected` or `open`
- `in_progress` → `resolved` or `under_review`
- `resolved` → `in_progress` only by admin if reopened
- `rejected` → `open` only by admin if reopened

Implement transitions in a service and test them. Do not rely on frontend dropdown restrictions.

## Status codes
- `200` successful read/update
- `201` created
- `400` validation, invalid ObjectId (`CastError`), or invalid transition
- `401` missing/invalid authentication
- `403` authenticated but not permitted (or disallowed `Origin`)
- `404` resource not found
- `409` duplicate email or conflicting operation
- `413` JSON payload exceeds `100kb` limit
- `429` rate limit exceeded
- `500` unexpected server error
