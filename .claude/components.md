# WeavoGo Component Library Reference

> Complete catalog of all shared components, their APIs, and usage patterns.

---

## Layout Components

### `MainLayoutComponent`
**Path**: `src/app/layouts/main-layout/main-layout.ts`
**Selector**: `app-main-layout`

The root layout shell. Orchestrates sidebar, header, tab bar, content area, and footer.

**Injected Services**: TabService, ThemeService, ModuleRegistryService, AuthService, ResponsiveService

**Key Signals**:
- `sidebarCollapsed: signal(false)` — sidebar visibility
- `sidebarPinned: signal(false)` — sidebar pin state
- `isMobile: computed` — from ResponsiveService
- `effectiveTheme: computed` — from ThemeService

---

## Header Components

### `HeaderComponent`
**Path**: `src/app/shared/components/header/header.ts`
**Selector**: `app-header`

Dense `h-9` header with multiple slide-out panels. Uses `ModuleRegistryService` for module data.

**Inputs**:
| Input | Type | Description |
|-------|------|-------------|
| `sidebarCollapsed` | `boolean` | Current sidebar state |
| `sidebarPinned` | `boolean` | Whether sidebar is pinned |
| `issues` | `IssueTopic[]` | Issue topics for messaging |
| `quickAccessStyle` | `'grid' \| 'list'` | Quick access display style |
| `menuBehavior` | `'collapsible' \| 'always-open'` | Menu behavior |
| `showRecentlyVisited` | `boolean` | Show recent pages |

**Outputs**: `toggleSidebar`, `moduleChange`, `addTab`, `logout`, `themeChange`

#### Responsive Layout (three-zone)
```
┌─────────────┬─────────────────────────────┬──────────────────────────────┐
│  Brand      │  Search bar (md+ only,      │  Actions row (all viewports) │
│  (+ mobile  │  expands to max-w-xl /      │  search-icon (md:hidden) +   │
│  hamburger) │  lg:max-w-2xl)              │  AI + Help + Msg + Bell +    │
│             │                             │  Launcher + Divider + Avatar │
└─────────────┴─────────────────────────────┴──────────────────────────────┘
```

