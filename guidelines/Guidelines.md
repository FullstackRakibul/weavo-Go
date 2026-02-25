# WeavoGo Angular 21+ Development Governance Standard

---

## 1. Core Architecture Philosophy

- **Signal-first reactivity**: All state management must use Angular signals. No `BehaviorSubject` unless absolutely necessary for existing RxJS integrations.
- **Standalone by default**: Every component, pipe, and directive must be `standalone: true`. No `NgModule` declarations.
- **OnPush everywhere**: All components must use `ChangeDetectionStrategy.OnPush`.
- **Lazy loading mandate**: Every feature route must be lazy-loaded. No eager loading of feature modules.
- **TypeScript strict mode**: `strict: true` in `tsconfig.json` is non-negotiable. No `any` types allowed.

---

## 2. Design Philosophy (North Star)

- **Design once, scale everywhere**: All components must be fluid, constraint-driven, and breakpoint-aware.
- **Desktop-first with mobile intelligence**: Core workflows optimized for desktop productivity, gracefully distilled for tablet and mobile.
- **Future-proof layouts**: Avoid fixed pixels; embrace adaptive grids, auto layout, and scalable tokens.
- **Legacy-respectful, innovation-forward**: Familiar enterprise UX patterns with modern responsiveness.

---

## 3. Technology Stack & Version Lock

| Category      | Technology       | Version    | Notes                          |
| ------------- | ---------------- | ---------- | ------------------------------ |
| Framework     | Angular          | `^21.1.0`  | Latest LTS                     |
| Language      | TypeScript       | `~5.9.2`   | Strict mode enabled            |
| Reactive      | RxJS             | `~7.8.0`   | Only when signals insufficient |
| UI Components | PrimeNG          | `^21.1.1`  | Enterprise-grade               |
| Theming       | @primeuix/themes | `^2.0.3`   | PrimeNG theme presets          |
| Icons         | Lucide Angular   | `^0.574.0` | Consistent icon system         |
| Styling       | TailwindCSS      | `^4.1.12`  | CSS-first config (v4)          |
| CSS Processor | PostCSS          | `^8.5.3`   | With `@tailwindcss/postcss`    |
| Testing       | Vitest           | `^4.0.8`   | Unit testing                   |
| DOM Testing   | jsdom            | `^27.1.0`  | Browser simulation             |
| Build Tool    | Angular CLI      | `^21.1.4`  | Application builder            |

---

## 4. Supported Device Breakpoints (Mandatory)

### Desktop (Primary Work Environment)

| Resolution | Category                        |
| ---------- | ------------------------------- |
| 1920×1080  | Full HD (Primary Design Canvas) |
| 1536×864   | Scaled Laptop                   |
| 1366×768   | Standard Laptop                 |
| 1280×720   | Compact Desktop                 |

**Design Rule:**

- Primary design frame: **1440px or 1920px width**
- Max content width: **1200–1440px**
- Use **12-column grid**
- Gutter: **24px** · Margin: **32–64px**

### Tablet (Hybrid Productivity)

| Resolution |
| ---------- |
| 768×1024   |
| 800×1280   |
| 820×1180   |
| 1280×800   |

**Design Rule:**

- Use **8-column grid**
- Touch-first spacing (minimum **44px tap targets**)
- Convert sidebars → collapsible drawers
- Tables → horizontal scroll or card stacks

### Mobile (Operational & Approval Use)

| Resolution |
| ---------- |
| 360×800    |
| 390×844    |
| 393×873    |
| 412×915    |

**Design Rule:**

- Use **4-column grid**
- Single-column layouts only
- Sticky primary actions (bottom)
- Replace dense tables with **cards + filters**
- Font size minimum: **14px body / 16px inputs**

---

## 5. Project Structure (Mandatory)

