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

## 5. Similar suggestions
- Seed two issues with overlapping terms.
- Submit matching title/description and confirm suggestions include the existing issue.
- Submit unrelated content and confirm low/no matches.
- Confirm suggestions do not prevent submission.

## 6. Frontend manual checks
- Loading, empty and error states render correctly.
- Forms show field-level validation messages.
- Refreshing a protected page follows the chosen auth strategy.
- Navigation works on desktop and mobile widths.
- Buttons cannot be double-submitted while a request is pending.
- Destructive actions require confirmation.
- Admin controls are hidden from normal users, while API authorization remains enforced.

## 7. Record results
For each test, record: date, build/commit, steps, expected result, actual result, pass/fail and issue link. Do not claim tests passed unless they were actually run.
