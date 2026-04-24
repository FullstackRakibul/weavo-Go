# WeavoGo Component Library Reference

> Catalog of all existing shared components and their APIs.

---

## Layout Components

### `MainLayoutComponent`
**Path**: `src/app/layouts/main-layout/main-layout.ts`
**Selector**: `app-main-layout`

The root layout shell. Orchestrates sidebar, header, tab bar, content, and footer.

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

Complex header with multiple sub-panels.

**Inputs**:
| Input                | Type              | Description                    |
|----------------------|-------------------|--------------------------------|
| `sidebarCollapsed`   | `boolean`         | Current sidebar state          |
| `sidebarPinned`      | `boolean`         | Whether sidebar is pinned      |
| `issues`             | `IssueTopic[]`    | Issue topics for messaging     |
| `quickAccessStyle`   | `'grid' \| 'list'`| Quick access display style     |
| `menuBehavior`       | `'collapsible' \| 'always-open'` | Menu behavior |
| `showRecentlyVisited`| `boolean`         | Show recent pages              |

**Outputs**: `toggleSidebar`, `moduleChange`, `addTab`, `logout`, `themeChange`

### Sub-components:
| Component                    | Purpose                                    |
|------------------------------|--------------------------------------------|
| `HeaderBrandComponent`       | Logo and brand display                     |
| `GlobalSearchComponent`      | ⌘K global search across modules            |
| `AskAiPanelComponent`        | AI assistant / knowledge base panel        |
| `NotificationsPanelComponent`| Notification center with categories        |
| `MessagesPanelComponent`     | Issue-based messaging threads              |
| `ProfilePanelComponent`      | User profile, roles, preferences, logout   |
| `ModuleLauncherComponent`    | Grid launcher for all 15 modules           |
| `HelpResourcesPanelComponent`| Help and documentation links               |

---

## Sidebar Components

### `SidebarComponent`
**Path**: `src/app/shared/components/sidebar/sidebar.ts`
**Selector**: `app-sidebar`

Module selector + navigation tree with quick actions.

**Inputs**:
| Input          | Type              | Description           |
|----------------|-------------------|-----------------------|
| `activeModule` | `ModuleId \| null`| Currently active module |
| `collapsed`    | `boolean`         | Collapsed state       |
| `pinned`       | `boolean`         | Pinned state          |

**Outputs**: `onModuleChange`, `onAddTab`, `onPinChange`, `onClose`

### Sub-components:
| Component              | Purpose                    |
|------------------------|----------------------------|
| `NavItemComponent`     | Recursive nav tree item    |
| `ScrollAreaComponent`  | Custom scrollable container|

---

## Tab Bar Components

### `TabBarComponent`
**Path**: `src/app/shared/components/tab-bar/tab-bar.component.ts`
**Selector**: `app-tab-bar`

Chrome-like tab bar with overflow dropdown.

**Inputs**:
| Input            | Type      | Description                    |
|------------------|-----------|--------------------------------|
| `tabs`           | `Tab[]`   | Current tab array              |
| `activeTabId`    | `string`  | Currently active tab ID        |
| `effectiveTheme` | `string`  | Current theme (light/dark)     |
| `isFooter`       | `boolean` | Whether rendered as footer bar |
| `transparent`    | `boolean` | Transparent background         |
| `showHomeFixed`  | `boolean` | Pin Home tab to left           |

**Outputs**: `tabChange`, `tabClose`, `closeAllTabs`

### `TabContentComponent`
**Path**: `src/app/shared/components/tab-bar/tab-content.component.ts`
**Selector**: `app-tab-content`

Wraps `<router-outlet>` and manages tab content display.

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
Quick action grid/list panel.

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
JWT authentication page (email or employee ID login).

### `ModulePlaceholderComponent`
**Path**: `src/app/pages/module-placeholder/module-placeholder.component`
"Under Development" page for unimplemented modules.

### `ModuleNotFoundComponent`
**Path**: `src/app/pages/module-not-found/module-not-found.component`
Unknown module route catch-all (404 for modules).

### `NotFoundComponent`
**Path**: `src/app/pages/not-found/not-found.component`
Global 404 page.
