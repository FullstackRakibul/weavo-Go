---
name: project-implementation-status
description: Which WeavoGo modules are wired, and why a wired page may still be running on mock data (December 2026)
metadata:
  type: project
---

As of 2026-12-14, four modules are wired: `hcm`, `merchandising`, `administration`, `projects`. The other 11 render `ModulePlaceholderComponent`. The per-page live/mock table is in `CLAUDE.md`.

**Wired does not mean live.** Only Employees, Admin Overview, System Status and Company Business Unit call the Calcifer API. Admin Users, Roles, Audit Logs and Sessions still use mock arrays, although their backend endpoints and `rbac-api.service.ts` methods exist.

**Why:** Earlier notes called all HCM and Administration services "connected", which was wrong.
**How to apply:** Before changing a page, check whether its service injects `HttpService` or an API service. Before wiring one, check `.claude/backend.md` for whether the endpoint exists.

Root cleanup: one-off report files in the repo root (`PROJECT_SUMMARY.md`, `QUICK_REFERENCE.md` and similar) were removed on 2026-12-14 at the user's request. Keep project context in `.claude/`, not in new root markdown files.
