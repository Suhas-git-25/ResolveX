# ResolveX — MongoDB Data Model

Use Mongoose schemas. Store references as ObjectIds and populate only the fields needed by the UI.

## 1. User
```js
{
  name: String,          // required, 2-60 chars
  email: String,         // required, lowercase, unique, indexed
  passwordHash: String,  // required, select: false
  role: String,          // enum: user | admin; default user
  createdAt: Date,
  updatedAt: Date
}
```
Never accept `role` from public registration input. Create the first admin through a seed script or controlled database operation.

## 2. Issue
```js
{
  title: String,          // required, 8-120 chars
  description: String,    // required, 20-2000 chars
  category: String,       // enum from PRD
  location: String,       // required
  status: String,         // open | under_review | in_progress | resolved | rejected
  priority: String,       // low | medium | high | urgent
  reporter: ObjectId,     // ref User, required
  assignedTo: ObjectId,  // ref User, optional
  department: String,    // optional MVP field
  votes: [ObjectId],      // refs User; unique per issue enforced in service
  imageUrl: String,       // optional; only if upload is implemented
  resolvedAt: Date,       // optional
  createdAt: Date,
  updatedAt: Date
}
```

Suggested indexes:
- `{ createdAt: -1 }`
- `{ status: 1, priority: 1, createdAt: -1 }`
- `{ category: 1, status: 1 }`
- text index on `{ title: "text", description: "text" }` if using MongoDB text search.

## 3. Comment
```js
{
  issue: ObjectId,       // ref Issue, required, indexed
  author: ObjectId,      // ref User, required
  body: String,          // required, 1-800 chars
  visibility: String,    // public | internal; default public
  createdAt: Date,
  updatedAt: Date
}
```
MVP can omit `visibility` and support public comments only. If internal comments are implemented, enforce visibility in every read query.

## 4. ActivityLog
```js
{
  issue: ObjectId,       // ref Issue, required, indexed
  actor: ObjectId,       // ref User, required
  action: String,        // created | status_changed | priority_changed | assigned | commented
  message: String,       // safe human-readable summary
  changes: Object,       // optional before/after values
  createdAt: Date
}
```
Activity logs should be append-only through application code. Do not expose internal notes or secrets in activity messages.

## 5. Optional Department
```js
{
  name: String,          // required, unique
  description: String,
  createdAt: Date,
  updatedAt: Date
}
```
For the MVP, a string `department` on Issue is sufficient; add this collection only if department administration is in scope.

## 6. Important integrity rules
- Normalize emails before saving.
- `passwordHash` must be excluded from normal query results.
- A vote must not be duplicated for the same user/issue. Check and toggle atomically where possible.
- Verify issue existence before adding comments or activity.
- Only admins can change status, priority or assignment.
- Only owner or admin can edit/delete a report, subject to the PRD rules.
- Use MongoDB transactions for multi-document updates only if the deployment supports replica sets. Otherwise use careful ordering and document the consistency limitation.