```text
src/
├── app/
│   ├── core/                           # ✅ Singleton services, guards, interceptors
│   │   ├── services/
│   │   │   ├── module.service.ts       # 📌 Central module registry
│   │   │   ├── tab.service.ts          # 📌 Chrome-like tab management
│   │   │   ├── theme.service.ts        # 📌 Theme management
│   │   │   └── navigation.service.ts   # 📌 Dynamic navigation
│   │   ├── guards/
│   │   │   ├── auth.guard.ts
│   │   │   └── module.guard.ts         # 📌 Module access guard
│   │   ├── interceptors/
│   │   │   ├── auth.interceptor.ts
│   │   │   └── error.interceptor.ts
│   │   ├── types/
│   │   │   ├── module.types.ts         # 📌 Centralized types
│   │   │   ├── tab.types.ts
│   │   │   └── index.ts
│   │   └── constants/
│   │       ├── modules.const.ts        # 📌 Module definitions
│   │       └── navigation.const.ts     # 📌 Navigation structure
│   │
│   ├── features/                       # ✅ Lazy-loaded feature modules
│   │   ├── admin/
│   │   │   ├── admin.routes.ts         # 📌 Feature-specific routes
│   │   │   ├── admin.component.ts
│   │   │   ├── pages/
│   │   │   └── components/
│   │   ├── hcm/                        # Human Capital Management
│   │   │   ├── hcm.routes.ts
│   │   │   ├── hcm.component.ts
│   │   │   ├── pages/
│   │   │   │   ├── dashboard/
│   │   │   │   ├── employees/
│   │   │   │   └── payroll/
│   │   │   └── components/
│   │   ├── merchandising/
│   │   │   ├── merchandising.routes.ts
│   │   │   ├── merchandising.component.ts
│   │   │   ├── pages/
│   │   │   └── components/
│   │   ├── production/
│   │   ├── inventory/
│   │   ├── quality/
│   │   ├── finance/
│   │   ├── ie/                         # Industrial Engineering
│   │   ├── commercial/
│   │   ├── compliance/
│   │   ├── sample-development/
│   │   ├── supply-chain/
│   │   ├── home/                       # 📌 Moved from pages/home
│   │   │   ├── home.component.ts
│   │   │   ├── home.component.html
│   │   │   ├── home.component.css
│   │   │   ├── home.routes.ts
│   │   │   └── pages/
│   │   │       └── landing/
│   │   │           ├── landing.component.ts
│   │   │           └── landing.component.html
│   │   └── auth/
│   │       └── login/
│   │           └── login.component.ts
│   │
│   ├── layouts/                        # ✅ Layout shells
│   │   ├── main-layout/
│   │   ├── auth-layout/
│   │   └── empty-layout/
│   │
│   ├── shared/                         # ✅ Reusable components
│   │   ├── components/
│   │   │   ├── header/                 # 📌 Global header
│   │   │   ├── sidebar/                # 📌 Global sidebar
│   │   │   ├── tab-bar/                # 📌 Chrome-like tab bar
│   │   │   ├── page-header/
│   │   │   ├── footer/
│   │   │   ├── module-launcher/
│   │   │   ├── system-status-modal/
│   │   │   ├── feature-card/
│   │   │   └── module-card/
│   │   ├── directives/
│   │   │   └── scroll-area.directive.ts
│   │   ├── pipes/
│   │   └── constants/                  # 📌 Shared constants
│   │       └── index.ts
│   │
│   ├── app.component.ts                # ✅ Root component
│   ├── app.component.html
│   ├── app.component.css
│   ├── app.config.ts                   # ✅ Application configuration
│   ├── app.routes.ts                   # ✅ Root routes
│   └── app.spec.ts                     # ✅ Root spec
│
├── environments/                       # ✅ Environment configs
│   ├── environment.ts
│   └── environment.prod.ts
│
├── styles.css                          # ✅ Global styles + Tailwind imports
├── main.ts                             # ✅ Bootstrap entry
└── index.html                          # ✅ HTML shell
```

### 5.1 Module Matrix

| Module        | Route                 | Priority | Status        |
| ------------- | --------------------- | -------- | ------------- |
| HCM           | `/hcm`                | P0       | ✅ Has folder |
| Merchandising | `/merchandising`      | P0       | ✅ Has folder |
| Production    | `/production`         | P0       | ✅ Has folder |
| Inventory     | `/inventory`          | P0       | ✅ Has folder |
| Quality       | `/quality`            | P0       | ✅ Has folder |
| Finance       | `/finance`            | P0       | ✅ Has folder |
| IE            | `/ie`                 | P0       | ✅ Has folder |
| Commercial    | `/commercial`         | P0       | ✅ Has folder |
| Compliance    | `/compliance`         | P0       | ✅ Has folder |
| Admin         | `/admin`              | P1       | ✅ Has folder |
| Sample Dev    | `/sample-development` | P1       | ✅ Has folder |
| Supply Chain  | `/supply-chain`       | P1       | ✅ Has folder |
| Home          | `/`                   | P0       | ✅ Has folder |

