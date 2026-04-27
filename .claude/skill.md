# WeavoGo — Claude Skill File

> This file teaches Claude how to work effectively with the WeavoGo codebase.
> Read this **before** writing or modifying any code.

---

## 1. What Is WeavoGo?

**WeavoGo** is an enterprise ERP/MES web application targeting the **garment manufacturing industry**. It features a Chrome-like tabbed interface, modular architecture with 15 business modules (HCM, Merchandising, Production, Inventory, Quality, Finance, IE, Supply Chain, Compliance, Administration, Commercial, Sample Development, MIS, Projects, Office Docs), and a Vercel/Linear-inspired zinc design system.

- **Author**: Rakibul H. Rabbi
- **Repo**: `FullstackRakibul/weavo-Go`
- **Industry**: Apparel & Garment Manufacturing
- **Backend API**: .NET (Calcifer-based), served at `https://api.hameemgroup.com:9090/api`

---

## 2. Technology Stack (Exact Versions)

| Layer         | Technology                       | Version    |
| ------------- | -------------------------------- | ---------- |
| Framework     | Angular (standalone-only)        | `^21.2.0`  |
| Language      | TypeScript (strict mode)         | `~5.9.2`   |
| Styling       | TailwindCSS v4 (CSS-first)       | `^4.1.12`  |
| CSS Processor | PostCSS + `@tailwindcss/postcss` | `^8.5.3`   |
| UI Library    | PrimeNG                          | `^21.1.1`  |
| Theming       | `@primeuix/themes` (Aura preset) | `^2.0.3`   |
| Icons         | `lucide-angular`                 | `^0.574.0` |
| Reactivity    | Angular Signals (primary)        | —          |
| RxJS          | Fallback only                    | `~7.8.0`   |
| Testing       | Vitest + jsdom                   | `^4.0.8`   |
| Font          | Ubuntu Sans (primary)            | —          |
| Package Mgr   | npm                              | `11.3.0`   |

---

## 3. Quick Commands

```bash
npm start          # ng serve --configuration development --host 0.0.0.0 (localhost:4200)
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
│   │   │   ├── guards/                 # AuthGuard (class-based), loggedInGuard (functional)
│   │   │   ├── interceptors/           # authInterceptor (functional HttpInterceptorFn)
│   │   │   ├── models/                 # LoginResponseDto, LoginRequest
│   │   │   ├── services/              # AuthService (JWT-based, localStorage tokens)
│   │   │   └── utils/                  # JwtUtils (token validation, expiry checks)
│   │   ├── constants/
│   │   │   └── api-endpoints.const.ts  # Centralized API endpoint map
│   │   ├── models/
│   │   │   ├── module.model.ts         # Module, NavItem, Tab, ModuleId, LucideIconType
│   │   │   └── theme.model.ts          # Theme types
│   │   └── services/
│   │       ├── api/                    # HttpService, BaseApiService, API integration guide
│   │       ├── module-registry.service.ts  # ★ Central module registry + route generation
│   │       ├── module.service.ts           # Backward-compat façade → ModuleRegistryService
│   │       ├── tab.service.ts              # Chrome-like tab management + router sync
│   │       ├── theme.service.ts            # Dark/light mode, color, radius, font
│   │       ├── page-header.service.ts      # Dynamic page header (title, breadcrumbs)
│   │       └── responsive.service.ts       # Breakpoint detection via CDK BreakpointObserver
│   │
│   ├── features/                       # Lazy-loaded feature modules
│   │   ├── hcm/                        # ★ Implemented: routes + pages (employees, attendance, leave, payroll, performance)
│   │   ├── merchandising/              # ★ Implemented: routes + demo page
│   │   ├── administration/             # ★ Implemented: routes
│   │   ├── production/                 # Scaffold only (uses placeholder)
│   │   ├── inventory/                  # Scaffold only
│   │   ├── quality/                    # Scaffold only
│   │   ├── finance/                    # Scaffold only
│   │   ├── ie/                         # Scaffold only
│   │   ├── commercial/                 # Scaffold only
│   │   ├── compliance/                 # Scaffold only
│   │   ├── sample-development/         # Scaffold only
│   │   ├── supply-chain/              # Scaffold only
│   │   └── admin/                      # Legacy scaffold
│   │
│   ├── layouts/
│   │   └── main-layout/               # ★ Main shell: sidebar + header + tab-bar + content + footer
│   │
│   ├── pages/
│   │   ├── home/                       # Dashboard / module launcher
│   │   ├── login/                      # JWT login page
│   │   ├── module-placeholder/         # "Under Development" placeholder for unimplemented modules
│   │   ├── module-not-found/           # Unknown module catch-all
│   │   └── not-found/                  # Global 404
│   │
│   ├── shared/
│   │   ├── components/
│   │   │   ├── header/                 # ★ Complex header: global search, AI panel, notifications, messages, profile, module launcher
│   │   │   ├── sidebar/               # ★ Module selector + navigation tree + quick actions
│   │   │   ├── tab-bar/               # ★ Chrome-like tabs with overflow dropdown
│   │   │   ├── footer/                # Global footer
│   │   │   ├── data-table/            # Reusable data table
│   │   │   ├── feature-card/          # Feature showcase cards
│   │   │   ├── module-card/           # Module grid cards
│   │   │   ├── loading-spinner/       # Loading indicator
│   │   │   ├── quick-access/          # Quick access panel
│   │   │   └── system-status-modal/   # System health modal
│   │   └── ui/                         # Low-level primitives (badge, button, input)
│   │
│   ├── app.routes.ts                   # Root route config (auto-generated from MODULES array)
│   ├── app.config.ts                   # App providers (Router, PrimeNG Aura, HttpClient)
│   └── app.ts                          # Root component (<router-outlet>)
│
├── environments/
│   └── environment.ts                  # API URL, feature flags, retry config
├── styles.css                          # Global design system (Tailwind v4 @theme, tokens, typography)
├── main.ts                             # Bootstrap entry
└── index.html                          # HTML shell (Ubuntu Sans, Inter, IBM Plex Sans fonts)
```

