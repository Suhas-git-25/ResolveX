# Product Requirements Document — ResolveX

**Version:** 1.0  
**Status:** Build specification  
**Product type:** MERN full-stack web application

## 1. Overview
ResolveX helps a community report, track, prioritize, and resolve operational issues. A user can report an issue, support an existing report, comment, and track status changes. Administrators can triage reports, assign them to departments or staff, update status and priority, and maintain an auditable activity history.

## 2. Problem statement
In many campuses, residential communities, and small organizations, issues are reported through informal chats or verbal requests. Reports get lost, duplicates accumulate, ownership is unclear, and reporters cannot see whether anything is happening. ResolveX provides one shared, trackable workflow.

## 3. Goals
1. A user can submit a useful issue report in under two minutes.
2. Users can find and support an existing issue rather than repeatedly reporting it.
3. Administrators can triage and update reports with clear ownership.
4. Every important issue change is recorded.
5. The application provides clear validation and useful error messages.

## 4. Non-goals for MVP
- Payments, service-level contracts, or vendor billing.
- Native mobile applications.
- AI-generated diagnosis or automatic assignment.
- Public anonymous reporting.
- Complex multi-tenant billing.
- Email/SMS delivery. In-app notification records may be added after core workflows.
- Real-time sockets. Polling/manual refresh is acceptable for MVP.

## 5. User roles
### Reporter
- Register, sign in, and manage own basic profile.
- Create issues and optionally attach an image if image upload is implemented.
- View public issues and filter/search.
- Upvote an issue once.
- Comment on issues.
- View own submissions and their status.

### Admin
- All reporter capabilities.
- View all issues.
- Change issue status and priority.
- Assign an issue to a department or staff member.
- Add an internal admin note if implemented; internal notes must not be visible to reporters.
- View basic dashboard metrics.

**MVP simplification:** use `user` and `admin` roles. Department assignment can be a string or a referenced Department document; do not build a separate department-management interface unless time permits.

## 6. Core user journeys
### Journey A — Report an issue
1. User signs in.
2. Selects “Report an issue”.
3. Enters title, description, category, location and optional image.
4. Client and server validate the fields.
5. Server creates the issue with status `open`, priority `medium`, reporter ID and timestamps.
6. User sees the issue detail page and confirmation.

### Journey B — Find and support an existing issue
1. User opens the issue list.
2. Searches by title/description and filters by category, status or location.
3. Opens a relevant issue.
4. Upvotes once; a second upvote removes the user's vote (toggle behavior).
5. Vote count updates in the response.

### Journey C — Comment and follow progress
1. User opens an issue.
2. Adds a comment.
3. User can see the chronological activity timeline and status.

### Journey D — Admin triage
1. Admin opens the dashboard.
2. Filters open/unassigned issues.
3. Opens an issue, changes priority/status and assigns it.
4. Server validates the transition and permissions.
5. An activity log entry is created atomically where practical.
6. Reporter sees the updated status and history.

## 7. Functional requirements
### Authentication and authorization
- FR-01: Register with name, email and password.
- FR-02: Sign in with email and password.
- FR-03: Hash passwords using bcrypt; never store plaintext passwords.
- FR-04: Protect private routes with JWT authentication middleware.
- FR-05: Restrict admin endpoints to `admin` role.
- FR-06: Return safe user data only; never return password hashes.

### Issues
- FR-07: Create an issue with title, description, category and location.
- FR-08: List issues with pagination, search and filters.
- FR-09: Retrieve issue details.
- FR-10: Reporter can edit or delete their own issue only while it is `open` (admin may moderate).
- FR-11: Admin can update status, priority and assignment.
- FR-12: Valid statuses: `open`, `under_review`, `in_progress`, `resolved`, `rejected`.
- FR-13: Valid priorities: `low`, `medium`, `high`, `urgent`.
- FR-14: User can toggle one vote per issue.
- FR-15: Create an activity record for issue creation and material updates.
- FR-24: A signed-in user can add or remove one vote per issue; repeated vote requests toggle their own vote.
- FR-25: Signed-in users can add public comments; only the comment author or an admin can remove one.
- FR-26: Issue activity is authored by backend services and shown oldest first with safe actor details.

### Comments
- FR-16: Authenticated users can add comments to an issue.
- FR-17: Users can read public comments; only comment author or admin may delete a comment.
- FR-18: Reject empty or excessively long comments.
- Public comment creation cannot set internal visibility. Ordinary comment reads include public comments only.

### Community activity
- The activity timeline records issue creation and material edits, vote add/remove, public comments, status/priority/assignment changes, and soft deletion.
- Activity records are append-only through public APIs; actor IDs, actions, messages, and change summaries are generated by the server.
- Activity history and comment reads are paginated.

### Similar issue suggestions *(Deferred / Future enhancement — not yet implemented)*
- FR-19: On issue creation, return a list of likely similar existing issues using a transparent baseline algorithm (text normalization + keyword overlap or MongoDB text search).
- FR-20: Similarity is advisory only; user can still submit the issue.
- FR-21: Do not claim semantic/AI similarity unless an actual embedding service is implemented and documented.

### Dashboard
- FR-22: Admin dashboard shows counts by status and priority, category breakdown charts, plus recently reported and recently resolved issues.
- FR-23: Dashboard numbers must be computed from database queries, not hard-coded.
- FR-27: Admin issue management supports search, category/status/priority/department filters, sorting (`newest`, `oldest`, `priority`), and pagination.
- FR-28: Status changes follow a centralized server-side transition policy; resolving records `resolvedAt` and reopening clears it.
- FR-29: Administrators can assign, reassign, or unassign issues against verified user records and update the responsible department, recording each change in `ActivityLog`.

## 8. Validation rules
- Name: 2–80 characters.
- Email: valid format, normalized to lowercase, unique.
- Password: minimum 8 characters; recommend at least one letter and one number.
- Issue title: 8–120 characters.
- Description: 20–2,000 characters.
- Category: one of `infrastructure`, `network`, `cleanliness`, `electrical`, `water`, `safety`, `other`.
- Location: 2–120 characters.
- Comment: 1–800 characters.
- Pagination: page >= 1; limit defaults to 10 and maximum 50.
- All server-side validation is authoritative; client validation is for usability only.

## 9. Non-functional requirements
- Security: hash passwords, validate inputs, protect routes, use environment variables, restrict CORS, avoid leaking stack traces in production.
- Reliability: consistent API error format and centralized error handling.
- Maintainability: separate routes, controllers, services, models and middleware.
- Performance: add indexes for common filters; paginate list endpoints.
- Accessibility: labels for inputs, keyboard-accessible controls, visible focus states and sufficient contrast.
- UX: responsive layout, loading/empty/error states and confirmation for destructive actions.

## 10. MVP acceptance criteria
- A new user can register and sign in.
- A user cannot access protected APIs without a valid token.
- A normal user cannot call admin-only endpoints.
- A user can create, list, view and comment on issues.
- A user cannot vote more than once on the same issue.
- Filters and pagination work against MongoDB data.
- Admin can change status/priority and assign an issue.
- Every status/priority/assignment change creates an activity entry.
- Invalid inputs return 400 with actionable messages.
- Missing records return 404.
- Unexpected errors return a generic 500 response without exposing secrets.
- Core flows have automated tests or a documented manual test record.

## 11. Success measures for demo
- Complete report-to-resolution flow demonstrated end-to-end.
- No critical console errors or server crashes during demo.
- Seeded demo data includes a variety of categories and statuses.
- README includes setup, architecture, screenshots and Code0 usage log.