### 5.2 Action Items Checklist

**High Priority**

- [ ] Create `core/services/module.service.ts` — Central module registry
- [ ] Create `core/services/tab.service.ts` — Tab management
- [ ] Add `module.guard.ts` for route protection
- [ ] Create feature-specific route files (`hcm.routes.ts`, etc.)
- [ ] Add `environments/` folder with configuration

**Medium Priority**

- [ ] Move `pages/home` → `features/home`
- [ ] Reorganize `shared/components` with proper structure
- [ ] Add `core/types/` with centralized TypeScript interfaces
- [ ] Add `core/constants/` with module definitions

**Low Priority**

- [ ] Add unit tests following Vitest patterns
- [ ] Implement signal-based state management
- [ ] Add lazy loading for all feature modules
- [ ] Create documentation for each feature module

---

## 6. Component Architecture Standards

### 6.1 Component TypeScript Template

```typescript
import {
  Component,
  Input,
  Output,
  EventEmitter,
  ChangeDetectionStrategy,
  signal,
  computed,
} from '@angular/core';
import { LucideAngularModule, IconName } from 'lucide-angular';
import { ButtonModule } from 'primeng/button';
import { Module } from '../../core/types';

@Component({
  selector: 'app-component-name',
  standalone: true,
  imports: [LucideAngularModule, ButtonModule],
  templateUrl: './component-name.component.html',
  styleUrl: './component-name.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ComponentNameComponent {
  @Input() data!: Module; // Required input — use ! for required, ? for optional
  @Input() config: Partial<ConfigType> = {}; // Default values for optional
  @Output() action = new EventEmitter<ActionType>();

  // Icons (exposed to template)
  readonly IconName = IconName;

  // Local state with signals
  private state = signal<StateType>(initialState);
  readonly publicState = this.state.asReadonly();

  // Computed signals
  readonly derivedValue = computed(() => {
    return this.publicState().items.length;
  });

  // Methods
  handleClick(event: MouseEvent): void {
    event.stopPropagation();
    this.action.emit(this.data.id);
  }
}
```

### 6.2 Component HTML Template

```html
<!-- Use @if/@else instead of *ngIf -->
@if (loading()) {
<div class="skeleton-container">
  <p-skeleton width="100%" height="2rem" />
</div>
} @else {
<div class="container p-4 sm:p-6">
  <!-- Use @for with track instead of *ngFor -->
  @for (item of items(); track item.id) {
  <app-child-component [data]="item" (action)="handleChildAction($event)" />
  } @empty {
  <div class="empty-state">
    <lucide-icon [img]="BoxIcon" class="w-10 h-10" />
    <p>No items found</p>
  </div>
  }

  <!-- Use @let for template variables -->
  @let total = itemCount();
  <div class="total-display">Total: {{ total }}</div>
</div>
}
```

### 6.3 Component CSS

```css
:host {
  display: block;
  /* Component-specific styles only when Tailwind insufficient */
}

/* Custom scrollbar — only when needed */
.custom-scrollbar::-webkit-scrollbar {
  width: 4px;
  height: 4px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgb(156 163 175 / 0.3);
  border-radius: 4px;
}
```

---

## 7. Component Responsiveness Rules

### Navigation

- **Desktop**: Persistent left sidebar
- **Tablet**: Collapsible sidebar (drawer)
- **Mobile**: Bottom navigation or hamburger menu

### Tables & Data Grids

- **Desktop**: Full-featured tables with sorting, filtering, pagination
- **Tablet**: Scrollable columns with pinned key columns
- **Mobile**: Card-based rows, inline actions only, expand for details

### Forms

- **Desktop**: 2–3 column forms
- **Tablet**: 2 columns max
- **Mobile**: Single column only

### Constraints & Resizing

| Element  | Rule                                           |
| -------- | ---------------------------------------------- |
| Headers  | Left + Right (stretch full width)              |
| Tables   | Scale horizontally                             |
| Sidebars | Fixed width (Desktop), Overlay (Tablet/Mobile) |
| Modals   | Centered, max-width constrained                |
| Buttons  | Hug content                                    |

---