---

## 5. Architecture Rules (Non-Negotiable)

### 5.1 Standalone Components Only
Every component, pipe, and directive **must** be `standalone: true`. No NgModules.

### 5.2 OnPush Change Detection Everywhere
```typescript
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
})
```

### 5.3 Signal-First Reactivity
- Use `signal()`, `computed()`, `effect()` for all state
- Use `.asReadonly()` to expose public state from services
- Only use RxJS when signals are genuinely insufficient (HTTP, router events)
- Naming convention: private signals use `_` prefix, public readonly views drop it

### 5.4 Strict TypeScript
- `strict: true` — **no `any` types** (only exception: `LucideIconType` alias)
- `noImplicitReturns`, `noFallthroughCasesInSwitch`, `noImplicitOverride` enabled
- `strictTemplates: true` for Angular

### 5.5 Lazy Loading Mandate
Every feature module must be lazy-loaded via `loadChildren` / `loadComponent`.

### 5.6 Modern Template Syntax
Use `@if`, `@else`, `@for` with `track`, `@let`. **Never** use `*ngIf` or `*ngFor`.

---

## 6. Routing Architecture

### How It Works
1. `MODULES` array in `sidebar.constants.ts` defines all 15 modules with metadata
2. `MODULE_IMPORT_MAP` in both `app.routes.ts` and `module-registry.service.ts` maps module IDs to lazy imports
3. Modules NOT in the import map automatically get a placeholder "Under Development" page
4. Routes are auto-generated: `MODULES.map(mod => ({ path: mod.id, loadChildren: ... }))`

### Currently Implemented Modules
- `hcm` → `features/hcm/hcm.routes.ts` (HCM_ROUTES)
- `merchandising` → `features/merchandising/merchandising.routes.ts`
- `administration` → `features/administration/administration.routes.ts`

### Adding a New Module Route
1. Create `features/<module>/<module>.routes.ts` exporting `<MODULE>_ROUTES: Routes`
2. Add entry to `MODULE_IMPORT_MAP` in **both** `app.routes.ts` AND `module-registry.service.ts`
3. The feature route key convention is `<MODULEID>_ROUTES` (uppercase)

