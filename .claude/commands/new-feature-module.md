# Command: Create a New Feature Module

> Use this command when you need to scaffold a new feature module in WeavoGo.

## Steps

### 1. Create the Module Shell

Create these files under `src/app/features/<module-id>/`:

```
<module-id>/
├── <module-id>.component.ts
├── <module-id>.component.html
├── <module-id>.component.css
├── <module-id>.routes.ts
├── <module-id>-demo.component.ts   (overview page)
├── components/                      (feature-specific components)
├── pages/                           (feature pages)
├── services/                        (feature-specific API services)
└── models/                          (feature-specific types)
```

### 2. Shell Component (`<module-id>.component.ts`)

```typescript
import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-<module-id>',
  standalone: true,
  imports: [RouterOutlet],
  template: '<router-outlet></router-outlet>',
  styleUrl: './<module-id>.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class <ModuleName>Component {}
```

### 3. Routes (`<module-id>.routes.ts`)

```typescript
import { Routes } from '@angular/router';
import { <ModuleName>Component } from './<module-id>.component';

export const <MODULE_ID>_ROUTES: Routes = [
  {
    path: '',
    component: <ModuleName>Component,
    children: [
      { path: '', redirectTo: 'overview', pathMatch: 'full' },
      {
        path: 'overview',
        loadComponent: () =>
          import('./<module-id>-demo.component').then(m => m.<ModuleName>DemoComponent),
      },
      // Add more child routes here
    ],
  },
];
```

### 4. Register in Import Maps

Add to **both** files:

**`src/app/app.routes.ts`** → `MODULE_IMPORT_MAP`:
```typescript
<module_id>: () => import('./features/<module-id>/<module-id>.routes'),
```

**`src/app/core/services/module-registry.service.ts`** → `MODULE_IMPORT_MAP`:
```typescript
<module_id>: () => import('../../features/<module-id>/<module-id>.routes'),
```

### 5. Verify Module Definition

Ensure the module exists in `core/models/module.model.ts` → `MODULES` array with:
- Valid `ModuleId` in `module.model.ts`
- Navigation tree in `moduleNavigation` (`core/models/module.models.NavigationItem.ts`)

### Checklist
- [ ] Shell component with `<router-outlet>`
- [ ] Routes file with `<MODULE_ID>_ROUTES` export
- [ ] Demo/overview component
- [ ] Registered in both `MODULE_IMPORT_MAP` locations
- [ ] Module exists in `MODULES` array with correct metadata
- [ ] Navigation tree defined in `moduleNavigation`
