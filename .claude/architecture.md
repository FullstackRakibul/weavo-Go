# WeavoGo Architecture Map

> Runtime data flow, service dependencies, navigation trees, and API endpoint map.

---

## Module Registry (15 Modules)

| # | Module ID | Label | Route | Status | Gradient |
|---|-----------|-------|-------|--------|----------|
| 1 | `hcm` | HCM | `/hcm` | ✅ Implemented | blue-500→700 |
| 2 | `merchandising` | Merchandising | `/merchandising` | ✅ Implemented | purple-500→700 |
| 3 | `sample_development` | Sample Dev | `/sample_development` | ⏳ Placeholder | pink-500→700 |
| 4 | `production` | Production | `/production` | ⏳ Placeholder | orange-500→700 |
| 5 | `inventory` | Inventory | `/inventory` | ⏳ Placeholder | emerald-500→700 |
| 6 | `supply_chain` | Supply Chain | `/supply_chain` | ⏳ Placeholder | cyan-500→700 |
| 7 | `quality` | Quality | `/quality` | ⏳ Placeholder | red-500→700 |
| 8 | `finance` | Finance | `/finance` | ⏳ Placeholder | green-500→700 |
| 9 | `ie` | IE | `/ie` | ⏳ Placeholder | amber-500→700 |
| 10 | `sales` | Commercial | `/sales` | ⏳ Placeholder | indigo-500→700 |
| 11 | `compliance` | Compliance | `/compliance` | ⏳ Placeholder | teal-500→700 |
| 12 | `administration` | Admin | `/administration` | ✅ Implemented | slate-500→700 |
| 13 | `mis` | MIS | `/mis` | ⏳ Placeholder | violet-500→700 |
| 14 | `projects` | Projects | `/projects` | ⏳ Placeholder | rose-500→700 |
| 15 | `office_docs` | Office Docs | `/office_docs` | ⏳ Placeholder | sky-500→700 |

---

## Data Flow

```
index.html → AppComponent (<router-outlet>)
                    │
       ┌────────────┴────────────┐
       │                         │
 LoginComponent          MainLayoutComponent
  (no auth)                (AuthGuard)
                                │
          ┌──────────┬──────────┼──────────┬──────────┐
          │          │          │          │          │
       Sidebar    Header    TabBar   TabContent    Footer
          │          │          │          │
     Registry    TabService  TabService  <router-outlet>
     Service     ThemeService            (lazy features)
                 AuthService
                 ResponsiveService
```

---

## Service Dependency Graph

```
ModuleRegistryService (root singleton) — CENTRAL SSoT
├── Data: MODULES + moduleNavigation (from sidebar.constants.ts)
├── Syncs: Router URL → activeModuleId signal
├── Provides: modules, activeModule, activeNav, enabledModules, searchablePages
├── Methods: setActiveModule, getModuleById, getModuleGradient, isModuleImplemented
└── Consumers: Sidebar, Header, TabBar, TabContent, ModuleLauncher, GlobalSearch

TabService
├── Depends on: Router, ModuleRegistryService
├── Syncs: Router NavigationEnd → active tab
├── Manages: tab array, activeTabId, persistence (localStorage)
├── Methods: openTab, closeTab, closeAllTabs, closeTabsToRight, setActiveTab
└── Consumers: MainLayout, TabBar, TabContent, Sidebar, Header

ThemeService
├── Manages: mode (light/dark/system), color, radius, font
├── Applies: CSS variables + .dark class on <html>
└── Consumers: MainLayout, Header (theme toggle), ProfilePanel

AuthService
├── Manages: JWT token lifecycle, user profile, password operations
├── Uses: HttpService, JwtUtils, TabService (clear state on logout)
├── Storage: localStorage (weavo_auth_token, weavo_user, weavo_token_expiry)
└── Consumers: AuthGuard, authInterceptor, LoginComponent, ProfilePanel

PageHeaderService
├── Provides: title, description, buttons, badge signals
├── Methods: setHeader(), clearHeader()
└── Consumers: Page components (set on init), TabContentComponent (renders)

ResponsiveService
├── Uses: @angular/cdk BreakpointObserver
├── Provides: isMobile, isTablet, isDesktop signals
└── Consumers: MainLayout (sidebar behavior)

HttpService
├── Wraps: Angular HttpClient
├── Features: typed responses, retry, timeout, error mapping
├── Base URL: environment.apiUrl
└── Consumers: All feature services, AuthService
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

### Administration
```
├── Overview (System Status)
├── User Management
│   ├── User Accounts
│   └── Roles & Permissions
└── System Settings
    ├── Global Configuration
    ├── Audit Logs
    └── Backup & Restore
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

### Inventory
```
├── Overview & Features
├── Stock Management
│   ├── Fabric Store
│   ├── Trims Store
│   └── Finished Goods
└── Stock Movements
    ├── Goods Receipt
    ├── Issues
    └── Transfers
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

### Finance
```
├── Overview & Features
├── General Ledger
│   ├── Chart of Accounts
│   ├── Journal Entries
│   └── Trial Balance
├── Accounts Payable
│   ├── Vendor Bills
│   └── Payments
└── Accounts Receivable
    ├── Invoicing
    └── Collections
```

### IE
```
├── Overview & Features
├── Time Study
│   ├── SAM Analysis
│   ├── Method Study
│   └── Line Balancing
└── Efficiency Tracking
    ├── Daily Efficiency
    └── Operator Skills
```

### Commercial
```
├── Overview & Features
├── Export Documentation
│   ├── LC Management
│   ├── Commercial Invoice
│   └── Packing List
└── Shipping
    ├── Booking
    ├── Bill of Lading
    └── Shipment Tracking
```

### Compliance
```
├── Overview & Features
├── Social Compliance
│   ├── Audit Schedule
│   ├── CAP Management
│   └── Certifications
└── Technical Compliance
    ├── Building Safety
    └── Environmental
```

### MIS
```
├── Overview & Features
├── Executive Dashboards
│   ├── KPI Dashboard
│   ├── Production Dashboard
│   └── Finance Dashboard
└── Reports
    ├── Custom Reports
    └── Export Reports
```

*(Full navigation trees defined in `sidebar.constants.ts`)*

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
  └── GET           /operators

/inventory
  ├── GET/POST      /stock
  ├── GET/PUT       /stock/:id
  ├── GET/POST      /material-requests
  ├── POST          /receiving
  ├── POST          /transfers
  └── POST          /adjustments

/quality
  ├── GET/POST      /inspections
  ├── GET           /defects
  ├── GET           /audit-reports
  └── GET/POST      /corrective-actions

/merchandising
  ├── GET/POST      /buyer-orders
  ├── GET/POST      /costing
  ├── GET/POST      /tna
  └── GET/POST      /bom

/reports
  ├── POST          /generate
  ├── POST          /export
  └── GET/POST      /scheduled
```
