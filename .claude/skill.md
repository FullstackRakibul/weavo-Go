# WeavoGo — AI Context & Skill File

> **Read this FIRST before writing or modifying any code.**
> This file is the frontend source of truth for any AI model working on the WeavoGo codebase.
> For the .NET API in `backend/`, read `.claude/backend.md`.

---

## 1. What Is WeavoGo?

**WeavoGo** is an enterprise **ERP/MES** (Enterprise Resource Planning / Manufacturing Execution System) web application targeting the **garment & apparel manufacturing industry**. Think SAP for garment factories, with a modern Vercel/Linear-inspired UI.

### Key Characteristics
- **15 business modules**: HCM, Merchandising, Sample Development, Production, Inventory, Supply Chain, Quality, Finance, IE, Commercial, Compliance, Administration, MIS, Projects, Office Docs
- **Chrome-like tabbed interface**: Users open multiple pages as tabs, navigate across modules
- **Zinc design system**: Vercel/Linear-inspired — clean, minimal, professional
- **Signal-based reactivity**: Angular 21 signals everywhere, OnPush change detection
- **Multi-unit architecture**: Users can have different roles at different business units (factory, office, warehouse)

| Key | Value |
|-----|-------|
| **Author** | Rakibul H. Rabbi |
| **Repo** | `FullstackRakibul/weavo-Go` |
| **Industry** | Apparel & Garment Manufacturing |
| **Backend** | .NET 8 (Calcifer), source in `backend/v1/`, deployed at `https://api.hameemgroup.com:9090/api` |

---

## 2. Technology Stack

| Layer | Technology | Version |
|-------|-----------|---------|
| Framework | Angular (standalone-only) | `^21.2.0` |
| Language | TypeScript (strict mode) | `~5.9.2` |
| Styling | TailwindCSS v4 (CSS-first) | `^4.1.12` |
| CSS Processor | PostCSS + `@tailwindcss/postcss` | `^8.5.3` |
| UI Library | PrimeNG | `^21.1.1` |
| Theming | `@primeuix/themes` (Aura preset) | `^2.0.3` |
| Icons | `lucide-angular` | `^0.574.0` |
| Reactivity | Angular Signals (primary) | — |
| RxJS | Fallback for HTTP/router only | `~7.8.0` |
| Testing | Vitest + jsdom | `^4.0.8` |
| Font | Ubuntu Sans (primary) | — |
| Package Mgr | npm | `11.3.0` |

---

## 3. Commands

```bash
npm start          # ng serve (dev server on localhost:4200, HashLocationStrategy)
npm run build      # ng build (production)
npm test           # ng test (Vitest)
```

---

## 4. Project Structure

