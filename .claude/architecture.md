# WeavoGo Architecture Map

> Complete module registry, navigation trees, and data flow documentation.

---

## Module Registry (15 Modules)

| # | Module ID           | Label              | Route Path           | Status      | Gradient            |
|---|---------------------|--------------------|----------------------|-------------|---------------------|
| 1 | `hcm`               | HCM                | `/hcm`               | ✅ Routes    | blue-500→700        |
| 2 | `merchandising`     | Merchandising      | `/merchandising`     | ✅ Routes    | purple-500→700      |
| 3 | `sample_development`| Sample Development | `/sample_development`| ⏳ Scaffold  | pink-500→700        |
| 4 | `production`        | Production         | `/production`        | ⏳ Scaffold  | orange-500→700      |
| 5 | `inventory`         | Inventory          | `/inventory`         | ⏳ Scaffold  | emerald-500→700     |
| 6 | `supply_chain`      | Supply Chain       | `/supply_chain`      | ⏳ Scaffold  | cyan-500→700        |
| 7 | `quality`           | Quality            | `/quality`           | ⏳ Scaffold  | red-500→700         |
| 8 | `finance`           | Finance            | `/finance`           | ⏳ Scaffold  | green-500→700       |
| 9 | `ie`                | IE                 | `/ie`                | ⏳ Scaffold  | amber-500→700       |
|10 | `sales`             | Commercial         | `/sales`             | ⏳ Scaffold  | indigo-500→700      |
|11 | `compliance`        | Compliance         | `/compliance`        | ⏳ Scaffold  | teal-500→700        |
|12 | `administration`    | Admin              | `/administration`    | ✅ Routes    | slate-500→700       |
|13 | `mis`               | MIS                | `/mis`               | ⏳ Scaffold  | violet-500→700      |
|14 | `projects`          | Projects           | `/projects`          | ⏳ Scaffold  | rose-500→700        |
|15 | `office_docs`       | Office Docs        | `/office_docs`       | ⏳ Scaffold  | sky-500→700         |

**Legend**: ✅ Routes = Has implemented route file | ⏳ Scaffold = Has folder, uses placeholder page

---

## Data Flow Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                       index.html                             │
│                     ┌───────────┐                            │
│                     │  app-root │                            │
│                     └─────┬─────┘                            │
│                           │                                  │
│                    ┌──────┴──────┐                           │
│                    │ AppComponent│                            │
│                    │ <router-outlet>                          │
│                    └──────┬──────┘                            │
│                           │                                  │
│              ┌────────────┴────────────┐                     │
│              │                         │                     │
│      ┌───────┴────────┐      ┌────────┴────────┐           │
│      │ LoginComponent │      │MainLayoutComponent│          │
│      │  (no auth)     │      │  (AuthGuard)     │           │
│      └────────────────┘      └────────┬────────┘           │
│                                       │                     │
│          ┌──────────┬────────┬────────┼────────┐           │
│          │          │        │        │        │           │
│     ┌────┴───┐ ┌───┴───┐ ┌──┴──┐ ┌──┴──┐ ┌──┴──┐       │
│     │Sidebar │ │Header │ │TabBar│ │TabContent│ │Footer│  │
│     └────┬───┘ └───┬───┘ └──┬──┘ └──┬──┘ └─────┘       │
│          │         │        │       │                     │
│    ModuleRegistry  TabService      router-outlet          │
│    Service         ThemeService    (lazy features)        │
│                    AuthService                            │
│                    ResponsiveService                      │
└─────────────────────────────────────────────────────────────┘
```

---

## Service Dependency Graph

```
ModuleRegistryService (root singleton)
├── Reads: MODULES, moduleNavigation (from sidebar.constants.ts)
├── Syncs: Router URL → activeModuleId signal
├── Consumers: Sidebar, Header, TabBar, ModuleLauncher
└── Provides: modules, activeModule, activeNav, searchablePages

TabService
├── Depends on: Router, ModuleRegistryService
├── Syncs: Router NavigationEnd → active tab
├── Manages: tab array, activeTabId
└── Consumers: MainLayout, TabBar, TabContent

ThemeService
├── Manages: mode (light/dark/system), color, radius, font
├── Applies: CSS variables + .dark class on <html>
└── Consumers: MainLayout, Header (theme toggle)

