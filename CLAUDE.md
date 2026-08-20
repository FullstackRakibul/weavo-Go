# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

---

## Project Summary

### What is WeavoGo?

WeavoGo is a purpose-built enterprise ERP and MES (Manufacturing Execution System) for **Ha-Meem Group**, one of Bangladesh's largest ready-made garment exporters. It replaces a patchwork of disconnected spreadsheets and legacy tools with a single, unified web platform covering every operational domain — from the factory floor to the boardroom.

The frontend is built with **Angular 21**, **TypeScript 5.9**, **TailwindCSS v4**, **PrimeNG (Aura theme)**, and **Lucide Icons**. The backend is a **.NET API (Calcifer)** hosted at `https://api.hameemgroup.com:9090/api`.

---

### Mission

Digitize and unify Ha-Meem Group's garment manufacturing operations into a single, real-time platform — eliminating manual reconciliation, reducing production delays, and giving management accurate data at every level of the supply chain.

---

### Vision

Become the operational backbone of Ha-Meem Group: a fully integrated system where every department — HR, merchandising, the factory floor, finance, compliance, and the boardroom — works from a single source of truth. Long-term, WeavoGo aims to expose AI-assisted insights (already scaffolded via `ai-chat.service.ts` and `ai-auth.service.ts`) and support multi-factory, multi-entity operations across the group.

---

### Present Implementation (what is live and working)

**Wired modules** — have route files, real pages, and service layers connected to the backend RBAC/HCM APIs:

| Module | Route | Pages implemented |
|--------|-------|-------------------|
| **HCM** (Human Capital Management) | `/hcm` | Overview/demo, Employee Database, Attendance (with calendar + list views, stat cards), Leave Management, Payroll, Performance |
| **Administration** | `/administration` | Overview/Stats, User Management, Roles & Permissions (RBAC), Audit Logs, Active Sessions, System Status, Company & Business Unit hierarchy |
| **Merchandising** | `/merchandising` | Overview/demo shell; pages directory mirrors HCM structure (employees, attendance, leave, payroll, performance stubs) — nav tree defines Buyer Orders, Order Costing, T&A, and BOM but dedicated merchandising pages are not yet implemented |
| **Projects** | `/projects` | Task Manager workspace (Board, List, Calendar, Planner) with the **Project Co-Worker Agent** — project health, summaries, applicable suggestions and a floating command chat. Client-side mock data (`features/projects/mocks`); see `features/projects/README.md`. Other project nav items still render the placeholder |

**Core shell and infrastructure** — fully implemented:

- **Layout shell**: `MainLayoutComponent` with `Sidebar`, `Header`, `TabBar`, `TabContent`, and `Footer`
- **Chrome-like tab system**: `TabService` — persistent, multi-tab navigation per session
- **Theme system**: `ThemeService` — light/dark/system, color tokens, font and radius controls
- **Auth**: `AuthService` with JWT lifecycle, `AuthGuard`, `loggedInGuard`, login page
- **Module registry**: `ModuleRegistryService` — signal-driven SSoT for all 15 modules, navigation trees, and active module state; auto-generates routes from the `MODULES` array
- **Page header**: `PageHeaderService` — signal-based title/description/badge/buttons consumed by `TabContentComponent`
- **Responsive**: `ResponsiveService` using CDK `BreakpointObserver`
- **HTTP layer**: `HttpService` — typed wrapper with retry, timeout, and error mapping
- **Shared components**: `DataTableComponent`, `FeatureCardComponent`, `ModuleCardComponent`, `QuickAccessComponent`, `LoadingSpinnerComponent`, `SystemStatusModalComponent`
- **AI scaffolding**: `ai-chat.service.ts`, `ai-auth.service.ts`, `ai-user.store.ts` — services exist, not yet surfaced in any page

**HCM services** (connected to API endpoints):
`employee.service.ts`, `attendance.service.ts`, `payroll.service.ts`, `hcm.service.ts`

**Administration services** (connected to RBAC API at `/rbac/administration/*`):
`administration.service.ts`, `organization.service.ts`, `rbac-api.service.ts`

**Production module** — folder exists (`features/production/`) with `production.models.ts` and `production.service.ts` scaffolded; no pages or routes registered yet.

**11 remaining modules** render `ModulePlaceholderComponent` — navigation trees are fully defined in `module.models.NavigationItem.ts` but no pages or route files exist yet:

`sample_development`, `inventory`, `supply_chain`, `quality`, `finance`, `ie`, `sales`, `compliance`, `mis`, `office_docs`

(The `commercial`, `compliance`, `finance`, `ie`, `inventory`, `quality`, `sample-development`, and `supply-chain` feature folders exist on disk but contain no pages or wired routes.)

---

> For the complete reference, read `.claude/skill.md`. For architecture diagrams and API maps, see `.claude/architecture.md`. For design tokens, see `.claude/design-system.md`.

---

## Commands

```bash
npm start          # Dev server — localhost:4200, hash routing (HashLocationStrategy)
npm run build      # Production build
npm test           # Vitest (not Karma/Jest)
```

There is no lint script. Prettier is configured in `package.json` (`printWidth: 100`, `singleQuote: true`, HTML uses the `angular` parser).

To run a single test file, use Vitest directly:
```bash
npx vitest run src/app/path/to/file.spec.ts
```

---

## Non-Negotiable Rules

