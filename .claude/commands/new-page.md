# Command: Create a New Page in a Feature Module

> Use this command to add a new page to an existing feature module.

## Steps

### 1. Create the Page Component

Create under `src/app/features/<module>/pages/<page-name>/`:

**`<page-name>.component.ts`**
```typescript
import { Component, ChangeDetectionStrategy, inject, signal, computed, OnInit, OnDestroy } from '@angular/core';
import { LucideAngularModule, <Icons> } from 'lucide-angular';
import { PageHeaderService } from '../../../../core/services/page-header.service';

@Component({
  selector: 'app-<page-name>',
  standalone: true,
  imports: [LucideAngularModule],
  templateUrl: './<page-name>.component.html',
  styleUrl: './<page-name>.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class <PageName>Component implements OnInit, OnDestroy {
  private readonly pageHeader = inject(PageHeaderService);

  // Icons
  readonly SomeIcon = <Icon>;

  // State
  private readonly _loading = signal(false);
  readonly loading = this._loading.asReadonly();

  ngOnInit(): void {
    this.pageHeader.setHeader({
      title: '<Page Title>',
      description: '<Description>',
      buttons: [],
    });
  }

  ngOnDestroy(): void {
    this.pageHeader.clearHeader(); // ALWAYS clear on destroy
  }
}
```

**`<page-name>.component.html`**
```html
<div class="p-6 space-y-6">
  @if (loading()) {
    <div class="flex items-center justify-center py-12">
      <div class="animate-spin w-6 h-6 border-2 border-primary border-t-transparent rounded-full"></div>
    </div>
  } @else {
    <!-- Page content -->
    <div class="bg-card rounded-lg border border-border p-6">
      <h2 class="text-lg font-semibold text-foreground mb-4">Content</h2>
    </div>
  }
</div>
```

**`<page-name>.component.css`**
```css
:host {
  display: block;
}
```

### 2. Add Route

In `features/<module>/<module>.routes.ts`, add to children:

```typescript
{
  path: '<page-path>',
  loadComponent: () =>
    import('./pages/<page-name>/<page-name>.component').then(
      m => m.<PageName>Component
    ),
},
```

### 3. Add Navigation Entry (Optional)

If the page should appear in sidebar navigation, add to `core/models/module.models.NavigationItem.ts` → `moduleNavigation[<moduleId>]`:

```typescript
{
  id: '<page-path>',
  label: '<Page Label>',
  description: '<Description>',
  icon: <LucideIcon>,
  route: '<page-path>',
}
```

### Checklist
- [ ] Component uses `standalone: true` and `OnPush`
- [ ] Uses signal-based state management
- [ ] Sets page header via `PageHeaderService`
- [ ] Uses `@if`/`@for` template syntax (not `*ngIf`/`*ngFor`)
- [ ] Has proper loading/error/empty states
- [ ] Route added with `loadComponent` (lazy)
- [ ] Navigation entry added if needed
- [ ] ARIA attributes on interactive elements
