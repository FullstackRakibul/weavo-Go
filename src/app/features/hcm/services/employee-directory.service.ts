import { Injectable, computed, inject, signal } from '@angular/core';
import { Subject, catchError, debounceTime, of, switchMap, tap } from 'rxjs';
import { HttpService, type ApiError } from '../../../core/services/api/http.service';
import { API_ENDPOINTS } from '../../../core/constants/api-endpoints.const';
import { planDirectorySearch, type DirectorySearchPlan } from './directory-search';
import type {
  DirectoryEmployee,
  EmployeeDirectoryDto,
  EmployeeDirectoryQuery,
  PaginatedResponse,
} from '../models/employee-directory.model';

/** Rows fetched per request. */
export const DEFAULT_PAGE_SIZE = 50;

/** Keystroke settling time before a search hits the API. */
export const SEARCH_DEBOUNCE_MS = 350;

/** Placeholder the backend uses for "no value" in the phone/mobile fields. */
const EMPTY_MARKERS = new Set(['', 'n/a', 'na', 'null', '-']);

function clean(value: string | null | undefined): string {
  const text = (value ?? '').trim();
  return EMPTY_MARKERS.has(text.toLowerCase()) ? '' : text;
}

/** Maps one API DTO onto the row shape the grid renders. */
function toRow(dto: EmployeeDirectoryDto): DirectoryEmployee {
  return {
    empId: dto.empID,
    empCode: clean(dto.empCode),
    name: clean(dto.name),
    designation: clean(dto.designationName),
    department: clean(dto.departmentName),
    location: clean(dto.jobLocationName),
    joiningDate: clean(dto.joiningDate),
    status: clean(dto.empStatusName),
    // Office address is authoritative; fall back to the personal one.
    email: clean(dto.emailOffice) || clean(dto.email),
    phone: clean(dto.phone),
    mobile: clean(dto.mobile),
    pabx: clean(dto.pabx),
  };
}

/**
 * Employee Directory data source.
 *
 * The directory holds ~172k records, so paging is server-side: the grid asks
 * for one page and this service holds only that page plus the server's totals.
 */
@Injectable({ providedIn: 'root' })
export class EmployeeDirectoryService {
  private readonly http = inject(HttpService);

  private readonly _rows = signal<readonly DirectoryEmployee[]>([]);
  private readonly _totalCount = signal(0);
  private readonly _page = signal(1);
  private readonly _pageSize = signal(DEFAULT_PAGE_SIZE);
  private readonly _loading = signal(false);
  private readonly _error = signal<string | null>(null);
  private readonly _searchPlan = signal<DirectorySearchPlan | null>(null);

  /** How the current search term was routed, for the UI's scope note. */
  readonly searchPlan = this._searchPlan.asReadonly();
  readonly searchNote = computed(() => this._searchPlan()?.note ?? null);
  /** Term to filter locally — only set for name searches the API cannot do. */
  readonly localFilter = computed(() => {
    const plan = this._searchPlan();
    return plan && plan.query === null ? plan.term : '';
  });

  /** Rows for the page currently loaded. */
  readonly rows = this._rows.asReadonly();
  readonly totalCount = this._totalCount.asReadonly();
  readonly page = this._page.asReadonly();
  readonly pageSize = this._pageSize.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly error = this._error.asReadonly();

  readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this._totalCount() / this._pageSize())),
  );

  /** Last query used, so a retry or page change can reuse the filters. */
  private lastQuery: EmployeeDirectoryQuery = {};

  /** Debounced search terms; `switchMap` drops responses from stale keystrokes. */
  private readonly searchTerm = new Subject<string>();

  constructor() {
    this.searchTerm
      .pipe(
        debounceTime(SEARCH_DEBOUNCE_MS),
        switchMap((term) => {
          const plan = planDirectorySearch(term);
          const previous = this._searchPlan();
          this._searchPlan.set(plan.term ? plan : null);

          // A name search has no API equivalent — filter what is already loaded.
          if (plan.query === null) return of(null);

          // Skip the refetch when clearing a search that was only local.
          if (!plan.term && previous?.query === null) return of(null);

          return this.request({ ...plan.query, page: 1, pageSize: this._pageSize() });
        }),
      )
      .subscribe();
  }

  /** Routes a search term to the API field it matches, or to local filtering. */
  search(term: string): void {
    this.searchTerm.next(term);
  }

  /**
   * Loads one page of the directory. Filters are passed through to the API;
   * omitted values are dropped by `HttpService.buildParams`.
   */
  load(query: EmployeeDirectoryQuery = {}): void {
    this.request(query).subscribe();
  }

  /**
   * Issues one directory request and folds the result into local state.
   * Returned cold so callers can compose it (e.g. `switchMap` for search).
   */
  private request(query: EmployeeDirectoryQuery = {}) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? this._pageSize();
    this.lastQuery = { ...query, page, pageSize };

    this._loading.set(true);
    this._error.set(null);

    return this.http
      .get<PaginatedResponse<EmployeeDirectoryDto>>(API_ENDPOINTS.HCM.EMPLOYEE_DIRECTORY, {
        // The endpoint expects PascalCase query keys.
        EmpCode: query.empCode,
        Phone: query.phone,
        Pabx: query.pabx,
        Email: query.email,
        Page: page,
        PageSize: pageSize,
      })
      .pipe(
        tap((result) => {
          this._rows.set((result.items ?? []).map(toRow));
          this._totalCount.set(result.totalCount);
          // Trust the server's echo of the page it actually served.
          this._page.set(result.page || page);
          this._pageSize.set(result.pageSize || pageSize);
        }),
        catchError((error: ApiError) => {
          this._rows.set([]);
          this._totalCount.set(0);
          this._error.set(error?.message ?? 'Failed to load the employee directory.');
          return of(null);
        }),
        // The page is inert while loading, so finalize is enough to clear it.
        tap({ finalize: () => this._loading.set(false) }),
      );
  }

  /** Jumps to a page, preserving the active filters. */
  goToPage(page: number): void {
    const target = Math.min(Math.max(1, page), this.totalPages());
    if (target === this._page() && this._rows().length > 0) return;
    this.load({ ...this.lastQuery, page: target });
  }

  /** Clears any active search and reloads the unfiltered first page. */
  clearSearch(): void {
    this._searchPlan.set(null);
    this.load({ page: 1, pageSize: this._pageSize() });
  }

  /** Re-runs the last request — used by the error state's retry button. */
  reload(): void {
    this.load(this.lastQuery);
  }
}