```
src/
├── app/
│   ├── core/                           # Singleton services, guards, auth, models
│   │   ├── auth/
│   │   │   ├── guards/                 # AuthGuard (class), loggedInGuard (functional)
│   │   │   ├── interceptors/           # authInterceptor (functional HttpInterceptorFn)
│   │   │   ├── models/                 # LoginResponseDto, LoginRequest
│   │   │   ├── services/              # AuthService (JWT, localStorage)
│   │   │   └── utils/                  # JwtUtils (validation, expiry)
│   │   ├── constants/
│   │   │   └── api-endpoints.const.ts  # Centralized API endpoint map
│   │   ├── models/
│   │   │   ├── module.model.ts         # Module, NavItem, Tab, ModuleId, LucideIconType
│   │   │   └── theme.model.ts          # Theme types
│   │   └── services/
│   │       ├── api/                    # HttpService, BaseApiService
│   │       ├── module-registry.service.ts  # ★ Central module + nav registry
│   │       ├── module.service.ts           # Backward-compat façade → registry
│   │       ├── tab.service.ts              # Chrome-like tab management
│   │       ├── theme.service.ts            # Dark/light mode, color, radius
│   │       ├── page-header.service.ts      # Dynamic page header (title, breadcrumbs, buttons)
│   │       └── responsive.service.ts       # Breakpoint detection (CDK)
│   │
│   ├── features/                       # Lazy-loaded feature modules (live vs mock data: see CLAUDE.md)
│   │   ├── hcm/                        # ✅ Wired (employees is live; other pages use mock data)
│   │   ├── merchandising/              # ✅ Wired (demo shell only)
│   │   ├── administration/             # ✅ Wired (overview, system status, business units are live)
│   │   ├── projects/                   # ✅ Wired (Task Manager + Co-Worker Agent, mock data)
│   │   ├── ftp-clients/                # ✅ Standalone /ftp-clients page (data/, pages/, ui/)
│   │   ├── production/                 # ⏳ Model + service only, not wired
│   │   ├── inventory/                  # ⏳ Scaffold
│   │   ├── quality/                    # ⏳ Scaffold
│   │   ├── finance/                    # ⏳ Scaffold
│   │   ├── ie/                         # ⏳ Scaffold
│   │   ├── commercial/                 # ⏳ Scaffold
│   │   ├── compliance/                 # ⏳ Scaffold
│   │   ├── sample-development/         # ⏳ Scaffold
│   │   └── supply-chain/              # ⏳ Scaffold
│   │
│   ├── layouts/
│   │   └── main-layout/               # Shell: sidebar + header + tab-bar + content + footer
│   │
│   ├── pages/
│   │   ├── home/                       # Dashboard / module launcher
│   │   ├── login/                      # JWT login (email or employee ID)
│   │   ├── module-placeholder/         # "Under Development" for unimplemented modules
│   │   ├── module-not-found/           # Unknown module 404
│   │   └── not-found/                  # Global 404
│   │
│   ├── shared/
│   │   ├── components/
│   │   │   ├── header/                 # Global search, AI panel, notifications, profile, module launcher
│   │   │   ├── sidebar/               # Module selector + navigation tree + quick actions
│   │   │   ├── tab-bar/               # Chrome-like tabs with overflow dropdown
│   │   │   ├── footer/                # Global footer
│   │   │   ├── data-table/            # DataGridComponent (app-data-grid), the standard table
│   │   │   ├── feature-card/          # Feature showcase cards
│   │   │   ├── module-card/           # Module grid cards
│   │   │   ├── quick-access/          # Quick access panel
│   │   │   └── system-status-modal/   # System health modal
│   │   └── ui/                         # Low-level primitives (badge, button, input)
│   │
│   ├── app.routes.ts                   # Root routes (auto-generated from MODULES array)
│   ├── app.config.ts                   # Providers (Router, PrimeNG Aura, HttpClient)
│   └── app.ts                          # Root component (<router-outlet>)
│
├── environment.ts                      # API, FTP and AI URLs, timeout, retry config
├── styles.css                          # Global design system (Tailwind v4 @theme tokens)
├── main.ts                             # Bootstrap entry
└── index.html                          # HTML shell (Google Fonts)
```

---

## 5. Architecture Rules (Non-Negotiable)

### 5.1 Standalone Components Only
Every component, pipe, and directive **must** be `standalone: true`. No NgModules ever.

### 5.2 OnPush Change Detection
```typescript
@Component({ changeDetection: ChangeDetectionStrategy.OnPush })
```

### 5.3 Signal-First Reactivity
- Use `signal()`, `computed()`, `effect()` for all state
- Use `.asReadonly()` for public state in services
- Private signals use `_` prefix: `_items`, `_loading`
- Only use RxJS when signals are insufficient (HTTP calls, router events)

### 5.4 Strict TypeScript
- `strict: true`, `strictTemplates: true`
- **No `any` types** (only exception: `LucideIconType` alias)
- `noImplicitReturns`, `noFallthroughCasesInSwitch`, `noImplicitOverride`

### 5.5 Lazy Loading
Every feature module lazy-loaded via `loadChildren` / `loadComponent`.

