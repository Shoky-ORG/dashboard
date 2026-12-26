# Shoky Dashboard — HTI LMS Staff Dashboard

React 18 + Vite + TypeScript staff dashboard for the HTI LMS (Shoky-ORG).
Deployed on Cloudflare Pages: https://dashboard.apishoky.tech/
(legacy GitHub Pages mirror: https://shoky-org.github.io/dashboard/)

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
| `npm run build` | Type-check and build for production (`dist/`, base `/` unless `VITE_BASE_PATH` is set) |
| `npm run preview` | Preview the production build locally |
| `npm run typecheck` | TypeScript check only |
| `npm test` | Contract/unit tests (Node test runner) |
| `npm run deploy` | Legacy: build with `VITE_BASE_PATH=/dashboard/` and publish `dist/` with gh-pages |

## Production

Production builds default to the production API
`https://v1.apishoky.tech/api/v1` unless `VITE_API_BASE_URL` is set at
build time.

### Cloudflare Pages (primary)

Connect this repository in the Cloudflare dashboard
(Workers & Pages → Create → Pages → Connect to Git) with:

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Root directory | `/` (repository root) |

Environment variables (optional; defaults already match production):

| Variable | Value |
| --- | --- |
| `VITE_API_BASE_URL` | `https://v1.apishoky.tech/api/v1` |

Do **not** set `VITE_BASE_PATH` on Cloudflare: the app is served from the
domain root. SPA deep links/refresh are handled by `public/_redirects`
(`/* /index.html 200`), which Vite copies into `dist/`. The root
build deliberately emits no `dist/404.html` (that file is only for the
legacy GitHub Pages build below); on Cloudflare it would shadow
`_redirects` and deep links would return the shell with a 404 status.

Custom domain: in the Pages project, Custom domains → Set up a custom
domain → `dashboard.apishoky.tech`. If the `apishoky.tech` zone is in the
same Cloudflare account, Cloudflare creates the DNS record automatically.

### GitHub Pages (legacy)

`npm run deploy` builds with `VITE_BASE_PATH=/dashboard/` and publishes
`dist/` to the `gh-pages` branch, served at
https://shoky-org.github.io/dashboard/. The build also emits `dist/404.html`
as the SPA fallback for that host.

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
