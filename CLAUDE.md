# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

---

## Project Summary

### What is WeavoGo?

WeavoGo is a purpose-built enterprise ERP and MES (Manufacturing Execution System) for **Ha-Meem Group**, one of Bangladesh's largest ready-made garment exporters. It replaces a patchwork of disconnected spreadsheets and legacy tools with a single, unified web platform covering every operational domain — from the factory floor to the boardroom.

The frontend is built with **Angular 21**, **TypeScript 5.9**, **TailwindCSS v4**, **PrimeNG (Aura theme)**, and **Lucide Icons**. The backend is a **.NET 8 API (Calcifer)**, with its source in `backend/v1/`, hosted at `https://api.hameemgroup.com:9090/api`.

---

### Mission

Digitize and unify Ha-Meem Group's garment manufacturing operations into a single, real-time platform — eliminating manual reconciliation, reducing production delays, and giving management accurate data at every level of the supply chain.

---

### Vision

Become the operational backbone of Ha-Meem Group: a fully integrated system where every department — HR, merchandising, the factory floor, finance, compliance, and the boardroom — works from a single source of truth. Long-term, WeavoGo aims to expand its AI-assisted insights (today: the Ask AI header panel) and support multi-factory, multi-entity operations across the group.

---

### Present Implementation (verified 2026-12-14)

**Wired modules** (in `MODULE_IMPORT_MAP`). A page being wired does not mean it uses real data:

| Module | Route | Live API data | Mock or static data |
|--------|-------|---------------|---------------------|
| **HCM** | `/hcm` | Employees (`/employees/view-directory`) | Overview, Attendance, Leaves, Payroll, Performance |
| **Administration** | `/administration` | Overview stats, System Status, Company Business Unit | Users, Roles & Permissions, Audit Logs, Active Sessions. The backend endpoints and `rbac-api.service.ts` methods for these already exist |
| **Projects** | `/projects` | None | Task Manager (Board, List, Calendar, Planner) with the Project Co-Worker Agent. See `features/projects/README.md`. Other nav items render the placeholder |
| **Merchandising** | `/merchandising` | None | Demo shell; pages mirror HCM. Buyer Orders, Costing, T&A and BOM are not built |
| **Mail Console** | `/mail_console` | None yet: `environment.mailConsole.mockApi` routes calls to an in-browser mock. The real API is Calcifer `/api/v1/mail` (`backend/v1/Features/MailConsole`), which sends through `msdb.dbo.sp_send_dbmail` | Clients, Templates, Delivery (Database Mail profiles), API Console (Connect → Verify → Communicate → Close; mail with attachments). Limited to `mailConsole.allowedRoles`. Also in Quick Access |

**Standalone routes** (not sidebar modules): `/ftp-clients` is the file server browser and uploader (images, PDFs, videos), live against `ftpApiBaseUrl`. `/todo` redirects to `/projects/task-manager`. Quick Access shortcuts without a page (`underDevelopment` in `quick-actions.mock.ts`) get placeholder routes.

**Tabs**: a tab's id is its route path (`core/services/tab-identity.ts`), so a page is open in one tab at most. Only `TabService` maps the URL to the active tab, and only `MainLayoutComponent.handleAddTab` opens tabs from the sidebar and header.

**Core shell**: layout, persistent tabs, theming, JWT auth, module registry, page header, responsive service and HTTP layer are all implemented. The **Ask AI** header panel uses `ai-chat.service.ts` against the separate RabbitIC backend (`aiApiUrl`).

**Shared components**: `DataGridComponent` (`app-data-grid`, the standard table), `FeatureCardComponent`, `ModuleCardComponent`, `QuickAccessComponent`, `SystemStatusModalComponent`.

**11 remaining modules** render `ModulePlaceholderComponent`; their nav trees are defined but they have no pages: `sample_development`, `production`, `inventory`, `supply_chain`, `quality`, `finance`, `ie`, `sales`, `compliance`, `mis`, `office_docs`. `features/production/` has a model and service only.

---

> **Project context lives in `.claude/`:**
> - `skill.md`: complete frontend reference. Read it first
> - `architecture.md`: data flow, service graph, navigation trees
> - `components.md`: shared component APIs
> - `design-system.md`: theme, tokens and known ThemeService issues
> - `backend.md`: Calcifer API, endpoints, RBAC, conventions and safety rules. Read it before touching `backend/`

---

## Commands

```bash
npm start          # Dev server — localhost:4200, hash routing (HashLocationStrategy)
npm run build      # Production build
npm test           # Vitest (not Karma/Jest)

dotnet build backend/v1/Calcifer.Api.csproj   # Backend build
```

Running the backend applies EF migrations and seed data to the configured database. Check the connection string first, and never print or commit values from `backend/v1/appsettings*.json`.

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
**Backend:** .NET 8 (Calcifer) in `backend/v1/`, deployed at `https://api.hameemgroup.com:9090/api` (configured in `src/environment.ts`)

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
| `ModuleRegistryService` | Single source of truth for all 16 modules, nav trees, active module. Syncs Router URL → `activeModuleId` signal. |
| `TabService` | Chrome-like tabs — open/close/persist. Syncs `NavigationEnd` → `activeTabId`. |
| `ThemeService` | `.dark` class on `<html>`, color, radius, font. |
| `AuthService` | JWT lifecycle — localStorage keys: `weavo_auth_token`, `weavo_user`, `weavo_token_expiry`. |
| `PageHeaderService` | Signal-based title/description/buttons/badge consumed by `TabContentComponent`. |
| `ResponsiveService` | `isMobile` / `isTablet` / `isDesktop` signals via CDK `BreakpointObserver`. |
| `HttpService` | Typed HTTP wrapper with retry, timeout, and error mapping around `HttpClient`. |