### 5.6 Modern Template Syntax
`@if`, `@else`, `@for` with `track`, `@let`. **Never** `*ngIf` or `*ngFor`.

---

## 6. Routing Architecture

### How It Works
1. `MODULES` array in `core/models/module.model.ts` (re-exported by `sidebar.constants.ts`) defines all 15 modules with metadata (id, name, icon, route, gradient, order)
2. `MODULE_IMPORT_MAP` in **both** `app.routes.ts` and `module-registry.service.ts` maps module IDs to lazy imports
3. Modules NOT in the import map automatically get a placeholder "Under Development" page
4. Routes auto-generated: `MODULES.map(mod => ({ path: mod.id, loadChildren: ... }))`

### Currently Implemented Modules (in MODULE_IMPORT_MAP)
- `hcm` → `features/hcm/hcm.routes.ts` (exports `HCM_ROUTES`)
- `merchandising` → `features/merchandising/merchandising.routes.ts`
- `administration` → `features/administration/administration.routes.ts` (exports `ADMINISTRATION_ROUTES`)
- `projects` → `features/projects/projects.routes.ts` (exports `PROJECTS_ROUTES`)

Non-module routes declared directly in `app.routes.ts`: `todo` (Task Manager) and `ftp-clients`.

### Adding a New Module
1. Create `features/<module>/<module>.routes.ts` exporting `<MODULEID>_ROUTES: Routes`
2. Add entry to `MODULE_IMPORT_MAP` in **both** `app.routes.ts` AND `module-registry.service.ts`
3. The export naming convention is `<MODULEID>_ROUTES` (uppercase)

### Route Config Details
- Location strategy: `withHashLocation()` (hash-based URLs)
- Auth: `AuthGuard` (class-based) on main layout, `loggedInGuard` (functional) on login
- URL pattern: `/#/login`, `/#/` (home), `/#/<moduleId>/<subpath>`

---

## 7. Design System

### 7.1 Color System (Vercel-Style Zinc Palette)
HSL custom properties in `:root` (light) and `.dark` (dark):
```
--background, --foreground, --card, --card-foreground
--primary, --primary-foreground, --secondary, --secondary-foreground
--muted, --muted-foreground, --accent, --accent-foreground
--destructive, --destructive-foreground
--border, --input, --ring
--chart-1 through --chart-5
```

### 7.2 Tailwind v4 (CSS-First, No Config File)
- **No `tailwind.config.js`** — all theming via `@theme` block in `styles.css`
- Import: `@import "tailwindcss" important;`
- Semantic classes: `bg-primary`, `text-foreground`, `border-border`
- Shadow tokens: `--shadow-soft`, `--shadow-card`
- Radius tokens: `--radius-sm`, `--radius-md`, `--radius-lg`, `--radius-xl`

### 7.3 Typography
- **Ubuntu Sans**, falling back to `sans-serif`. Inter and IBM Plex Sans are loaded in `index.html` but not in the active font stack
- Heading scale: h1 (2.25rem/700), h2 (1.5rem/600), h3 (1.25rem/600), h4 (1rem/600)
- Letter-spacing: h1 (-0.025em), h2 (-0.015em)

### 7.4 Dark Mode
- Class-based: `.dark` on `<html>` element
- `@custom-variant dark` in `styles.css` binds `dark:` to the `.dark` class, not the OS setting
- ThemeService manages mode (light/dark/system); it is not persisted. See known issues in `design-system.md`
- Always provide `dark:` variants for backgrounds, text, borders

### 7.5 Module Gradients (unique per module)
| Module | Gradient |
|--------|----------|
| HCM | `from-blue-500 to-blue-700` |
| Merchandising | `from-purple-500 to-purple-700` |
| Production | `from-orange-500 to-orange-700` |
| Inventory | `from-emerald-500 to-emerald-700` |
| Administration | `from-slate-500 to-slate-700` |
| *(full list in `design-system.md`)* | |