AuthService
├── Manages: JWT token lifecycle, user profile
├── Uses: HttpService, JwtUtils
├── Storage: localStorage (weavo_auth_token, weavo_user, weavo_token_expiry)
└── Consumers: AuthGuard, authInterceptor, LoginComponent, ProfilePanel

ResponsiveService
├── Uses: @angular/cdk BreakpointObserver
├── Provides: isMobile, isTablet, isDesktop signals
└── Consumers: MainLayout (sidebar behavior)

HttpService
├── Wraps: Angular HttpClient
├── Features: typed responses, retry, timeout, error mapping
├── Base URL: environment.apiUrl
└── Consumers: All feature services, AuthService

PageHeaderService
├── Provides: title, description, breadcrumb, buttons signals
└── Consumers: Page components (set header on init), header UI
```

---

## Navigation Trees (Per Module)

### HCM
```
├── Overview & Features
├── Workforce
│   ├── Employee Database
│   ├── Performance
│   ├── Onboarding
│   └── Exit Management
├── Payroll & Benefits
│   ├── Salary Processing
│   ├── Loans & Advances
│   └── Taxation
└── Time & Attendance
    ├── Daily Attendance
    ├── Shift Roster
    └── Leave Management
```

### Merchandising
```
├── Overview & Features
├── Order Management
│   ├── Buyer Orders
│   ├── Order Costing
│   └── Time & Action
└── Bill of Materials
    ├── Fabric BOM
    ├── Trims BOM
    └── Packing BOM
```

### Production
```
├── Overview & Features
├── Production Planning
│   ├── Capacity Planning
│   ├── Scheduling
│   └── Work Orders
└── Shop Floor
    ├── Cutting
    ├── Sewing
    └── Finishing
```

### Quality
```
├── Overview & Features
├── Inspections
│   ├── Fabric Inspection
│   ├── Inline Inspection
│   └── Final Inspection
└── Compliance & Audits
    ├── Test Reports
    └── Defect Tracking
```

*(Full trees for all 15 modules defined in `sidebar.constants.ts`)*

---

## API Endpoint Map

```
/auth
  ├── POST   /login
  ├── POST   /logout
  ├── POST   /refresh
  ├── POST   /change-password
  ├── POST   /forgot-password
  └── POST   /reset-password

/hcm
  ├── GET/POST      /employees
  ├── GET/PUT/DEL   /employees/:id
  ├── GET           /attendance
  ├── GET           /attendance/:date
  ├── GET/POST      /leave
  ├── GET/PUT       /leave/:id
  ├── GET           /payroll
  ├── POST          /payroll/process
  ├── GET           /performance
  └── GET/PUT       /performance/:id

/admin
  ├── GET/POST      /users
  ├── GET/PUT/DEL   /users/:id
  ├── GET/POST/DEL  /users/:userId/roles
  ├── GET/POST      /roles
  ├── GET/PUT/DEL   /roles/:id
  ├── GET/PUT       /roles/:roleId/permissions
  ├── GET           /permissions
  ├── GET           /audit-logs
  ├── GET           /sessions
  ├── POST          /sessions/:id/revoke
  └── GET           /system-status

/production
  ├── GET/POST      /orders
  ├── GET/PUT/DEL   /orders/:id
  ├── GET           /work-progress
  ├── GET/POST      /lines
  ├── GET/PUT       /lines/:id
  ├── GET/POST      /bundles
  ├── GET           /operators
  └── GET           /operators/:id/efficiency

/inventory
  ├── GET/POST      /stock
  ├── GET/PUT       /stock/:id
  ├── GET/POST      /material-requests
  ├── GET/PUT       /material-requests/:id
  ├── POST          /receiving
  ├── POST          /transfers
  └── POST          /adjustments

/quality
  ├── GET/POST      /inspections
  ├── GET/PUT       /inspections/:id
  ├── GET           /defects
  ├── GET           /audit-reports
  └── GET/POST      /corrective-actions

/merchandising
  ├── GET/POST      /buyer-orders
  ├── GET/PUT       /buyer-orders/:id
  ├── GET/POST      /costing
  ├── GET/POST      /tna
  └── GET/POST      /bom

/reports
  ├── POST          /generate
  ├── POST          /export
  ├── GET/POST      /scheduled
  └── GET/POST      /custom
```