### Route Configuration
- Hash-based location strategy: `withHashLocation()`
- Auth protected: `AuthGuard` on main layout, `loggedInGuard` on login
- Route pattern: `/login`, `/` (home), `/<moduleId>/<subpath>`

---

## 7. Design System

### 7.1 Color System (Vercel-Style Zinc Palette)
Colors are defined as HSL values in CSS custom properties:

```css
/* Light theme (:root) and Dark theme (.dark) */
--background, --foreground
--card, --card-foreground
--primary, --primary-foreground
--secondary, --secondary-foreground
--muted, --muted-foreground
--accent, --accent-foreground
--destructive, --destructive-foreground
--border, --input, --ring
--chart-1 through --chart-5
```

### 7.2 Tailwind v4 (CSS-First Config)
- **No `tailwind.config.js`** — all theming via `@theme` block in `styles.css`
- Import: `@import "tailwindcss" important;`
- Color mapping: `bg-primary`, `text-foreground`, `border-border`, etc.
- Shadow tokens: `--shadow-soft`, `--shadow-card`
- Radius tokens: `--radius-sm`, `--radius-md`, `--radius-lg`, `--radius-xl`

### 7.3 Typography
- Primary font: **Ubuntu Sans**
- Fallback fonts: Inter, IBM Plex Sans (loaded in index.html)
- Type scale defined in `@layer base` (h1–h4 with letter-spacing)

### 7.4 Dark Mode
- Class-based: `.dark` on root element
- Always provide `dark:` variants for backgrounds, text, and borders
- ThemeService manages mode toggle (light/dark/system)

### 7.5 Module Gradients
Each module has a unique gradient badge:
- HCM: `from-blue-500 to-blue-700`
- Merchandising: `from-purple-500 to-purple-700`
- Production: `from-orange-500 to-orange-700`
- etc. (see `sidebar.constants.ts`)

### 7.6 Scrollbar
Ultra-thin 2px scrollbar with design token colors. Both WebKit and Firefox styled.

---

## 8. Component Patterns

### Creating a New Component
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
  // Inputs (signal-based preferred)
  data = input.required<MyData>();
  config = input<Partial<Config>>({});
  
  // Outputs
  action = output<ActionType>();

  // Icons (exposed to template as readonly)
  readonly HomeIcon = Home;
  
  // Local state
  private state = signal<State>(initial);
  readonly derivedValue = computed(() => this.state().items.length);
}
```

### Component CSS Convention
```css
:host { display: block; }
/* Only add custom CSS when Tailwind is insufficient */
```

### Icon Usage (Lucide Angular)
```typescript
// In component class:
readonly HomeIcon = Home;
readonly UsersIcon = Users;
```
```html
<!-- In template: -->
<lucide-icon [img]="HomeIcon" class="w-4 h-4" />
<lucide-icon [img]="UsersIcon" class="w-5 h-5 text-primary" [strokeWidth]="1.5" />
```

### PrimeNG Usage
- Import individual modules: `ButtonModule`, `TableModule`, `DialogModule`, etc.
- Theme preset: **Aura** from `@primeuix/themes`
- Combine with Tailwind for spacing/sizing: `styleClass="w-full px-4 py-2"`

---

## 9. Service Patterns

### State Management Service
```typescript
@Injectable({ providedIn: 'root' })
export class ExampleService {
  // Private mutable signals
  private _items = signal<Item[]>([]);
  private _loading = signal(false);
  private _error = signal<string | null>(null);

  // Public readonly views
  readonly items = this._items.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly error = this._error.asReadonly();

  // Computed
  readonly count = computed(() => this._items().length);