- **Brand zone**: `HeaderBrandComponent` already contains the mobile hamburger toggle (`md:hidden`). Desktop shows logo-with-hover-text-effect.
- **Center zone**: `<app-global-search variant="bar">` is rendered only on `md+`. Hidden via `hidden md:flex` on the wrapper (which also hides its modal on mobile — that's why we need…).
- **Actions zone**: a second `<app-global-search variant="icon">` instance sits inline with the rest on `md:hidden`. Two instances coexist; only one is visible per viewport so only one modal can ever be open at a time.

All action buttons share a unified compact class via `getActionButtonClass(isActive)` (`w-7 h-7`, rounded-full, `hover:scale-105 active:scale-95`). Ask AI keeps a bespoke `getAIButtonClass()` for the gradient ring.

#### Sub-components:
| Component | Purpose |
|-----------|---------|
| `HeaderBrandComponent` | Logo + brand + mobile-only sidebar toggle (`onToggle` emitter) |
| `GlobalSearchComponent` | ⌘K command palette. Public `openSearch()` method. Bar trigger fills its parent container; icon trigger is 28×28 |
| `AskAIPanelComponent` | AI assistant chat, live through `AiChatService` (RabbitIC backend) |
| `NotificationsPanelComponent` | Notification center with categories |
| `MessagesPanelComponent` | Issue-based messaging — **self-portals its host to `document.body` on `ngAfterViewInit`** so the fixed drawer escapes the header's `z-50` stacking context (otherwise sidebar `z-60` clips it). Drawer root uses `(click)="$event.stopPropagation()"` to prevent the header's `document:click` close-all handler from dismissing on internal clicks. |
| `ProfilePanelComponent` | User profile, roles, preferences, logout |
| `ModuleLauncherComponent` | Grid launcher for all 15 modules |
| `HelpResourcesPanelComponent` | Help and documentation links |

#### Stacking-context note
The `<header class="relative z-50">` creates a stacking context that traps any fixed-positioned descendant — `z-[999]` inside won't beat sidebar `z-60` outside. Any new full-screen panel added to the header **must** self-portal to body (see `MessagesPanelComponent`) or be lifted to `MainLayoutComponent`.

---

## Sidebar Components

### `SidebarComponent`
**Path**: `src/app/shared/components/sidebar/sidebar.ts`
**Selector**: `app-sidebar`

Module selector + navigation tree + quick action grid. Uses `ModuleRegistryService` for module list and navigation data.

**Inputs**:
| Input | Type | Description |
|-------|------|-------------|
| `activeModule` | `ModuleId \| null` | Currently active module |
| `collapsed` | `boolean` | Collapsed state |
| `pinned` | `boolean` | Pinned state |
| `isMobile` | `boolean` | Mobile mode |
| `quickAccessStyle` | `'grid' \| 'list'` | Quick access style |

**Outputs**: `onModuleChange`, `onAddTab`, `onPinChange`, `onClose`

### Sub-components:
| Component | Purpose |
|-----------|---------|
| `NavItemComponent` | Recursive nav tree item with expand/collapse |
| `ScrollAreaComponent` | Custom scrollable container |
| `QuickAccessComponent` | Quick action grid (customizable) |

---

## Tab Bar Components

### `TabBarComponent`
**Path**: `src/app/shared/components/tab-bar/tab-bar.component.ts`
**Selector**: `app-tab-bar`

Chrome-like tab bar with overflow dropdown. Uses `ModuleRegistryService` for icon lookups.

**Inputs**:
| Input | Type | Description |
|-------|------|-------------|
| `tabs` | `Tab[]` | Current tab array |
| `activeTabId` | `string` | Currently active tab ID |
| `effectiveTheme` | `string` | Current theme (light/dark) |
| `isFooter` | `boolean` | Whether rendered as footer bar |
| `transparent` | `boolean` | Transparent background |
| `showHomeFixed` | `boolean` | Pin Home tab to left |

**Outputs**: `tabChange`, `tabClose`, `closeAllTabs`

### `TabContentComponent`
**Path**: `src/app/shared/components/tab-bar/tab-content.component.ts`
**Selector**: `app-tab-content`

Wraps `<router-outlet>` and manages tab content display. Uses `ModuleRegistryService` for module metadata (icon, label, `isModuleImplemented()` check).

Renders:
- Module breadcrumbs (WeavoGo → Module → Section → Page)
- Dynamic page header (title, description, action buttons via `PageHeaderService`). On mobile, multiple buttons collapse into a `…` dropdown; a single button stays inline
- Routed content or placeholder for unimplemented modules

---

## Module Launcher

### `ModuleLauncherComponent`
**Path**: `src/app/shared/components/header/module-launcher.component.ts`
**Selector**: `app-module-launcher`

Grid overlay showing all modules. Reads `enabledModules` signal from `ModuleRegistryService` — module icons live on the `Module` object (no hardcoded icon map).

**Inputs**: `isOpen`, `activeModule`, `isAdmin`
**Outputs**: `onClose`, `onModuleChange`

---

## UI Primitives

### `BadgeComponent`
**Path**: `src/app/shared/ui/badge/`
Reusable badge/chip component.

### `ButtonComponent`
**Path**: `src/app/shared/ui/button/`
Custom button component.

### `InputComponent`
**Path**: `src/app/shared/ui/input/`
Custom input component.

---

## Shared Components

### `DataGridComponent`
**Path**: `src/app/shared/components/data-table/data-grid.component.ts`
**Selector**: `app-data-grid`

The standard table for list pages: search, column filters, sorting, selection, density, export and pagination. Custom built, not a PrimeNG Table wrapper. Reference usage: HCM Employees page.

| Input | Type | Default |
|-------|------|---------|
| `rows` | `readonly T[]` | required |
| `columns` | `readonly DataGridColumn<T>[]` | required |
| `actions` | `readonly DataGridAction<T>[]` | `[]` |
| `rowKey` | `string` | `'id'` |
| `pageSize` | `number` | `12` |
| `searchPlaceholder` | `string` | `'Search records...'` |
| `selectable` | `boolean` | `true` |
| `serverTotal` | `number \| null` | `null` (set it for server paging) |
| `serverPage` | `number` | `1` |
| `loading` | `boolean` | `false` |
| `searchNote` | `string \| null` | `null` |
| `localSearch` | `boolean` | `true` |

**Outputs**: `actionInvoked`, `selectionChange`, `exportRequested`, `pageChange`, `searchChange`

**Cell kinds** (`data-grid.model.ts`): `text`, `avatar`, `stack`, `badge`, `dot`, `date`, `icon-text`, `pill`. Tones are described in `design-system.md`.

### `FeatureCardComponent`
**Path**: `src/app/shared/components/feature-card/`
Feature showcase card for module overview pages.

### `ModuleCardComponent`
**Path**: `src/app/shared/components/module-card/`
Module grid card for the module launcher.

### `QuickAccessComponent`
**Path**: `src/app/shared/components/quick-access/`
Customizable quick action grid/list panel.

### `SystemStatusModalComponent`
**Path**: `src/app/shared/components/system-status-modal/`
System health and status display.

### `FooterComponent`
**Path**: `src/app/shared/components/footer/footer`
**Inputs**: `isMobile: boolean`, `sidebarCollapsed: boolean`

---

## Page Components

### `HomeComponent`
**Path**: `src/app/pages/home/home`
Dashboard and module launcher landing page.

### `LoginComponent`
**Path**: `src/app/pages/login/login.component`
JWT authentication page (email or employee ID login). Calls `AuthService.login()`.

### `ModulePlaceholderComponent`
**Path**: `src/app/pages/module-placeholder/module-placeholder.component`
"Under Development" page for modules not yet in `MODULE_IMPORT_MAP`.

### `ModuleNotFoundComponent`
**Path**: `src/app/pages/module-not-found/module-not-found.component`
Unknown module route catch-all (`:moduleId` fallback).

### `NotFoundComponent`
**Path**: `src/app/pages/not-found/not-found.component`
Global 404 page (`**` wildcard route).

---

## Implemented Feature Modules

### HCM (`features/hcm/`)
| Page | Path | Description |
|------|------|-------------|
| HCM Demo/Overview | `hcm-demo.component.ts` | Module overview page |
| Employees | `pages/employees/` | Employee directory (live API, server paging) |
| Attendance | `pages/attendance/` | Calendar + list views, stat cards |
| Leave | `pages/leave/` | Leave management |
| Payroll | `pages/payroll/` | Salary processing |
| Performance | `pages/performance/` | KPI tracking |

### Administration (`features/administration/`)
| Page | Path | Description |
|------|------|-------------|
| Overview | `pages/overview/` | Admin stats (live API) |
| Company Business Unit | `pages/businessUnit/` | Org unit hierarchy (live API) |
| Users | `pages/users/` | User accounts management (mock data) |
| Roles | `pages/roles/` | Roles & CRUD permission matrix (mock data) |
| Audit Logs | `pages/audit-logs/` | System activity tracking (mock data) |
| Active Sessions | `pages/active-sessions/` | Session monitoring (mock data) |
| System Status | `pages/system-status/` | Service health & metrics (live API) |

### Merchandising (`features/merchandising/`)
Demo/overview page plus pages mirroring HCM. Orders, costing and BOM pages are not built.

### Projects (`features/projects/`)
Task Manager and Co-Worker Agent, on mock data. See `features/projects/README.md`.

### FTP Clients (`features/ftp-clients/`)
Standalone `/ftp-clients` page for browsing and uploading images, PDFs and videos. `data/` holds the API service, page-scoped `FtpStore` and mappers; `ui/` holds its own table, drawer, upload dialog and toasts. PDFs, videos and folder names are remembered per browser in `localStorage`, because the file server cannot list them.
