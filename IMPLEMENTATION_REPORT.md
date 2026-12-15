# HTI Dashboard implementation report

## Scope

This report accompanies the existing backend audit in `Backend-HTI/API_AUDIT_REPORT.md` and the endpoint coverage inventory in `API-COVERAGE.md`. The backend remains the source of truth; the dashboard uses the existing `/api/v1` NestJS API and does not add mock data or bypass authorization.

## Architecture decisions

- React 18 + Vite remains the frontend stack; NestJS + TypeORM remains the backend stack.
- Axios is the centralized API client. `VITE_API_BASE_URL` controls the base URL, access tokens are attached centrally, and a single in-flight refresh request is shared across concurrent 401 responses.
- React Query is used for header notifications and dashboard reads; feature services remain typed and grouped by backend module.
- JWT access/refresh authentication and backend RBAC are preserved. Frontend permissions only control navigation and affordances; the backend continues to enforce access.
- The course detail route is the operational workspace for chapters, materials, assignments, instructors, and enrolled students.

## Feature coverage

| Capability | UI | API | Status |
|---|---|---|---|
| Staff login, logout, refresh, password reset | Auth routes | `/auth/*` | COMPLETE — build verified; live auth requires configured backend credentials |
| Role-aware dashboard overview | Dashboard | `/dashboard/*` | COMPLETE — real response adapters and role routing |
| Course list, search/filter, create/update/delete | Courses | `/courses` | COMPLETE — contract tests and build pass |
| Course chapters CRUD | Course workspace | `/courses/:courseId/chapters` | COMPLETE — DTO-aligned payloads |
| Chapter materials upload/read/update/delete | Course workspace | `/courses/:courseId/chapters/:chapterId/materials` | COMPLETE — multipart upload and backend field names aligned |
| Assignments CRUD and file/link fields | Course workspace | `/assignments/courses/:courseId/*` | COMPLETE — `max_grade`, `external_form_link`, ISO due dates, JSON/no-file and multipart/file paths verified |
| Instructor assignment and roster | Course workspace | `/courses/:courseId/instructors` | COMPLETE — role-aware UI |
| Enrolled student roster | Course workspace | `/course/:id/students` | COMPLETE — paginated aggregation |
| User and staff administration | Users | `/users/*`, `/auth/create-*` | PARTIAL — existing page supports core list/edit/delete/create flows; bulk delete still needs a full live destructive-flow test |
| Student profile directory | Student profiles | `/student-profiles/findAllStudentProfiles` | COMPLETE — filters and pagination present |
| Notifications | Notifications/header | `/notifications/*` | COMPLETE — list, latest, mark read, mark all read, send |
| Student-only enrollment/profile flows | Not exposed in staff dashboard | `/course/*`, `/student-profiles/me` | NOT APPLICABLE — this project intentionally gates staff dashboard access away from student accounts |
| App version metadata | No staff UI | `/app/version` | NOT APPLICABLE — mobile release infrastructure |

## Verification

Commands run successfully:

```text
dashboard: npm run typecheck
dashboard: npm run build
dashboard: npm test
Backend-HTI: npm run build
Backend-HTI: npm test -- --runInBand
```

Results: dashboard typecheck/build passed; 5 dashboard contract tests passed; backend build passed; 24 backend Jest tests passed. Browser testing with the local seeded account verified sign-in, protected dashboard rendering, course management navigation, notifications, profile, and no horizontal overflow at 375px. Live API checks verified login, refresh, logout, role-specific dashboard/data reads, expected 403 responses for unauthorized role access, course creation, chapter creation, material link creation, material file upload, assignment creation/editing, assignment due dates, assignment file upload, and real data reloading in the browser.

## Remaining limitations

- The local database now contains a clearly labeled integration fixture course (`CS-TEST-261215`) with one chapter, link/file materials, and assignment test records so the successful workflows remain reviewable in the open dashboard.
- Mobile polish was verified at 375px: tabs are touch-scrollable without visible scrollbar chrome, course metadata/cards wrap cleanly, action rows wrap, and dialogs use a bottom-sheet layout with no horizontal overflow.
- The Electron host reports its own insecure CSP warning; it is not emitted by the dashboard bundle and should be addressed in the desktop host configuration if this app is packaged there.
- Existing backend audit findings and service-level authorization rules remain documented in `Backend-HTI/API_AUDIT_REPORT.md`; this pass does not make destructive schema changes.

