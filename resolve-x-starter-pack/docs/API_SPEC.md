# ResolveX — REST API Specification

Base URL: `/api/v1`

All protected routes require a valid authentication token (Bearer token or configured auth cookie). Exact implementation must be consistent between client and server.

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

## Issues
| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| GET | `/issues` | Public or User | List/filter/paginate issues |
| POST | `/issues` | User | Create issue |
| GET | `/issues/:id` | Public or User | Issue details |
| PATCH | `/issues/:id` | Owner/Admin | Edit permitted fields |
| DELETE | `/issues/:id` | Owner/Admin | Delete if allowed by PRD |
| POST | `/issues/:id/vote` | User | Toggle vote |
| PATCH | `/issues/:id/status` | Admin | Change status |
| PATCH | `/issues/:id/priority` | Admin | Change priority |
| PATCH | `/issues/:id/assignment` | Admin | Assign/unassign |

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

## Similar issues
| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| GET | `/issues/similar` | User | Find likely similar issues |

Query: `title=...&description=...`  
Return a ranked list with a similarity score only if the score is produced by a documented algorithm. Label it as an estimate, not an AI certainty.

## Admin dashboard
| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| GET | `/admin/overview` | Admin | Counts by status/priority and recent reports |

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
- `400` validation or invalid transition
- `401` missing/invalid authentication
- `403` authenticated but not permitted
- `404` resource not found
- `409` duplicate email or conflicting operation
- `500` unexpected server error