## 8. Typography Scaling System

Use a **type scale**, not fixed sizes.

| Context       | Desktop | Mobile  |
| ------------- | ------- | ------- |
| Page Title    | 28–32px | 20–22px |
| Section Title | 20–24px | 16–18px |
| Body          | 14–16px | 14px    |
| Caption       | 12px    | 12px    |

- Line height: **1.4–1.6**

---

## 9. Spacing & Density Rules

- **Desktop**: Comfortable density (data-heavy friendly)
- **Tablet**: Balanced
- **Mobile**: Compact but touch-safe

**Golden Rule:**

> If it cannot be tapped with confidence on mobile, it is not production-ready.

---

## 10. Design Token Strategy

All designs must reference tokens — **no hardcoded values**.

| Token Type | Values                       |
| ---------- | ---------------------------- |
| Color      | Primary, Secondary, Semantic |
| Spacing    | 4, 8, 12, 16, 24, 32         |
| Radius     | 4, 8, 12                     |
| Shadow     | Low, Medium                  |

---

## 11. State Management with Signals

### 11.1 Service Pattern

```typescript
@Injectable({ providedIn: 'root' })
export class ModuleService {
  // Private mutable signals
  private modules = signal<Module[]>([]);
  private activeModuleId = signal<ModuleId | null>(null);
  private loading = signal<boolean>(false);
  private error = signal<string | null>(null);

  // Public readonly views
  readonly modules$ = this.modules.asReadonly();
  readonly activeModuleId$ = this.activeModuleId.asReadonly();
  readonly loading$ = this.loading.asReadonly();
  readonly error$ = this.error.asReadonly();

  // Computed signals
  readonly activeModule = computed(() => {
    const id = this.activeModuleId();
    return id ? this.modules().find((m) => m.id === id) : null;
  });

  readonly moduleCount = computed(() => this.modules().length);

  // Methods that update state
  setModules(newModules: Module[]): void {
    this.modules.set(newModules);
  }

  setActiveModule(id: ModuleId | null): void {
    this.activeModuleId.set(id);
    localStorage.setItem('activeModule', id || '');
  }

  // Async operations
  loadModules(): void {
    this.loading.set(true);
    this.error.set(null);

    this.http.get<Module[]>('/api/modules').subscribe({
      next: (modules) => {
        this.modules.set(modules);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err.message);
        this.loading.set(false);
        console.error('Failed to load modules', err);
      },
    });
  }

  // Reset state
  reset(): void {
    this.modules.set([]);
    this.activeModuleId.set(null);
    this.loading.set(false);
    this.error.set(null);
  }
}
```

### 11.2 Tab Service (Chrome-like Tabs)

```typescript
@Injectable({ providedIn: 'root' })
export class TabService {
  private tabs = signal<Tab[]>([HOME_TAB]);
  private activeTabId = signal<string>(HOME_TAB.id);

  readonly tabs$ = this.tabs.asReadonly();
  readonly activeTabId$ = this.activeTabId.asReadonly();
  readonly activeTab = computed(() => this.tabs().find((t) => t.id === this.activeTabId()));
  readonly tabCount = computed(() => this.tabs().length);

  addTab(tab: Tab): void {
    const existing = this.tabs().find((t) => t.title === tab.title && t.moduleId === tab.moduleId);
    if (existing) {
      this.activeTabId.set(existing.id);
    } else {
      const newTab = { ...tab, id: `tab-${Date.now()}` };
      this.tabs.update((tabs) => [...tabs, newTab]);
      this.activeTabId.set(newTab.id);
    }
  }

  closeTab(tabId: string): void {
    const tab = this.tabs().find((t) => t.id === tabId);
    if (tab?.title === 'Home') return;

    const index = this.tabs().findIndex((t) => t.id === tabId);
    this.tabs.update((tabs) => tabs.filter((t) => t.id !== tabId));

    if (this.activeTabId() === tabId && this.tabs().length > 0) {
      const newIndex = Math.min(index, this.tabs().length - 1);
      this.activeTabId.set(this.tabs()[newIndex].id);
    }
  }

  setActiveTab(tabId: string): void {
    if (this.tabs().some((t) => t.id === tabId)) {
      this.activeTabId.set(tabId);
    }
  }
}
```

---

## 12. Routing & Lazy Loading Standards

