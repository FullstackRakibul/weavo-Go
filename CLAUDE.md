# CLAUDE.md — WeavoGo Project Instructions

> This file provides context and coding standards for AI assistants working on the **WeavoGo** codebase.

---

## Project Overview

**WeavoGo** is an enterprise ERP/MES web application targeting the **garment manufacturing industry**. It features a Chrome-like tabbed interface with a modular architecture spanning HCM, Merchandising, Production, Inventory, Quality, Finance, and more.

- **Author**: Rakibul H. Rabbi
- **Repo**: `FullstackRakibul/weavo-Go`

---

## Tech Stack

| Layer         | Technology                                 | Version    |
| ------------- | ------------------------------------------ | ---------- |
| Framework     | Angular                                    | `^21.2.0`  |
| Language      | TypeScript                                 | `~5.9.2`   |
| Styling       | TailwindCSS (v4, CSS-first)                | `^4.1.12`  |
| CSS Processor | PostCSS + `@tailwindcss/postcss`           | `^8.5.3`   |
| UI Library    | PrimeNG                                    | `^21.1.1`  |
| Theming       | `@primeuix/themes` (Aura preset)           | `^2.0.3`   |
| Icons         | `lucide-angular`                           | `^0.574.0` |
| Reactivity    | Angular Signals (primary), RxJS (fallback) | `~7.8.0`   |
| Testing       | Vitest + jsdom                             | `^4.0.8`   |
| Package Mgr   | npm                                        | `11.3.0`   |
| Font          | Ubuntu Sans                                | —          |

---

## Quick Commands

```bash
npm start          # ng serve (dev server on localhost:4200)
npm run build      # ng build (production)
npm test           # ng test (Vitest)
```

---

## Project Structure

```
src/
├── app/
│   ├── core/               # Singleton services, guards, auth, models
│   │   ├── auth/           # AuthGuard, loggedInGuard
│   │   ├── models/         # Shared interfaces/types
│   │   └── services/       # ModuleRegistryService, TabService, ThemeService, etc.
│   ├── features/           # Lazy-loaded feature modules (each has own routes)
│   │   ├── hcm/            # Human Capital Management
│   │   ├── merchandising/
│   │   ├── administration/
│   │   ├── production/
│   │   ├── inventory/
│   │   ├── quality/
│   │   ├── finance/
│   │   ├── ie/             # Industrial Engineering
│   │   ├── commercial/
│   │   ├── compliance/
│   │   ├── sample-development/
│   │   └── supply-chain/
│   ├── layouts/            # Layout shells (MainLayoutComponent)
│   ├── pages/              # Standalone pages (home, login, not-found, etc.)
│   ├── shared/             # Reusable components, directives, pipes, constants
│   │   ├── components/     # Header, Sidebar, TabBar, ModuleLauncher, etc.
│   │   └── ui/             # Low-level UI primitives
│   ├── app.routes.ts       # Root route config (auto-generates feature routes from MODULES array)
│   ├── app.config.ts       # App providers (Router, PrimeNG)
│   └── app.ts              # Root component
├── styles.css              # Global styles, Tailwind v4 @theme tokens, design system
├── main.ts                 # Bootstrap entry
└── index.html
```

---

## Architecture Rules (Non-Negotiable)

### 1. Standalone Components Only

Every component, pipe, and directive **must** be `standalone: true`. No NgModules.

### 2. OnPush Change Detection Everywhere

```typescript
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  // ...
})
```

### 3. Signal-First Reactivity

- Use Angular `signal()`, `computed()`, and `effect()` for all state
- Use `.asReadonly()` to expose public state from services
- Only use RxJS (`BehaviorSubject`, etc.) when signals are genuinely insufficient

### 4. Strict TypeScript

- `strict: true` is enabled — **no `any` types allowed**
- `noImplicitReturns`, `noFallthroughCasesInSwitch`, `noImplicitOverride` all enabled
- Angular strict templates: `strictTemplates: true`

### 5. Lazy Loading Mandate

Every feature module must be lazy-loaded via `loadChildren` / `loadComponent`.

### 6. Modern Template Syntax

Use Angular's new control flow — `@if`, `@else`, `@for` with `track`, `@let`. **Do not** use `*ngIf` or `*ngFor`.

---

## Routing Architecture

Routes are auto-generated from the `MODULES` constant array in `shared/components/sidebar/sidebar.constants.ts`. The `MODULE_IMPORT_MAP` in `app.routes.ts` maps module IDs to lazy imports. Modules not yet in the import map get a placeholder component.

- Hash-based location strategy: `withHashLocation()`
- Auth protected: `AuthGuard` on main layout, `loggedInGuard` on login

---

## Styling Conventions

### TailwindCSS v4 (CSS-First Config)

- **No `tailwind.config.js`** — all theming via `@theme` block in `styles.css`
- Use `@import "tailwindcss" important;` in `styles.css`
- Design tokens defined as CSS custom properties (HSL format) in `:root` and `.dark`

