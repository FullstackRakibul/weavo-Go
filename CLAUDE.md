# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

> **WeavoGo** is an Angular 21 ERP for the garment manufacturing industry (Ha-Meem Group).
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

Currently wired: `hcm`, `merchandising`, `administration`. All others render `ModulePlaceholderComponent`.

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