### 12.1 Root Routes

```typescript
// app.routes.ts
import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./app.component').then((m) => m.AppComponent),
    children: [
      {
        path: 'hcm',
        loadChildren: () => import('./features/hcm/hcm.routes').then((m) => m.HCM_ROUTES),
        canActivate: [ModuleGuard],
        data: { moduleId: 'hcm' },
      },
      {
        path: 'merchandising',
        loadChildren: () =>
          import('./features/merchandising/merchandising.routes').then(
            (m) => m.MERCHANDISING_ROUTES,
          ),
        data: { moduleId: 'merchandising' },
      },
      // ... other feature routes
      { path: '**', redirectTo: '' },
    ],
  },
];
```

### 12.2 Feature Routes

```typescript
// features/hcm/hcm.routes.ts
import { Routes } from '@angular/router';

export const HCM_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./hcm.component').then((m) => m.HcmComponent),
    children: [
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./pages/dashboard/dashboard.component').then((m) => m.DashboardComponent),
        data: { title: 'HCM Dashboard' },
      },
      {
        path: 'employees',
        loadComponent: () =>
          import('./pages/employees/employees.component').then((m) => m.EmployeesComponent),
        data: { title: 'Employee Database' },
      },
      { path: '**', redirectTo: 'dashboard' },
    ],
  },
];
```

### 12.3 Route Guards

```typescript
@Injectable({ providedIn: 'root' })
export class ModuleGuard implements CanActivate {
  private moduleService = inject(ModuleService);
  private router = inject(Router);

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot,
  ): Observable<boolean | UrlTree> | Promise<boolean | UrlTree> | boolean | UrlTree {
    const moduleId = route.data['moduleId'];
    const hasAccess = this.moduleService.userHasAccess(moduleId);
    if (!hasAccess) {
      return this.router.parseUrl('/forbidden');
    }
    return true;
  }
}
```

---

## 13. TailwindCSS v4 Usage Standards

> **Important**: This project uses **Tailwind CSS v4** with the CSS-first configuration approach. There is **no `tailwind.config.js`** file. All customization is done in `styles.css`.

### 13.1 CSS-First Configuration

```css
/* styles.css */
@import 'tailwindcss';

/* Custom theme tokens via CSS variables */
@theme {
  --color-primary: oklch(0.55 0.2 250);
  --color-secondary: oklch(0.65 0.05 250);
  --color-background: oklch(0.99 0 0);
  --color-foreground: oklch(0.15 0 0);
  --color-muted-foreground: oklch(0.55 0 0);
  --color-border: oklch(0.9 0 0);
  --color-accent: oklch(0.96 0.01 250);
  --color-destructive: oklch(0.55 0.2 25);
}
```

### 13.2 Responsive Breakpoints (Tailwind v4)

| Breakpoint | Prefix | Usage         |
| ---------- | ------ | ------------- |
| < 640px    | (none) | Mobile        |
| ≥ 640px    | `sm:`  | Large phones  |
| ≥ 768px    | `md:`  | Tablets       |
| ≥ 1024px   | `lg:`  | Desktop       |
| ≥ 1280px   | `xl:`  | Large desktop |
| ≥ 1536px   | `2xl:` | Ultra-wide    |

### 13.3 Spacing System

```html
<!-- Use spacing scale exclusively -->
<div class="p-4 m-2 gap-3">
  <!-- 1rem padding, 0.5rem margin, 0.75rem gap -->
  <div class="mt-6 mb-8"><!-- 1.5rem top, 2rem bottom --></div>
</div>
```

### 13.4 Dark Mode

```html
<div
  class="
  bg-background dark:bg-gray-900
  text-foreground dark:text-gray-100
  border border-border dark:border-gray-800
  hover:bg-accent dark:hover:bg-gray-800
"
></div>
```

---

## 14. PrimeNG v21 Component Integration

### 14.1 Import Pattern

```typescript
// Import only what you need — standalone API
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { DialogModule } from 'primeng/dialog';
import { ToastModule } from 'primeng/toast';
import { TooltipModule } from 'primeng/tooltip';
import { SkeletonModule } from 'primeng/skeleton';
```

### 14.2 Theming (PrimeNG v21 + @primeuix/themes)

