# Shoky Dashboard — HTI LMS Staff Dashboard

React 18 + Vite + TypeScript staff dashboard for the HTI LMS (Shoky-ORG).
Deployed on GitHub Pages: https://shoky-org.github.io/dashboard/

## Features

- Staff login / logout / token refresh, forgot & reset password, staff activation
- Role-aware overview dashboard (super admin, admin, doctor)
- Courses CRUD, chapters, chapter materials with multipart file upload
- Assignments CRUD with file upload
- Course instructors assignment, enrolled students roster
- Users / staff management (create admin, doctor, TA; edit roles and departments)
- Student profiles, notifications (send, inbox, mark read)

## Tech stack

- React 18, React Router 6, TanStack React Query 5, Axios, Lucide icons
- Vite 5, TypeScript 5
- Backend: NestJS + TypeORM + MySQL + Redis (separate Backend-HTI service)

## Prerequisites

- Node.js 20+ and npm
- The HTI backend running locally on port 3000, or access to the production API

## Local development

```bash
npm ci
npm run dev
```

The dev server runs on http://localhost:5173 and proxies `/api` to
`http://localhost:3000` (see `vite.config.ts`), so the dashboard talks to
`http://localhost:3000/api/v1` by default in development.

To point the dashboard at a different API, create `.env.local`:

```bash
VITE_API_BASE_URL=https://v1.apishoky.tech/api/v1
```

See `.env.example`. Never commit real credentials or tokens.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite dev server on port 5173 |
| `npm run build` | Type-check and build for production (`dist/`, base `/dashboard/`) |
| `npm run preview` | Preview the production build locally |
| `npm run typecheck` | TypeScript check only |
| `npm test` | Contract/unit tests (Node test runner) |
| `npm run deploy` | Build and publish `dist/` with gh-pages |

## Production

Production builds default to the production API
`https://v1.apishoky.tech/api/v1` unless `VITE_API_BASE_URL` is set at
build time. The GitHub Pages deployment serves the app under `/dashboard/`.

## Project structure

```
src/
  api/         API clients per resource (auth, courses, chapters, materials,
               assignments, users, instructors, enrollment, notifications, ...)
  auth/        Auth context, permissions, route guards
  components/  Layout, UI primitives, file uploader
  pages/       Login, dashboard, courses, users, student profiles,
               notifications, profile
  types/       Shared API types
  utils/       Pagination adapters, formatting, validation
test/          Contract tests for pagination/permission logic
```

API reference material kept in this repo: `openapi.yaml`,
`API-COVERAGE.md`, `API_AUDIT_REPORT.md`, and the Postman collection.
