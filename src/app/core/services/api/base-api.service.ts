import { inject, signal, computed } from '@angular/core';
import { Observable, of, delay, tap, catchError, map } from 'rxjs';
import { HttpService } from './http.service';
import { environment } from '../../../../environments/environment';

/**
 * Abstract Base API Service
 *
 * Provides CRUD operations with Angular Signals for reactive state management.
 * Feature services extend this to inherit standard operations while adding
 * module-specific methods.
 *
 * Backend returns: ApiResponseDto<T> { Status, Message, Data }
 */
export abstract class BaseApiService<T extends { id: string }> {
  protected httpService = inject(HttpService);

  // ─── Internal State (private, mutable) ─────────────────────────
  private _items = signal<T[]>([]);
  private _loading = signal(false);
  private _error = signal<string | null>(null);

  // ─── Public State (read-only) ──────────────────────────────────
  readonly items$ = this._items.asReadonly();
  readonly loading$ = this._loading.asReadonly();
  readonly error$ = this._error.asReadonly();

  // ─── Computed Values ───────────────────────────────────────────
  readonly count = computed(() => this._items().length);
  readonly hasItems = computed(() => this._items().length > 0);
  readonly isLoading = computed(() => this._loading());

  // ─── Abstract Methods (must be implemented by subclasses) ──────
  protected abstract getBaseEndpoint(): string;
  protected abstract getMockData(): T[];

  // ─── CRUD Operations ──────────────────────────────────────────

  /**
   * Fetch all items from the API and populate internal signal state.
   * Uses mock data when environment.features.mockApi is true.
   */
  getAll(): void {
    this._loading.set(true);
    this._error.set(null);

    if (environment.features.mockApi) {
      of(this.getMockData())
        .pipe(delay(500))
        .subscribe({
          next: (data) => {
            this._items.set(data);
            this._loading.set(false);
          },
          error: (err) => {
            this._error.set(err.message || 'Failed to load mock data');
            this._loading.set(false);
          },
        });
      return;
    }

    this.httpService.get<T[]>(this.getBaseEndpoint()).subscribe({
      next: (data) => {
        this._items.set(data);
        this._loading.set(false);
      },
      error: (err) => {
        this._error.set(err.message || 'Failed to fetch items');
        this._loading.set(false);
      },
    });
  }

  /**
   * Fetch a single item by ID. Returns Observable so caller can subscribe.
   */
  getById(id: string): Observable<T> {
    if (environment.features.mockApi) {
      const item = this.getMockData().find((i) => i.id === id);
      if (item) {
        return of(item).pipe(delay(300));
      }
      return new Observable<T>((subscriber) => {
        subscriber.error({ message: `Item with id ${id} not found` });
      });
    }

    return this.httpService.get<T>(`${this.getBaseEndpoint()}/${id}`);
  }

  /**
   * Create a new item. Returns Observable with the created item.
   * On success, appends the new item to internal state.
   */
  create(data: Partial<T>): Observable<T> {
    if (environment.features.mockApi) {
      const newItem = { ...data, id: crypto.randomUUID() } as T;
      return of(newItem).pipe(
        delay(400),
        tap((item) => {
          this._items.update((items) => [...items, item]);
        })
      );
    }

    return this.httpService
      .post<T>(this.getBaseEndpoint(), data)
      .pipe(
        tap((created) => {
          this._items.update((items) => [...items, created]);
        })
      );
  }

  /**
   * Update an existing item by ID. Returns Observable with updated item.
   * On success, updates the item in internal state.
   */
  update(id: string, data: Partial<T>): Observable<T> {
    if (environment.features.mockApi) {
      const updated = { ...data, id } as T;
      return of(updated).pipe(
        delay(400),
        tap((item) => {
          this._items.update((items) =>
            items.map((i) => (i.id === id ? { ...i, ...item } : i))
          );
        })
      );
    }

    return this.httpService
      .put<T>(`${this.getBaseEndpoint()}/${id}`, data)
      .pipe(
        tap((updated) => {
          this._items.update((items) =>
            items.map((i) => (i.id === id ? { ...i, ...updated } : i))
          );
        })
      );
  }

  /**
   * Delete an item by ID. Returns Observable with void.
   * On success, removes the item from internal state.
   */
  remove(id: string): Observable<void> {
    if (environment.features.mockApi) {
      return of(undefined as void).pipe(
        delay(300),
        tap(() => {
          this._items.update((items) => items.filter((i) => i.id !== id));
        })
      );
    }

    return this.httpService.delete<void>(`${this.getBaseEndpoint()}/${id}`).pipe(
      tap(() => {
        this._items.update((items) => items.filter((i) => i.id !== id));
      })
    );
  }

  /**
   * Reset internal state — clear items, error, and loading
   */
  reset(): void {
    this._items.set([]);
    this._loading.set(false);
    this._error.set(null);
  }
}