```typescript
// app.config.ts
import { providePrimeNG } from 'primeng/config';
import Aura from '@primeuix/themes/aura';

export const appConfig: ApplicationConfig = {
  providers: [
    providePrimeNG({
      theme: {
        preset: Aura,
        options: { darkModeSelector: '.dark' },
      },
    }),
  ],
};
```

### 14.3 Usage Pattern

```html
<!-- Always combine with Tailwind for sizing/spacing -->
<p-button
  label="Save"
  icon="pi pi-check"
  styleClass="w-full sm:w-auto px-4 py-2"
  (onClick)="save()"
/>

<p-table [value]="data()" [loading]="loading()" styleClass="p-datatable-sm">
  <!-- Table content -->
</p-table>
```

---

## 15. Icon System (Lucide Angular)

### 15.1 Import Pattern

```typescript
import { LucideAngularModule, Home, Users, Settings, FileText } from 'lucide-angular';

@Component({
  imports: [LucideAngularModule],
  // ...
})
export class MyComponent {
  readonly HomeIcon = Home;
  readonly UsersIcon = Users;
  readonly SettingsIcon = Settings;
  readonly FileTextIcon = FileText;
}
```

### 15.2 Template Usage

```html
<!-- Basic usage -->
<lucide-icon [img]="HomeIcon" class="w-4 h-4" />

<!-- With stroke width -->
<lucide-icon [img]="UsersIcon" class="w-5 h-5 text-primary" [strokeWidth]="1.5" />

<!-- With dynamic color -->
<lucide-icon
  [img]="SettingsIcon"
  [class]="'w-4 h-4 ' + (isActive ? 'text-primary' : 'text-muted-foreground')"
/>
```

---

## 16. Error Handling & Logging

### 16.1 Global Error Handler

```typescript
@Injectable()
export class GlobalErrorHandler implements ErrorHandler {
  private toast = inject(MessageService);
  private logger = inject(LoggerService);

  handleError(error: unknown): void {
    this.logger.error('Uncaught exception', error);

    if (error instanceof HttpErrorResponse) {
      this.handleHttpError(error);
    } else {
      this.toast.add({
        severity: 'error',
        summary: 'Error',
        detail: 'An unexpected error occurred',
      });
    }

    if (!environment.production) {
      console.error(error);
    }
  }

  private handleHttpError(error: HttpErrorResponse): void {
    const message =
      error.status === 0
        ? 'Network error — check your connection'
        : error.error?.message || 'Server error occurred';

    this.toast.add({
      severity: 'error',
      summary: `Error ${error.status}`,
      detail: message,
      life: 5000,
    });
  }
}
```

### 16.2 HTTP Interceptor

```typescript
@Injectable()
export class ErrorInterceptor implements HttpInterceptor {
  intercept(req: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    return next.handle(req).pipe(
      catchError((error: HttpErrorResponse) => {
        let errorMessage = 'An error occurred';
        if (error.error instanceof ErrorEvent) {
          errorMessage = error.error.message;
        } else {
          errorMessage = error.status === 0 ? 'Network error' : error.statusText;
        }
        return throwError(() => ({
          status: error.status,
          message: errorMessage,
          timestamp: new Date().toISOString(),
        }));
      }),
    );
  }
}
```

---

## 17. Testing Standards (Vitest)

### 17.1 Component Test

```typescript
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { FeatureComponent } from './feature.component';
import { ModuleService } from '../../core/services/module.service';

describe('FeatureComponent', () => {
  let component: FeatureComponent;
  let fixture: ComponentFixture<FeatureComponent>;
  let moduleService: ModuleService;

  beforeEach(async () => {
    const moduleServiceMock = {
      modules: vi.fn().mockReturnValue([]),
      loading: vi.fn().mockReturnValue(false),
    };

    await TestBed.configureTestingModule({
      imports: [FeatureComponent],
      providers: [{ provide: ModuleService, useValue: moduleServiceMock }],
    }).compileComponents();

    fixture = TestBed.createComponent(FeatureComponent);
    component = fixture.componentInstance;
    moduleService = TestBed.inject(ModuleService);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should display modules count', () => {
    vi.mocked(moduleService.modules).mockReturnValue([{ id: '1', name: 'Test' }]);
    fixture.detectChanges();
    const countEl = fixture.debugElement.query(By.css('.count'));
    expect(countEl.nativeElement.textContent).toContain('1');
  });

  it('should emit action on button click', () => {
    const emitSpy = vi.spyOn(component.action, 'emit');
    const button = fixture.debugElement.query(By.css('button'));
    button.nativeElement.click();
    expect(emitSpy).toHaveBeenCalled();
  });
});
```