### Routing

Routes are **auto-generated** at startup from the `MODULES` array in `core/models/module.model.ts` (re-exported by `sidebar.constants.ts`). Modules not in `MODULE_IMPORT_MAP` automatically get a placeholder page — no manual route entry needed.

**Critical:** `MODULE_IMPORT_MAP` must be kept in sync in **two places**:
1. `src/app/app.routes.ts` — evaluated before DI boots
2. `src/app/core/services/module-registry.service.ts` — runtime reactive state

**Route export convention:** feature route files must export `<MODULEID>_ROUTES` (uppercase, e.g. `HCM_ROUTES`, `ADMINISTRATION_ROUTES`).

Currently wired: `hcm`, `merchandising`, `administration`, `projects`, `mail_console`. All others render `ModulePlaceholderComponent`.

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

### Backend Feature Slice: Mail Console

`backend/v1/Features/MailConsole/` extends the `Features/Employees` slice with `Models/`, `Http/` and `Security/` folders. The frontend counterpart is `src/app/features/mail-console/`.

```
backend/v1/Features/MailConsole/
├── MailConsoleOptions.cs        # Config: limits, send procedure (allow-listed), attachments
├── MailConsoleState.cs          # Built at startup: is Mail Console usable? If not, /api/v1/mail → 503 mail_unavailable
├── Models/                      # EF entities (migration AddMailConsole)
│   ├── MailClient.cs            #   AuditBase; "mc_" ID, token hash + salt
│   ├── MailClientProfile.cs     #   client ↔ profile link
│   ├── MailProfile.cs           #   AuditBase; Database Mail profile + JWT issuer/secret
│   ├── MailSession.cs           #   one row per session (JWT "sid")
│   ├── MailTemplate.cs          #   AuditBase; draft content
│   ├── MailTemplateVersion.cs   #   published versions
│   ├── MailMessage.cs           #   queued mail, "msg_" ID
│   ├── MailMessageStatus.cs     #   Queued → Forwarding → Accepted | Retrying | Failed
│   └── MailAttachment.cs
├── Dtos/
│   ├── MailEnvelope.cs          # { statusCode, message, data } and error codes
│   └── MailAdminDtos.cs         # Admin request/response DTOs
├── Http/
│   ├── MailEnvelopeFilter.cs    # Wraps results of endpoints marked MailEndpointMetadata
│   └── MailEnvelopeMiddleware.cs # Unhandled errors → 500 envelope
├── Repositories/                # I<Name>Repository + RepositoryBase<T>; Remove() soft-deletes
│   ├── IMailClientRepository.cs / MailClientRepository.cs
│   └── IMailProfileRepository.cs / MailProfileRepository.cs
├── Security/
│   ├── MailSecretHasher.cs      # Salted SHA-256 for tokens and secrets, constant-time check
│   └── MailSecretProtector.cs   # Data Protection for the profile JWT secrets
└── Services/
    └── MailAddressRules.cs      # Splits, checks and joins addresses for sp_send_dbmail
```

Rules for this slice:
- Every mail route answers with `MailEnvelope<T>`, not `ApiResponseDto`. The frontend's `mail-console.models.ts` must match the DTOs field for field.
- Never log the `Authorization`, `X-Client-Token` or `X-Client-Secret` headers, or session and client-issue response bodies.
- When new pieces arrive, put them in these folders: endpoints (`Map<Name>Apis`) at the slice root, as in Employees; session, send and queue-worker services in `Services/`.

### Tailwind v4

**No `tailwind.config.js`** — all tokens defined in the `@theme` block inside `src/styles.css`. Classes map directly: `bg-primary`, `text-foreground`, `border-border`, `shadow-soft`, `shadow-card`.

### Header Stacking Context (common gotcha)

`<header>` is `relative z-50` — a stacking context. A `position:fixed` child with a high z-index inside the header still paints **below** the sidebar drawer (`z-70`, below 1024px). The desktop sidebar has no z-index. Safe patterns for full-screen panels:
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
| Module definitions (`MODULES`) + core types | `src/app/core/models/module.model.ts` |
| Navigation trees | `src/app/core/models/module.models.NavigationItem.ts` |
| Module registry (SSoT) | `src/app/core/services/module-registry.service.ts` |
| Tab service | `src/app/core/services/tab.service.ts` |
| Page header service | `src/app/core/services/page-header.service.ts` |
| Auth service | `src/app/core/auth/services/auth.service.ts` |
| API endpoint constants | `src/app/core/constants/api-endpoints.const.ts` |
| HTTP service | `src/app/core/services/api/http.service.ts` |
| Main layout | `src/app/layouts/main-layout/main-layout.ts` |
| Environment config | `src/environment.ts` |
| Backend startup / DI / route mapping | `backend/v1/Program.cs`, `DependencyContainer/DependencyInversion.cs`, `Middleware/MiddlewareDependencyInversion.cs` |
