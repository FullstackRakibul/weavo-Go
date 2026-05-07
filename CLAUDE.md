# CLAUDE.md — WeavoGo Project Context

> **WeavoGo** is an enterprise ERP/MES for the garment manufacturing industry.
> For detailed instructions, read `.claude/skill.md`.

---

## Quick Context

| Key | Value |
|-----|-------|
| **What** | Angular 21 ERP with 15 business modules and Chrome-like tabbed UI |
| **Who** | Rakibul H. Rabbi (Ha-Meem Group) |
| **Stack** | Angular 21 · TypeScript 5.9 · TailwindCSS v4 · PrimeNG · Lucide Icons · Vitest |
| **Backend** | .NET (Calcifer) at `https://api.hameemgroup.com:9090/api` |
| **Design** | Vercel/Linear-inspired zinc palette, dark mode, responsive |

## Commands

```bash
npm start          # Dev server (localhost:4200, hash routing)
npm run build      # Production build
npm test           # Vitest tests
```

## Non-Negotiable Rules

1. **Standalone only** — no NgModules
2. **OnPush** change detection on every component
3. **Signals first** — `signal()`, `computed()`, `effect()`; RxJS only for HTTP/router
4. **Strict TypeScript** — no `any` (except `LucideIconType`)
5. **Lazy loading** — all feature modules via `loadChildren`/`loadComponent`
6. **Modern syntax** — `@if`/`@for`/`@let`, never `*ngIf`/`*ngFor`
7. **Design tokens** — no hardcoded colors/spacing, use `styles.css` tokens
8. **Responsive** — every element must work mobile → ultra-wide
9. **Page headers** — set via `PageHeaderService.setHeader()`, clear in `ngOnDestroy()`

## Key Architecture

- **Module Registry** (`ModuleRegistryService`): Single source of truth for all 15 modules, navigation trees, active module tracking
- **Tab System** (`TabService`): Chrome-like tabs, router sync, persistence
- **Routing**: Auto-generated from `MODULES` array; modules not in `MODULE_IMPORT_MAP` get placeholder
- **Auth**: JWT + `authInterceptor` (functional `HttpInterceptorFn`); `AuthGuard` + `loggedInGuard`

## Implemented Modules

| Module | Status |
|--------|--------|
| HCM (employees, attendance, leave, payroll, performance) | ✅ |
| Merchandising | ✅ |
| Administration (users, roles, audit logs, sessions, system status) | ✅ |
| All others (12 modules) | ⏳ Placeholder |

## File Map

| What | Where |
|------|-------|
| Routes | `src/app/app.routes.ts` |
| Module data | `src/app/shared/components/sidebar/sidebar.constants.ts` |
| Module registry | `src/app/core/services/module-registry.service.ts` |
| Core types | `src/app/core/models/module.model.ts` |
| Global styles | `src/styles.css` |
| Auth | `src/app/core/auth/services/auth.service.ts` |
| Layout | `src/app/layouts/main-layout/main-layout.ts` |
| Full skill file | `.claude/skill.md` |
| Architecture map | `.claude/architecture.md` |
| Design system ref | `.claude/design-system.md` |
| Component catalog | `.claude/components.md` |
