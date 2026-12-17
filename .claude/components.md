# WeavoGo Component Library Reference

> Complete catalog of all shared components, their APIs, and usage patterns.

---

## Layout Components

### `MainLayoutComponent`
**Path**: `src/app/layouts/main-layout/main-layout.ts`
**Selector**: `app-main-layout`

The root layout shell: sidebar, top bar, tab strip and routed content.

| Width | Sidebar | Tab strip |
|-------|---------|-----------|
| ≥ 1024px | In the flow, `256px`; closes to width 0 (260ms) and becomes `inert` | Top, below the header |
| 768–1023px | Drawer `min(304px, 86vw)` over a dimmed backdrop; backdrop click, Esc or choosing a page closes it | Top |
| < 768px | Drawer | Bottom, in the normal flow (not `fixed`) |

**Key Signals**:
- `sidebarCollapsed` — sidebar closed. `toggleSidebar()` works pinned or not, and moves focus to the button that reverses it (`HeaderComponent.focusMenuButton()` / `SidebarComponent.focusCollapseButton()`)
- `sidebarPinned` — set from the profile panel's Pin Sidebar row; a pinned sidebar reopens when leaving the drawer layout
- `isMobile` (<1024px, drawer) and `isPhone` (<768px, bottom tab strip) — from ResponsiveService
- The tab strip's `newTab` output calls `header().openSearch()`

---

## Shell styling (sidebar, top bar, tabs, module changer, app launcher)

Black, white and neutral grey only; no borders; surfaces are told apart by shade. The open module is the only **solid** element (`.shell-solid`: `bg-foreground text-background`); every other module icon is a **grey chip** (`.shell-chip`). Shared classes live in `src/styles.css` (`@layer components`):