  // Mutations through methods only
  setItems(newItems: Item[]): void {
    this._items.set(newItems);
  }
}
```

### Key Services Reference
| Service | Purpose |
|---------|---------|
| `ModuleRegistryService` | Central module registry, navigation trees, route generation, active module tracking |
| `TabService` | Chrome-like tab management (open, close, closeAll, closeToRight) + router sync |
| `ThemeService` | Dark/light/system mode, color, radius, font management |
| `AuthService` | JWT login/logout, token management, user profile |
| `ResponsiveService` | Breakpoint detection (mobile/tablet/desktop) via CDK |
| `PageHeaderService` | Dynamic page header (title, breadcrumbs, buttons) |
| `HttpService` | Typed HTTP wrapper with retry, timeout, error handling |
| `BaseApiService` | Generic CRUD base class for feature services |

---

## 10. Authentication System

### Flow
1. Login page → `AuthService.login(identifier, password)` → POST `/auth/login`
2. Response: JWT token + user profile (name, email, roles, unitRoles)
3. Token stored in `localStorage` with keys: `weavo_auth_token`, `weavo_user`, `weavo_token_expiry`
4. `authInterceptor` (functional) attaches `Bearer` token to all requests
5. 401 → auto logout + redirect to `/login`
6. `AuthGuard` checks `isAuthenticated()` + `JwtUtils.isTokenValid()`

### Token Management
- `JwtUtils` handles decoding, validation, expiry checks
- `isTokenExpiringSoon()` checks if within 5 minutes of expiry

---

## 11. API Layer

### Endpoint Constants
All endpoints in `core/constants/api-endpoints.const.ts`:
```typescript
API_ENDPOINTS.HCM.EMPLOYEES              // '/hcm/employees'
API_ENDPOINTS.HCM.EMPLOYEE_BY_ID(id)     // '/hcm/employees/{id}'
API_ENDPOINTS.ADMIN.USERS                // '/admin/users'
API_ENDPOINTS.PRODUCTION.ORDERS          // '/production/orders'
```

### Response Format
```typescript
interface ApiResponse<T> {
  status: boolean;     // success flag
  data: T;             // payload
  message?: string;
  timestamp: string;
}
```

### Environment Config
```typescript
// environments/environment.ts
{
  production: false,
  apiUrl: 'https://api.hameemgroup.com:9090/api',
  apiVersion: 'v1',
  timeout: 30000,
  retryAttempts: 3,
  retryDelay: 1000,
  features: { mockApi: false, logging: true }
}
```

---

## 12. Type System

### Core Types (module.model.ts)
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
  moduleId: ModuleId | null; path?: string;
}
```

---

## 13. Layout Architecture

The `MainLayoutComponent` orchestrates the entire UI:

```
┌─────────────────────────────────────────────┐
│ ┌──────────┐ ┌────────────────────────────┐ │
│ │          │ │        Header              │ │
│ │          │ ├────────────────────────────┤ │
│ │ Sidebar  │ │     Tab Bar (Chrome)       │ │
│ │          │ ├────────────────────────────┤ │
│ │          │ │                            │ │
│ │          │ │     Tab Content Area       │ │
│ │          │ │     (router-outlet)        │ │
│ ├──────────┤ │                            │ │
│ │ Footer   │ │                            │ │
│ │(fixed)   │ │                            │ │
│ └──────────┘ └────────────────────────────┘ │
└─────────────────────────────────────────────┘
```


### Responsive Behavior
- **Desktop (≥1024px)**: Sidebar visible, full layout
- **Tablet (768-1023px)**: Sidebar as collapsible drawer
- **Mobile (<768px)**: Sidebar as fullscreen overlay, collapsed by default

---

## 14. Feature Module Pattern

### Standard Feature Structure
```
features/<module>/
├── <module>.component.ts        # Shell component with <router-outlet>
├── <module>.component.html      # Template (usually just <router-outlet>)
├── <module>.component.css       # Component styles
├── <module>.routes.ts           # Route definitions (export <MODULE>_ROUTES)
├── <module>-demo.component.ts   # Overview/demo page
├── components/                  # Feature-specific components
├── pages/                       # Feature pages (lazy-loaded)
├── services/                    # Feature-specific services
└── models/                      # Feature-specific types
```

### Route File Convention
```typescript
// features/hcm/hcm.routes.ts
export const HCM_ROUTES: Routes = [
  {
    path: '',
    component: HcmComponent,
    children: [
      { path: '', redirectTo: 'overview', pathMatch: 'full' },
      { path: 'overview', loadComponent: () => import('./hcm-demo.component').then(m => m.HcmDemoComponent) },
      { path: 'employees', loadComponent: () => import('./pages/employees/employees.component').then(m => m.EmployeesComponent) },
      // ...
    ]
  }
];
```

