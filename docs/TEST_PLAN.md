# ResolveX — Test Plan

## 1. Authentication
- Register with valid data → 201 and safe user object.
- Register duplicate email → 409.
- Register invalid email/short password → 400.
- Login with incorrect password → 401.
- Access protected route without token → 401.
- Access admin route as normal user → 403.
- Confirm API never returns `passwordHash`.

## 2. Issues
- Create issue with valid fields → 201.
- Create issue with missing/short title or description → 400.
- List issues → paginated result with metadata.
- Search/filter by category/status → expected matching records only.
- Request nonexistent issue → 404.
- User edits another user's issue → 403.
- Admin changes status using invalid transition → 400.

## 3. Votes
- First vote → count increments.
- Same user votes again → vote is removed.
- Different users can each vote once.
- Invalid issue ID → 400 or 404 according to API convention.

## 4. Comments and activity
- Add valid comment → 201.
- Empty/too-long comment → 400.
- Comment on missing issue → 404.
- Unauthorized user cannot delete another user's comment.
- Status/priority/assignment changes create activity records.
- Timeline is returned in chronological order.

## 4a. Community votes and activity
- Concurrent vote requests never create more than one vote for a user/issue pair.
- A repeated vote toggles off; deleted issues reject vote and comment requests.
- Comment length, authentication, author/admin deletion, and internal visibility rules are enforced.
- Activity records are generated for issue create/update/delete, vote add/remove, and comment creation.
- Activity is chronological, uses safe actor fields, and has no public mutation routes.
- Frontend vote, comment, timeline, loading, error, and empty states render correctly.

## 5. Similar suggestions
- Seed two issues with overlapping terms.
- Submit matching title/description and confirm suggestions include the existing issue.
- Submit unrelated content and confirm low/no matches.
- Confirm suggestions do not prevent submission.

## 6. Admin dashboard and administration (Phase 4)
Backend (`server/tests/admin.test.js`):
- Dashboard returns accurate database-aggregated counts, breakdowns, recently reported, and recently resolved issues while excluding soft-deleted records.
- Unauthenticated requests receive 401 and regular users receive 403 across all `/api/v1/admin/*` endpoints.
- Admin list endpoint supports search, category/status/priority/department filters, priority sorting, and pagination.
- Status updates follow the centralized transition policy, set/clear `resolvedAt`, and create `status_changed` activity records.
- Invalid status transitions are rejected with 400 on both `/api/v1/admin/issues/:id/status` and `/api/v1/issues/:id`.
- Priority updates create `priority_changed` activity records.
- Assignment, reassignment, unassignment, and department updates validate user existence and create structured `assigned` activity records.
- Invalid or nonexistent assignee IDs return 400.
- `/api/v1/admin/users` never exposes `passwordHash`.

Frontend (`client/src/pages/admin.test.jsx`, `client/src/admin/adminState.test.js`, `client/src/services/adminApi.test.js`):
- Admin dashboard renders loading state, live backend statistics/charts, recent issues, and error/retry states.
- `AdminRoute` redirects regular users away from `/admin`.
- Admin issue filters and sort options pass correct query parameters.
- Status, priority, and assignment controls update via backend APIs with confirmation dialogs where required.

## 7. End-to-end integration tests (Phase 5)
- `server/tests/integration.test.js`: Complete user workflow (`register → logout → login → browse → create → detail → vote → comment → activity → edit → unauthorized check → logout`) followed by complete admin workflow (`login → dashboard stats → list/search/filter → invalid jump rejected → status transitions → priority → assign + department → review comments/activity → resolve → verify updated dashboard`).
- Security assertions: oversized JSON payload (`>100kb`) returns `413`; auth validation errors return specific field-level messages.
- `client/src/pages/polish.test.jsx`: `ErrorBoundary` fallback rendering and `CreateIssue` whitespace-only validation rejection.

## 8. Frontend manual checks
- Loading, empty and error states render correctly.
- Forms show field-level validation messages.
- Refreshing a protected page follows the chosen auth strategy.
- Navigation works on desktop and mobile widths.
- Buttons cannot be double-submitted while a request is pending.
- Destructive actions require confirmation.
- Admin controls are hidden from normal users, while API authorization remains enforced.

## 9. Record results
For each test, record: date, build/commit, steps, expected result, actual result, pass/fail and issue link. Do not claim tests passed unless they were actually run.

### Recorded automated test inventory (latest clean run)
- **Backend (`npm test --prefix server`):** `66/66 passed` (`foundation.test.js`, `http.test.js`, `auth.test.js`, `issues.test.js`, `interactions.test.js`, `admin.test.js`, `integration.test.js`). *(Note: one subsequent local backend re-run after UI-only landing page edits hit a disk-space guard on `C:` with ~40 MB free below MongoDB's 500 MB minimum; no backend API logic changed.)*
- **Frontend unit tests (`node --test`):** `12/12 passed` (`healthApi.test.js`, `authState.test.js`, `feedState.test.js`, `adminState.test.js`, `adminApi.test.js`).
- **Frontend React component tests (`vitest run`):** `8/8 passed` (`admin.test.jsx`, `polish.test.jsx`).
- **Production build (`npm run build`):** Succeeded (`client/dist`).
- **Security audits (`npm audit`):** `0` vulnerabilities in both `server` and `client`.