1. **Standalone only** — no NgModules anywhere
2. **OnPush** on every component (`ChangeDetectionStrategy.OnPush`)
3. **Signals first** — `signal()`, `computed()`, `effect()`; RxJS only for HTTP/router events
4. **Strict TypeScript** — no `any` (sole exception: `LucideIconType` alias in `module.model.ts`)
5. **Lazy loading** — all features via `loadChildren` / `loadComponent`
6. **Modern template syntax** — `@if` / `@for` (with `track`) / `@let` / `@else`; never `*ngIf` / `*ngFor`
7. **Design tokens only** — no hardcoded colors or spacing; use `styles.css` CSS variables
8. **Page headers** — set via `PageHeaderService.setHeader()` in `ngOnInit`, clear in `ngOnDestroy`

---

## Architecture

**Stack:** Angular 21 · TypeScript 5.9 · TailwindCSS v4 · PrimeNG (Aura theme) · Lucide Icons · Vitest  
**Backend:** .NET (Calcifer) at `https://api.hameemgroup.com:9090/api` (configured in `src/environments/environment.ts`)

### Layout Shell

```
AppComponent (<router-outlet>)
  ├── LoginComponent          (no auth)
  └── MainLayoutComponent     (AuthGuard)
        ├── Sidebar           ← ModuleRegistryService
        ├── Header            ← TabService, ThemeService, AuthService, ResponsiveService
        ├── TabBar            ← TabService
        └── TabContent        ← <router-outlet>, PageHeaderService
```

### Central Services (all `providedIn: 'root'`)

| Service | Role |
|---------|------|
| `ModuleRegistryService` | Single source of truth for all 15 modules, nav trees, active module. Syncs Router URL → `activeModuleId` signal. |
| `TabService` | Chrome-like tabs — open/close/persist. Syncs `NavigationEnd` → `activeTabId`. |
| `ThemeService` | `.dark` class on `<html>`, color, radius, font. |
| `AuthService` | JWT lifecycle — localStorage keys: `weavo_auth_token`, `weavo_user`, `weavo_token_expiry`. |
| `PageHeaderService` | Signal-based title/description/buttons/badge consumed by `TabContentComponent`. |
| `ResponsiveService` | `isMobile` / `isTablet` / `isDesktop` signals via CDK `BreakpointObserver`. |
| `HttpService` | Typed HTTP wrapper with retry, timeout, and error mapping around `HttpClient`. |

### Routing

Routes are **auto-generated** at startup from the `MODULES` array in `sidebar.constants.ts`. Modules not in `MODULE_IMPORT_MAP` automatically get a placeholder page — no manual route entry needed.

**Critical:** `MODULE_IMPORT_MAP` must be kept in sync in **two places**:
1. `src/app/app.routes.ts` — evaluated before DI boots
2. `src/app/core/services/module-registry.service.ts` — runtime reactive state

**Route export convention:** feature route files must export `<MODULEID>_ROUTES` (uppercase, e.g. `HCM_ROUTES`, `ADMINISTRATION_ROUTES`).

Currently wired: `hcm`, `merchandising`, `administration`, `projects`. All others render `ModulePlaceholderComponent`.

### Feature Module Structure

```
features/<module>/
├── <module>.component.ts       # Minimal shell — just <router-outlet>
├── <module>.routes.ts          # Exports <MODULEID>_ROUTES
├── models/                     # Module-specific types
├── services/                   # Module-specific services
└── pages/<page>/
    ├── <page>.component.ts
    ├── <page>.component.html
    └── <page>.service.ts       # Optional page-level service
```

### Tailwind v4

**No `tailwind.config.js`** — all tokens defined in the `@theme` block inside `src/styles.css`. Classes map directly: `bg-primary`, `text-foreground`, `border-border`, `shadow-soft`, `shadow-card`.

### Header Stacking Context (common gotcha)

`<header>` is `relative z-50` — a stacking context. A `position:fixed` child with a high z-index inside the header still paints **below** the sidebar (root-level `z-60`). Safe patterns for full-screen panels:
1. **Self-portal**: `document.body.appendChild(hostEl)` in `ngAfterViewInit`, `remove()` in `ngOnDestroy`. Add `(click)="$event.stopPropagation()"` on the drawer root. See `MessagesPanelComponent` for reference.
2. **Lift to `MainLayoutComponent`**: render the panel as a sibling of `<app-sidebar>`.

Never raise z-index inside the header to fix layering — it cannot win against a sibling stacking context.

---

## Key File Map

| What | Where |
|------|-------|
| Routes | `src/app/app.routes.ts` |
| App providers | `src/app/app.config.ts` |
| Global styles / tokens | `src/styles.css` |
| Module definitions + nav trees | `src/app/shared/components/sidebar/sidebar.constants.ts` |
| Core types (`Module`, `NavItem`, `Tab`) | `src/app/core/models/module.model.ts` |
| Module registry (SSoT) | `src/app/core/services/module-registry.service.ts` |
| Tab service | `src/app/core/services/tab.service.ts` |
| Page header service | `src/app/core/services/page-header.service.ts` |
| Auth service | `src/app/core/auth/services/auth.service.ts` |
| API endpoint constants | `src/app/core/constants/api-endpoints.const.ts` |
| HTTP service | `src/app/core/services/api/http.service.ts` |
| Main layout | `src/app/layouts/main-layout/main-layout.ts` |
| Environment config | `src/environments/environment.ts` |