---

## 15. Code Quality Rules

### Must-Follow
- No `console.log` (use `console.warn` / `console.error` only)
- No unused imports
- All `@for` loops must use `track` with unique identifiers
- All async operations must properly unsubscribe / clean up
- No hardcoded colors or spacing — use design tokens
- All interactive elements need ARIA attributes

### Prettier Config (in package.json)
- `printWidth: 100`
- `singleQuote: true`
- HTML files use `angular` parser

---

## 16. Responsive Design (MANDATORY)

> **⚠️ CRITICAL RULE: Every UI element, component, page, and layout MUST be fully responsive.**
> All designs MUST fit the screen — no horizontal scrollbars, no overflow, no cut-off content.
> This applies to mobile phones, tablets, small laptops, large desktops, and ultra-wide screens.

**Desktop-first** approach with mandatory mobile adaptation:

| Breakpoint | Tailwind  | Use                | Must Fit? |
| ---------- | --------- | ------------------ | --------- |
| < 640px    | (default) | Mobile phones      | ✅ YES    |
| ≥ 640px    | `sm:`     | Large phones       | ✅ YES    |
| ≥ 768px    | `md:`     | Tablets            | ✅ YES    |
| ≥ 1024px   | `lg:`     | Small laptops      | ✅ YES    |
| ≥ 1280px   | `xl:`     | Desktop            | ✅ YES    |
| ≥ 1536px   | `2xl:`    | Ultra-wide / 4K    | ✅ YES    |

### Responsive Rules
1. **Every component** must render correctly at all breakpoints — no exceptions
2. **Use `hidden sm:flex` / `flex sm:hidden`** pattern for variant switching (e.g., icon on mobile, bar on desktop)
3. **Use `flex-1 min-w-0`** on flexible containers to prevent overflow
4. **Use `shrink-0`** on fixed-width elements (icons, buttons, avatars)
5. **Use `truncate` / `text-overflow: ellipsis`** on text that may overflow
6. **Modals/Panels**: Use `max-h-[55vh]` or `max-h-[65vh]` with `overflow-y: auto`
7. **Touch targets**: Minimum **44px** on mobile for all interactive elements
8. **Font sizes**: Minimum **14px body** and **16px inputs** on mobile to prevent zoom

### Layout Adaptations
- Navigation: Sidebar (desktop) → Drawer (tablet) → Overlay (mobile)
- Tables: Full (desktop) → Scrollable (tablet) → Cards (mobile)
- Forms: 2–3 col (desktop) → 2 col (tablet) → 1 col (mobile)
- Search: Bar trigger (desktop) → Icon trigger (mobile) → Full modal on activation
- Header actions: Full spacing (desktop) → Compact spacing (mobile)
- Grid layouts: Use responsive `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3`

---

## 17. Performance Budgets

- Initial bundle: warning at **500kB**, error at **1MB**
- Any component style: warning at **4kB**, error at **8kB**
- All components must use `OnPush`
- All feature modules must be lazy-loaded

---

## 18. Page Header Architecture (Signal-Driven)

Each page component owns its header via `PageHeaderService`. The `tab-content` component reads these signals to render the dynamic header. **Zero hardcoding** of buttons per page.

### Pattern: Every page declares its header

```typescript
import { PageHeaderService } from '../../../../core/services/page-header.service';

export class MyPageComponent implements OnInit, OnDestroy {
  private readonly pageHeader = inject(PageHeaderService);

  ngOnInit(): void {
    this.pageHeader.setHeader({
      title: 'Page Title',
      description: 'Short description for the sub-header',
      buttons: [
        {
          label: 'Primary Action',
          icon: PlusIcon,          // Lucide icon (optional)
          variant: 'primary',      // 'primary' | 'secondary' | 'destructive' | 'ghost'
          action: () => this.doSomething(),
        },
        {
          label: 'Export',
          icon: DownloadIcon,
          variant: 'secondary',
          action: () => this.exportData(),
        }
      ],
      badge: { label: 'Live', variant: 'success' }, // optional status badge
    });
  }

  ngOnDestroy(): void {
    this.pageHeader.clearHeader(); // ALWAYS clear on destroy
  }
}
```