### 7.6 Scrollbar
Ultra-thin 2px scrollbar styled with design tokens (both WebKit and Firefox).

---

## 8. Component Patterns

### Creating a Component
```typescript
import { Component, ChangeDetectionStrategy, signal, computed, input, output, inject } from '@angular/core';
import { LucideAngularModule, Home } from 'lucide-angular';

@Component({
  selector: 'app-my-component',
  standalone: true,
  imports: [LucideAngularModule],
  templateUrl: './my-component.html',
  styleUrl: './my-component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MyComponent {
  data = input.required<MyData>();     // Required input (signal-based)
  config = input<Partial<Config>>({}); // Optional with default
  action = output<ActionType>();       // Output event

  readonly HomeIcon = Home;            // Icon exposed to template
  private _state = signal<State>(initial);
  readonly derived = computed(() => this._state().items.length);
}
```

### CSS Convention
```css
:host { display: block; }
/* Only custom CSS when Tailwind is insufficient */
```

### Icon Usage (Lucide Angular)
```typescript
readonly HomeIcon = Home;
readonly UsersIcon = Users;
```
```html
<lucide-icon [img]="HomeIcon" class="w-4 h-4" />
<lucide-icon [img]="UsersIcon" class="w-5 h-5 text-primary" [strokeWidth]="1.5" />
```

### PrimeNG
- Individual imports: `ButtonModule`, `TableModule`, `DialogModule`
- Theme: **Aura** from `@primeuix/themes`
- Combine with Tailwind for spacing: `styleClass="w-full px-4 py-2"`

---

## 9. Key Services

| Service | Purpose |
|---------|---------|
| `ModuleRegistryService` | **Central SSoT**: module registry, nav trees, route generation, active module (syncs with Router) |
| `TabService` | Chrome-like tab management (open, close, closeAll, closeToRight) + router sync + persistence |
| `ThemeService` | Dark/light/system mode and border radius. Color and font setters have no visible effect yet |
| `AuthService` | JWT login/logout, token management, user profile, password management |
| `PageHeaderService` | Dynamic page header (title, description, action buttons, badge) |
| `ResponsiveService` | Breakpoint detection (isMobile, isTablet, isDesktop) via CDK |
| `HttpService` | Typed HTTP wrapper with retry, timeout, error handling |
| `BaseApiService` | Generic CRUD base for feature services |

### Service Pattern
```typescript
@Injectable({ providedIn: 'root' })
export class ExampleService {
  private _items = signal<Item[]>([]);
  private _loading = signal(false);

  readonly items = this._items.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly count = computed(() => this._items().length);

  setItems(newItems: Item[]): void {
    this._items.set(newItems);
  }
}
```

---

## 10. Authentication

### Flow
1. Login → `AuthService.login(identifier, password)` → POST `/auth/login`
2. Backend returns `ApiResponse<LoginResponseDto>` with JWT token + user profile
3. Token stored in `localStorage`: `weavo_auth_token`, `weavo_user`, `weavo_token_expiry`
4. `authInterceptor` (functional `HttpInterceptorFn`) attaches the `Bearer` token, except for AI (`aiApiUrl`) and FTP (`ftpApiBaseUrl`) requests
5. 401 → auto logout + redirect to `/login`
6. `AuthGuard` checks `isAuthenticated()` + `JwtUtils.isTokenValid()`

### API Response Format
```typescript
interface ApiResponse<T> {
  status: boolean;     // success flag
  data: T;             // payload
  message: string;
}
```
`HttpService` unwraps `data` and throws when `status` is false. Use `postRaw` when you need the envelope.

---

## 11. Layout Architecture

