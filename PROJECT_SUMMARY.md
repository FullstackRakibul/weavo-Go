# WeavoGo — Project Summary

> Last verified against the codebase: 2026-07-12

WeavoGo is a purpose-built enterprise ERP / MES (Manufacturing Execution System) for **Ha-Meem Group**, one of Bangladesh's largest ready-made garment exporters. It unifies HR, merchandising, production, finance, compliance, and administration into a single real-time web platform backed by a single source of truth.

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Framework | Angular 21 (standalone components only, signals-first) |
| Language | TypeScript 5.9 (`strict: true`) |
| Styling | TailwindCSS v4 (tokens in `@theme` block of `src/styles.css` — no `tailwind.config.js`) |
| UI library | PrimeNG 21 (Aura theme) |
| Icons | Lucide (`lucide-angular`) |
| Testing | Vitest (not Karma/Jest) |
| Backend | .NET API "Calcifer" — `https://api.hameemgroup.com:9090/api` (configured in `src/environments/environment.ts`) |
| AI backend | RabbitIC AI scaffolding (`aiApiUrl` in environment; services exist, no UI yet) |

## Commands

```bash
npm start          # Dev server — localhost:4200 (HashLocationStrategy)
npm run build      # Production build
npm test           # Vitest
npx vitest run src/app/path/to/file.spec.ts   # Single test file
```

No lint script. Prettier configured in `package.json` (printWidth 100, singleQuote, Angular HTML parser).

---

## Module Status (15 modules total)

Routes are auto-generated at startup from the `MODULES` array (defined in `src/app/core/models/module.model.ts`, re-exported by `sidebar.constants.ts`). Any module without an entry in `MODULE_IMPORT_MAP` automatically renders `ModulePlaceholderComponent`.

### Wired (route file + pages + services)

| Module | Route | Pages |
|--------|-------|-------|
| **HCM** | `/hcm` | overview, employees, attendance, leaves, payroll, performance |
| **Merchandising** | `/merchandising` | overview, employees, attendance, leave, payroll, performance (pages mirror HCM; dedicated merchandising pages — buyer orders, costing, T&A, BOM — not yet built) |
| **Administration** | `/administration` | overview-stats, user-mgmt, role-perms (RBAC), audit-logs, sessions, status, company-business-unit |

### Scaffolded (folders exist, NOT in `MODULE_IMPORT_MAP`)

- **Production** — `features/production/` has `models/` and `services/` only; no pages or routes.
- **Sample Development** — `features/sample-development/sample_development.routes.ts` exists but is **empty** and unregistered.
- `commercial`, `compliance`, `finance`, `ie`, `inventory`, `quality`, `supply-chain` — empty feature folders on disk.

### Placeholder-only (nav trees defined, no code)

`sample_development`, `production`, `inventory`, `supply_chain`, `quality`, `finance`, `ie`, `sales`, `compliance`, `mis`, `projects`, `office_docs` — all render `ModulePlaceholderComponent`.

---

## Application Shell

```
AppComponent (<router-outlet>)
  ├── LoginComponent          (loggedInGuard)
  └── MainLayoutComponent     (AuthGuard)
        ├── Sidebar           ← ModuleRegistryService
        ├── Header            ← TabService, ThemeService, AuthService, ResponsiveService
        ├── TabBar            ← TabService (Chrome-like persistent tabs)
        └── TabContent        ← <router-outlet> + PageHeaderService
```

### Core services (all `providedIn: 'root'`)

| Service | Role |
|---------|------|
| `ModuleRegistryService` | SSoT for all 15 modules, nav trees, active module; syncs Router URL → `activeModuleId` signal |
| `TabService` | Chrome-like tab open/close/persist; syncs `NavigationEnd` → `activeTabId` |
| `ThemeService` | Light/dark/system via `.dark` on `<html>`; color, radius, font controls |
| `AuthService` | JWT lifecycle — localStorage keys `weavo_auth_token`, `weavo_user`, `weavo_token_expiry` |
| `PageHeaderService` | Signal-based title/description/badge/buttons consumed by `TabContentComponent` |
| `ResponsiveService` | `isMobile` / `isTablet` / `isDesktop` signals via CDK `BreakpointObserver` |
| `HttpService` | Typed `HttpClient` wrapper — retry (3 attempts), 30s timeout, error mapping |

### Shared components

`DataTableComponent`, `FeatureCardComponent`, `ModuleCardComponent`, `QuickAccessComponent`, `LoadingSpinnerComponent`, `SystemStatusModalComponent`, plus shell pieces (`header/`, `sidebar/`, `tab-bar/`, `footer/`).

### Feature services connected to the backend

- **HCM:** `employee.service.ts`, `attendance.service.ts`, `payroll.service.ts`, `hcm.service.ts`
- **Administration (RBAC API `/rbac/administration/*`):** `administration.service.ts`, `organization.service.ts`, `rbac-api.service.ts`
- **AI (not surfaced in UI):** `ai-chat.service.ts`, `ai-auth.service.ts`, `ai-user.store.ts`

---

## Routing Conventions

- All features lazy-loaded via `loadChildren` / `loadComponent`.
- Feature route files export `<MODULEID>_ROUTES` (e.g. `HCM_ROUTES`, `ADMINISTRATION_ROUTES`).
- **`MODULE_IMPORT_MAP` must be kept in sync in two files:**
  1. `src/app/app.routes.ts` (evaluated before DI boots)
  2. `src/app/core/services/module-registry.service.ts` (runtime reactive state)

## Feature Module Structure

```
features/<module>/
├── <module>.component.ts     # Minimal shell — <router-outlet>
├── <module>.routes.ts        # Exports <MODULEID>_ROUTES
├── models/
├── services/
└── pages/<page>/
    ├── <page>.component.ts
    ├── <page>.component.html
    └── <page>.component.css
```

## Non-Negotiable Standards

1. Standalone components only — no NgModules
2. `ChangeDetectionStrategy.OnPush` everywhere
3. Signals first (`signal`, `computed`, `effect`); RxJS only for HTTP/router
4. Strict TS — no `any` (sole exception: `LucideIconType`)
5. Modern control flow — `@if` / `@for` (with `track`) / `@let`; never `*ngIf` / `*ngFor`
6. Design tokens only — no hardcoded colors/spacing (tokens in `src/styles.css`)
7. `PageHeaderService.setHeader()` in `ngOnInit`, cleared in `ngOnDestroy`
8. Header stacking: header is `z-50`, sidebar `z-60` — overlay panels must self-portal to `document.body` (see `MessagesPanelComponent`) or be lifted to `MainLayoutComponent`; never fix with z-index inside the header

---

For deeper reference see `CLAUDE.md`, `.claude/skill.md`, `.claude/architecture.md`, and `.claude/design-system.md`.