| Class | Use |
|-------|-----|
| `.shell-scope` | Put on a shell part's root: gives every control a visible 2px focus ring |
| `.shell-row` | The one row shape: 28px, 13px text. `aria-current="page"` or `.is-selected` = filled row |
| `.shell-field` | Search / filter field with the row's shape |
| `.shell-label` | 24px uppercase section label, no divider |
| `.shell-ib` | 30×30 icon button; hover and `aria-expanded="true"` fill it |
| `.shell-badge` | Solid 14px count badge on an icon button (put the count in the button's `aria-label`) |
| `.shell-pop` | Popover surface (`--shell-raised`, 12px corners, one soft shadow) |
| `.shell-card` | Floating sidebar card (`--shell-raised`, 14px corners, `--shell-lift`). Inside it rows fill with foreground 5% (hover) and 9% (selected), and `.shell-field` is 30px and sticks to the top |
| `.shell-in` | 170ms fade + 6px move for popovers (respects reduced motion) |

Below 1024px, rows, fields and icon buttons grow to 44px. Icons: lucide, 16px (14px in tiles and tabs), `strokeWidth` 1.75.

---

## Header Components

### `HeaderComponent`
**Path**: `src/app/shared/components/header/header.ts`
**Selector**: `app-header`

44px top bar (52px below 1024px) on `bg-shell`. Uses `ModuleRegistryService` for the open module.

**Inputs**:
| Input | Type | Description |
|-------|------|-------------|
| `sidebarCollapsed` | `boolean` | Shows the menu button when the sidebar is closed |
| `sidebarPinned` | `boolean` | Passed to the profile panel |
| `issues` | `IssueTopic[]` | Issue topics for messaging |
| `isMobile` | `boolean` | Below 1024px |
| `quickAccessStyle` | `'grid' \| 'list'` | Quick access display style |
| `menuBehavior` | `'collapsible' \| 'always-open'` | Menu behavior |
| `showRecentlyVisited` | `boolean` | Show recent pages |

**Outputs**: `toggleSidebar`, `moduleChange`, `addTab`, `logout`, `themeChange`, `onPinChange`, `quickAccessStyleChange`, `menuBehaviorChange`, `showRecentlyVisitedChange`

**Public methods**: `openSearch()`, `focusMenuButton()`

#### Layout
```
[menu*] [■ Module • description…]              [Search  Ctrl K] ✦ 📖 💬 🔔 ⋮⋮ [avatar]
* only while the sidebar is closed. No logo in the top bar.
```
- Left: solid 24×24 module square, module name, dot, description. No module → "Home".
- Right, in order: search, Ask AI, Help, Resolution Board, Notifications, All modules, avatar (28px, 8px corners).
- Below 768px: Help and All modules are hidden. Help moves to a "Help and resources" row in the profile panel (`helpOpen` output); the sidebar's module changer replaces All modules. Help's button is hidden, not its wrapper, so its panel can still open.
- One `<app-global-search>` instance: field-like trigger ≥768px, icon button below.

#### Sub-components:
| Component | Purpose |
|-----------|---------|
| `GlobalSearchComponent` | Ctrl/⌘K command palette. Public `openSearch()`. ↑↓ moves the highlight (first result starts highlighted), ↵ opens it, Esc closes; focus returns to the element focused before |
| `AskAIPanelComponent` | AI assistant chat, live through `AiChatService` (RabbitIC backend) |
| `NotificationsPanelComponent` | Notification center with categories |
| `MessagesPanelComponent` | Issue-based messaging — **self-portals its host to `document.body` on `ngAfterViewInit`**. Drawer root uses `(click)="$event.stopPropagation()"` to prevent the header's `document:click` close-all handler from dismissing on internal clicks. |
| `ProfilePanelComponent` | User profile, roles, preferences, logout. Quick Access grid/list choice |
| `ModuleLauncherComponent` | "All modules" apps menu |
| `HelpResourcesPanelComponent` | Help and documentation links |

`header.html` and `HeaderBrandComponent` are not used by the live header (`header.ts` has an inline template).

#### Stacking-context note
The `<header>` is `relative z-50` — a stacking context. The desktop sidebar wrapper no longer has a z-index (it only needed one for the old floating toggle buttons), so header overlays now paint above it. The drawer below 1024px is `z-70` with its backdrop at `z-65`, so anything `position: fixed` inside the header still paints **below an open drawer**. A new full-screen panel should still self-portal to body (see `MessagesPanelComponent`) or be lifted to `MainLayoutComponent`; never raise z-index inside the header.

---

## Sidebar Components

### `SidebarComponent`
**Path**: `src/app/shared/components/sidebar/sidebar.ts`
**Selector**: `app-sidebar`

256px on `bg-shell`, no border. Order is fixed: brand (logo mask + collapse button), Quick Access, module changer, filter + module pages (scrolls), footer. Quick Access and the module (changer, filter and pages, or the picker list) are two floating `.shell-card`s; the module card fills the space down to the footer and scrolls inside. The brand row and the footer stay on the base.

**Inputs** (signal inputs): `activeModule: ModuleId | null`, `collapsed`, `pinned` (kept; open/close works the same pinned or not), `isMobile` (drawer layout)

**Outputs**: `onModuleChange`, `onAddTab`, `onPinChange` (kept; pinning lives in the profile panel), `onClose`

**Public methods**: `focusCollapseButton()`

The logo is `public/assets/logo/WeavoGo-full.png` used as a CSS `mask` filled with `currentColor`, so it follows the theme.

### Sub-components and logic:
| File | Purpose |
|------|---------|
| `quick-access/quick-access.component.ts` | App icons (36px key with gradient and `--shell-key` shadow), name below, 3 equal columns; names wrap, never cut. Collapsed: icons only in 7 equal columns (name in `title` and `aria-label`). Current page = solid icon. Badge, × (edit mode, not on fixed ids) and + (shortcuts to add) sit on the icon's corner. Drag to reorder; the drop target is filled. List layout applies only while open |
| `sidebar/quick-actions.ts` | Pure: `availableQuickActions()` (defaults included, so a removed default can be added back) and `moveItem()` |
| `sidebar/module-picker.component.ts` | Module changer, the module card's 52px header: solid 34px square, name, and "N pages open" or the description below. Open: one panel inside the sidebar — header, sticky "Find a module" field, "Switch back to" (modules with open tabs, two-line rows), "All modules" / "Results". Always open while no module is chosen. ↑↓/Enter/Esc, `aria-activedescendant` |
| `sidebar/module-search.ts` | Pure: `buildModuleSections()` (current module left out unless searching; name matches before description matches) and `highlightMatch()` |
| `sidebar/nav-item.component.ts` | Group label, then `.shell-row` rows; nested levels indent 16px |

`QuickAccessStateService` holds the layout (`grid` / `list`), edit mode, and the collapsed state (saved in localStorage, default open). There is no paging: every item is visible.

---

## Tab Bar Components

### `TabBarComponent`
**Path**: `src/app/shared/components/tab-bar/tab-bar.component.ts`
**Selector**: `app-tab-bar`

Chrome-style strip, 38px on `bg-shell-strip`: tab list button ("21 ⌄"), tabs, `+`.

- Every tab is 176px (`flex: 0 0 176px`); Home is a 40px pinned icon tab with no ×. The active tab joins the page (`bg-background`, 10px top corners, curved feet).
- Tabs of one module stand together behind a group label (solid for the open module). Clicking the label folds the group to "HCM 4"; the active tab stays visible, and opening a page in a folded group unfolds it.
- The strip scrolls (mouse wheel scrolls sideways) with fades at the edges; the active tab is always scrolled into view.
- Tab list popover: search tabs and module names, loose tabs first then one section per module, × keeps the list open, "Close N tabs?" confirm.
- Keyboard: `role="tablist"`/`role="tab"`, only the active tab is in the Tab order, ←/→ move between tabs and group labels, Delete closes. Middle-click closes.
- Phone (`isFooter`): 52px bar, 140×40 tabs without feet, the list opens upwards.

**Inputs**: `tabs`, `activeTabId`, `effectiveTheme`, `isFooter`, `transparent`, `showHomeFixed`, `idPrefix`

**Outputs**: `tabChange`, `tabClose`, `closeAllTabs`, `newTab` (the `+` button)

Logic: `tab-bar/tab-groups.ts` (pure: `buildTabSegments()`, `buildTabListSections()`). `TabService.openTab()` inserts a new tab after the last tab of the same module (`core/services/tab-order.ts`), so closing a tab moves to a neighbour in the same group.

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

"All modules" apps menu: 332px popover, three-column grid of 40×40 grey chips (the open module solid), a badge with the number of open tabs, and the four admin shortcuts as plain rows. Reads `enabledModules` from `ModuleRegistryService` and open tabs from `TabService`.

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
Sidebar Quick Access tiles (grid or list). See Sidebar Components.

### `SystemStatusModalComponent`
**Path**: `src/app/shared/components/system-status-modal/`
System health and status display.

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