```
┌──────────────────────────────────────────────────┐
│ ┌──────────┐ ┌─────────────────────────────────┐ │
│ │          │ │           Header (h-9)           │ │
│ │          │ ├─────────────────────────────────┤ │
│ │ Sidebar  │ │      Tab Bar (Chrome-like)      │ │
│ │          │ ├─────────────────────────────────┤ │
│ │          │ │                                 │ │
│ │          │ │    Tab Content (router-outlet)  │ │
│ │          │ │                                 │ │
│ ├──────────┤ │                                 │ │
│ │ Footer   │ │                                 │ │
│ └──────────┘ └─────────────────────────────────┘ │
└──────────────────────────────────────────────────┘
```

### Responsive Behavior
- **Desktop (≥1024px)**: Sidebar visible, full layout
- **Tablet (768-1023px)**: Sidebar as collapsible drawer
- **Mobile (<768px)**: Sidebar as fullscreen overlay

### Header Responsive Pattern (h-9, three zones)
- **Left**: `<app-header-brand>` — logo on desktop, logo + brand text + **hamburger toggle** on mobile (`md:hidden`). The hamburger lives inside `HeaderBrandComponent`, not in `HeaderComponent`.
- **Center**: `<app-global-search variant="bar">` rendered only on `md+`. The bar trigger fills `max-w-xl lg:max-w-2xl`.
- **Right**: Single tight actions row visible on **every viewport**. A second `<app-global-search variant="icon">` instance lives at the front of this row, gated by `md:hidden`, so users always have a search affordance.
- All action buttons share `getActionButtonClass(isActive)` — compact 28×28 pill with hardware-accelerated `hover:scale-105 active:scale-95` micro-interaction.

### Stacking-Context Rule (READ BEFORE ADDING HEADER PANELS)
`<header>` is `relative z-50` — a **stacking context** that traps every descendant. A `position:fixed` child with `z-[999]` inside the header still paints **below** the sidebar drawer (`z-70`, below 1024px; the desktop sidebar has no z-index). Two safe options when adding a full-screen panel:
1. **Self-portal in `ngAfterViewInit`**: `document.body.appendChild(this.hostEl.nativeElement)` (and `remove()` in `ngOnDestroy`). Add `(click)="$event.stopPropagation()"` on the drawer root so the header's `document:click` close-all handler doesn't dismiss the panel on internal clicks. Pattern reference: `MessagesPanelComponent`.
2. **Lift the panel to `MainLayoutComponent`**: render it as a sibling of `<app-sidebar>` and plumb open-state via inputs/outputs.

Never rely on raising z-index inside the header — it cannot win against a sibling stacking context.

---

## 12. Page Header Pattern

Every page declares its header via `PageHeaderService`:

```typescript
export class MyPageComponent implements OnInit, OnDestroy {
  private readonly pageHeader = inject(PageHeaderService);

  ngOnInit(): void {
    this.pageHeader.setHeader({
      title: 'Page Title',
      description: 'Short description',
      buttons: [
        { label: 'Action', icon: PlusIcon, variant: 'primary', action: () => this.doAction() },
      ],
      badge: { label: 'Live', variant: 'success' },
    });
  }

  ngOnDestroy(): void {
    this.pageHeader.clearHeader(); // ALWAYS clear on destroy
  }
}
```

---

## 13. Feature Module Pattern

```
features/<module>/
├── <module>.component.ts       # Shell (pass-through <router-outlet>)
├── <module>.routes.ts          # Export <MODULEID>_ROUTES
├── <module>-demo.component.ts  # Overview/demo page (optional)
├── models/                     # Module-specific types
├── services/                   # Module-specific services
└── pages/                      # Lazy-loaded pages
    ├── <page-a>/
    │   ├── <page-a>.component.ts
    │   ├── <page-a>.component.html
    │   └── <page-a>.service.ts    # Page-level service (optional)
    └── <page-b>/ ...
```

### Key Principles
1. Shell component is minimal — just `<router-outlet>`
2. Pages register own header via `PageHeaderService.setHeader()` / `clearHeader()`
3. All components use OnPush, all routes use lazy loading
4. Removing a feature folder entirely should not harm the rest of the project