### Rules

1. **Always call `clearHeader()` in `ngOnDestroy()`** to prevent stale data when switching tabs
2. **Buttons interact with page content via closures** - the `action` callback references the page methods
3. **Never hardcode buttons in `tab-content.component.ts`** - all buttons come from PageHeaderService signals
4. **Use `variant`** to style buttons consistently: `primary` (filled), `secondary` (bordered), `destructive` (red), `ghost` (transparent)

### HeaderButton Interface

```typescript
interface HeaderButton {
  label: string;
  action: () => void;
  icon?: LucideIconType;
  variant?: 'primary' | 'secondary' | 'destructive' | 'ghost';
  disabled?: boolean;
}
```

### HeaderBadge Interface

```typescript
interface HeaderBadge {
  label: string;
  variant: 'success' | 'warning' | 'danger' | 'info' | 'neutral';
}
```

---

## 19. Feature Module Pattern (Microservice-Style)

Each feature module is **self-contained**. Removing its folder entirely will not harm the rest of the project.

### Module Folder Structure

```
src/app/features/<module-name>/
  <module-name>.component.ts       # Shell (pass-through router-outlet only)
  <module-name>.routes.ts          # Lazy-loaded child routes
  models/
    <module-name>.model.ts
  services/
    <module-name>.service.ts
  pages/
    overview/                      # Module landing page (card grid + stats)
      <module>-overview.component.ts
    <feature-a>/
      <feature-a>.component.ts
      <feature-a>.component.html
      <feature-a>.service.ts       # Page-level service (optional)
    <feature-b>/
      ...
```

### Key Principles

1. **Shell component is minimal** - just `<router-outlet>`, no internal tab bar
2. **Routes default to `overview`** page which shows feature cards
3. **Each page registers its own header** via `PageHeaderService.setHeader()` on `ngOnInit()`
4. **Each page clears its header** via `PageHeaderService.clearHeader()` on `ngOnDestroy()`
5. **Pages are opened as tabs** from sidebar navigation or overview cards
6. **Services are page-level** (co-located) or module-level (in `/services/`)
7. **Models live in `/models/`** and are shared within the module
8. **All components use `OnPush` change detection**
9. **All feature modules are lazy-loaded** via `loadComponent()` in routes

---

## 20. Design Benchmark

Target quality comparable to: **SAP Fiori** (enterprise clarity), **Workday** (responsive enterprise UX), **Vercel / Linear / Notion** (modern layout discipline).

---

## 21. Key Files Quick Reference

| Purpose                     | Path                                                     |
|-----------------------------|----------------------------------------------------------|
| Root routes                 | `src/app/app.routes.ts`                                  |
| App config                  | `src/app/app.config.ts`                                  |
| Global styles/tokens        | `src/styles.css`                                         |
| Module definitions          | `src/app/shared/components/sidebar/sidebar.constants.ts` |
| Core type definitions       | `src/app/core/models/module.model.ts`                    |
| Module registry (SSoT)      | `src/app/core/services/module-registry.service.ts`       |
| Tab management              | `src/app/core/services/tab.service.ts`                   |
| **Page header service**     | **`src/app/core/services/page-header.service.ts`**       |
| Theme management            | `src/app/core/services/theme.service.ts`                 |
| Auth service                | `src/app/core/auth/services/auth.service.ts`             |
| API endpoints               | `src/app/core/constants/api-endpoints.const.ts`          |
| HTTP service                | `src/app/core/services/api/http.service.ts`              |
| Main layout                 | `src/app/layouts/main-layout/main-layout.ts`             |
| Header types                | `src/app/shared/components/header/types.ts`              |
| Tab content (page header)   | `src/app/shared/components/tab-bar/tab-content.component.ts` |
| Governance guidelines       | `guidelines/Guidelines.md`                               |
| Design governance           | `guidelines/demo.md`                                     |
