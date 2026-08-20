---
name: project-implementation-status
description: Accurate snapshot of which WeavoGo modules/pages are live vs placeholder, as of July 2026
metadata:
  type: project
---

As of July 2026, three modules are fully wired with real routes and service layers:
- **HCM** (`/hcm`): Employee Database, Attendance, Leave, Payroll, Performance pages
- **Administration** (`/administration`): Overview, Users, Roles/RBAC, Audit Logs, Sessions, System Status, Company/Business Unit
- **Merchandising** (`/merchandising`): Demo shell only — page folders mirror HCM but merchandising-specific pages (Buyer Orders, T&A, BOM) are not yet built

**Why:** These three were the first priority for Ha-Meem Group's operational rollout.
**How to apply:** When adding new pages, check which module they belong to. HCM and Administration have established service + page patterns to follow. Merchandising needs its own pages built before it truly functions.

Production module has models + service scaffolded (`features/production/`) but no pages or wired routes yet.

12 modules show `ModulePlaceholderComponent` — navigation trees are defined but no implementation exists:
`sample_development`, `inventory`, `supply_chain`, `quality`, `finance`, `ie`, `sales`, `compliance`, `mis`, `projects`, `office_docs`

Several feature folders exist on disk (`commercial`, `compliance`, `finance`, `ie`, `inventory`, `quality`, `sample-development`, `supply-chain`) but are empty — no pages, no route registration. Note: `sample-development/sample_development.routes.ts` exists but is an empty file and is NOT registered in `MODULE_IMPORT_MAP`.

Note: the `MODULES` array now lives in `core/models/module.model.ts` (re-exported by `sidebar.constants.ts` for backward compat); nav trees live in `core/models/module.models.NavigationItem.ts`. CLAUDE.md's key-file map still points at `sidebar.constants.ts` as the definition site.

Repo-root cleanup 2026-07-12: old `API_INTEGRATION_SUMMARY.md` and `IMPLEMENTATION_SUMMARY.md` were deleted and replaced by a single verified `PROJECT_SUMMARY.md`. Other one-off report files (`QUICK_REFERENCE.md`, `TAB_CONTENT_RESPONSIVE_UPDATE.md`, `TYPE_SAFETY_FIXES.md`) were intentionally left in place.

AI services are scaffolded (`ai-chat.service.ts`, `ai-auth.service.ts`, `ai-user.store.ts`) but not surfaced in any page yet.

[[project-module-registry]]