### Design System: Vercel-Style Zinc Palette

- Semantic color tokens: `--primary`, `--secondary`, `--muted`, `--accent`, `--destructive`, `--border`, etc.
- Tailwind maps: `bg-primary`, `text-foreground`, `border-border`, etc.
- Shadow tokens: `--shadow-soft`, `--shadow-card`
- Radius tokens: `--radius-sm`, `--radius-md`, `--radius-lg`, `--radius-xl`

### Component CSS

- Use `:host { display: block; }` in component CSS
- Prefer Tailwind for layout/spacing; use component CSS only when Tailwind is insufficient
- Custom scrollbar styling follows the pattern in `styles.css`

### Dark Mode

- Class-based: `.dark` selector on root element
- Always provide `dark:` variants for backgrounds, text, and borders

---

## Component Patterns

### Creating a New Component

```typescript
import { Component, ChangeDetectionStrategy, signal, computed, input, output } from '@angular/core';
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
  data = input.required<MyData>(); // Required input
  config = input<Partial<Config>>({}); // Optional input with default
  action = output<ActionType>(); // Output event

  readonly HomeIcon = Home;
  private state = signal<State>(initial);
  readonly derivedValue = computed(() => this.state().items.length);
}
```

### Icon Usage (Lucide Angular)

```typescript
// Import specific icons, expose as readonly class properties
readonly HomeIcon = Home;
readonly UsersIcon = Users;
```

```html
<lucide-icon [img]="HomeIcon" class="w-4 h-4" />
<lucide-icon [img]="UsersIcon" class="w-5 h-5 text-primary" [strokeWidth]="1.5" />
```

### PrimeNG Usage

- Import individual modules: `ButtonModule`, `TableModule`, `DialogModule`, etc.
- Combine PrimeNG components with Tailwind classes for sizing/spacing
- Theme preset: **Aura** from `@primeuix/themes`

---

## Service Patterns

```typescript
@Injectable({ providedIn: 'root' })
export class ExampleService {
  // Private mutable signals
  private items = signal<Item[]>([]);
  private loading = signal(false);

  // Public readonly views
  readonly items$ = this.items.asReadonly();
  readonly loading$ = this.loading.asReadonly();

  // Computed
  readonly count = computed(() => this.items().length);

  // State mutations through methods only
  setItems(newItems: Item[]): void {
    this.items.set(newItems);
  }
}
```

---

## Testing (Vitest)

```typescript
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';

describe('MyComponent', () => {
  let fixture: ComponentFixture<MyComponent>;
  let component: MyComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MyComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(MyComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => expect(component).toBeTruthy());
});
```

---

## Code Quality Rules

### Prettier (configured in package.json)

- `printWidth: 100`
- `singleQuote: true`
- HTML files use `angular` parser

### Must-Follow

- No `console.log` (use `console.warn` / `console.error` only)
- No unused imports
- All `@for` loops must use `track` with unique identifiers
- All async operations must properly unsubscribe / clean up
- No hardcoded colors or spacing — use design tokens
- All interactive elements need ARIA attributes

---

## Responsive Design

**Desktop-first** approach, with responsive adaptation:

| Breakpoint | Tailwind  | Use           |
| ---------- | --------- | ------------- |
| < 640px    | (default) | Mobile        |
| ≥ 640px    | `sm:`     | Large phones  |
| ≥ 768px    | `md:`     | Tablets       |
| ≥ 1024px   | `lg:`     | Desktop       |
| ≥ 1280px   | `xl:`     | Large desktop |
| ≥ 1536px   | `2xl:`    | Ultra-wide    |

**Layout rules:**

- Navigation: Sidebar (desktop) → Drawer (tablet) → Bottom nav (mobile)
- Tables: Full (desktop) → Scrollable (tablet) → Cards (mobile)
- Forms: 2–3 col (desktop) → 2 col (tablet) → 1 col (mobile)
- Min touch target: **44px** on mobile
- Min font: **14px body / 16px inputs** on mobile

---

## Performance Budgets

- Initial bundle: warning at **500kB**, error at **1MB**
- Any component style: warning at **4kB**, error at **8kB**
- All components must use `OnPush` (this is enforced)
- All feature modules must be lazy-loaded

---

## Important Files Reference

| Purpose              | Path                                                     |
| -------------------- | -------------------------------------------------------- |
| Root routes          | `src/app/app.routes.ts`                                  |
| App config           | `src/app/app.config.ts`                                  |
| Global styles/tokens | `src/styles.css`                                         |
| Module definitions   | `src/app/shared/components/sidebar/sidebar.constants.ts` |
| Gov. guidelines      | `guidelines/Guidelines.md`                               |
| Design governance    | `guidelines/demo.md`                                     |

---

## Design Benchmark

Target quality comparable to: **SAP Fiori** (enterprise clarity), **Workday** (responsive enterprise UX), **Vercel / Linear / Notion** (modern layout discipline).
