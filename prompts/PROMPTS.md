# ResolveX — Code0 Prompt Pack

Use these prompts in sequence. Give Code0 one bounded task at a time. Ask it to inspect existing files before changing them. Review every diff and run the relevant checks yourself. Do not paste secrets into prompts.

## Prompt 0 — Project context (start of session)
You are helping me build ResolveX, a production-minded MERN MVP for community issue reporting and resolution. Read `docs/PRD.md`, `docs/ARCHITECTURE.md`, `docs/DATA_MODEL.md`, `docs/API_SPEC.md`, and `docs/IMPLEMENTATION_PLAN.md` before proposing changes. Treat these documents as the source of truth. Stack: React + Vite, Node.js, Express, MongoDB + Mongoose. Use JavaScript unless the existing project is already TypeScript. Do not add dependencies without explaining why. Do not invent completed functionality. First summarize the current repository structure, identify what is already implemented, and propose the smallest next step. Do not modify files until I approve the plan.

## Prompt 1 — Repository bootstrap
Inspect the repository. Set up the client and server folder structure described in `docs/ARCHITECTURE.md`. Add only the minimum dependencies and scripts needed. Create a health endpoint and MongoDB connection module using environment variables. Add `.env.example` files with placeholder values only. Ensure `.env` is ignored by Git. Before editing, list the files you intend to create or modify. After editing, explain how I can run and verify the client, API and database connection. Do not put credentials in source code.

## Prompt 2 — Backend foundation
Review the server structure and implement Express app configuration, route mounting under `/api/v1`, centralized not-found handling and centralized error handling. Add safe handling for malformed JSON, invalid ObjectIds, duplicate-key errors and Mongoose validation errors. Use a consistent JSON response shape from `docs/ARCHITECTURE.md`. Keep controllers thin and separate business logic into services. Add or update tests. Explain each changed file and the commands I should run.

## Prompt 3 — Authentication
Implement User model, registration, login, current-user endpoint and authentication middleware according to the PRD and API spec. Hash passwords with bcrypt. Never return password hashes. Do not allow public registration to set the role. Use environment-based JWT configuration. Explain the chosen token storage strategy and its security trade-offs. Add tests for duplicate email, invalid input, wrong password, missing token and safe user serialization. Do not implement frontend changes in this task.

## Prompt 4 — Frontend authentication
Inspect the existing client before changing it. Implement login/register pages, API client, auth state and protected routes consistent with the current project style. Include loading, validation and API error states. Avoid duplicating API calls or storing secrets. Ensure normal users cannot see admin navigation, while remembering that server-side authorization is the real security boundary. Add component tests where practical.

## Prompt 5 — Issue model and APIs
Implement the Issue model and issue endpoints from `docs/DATA_MODEL.md` and `docs/API_SPEC.md`: create, list, detail and permitted owner edit/delete. Apply server-side validation. Add pagination with a maximum page size of 50 and filters for search, status, priority, category and location. Whitelist filter fields; never pass arbitrary client query objects directly to MongoDB. Add indexes for actual query patterns. Add tests for validation, pagination, filters, missing records and ownership checks.

## Prompt 6 — Issue feed and report form
Build the React issue feed, issue card, filter/search controls, pagination and report form. Match the existing visual system rather than introducing an unrelated design. Every API-driven view must handle loading, empty, success and error states. Disable submit while a request is pending and show field-level validation feedback. Connect components to the existing API layer; do not hard-code fake issue data in production UI.

## Prompt 7 — Issue details, comments and votes
Implement issue detail, comment list/form and vote toggle. Enforce one vote per user per issue on the server. Make the toggle safe against repeated requests as far as the selected data model permits. Only the comment author or admin can delete a comment. Add tests for duplicate voting, toggling, invalid comments, authorization and missing issues. Update the frontend to reflect server responses rather than guessing the new vote count.

## Prompt 8 — Activity history
Implement append-only activity records for issue creation and admin changes to status, priority and assignment. Build an activity timeline in the issue detail page. Ensure users cannot forge actor IDs or activity messages from request bodies. The server must derive the actor from authenticated identity. Add tests that verify the expected event is recorded.

## Prompt 9 — Admin workflow
Implement admin-only dashboard and issue-management APIs. Enforce status transition rules in a service, not only in the UI. Support status, priority and assignment updates. Create activity entries for successful changes. Add tests proving a normal user receives 403 and invalid transitions receive 400. Build a responsive admin dashboard with real database counts and clear empty/error states.

## Prompt 10 — Similar issue suggestions
Implement an explainable baseline similarity feature using MongoDB text search or normalized keyword overlap. Return a small ranked list of possible matches and clearly label results as suggestions, not definitive duplicates. Do not call an external AI service or claim semantic similarity unless I explicitly approve and configure one. Add tests with similar and unrelated sample issues. Ensure suggestions never block issue submission.

## Prompt 11 — Security and quality review
Perform a focused review of the current code against the PRD. Look for missing authorization checks, unsafe query construction, mass assignment, plaintext/password leakage, weak validation, missing indexes, inconsistent errors, unhandled promise rejections, exposed secrets and CORS misconfiguration. Do not make broad refactors immediately. Report findings by severity with file and line references, then propose a minimal fix plan. Wait for approval before applying changes.

## Prompt 12 — Test generation and debugging
Inspect the current tests and implementation. Identify the most important uncovered flows. Add tests for critical API behavior using the existing test framework. If a test fails, reproduce and explain the root cause before changing code. Do not weaken assertions or skip tests merely to make the suite green. After changes, report exact commands run and actual results.

## Prompt 13 — Final code review
Review the current diff as a senior engineer preparing a junior developer's MERN assessment submission. Check correctness, maintainability, security, accessibility and scope. Identify bugs and risks; separate blockers from optional improvements. Do not claim the application is production-ready. Do not change files until I approve the review findings.

## Prompt 14 — README and submission preparation
Using the actual implemented code (not the planned docs alone), update README with project description, implemented features, stack, architecture, setup, environment variables, run commands, test commands, demo credentials only if a safe seeded demo account exists, screenshots/demo link placeholders, known limitations and a truthful Code0 usage summary. Clearly separate implemented features from planned features. Do not invent deployment URLs, screenshots or test results.

## Useful follow-up prompts
- Explain this file to me line by line, focusing on why each design choice was made.
- Trace this UI action through React, the API route, middleware, controller, service, Mongoose model and database.
- Give me three edge cases that could break this feature and show how to test them.
- Review this diff only. Do not rewrite unrelated files.
- What assumptions does this code make? Which assumptions are not guaranteed by the backend?
- Create a Postman test checklist for this endpoint, including success, validation, authentication and authorization failures.