### 17.2 Service Test

```typescript
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { ModuleService } from './module.service';

describe('ModuleService', () => {
  let service: ModuleService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [ModuleService],
    });
    service = TestBed.inject(ModuleService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('should load modules', () => {
    const mockModules = [
      { id: 'hcm', name: 'HCM' },
      { id: 'merchandising', name: 'Merchandising' },
    ];
    service.loadModules();
    const req = httpMock.expectOne('/api/modules');
    expect(req.request.method).toBe('GET');
    req.flush(mockModules);
    expect(service.modules()).toEqual(mockModules);
    expect(service.loading()).toBe(false);
  });
});
```

---

## 18. Performance Budgets

```json
{
  "budgets": [
    { "type": "initial", "maximumWarning": "500kB", "maximumError": "1MB" },
    { "type": "anyComponentStyle", "maximumWarning": "4kB", "maximumError": "8kB" },
    { "type": "anyScript", "maximumWarning": "100kB", "maximumError": "200kB" }
  ]
}
```

### Performance Checklist

- [ ] All components use `OnPush` change detection
- [ ] All `@for` loops use `track` with unique identifiers
- [ ] All async operations properly unsubscribe
- [ ] Lazy loading implemented for all feature modules
- [ ] No large inline templates (> 50 lines)
- [ ] No unused imports
- [ ] Images are optimized and lazy-loaded
- [ ] Bundle size monitored and within budgets

---

## 19. Accessibility Standards

### 19.1 ARIA Labels

```html
<button aria-label="Close dialog" (click)="close()">
  <lucide-icon [img]="XIcon" />
</button>

@if (errorMessage) {
<div role="alert" aria-live="polite">{{ errorMessage }}</div>
}

<nav aria-label="Main navigation">
  <!-- navigation items -->
</nav>
```

### 19.2 Keyboard Navigation

```typescript
@HostListener('window:keydown', ['$event'])
handleKeyDown(event: KeyboardEvent): void {
  if (event.key === 'Escape' && this.isOpen) {
    this.close();
    event.preventDefault();
  }
  if ((event.ctrlKey || event.metaKey) && event.key === 'k') {
    this.openSearch();
    event.preventDefault();
  }
}
```

### 19.3 Focus Management

```typescript
@ViewChild('firstFocusable') firstFocusable!: ElementRef;

ngAfterViewInit(): void {
  if (this.isOpen) {
    this.firstFocusable.nativeElement.focus();
  }
}

close(): void {
  this.isOpen = false;
  this.previousFocus?.focus(); // Restore focus
}
```

---

## 20. Security Guidelines

### 20.1 XSS Prevention

```typescript
import { DomSanitizer, SecurityContext } from '@angular/platform-browser';

@Component({...})
export class SafeComponent {
  private sanitizer = inject(DomSanitizer);

  // Always sanitize user content
  safeHtml = this.sanitizer.sanitize(SecurityContext.HTML, userContent);

  // For trusted content only
  trustedUrl = this.sanitizer.bypassSecurityTrustResourceUrl(trustedUrl);
}
```

### 20.2 HTTP Security

```typescript
@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  intercept(req: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    // Add CSRF token for state-changing operations
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      req = req.clone({
        headers: req.headers.set('X-CSRF-Token', this.getCsrfToken()),
      });
    }
    // Add auth token
    const token = this.auth.getToken();
    if (token) {
      req = req.clone({
        headers: req.headers.set('Authorization', `Bearer ${token}`),
      });
    }
    return next.handle(req);
  }
}
```

---

## 21. Code Quality Enforcement

### 21.1 ESLint Configuration

```json
{
  "extends": [
    "eslint:recommended",
    "plugin:@typescript-eslint/recommended",
    "plugin:@typescript-eslint/recommended-requiring-type-checking"
  ],
  "rules": {
    "@typescript-eslint/no-explicit-any": "error",
    "@typescript-eslint/explicit-function-return-type": "warn",
    "@typescript-eslint/no-unused-vars": ["error", { "argsIgnorePattern": "^_" }],
    "no-console": ["warn", { "allow": ["warn", "error"] }],
    "eqeqeq": ["error", "always"],
    "curly": ["error", "all"]
  }
}
```