---

## 14. Core Type System

```typescript
type ModuleId = 'hcm' | 'merchandising' | 'sample_development' | 'production' |
  'inventory' | 'supply_chain' | 'quality' | 'finance' | 'ie' | 'sales' |
  'compliance' | 'administration' | 'projects' | 'mis' | 'office_docs';

interface Module {
  id: ModuleId; name: string; label: string; description: string;
  icon: LucideIconType; routePath: string; order: number;
  enabled: boolean; gradient: string; permissions?: string[];
}

interface NavItem {
  id: string; label: string; description?: string;
  icon: LucideIconType; children?: NavItem[];
  badge?: string; color?: string; route?: string;
}

interface Tab {
  id: string; title: string; description?: string;
  icon?: LucideIconType; breadcrumbs?: string[];
  breadcrumbIcons?: LucideIconType[];
  moduleId: ModuleId | null; path?: string;
}
```

---

## 15. Responsive Design (MANDATORY)

> **Every UI element must work at ALL breakpoints. No exceptions.**

| Breakpoint | Tailwind | Must Fit? |
|---|---|---|
| < 640px | (default) | ✅ Mobile |
| ≥ 640px | `sm:` | ✅ Large phones |
| ≥ 768px | `md:` | ✅ Tablets |
| ≥ 1024px | `lg:` | ✅ Laptops |
| ≥ 1280px | `xl:` | ✅ Desktop |
| ≥ 1536px | `2xl:` | ✅ Ultra-wide |

### Rules
- Use `flex-1 min-w-0` on flexible containers (prevent overflow)
- Use `shrink-0` on fixed elements (icons, buttons)
- Use `truncate` on text that may overflow
- Touch targets: min **44px** on mobile
- Font sizes: min **14px body**, **16px inputs** on mobile
- Grid: `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3`

---

## 16. Code Quality

- No `console.log` — use `console.warn` / `console.error` only
- No unused imports
- All `@for` must use `track` with unique identifiers
- No hardcoded colors/spacing — use design tokens
- All interactive elements need ARIA attributes
- Prettier: `printWidth: 100`, `singleQuote: true`, HTML uses `angular` parser

---

## 17. Performance Budgets

- Initial bundle: warn at **1.5MB**, error at **3MB**
- Component styles: warn at **16kB**, error at **24kB**
- All components must use OnPush
- All features must be lazy-loaded

---

## 18. Key Files Quick Reference

| Purpose | Path |
|---------|------|
| Root routes | `src/app/app.routes.ts` |
| App config | `src/app/app.config.ts` |
| Global styles / tokens | `src/styles.css` |
| Module definitions + core types | `src/app/core/models/module.model.ts` |
| Navigation trees | `src/app/core/models/module.models.NavigationItem.ts` |
| Environment | `src/environment.ts` |
| Module registry (SSoT) | `src/app/core/services/module-registry.service.ts` |
| Tab management | `src/app/core/services/tab.service.ts` |
| Page header service | `src/app/core/services/page-header.service.ts` |
| Theme management | `src/app/core/services/theme.service.ts` |
| Auth service | `src/app/core/auth/services/auth.service.ts` |
| API endpoints | `src/app/core/constants/api-endpoints.const.ts` |
| HTTP service | `src/app/core/services/api/http.service.ts` |
| Main layout | `src/app/layouts/main-layout/main-layout.ts` |
| Header | `src/app/shared/components/header/header.ts` |
| Sidebar | `src/app/shared/components/sidebar/sidebar.ts` |
| Tab content | `src/app/shared/components/tab-bar/tab-content.component.ts` |
| Governance | `guidelines/Guidelines.md` |
| Backend reference | `.claude/backend.md` |

---

## 19. Design Benchmark

Target quality comparable to: **SAP Fiori** (enterprise clarity), **Workday** (responsive enterprise UX), **Vercel / Linear / Notion** (modern layout discipline).
