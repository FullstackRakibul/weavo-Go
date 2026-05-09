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

Complex header with multiple slide-out panels. Uses `ModuleRegistryService` for module data.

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

### Sub-components:
| Component | Purpose |
|-----------|---------|
| `HeaderBrandComponent` | Logo and brand display |
| `GlobalSearchComponent` | ⌘K global search across all modules |
| `AskAiPanelComponent` | AI assistant / knowledge base panel |
| `NotificationsPanelComponent` | Notification center with categories |
| `MessagesPanelComponent` | Issue-based messaging with threaded comments |
| `ProfilePanelComponent` | User profile, roles, preferences, logout |
| `ModuleLauncherComponent` | Grid launcher for all 15 modules |
| `HelpResourcesPanelComponent` | Help and documentation links |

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
- Dynamic page header (title, description, action buttons via `PageHeaderService`)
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

### `DataTableComponent`
**Path**: `src/app/shared/components/data-table/`
Reusable data table (wraps PrimeNG Table).

### `FeatureCardComponent`
**Path**: `src/app/shared/components/feature-card/`
Feature showcase card for module overview pages.

### `ModuleCardComponent`
**Path**: `src/app/shared/components/module-card/`
Module grid card for the module launcher.

### `LoadingSpinnerComponent`
**Path**: `src/app/shared/components/loading-spinner/`
Standard loading indicator.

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
| Employees | `pages/employees/` | Employee database |
| Attendance | `pages/attendance/` | Calendar + list views, stat cards |
| Leave | `pages/leave/` | Leave management |
| Payroll | `pages/payroll/` | Salary processing |
| Performance | `pages/performance/` | KPI tracking |

### Administration (`features/administration/`)
| Page | Path | Description |
|------|------|-------------|
| Users | `pages/users/` | User accounts management |
| Roles | `pages/roles/` | Roles & CRUD permission matrix |
| Audit Logs | `pages/audit-logs/` | System activity tracking |
| Active Sessions | `pages/active-sessions/` | Session monitoring |
| System Status | `pages/system-status/` | Service health & metrics |

### Merchandising (`features/merchandising/`)
Demo/overview page + sub-pages for orders, costing, BOM.