### 21.2 Prettier Configuration

```json
{
  "printWidth": 100,
  "tabWidth": 2,
  "useTabs": false,
  "semi": true,
  "singleQuote": true,
  "trailingComma": "es5",
  "bracketSpacing": true,
  "arrowParens": "always",
  "overrides": [{ "files": "*.html", "options": { "parser": "angular" } }]
}
```

---

## 22. Deployment Standards

### 22.1 Environment Configuration

```typescript
// environments/environment.ts
export const environment = {
  production: false,
  apiUrl: 'http://localhost:3000/api',
  wsUrl: 'ws://localhost:3000',
  featureFlags: { newDashboard: true, advancedAnalytics: false },
  sentryDsn: null,
  version: '1.0.0-dev',
};

// environments/environment.prod.ts
export const environment = {
  production: true,
  apiUrl: 'https://api.weavogo.com/v1',
  wsUrl: 'wss://api.weavogo.com',
  featureFlags: { newDashboard: false, advancedAnalytics: true },
  sentryDsn: 'https://...@sentry.io/...',
  version: require('../../package.json').version,
};
```

### 22.2 Build Commands

```bash
# Development
ng serve --configuration=development --host 0.0.0.0

# Production build
ng build --configuration=production --optimization --aot

# Analyze bundle size
ng build --stats-json
npx source-map-explorer dist/weavo-go/browser/*.js
```

---

## 23. Responsiveness Validation Checklist (Before Handoff)

- [ ] Resizes cleanly between all listed resolutions
- [ ] No text truncation or overflow
- [ ] Touch targets ≥ 44px on mobile
- [ ] No horizontal scroll (except data tables)
- [ ] Sidebar and navigation adapt correctly
- [ ] Dark mode renders correctly at all breakpoints
- [ ] All components use `OnPush` change detection
- [ ] All inputs/outputs properly typed
- [ ] ARIA attributes present for interactive elements

---

## 24. Competitive Benchmark Expectation

Design quality must be comparable to:

- **SAP Fiori** — Enterprise clarity
- **Workday** — Responsive enterprise UX
- **Vercel / Notion / Linear** — Modern layout discipline

---

## 25. Quick Reference: Migration from React to Angular

| React Concept     | Angular Equivalent                 |
| ----------------- | ---------------------------------- |
| `useState()`      | `signal()`                         |
| `useEffect()`     | `effect()` or lifecycle hooks      |
| `useContext()`    | `inject()` + service               |
| `props`           | `@Input()`                         |
| `setState()`      | `signal.set()` / `signal.update()` |
| `useMemo()`       | `computed()`                       |
| `useCallback()`   | Class method or `computed()`       |
| React Router      | Angular Router                     |
| styled-components | TailwindCSS                        |
| react-icons       | lucide-angular                     |
| react-query       | Signals + HTTP service             |
| JSX               | Angular templates                  |

---

## 26. Final Governance Rules

### Code Review Checklist

- [ ] Component is `standalone: true`
- [ ] Uses `ChangeDetectionStrategy.OnPush`
- [ ] Signals used for state management
- [ ] No `any` types
- [ ] All inputs/outputs properly typed
- [ ] Lazy loading implemented where applicable
- [ ] Tests written and passing
- [ ] No `console.log` statements (except warnings/errors)
- [ ] ARIA attributes present for interactive elements
- [ ] Responsive design verified (Desktop + Tablet + Mobile)
- [ ] Dark mode supported
- [ ] Design tokens used (no hardcoded colors/spacing)

### The Golden Rule

> Any component, service, or directive that does not meet these standards will be rejected during code review. The application must maintain **zero `any` types**, **100% OnPush change detection**, and **full signal-based state management**. All features must be lazy-loaded, and all components must be standalone.

### The Design Rule

> **Any screen not responsive across Desktop, Tablet, and Mobile is considered incomplete and will not move to production.**

### Enforcement

```bash
# Run before every commit
npm run lint        # ESLint check
npm run test        # Unit tests
npm run build       # Production build check
npm run analyze     # Bundle size analysis
```

---

_This document serves as the definitive guide for all WeavoGo Angular development. Any exceptions must be approved by the lead architect._
