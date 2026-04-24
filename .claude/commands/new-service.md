# Command: Create a New Feature Service

> Use this command to create a new API-backed service for a feature module.

## Steps

### 1. Create the Service

Create under `src/app/features/<module>/services/` or `src/app/core/services/`:

```typescript
import { Injectable, inject, signal, computed } from '@angular/core';
import { Observable, map, catchError, throwError } from 'rxjs';
import { HttpService, ApiResponse } from '../../../core/services/api/http.service';
import { API_ENDPOINTS } from '../../../core/constants/api-endpoints.const';

// Define your model types
export interface <Entity> {
  id: string;
  // ... fields
}

@Injectable({ providedIn: 'root' })
export class <Module>Service {
  private readonly http = inject(HttpService);

  // ── Private mutable state ──────────────────────────────────────
  private readonly _items = signal<<Entity>[]>([]);
  private readonly _loading = signal(false);
  private readonly _error = signal<string | null>(null);

  // ── Public readonly views ──────────────────────────────────────
  readonly items = this._items.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly error = this._error.asReadonly();

  // ── Computed signals ───────────────────────────────────────────
  readonly count = computed(() => this._items().length);
  readonly hasItems = computed(() => this._items().length > 0);

  // ── CRUD Operations ────────────────────────────────────────────

  /** Load all items into state */
  getAll(): void {
    this._loading.set(true);
    this._error.set(null);

    this.http.get<<Entity>[]>(API_ENDPOINTS.<MODULE>.ITEMS).subscribe({
      next: (items) => {
        this._items.set(items);
        this._loading.set(false);
      },
      error: (err) => {
        this._error.set(err?.message || 'Failed to load items');
        this._loading.set(false);
        console.error('[<Module>Service] Failed to load:', err);
      },
    });
  }

  /** Fetch single item by ID (returns Observable, does not update state) */
  getById(id: string): Observable<<Entity>> {
    return this.http.get<<Entity>>(API_ENDPOINTS.<MODULE>.ITEM_BY_ID(id));
  }

  /** Create a new item */
  create(data: Partial<<Entity>>): Observable<<Entity>> {
    return this.http.post<<Entity>>(API_ENDPOINTS.<MODULE>.ITEMS, data).pipe(
      map((created) => {
        this._items.update(items => [...items, created]);
        return created;
      }),
      catchError((err) => {
        console.error('[<Module>Service] Create failed:', err);
        return throwError(() => err);
      })
    );
  }

  /** Update an existing item */
  update(id: string, data: Partial<<Entity>>): Observable<<Entity>> {
    return this.http.put<<Entity>>(API_ENDPOINTS.<MODULE>.ITEM_BY_ID(id), data).pipe(
      map((updated) => {
        this._items.update(items =>
          items.map(item => item.id === id ? updated : item)
        );
        return updated;
      }),
      catchError((err) => {
        console.error('[<Module>Service] Update failed:', err);
        return throwError(() => err);
      })
    );
  }

  /** Delete an item */
  delete(id: string): Observable<void> {
    return this.http.delete<void>(API_ENDPOINTS.<MODULE>.ITEM_BY_ID(id)).pipe(
      map(() => {
        this._items.update(items => items.filter(item => item.id !== id));
      }),
      catchError((err) => {
        console.error('[<Module>Service] Delete failed:', err);
        return throwError(() => err);
      })
    );
  }

  /** Reset service state */
  reset(): void {
    this._items.set([]);
    this._loading.set(false);
    this._error.set(null);
  }
}
```

### 2. Add API Endpoints (if new)

In `src/app/core/constants/api-endpoints.const.ts`:

```typescript
<MODULE>: {
  ITEMS: '/<module>/items',
  ITEM_BY_ID: (id: string) => `/<module>/items/${id}`,
  // ... additional endpoints
},
```

### Checklist
- [ ] Uses `@Injectable({ providedIn: 'root' })`
- [ ] Signal-based state: private mutable + public readonly
- [ ] Computed signals for derived state
- [ ] Uses `HttpService` (not raw `HttpClient`)
- [ ] Uses `API_ENDPOINTS` constants (no hardcoded URLs)
- [ ] Proper error handling with `catchError`
- [ ] No `console.log` (only `console.error`/`console.warn`)
- [ ] `reset()` method to clear state
