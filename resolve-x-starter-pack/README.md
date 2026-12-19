# ResolveX — Issue Reporting & Resolution Platform

ResolveX is a full-stack issue tracking platform for communities, campuses, apartments, and organizations. People can report problems, discover and support existing reports, follow progress, and communicate with the team responsible for resolving them.

## Product goals
- Make issue reporting simple and transparent.
- Reduce duplicate reports by surfacing similar issues.
- Give administrators a clear workflow for triage and resolution.
- Keep an auditable history of important changes.

## Planned stack
- Frontend: React, Vite, React Router, Axios, Tailwind CSS (or CSS Modules)
- Backend: Node.js, Express.js
- Database: MongoDB with Mongoose
- Authentication: JWT access token, bcrypt password hashing
- Testing: Vitest/React Testing Library, Jest or Node test runner, Supertest
- Optional later: Cloudinary for images, Socket.IO for live updates

## Repository layout
```text
resolve-x/
  client/
  server/
  docs/
  README.md
  .gitignore
```

## Quick start
The detailed setup guide is in `docs/SETUP.md`. Do not commit `.env` files or real credentials.

## Project documentation
- `docs/PRD.md` — requirements and acceptance criteria
- `docs/ARCHITECTURE.md` — system architecture and design decisions
- `docs/DATA_MODEL.md` — MongoDB collections and indexes
- `docs/API_SPEC.md` — REST API contract
- `docs/IMPLEMENTATION_PLAN.md` — phased build plan
- `docs/TEST_PLAN.md` — test scenarios
- `docs/AI_USAGE_LOG.md` — Code0 activity record
- `prompts/PROMPTS.md` — staged prompts for Code0

## MVP scope
Build authentication, issue reporting, issue listing/filtering, duplicate suggestions, comments, status workflow, role-based admin actions, and activity history. Defer real-time updates, email, and advanced analytics until the MVP is stable.
