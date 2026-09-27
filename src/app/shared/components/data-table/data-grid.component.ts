import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  LucideAngularModule,
  Search,
  Maximize2,
  Minimize2,
  Download,
  Settings,
  Filter,
  MoreHorizontal,
  Check,
  Eye,
  EyeOff,
  ChevronLeft,
  ChevronRight,
  ArrowUp,
  ArrowDown,
  Copy,
} from 'lucide-angular';
import { ColumnFilterComponent } from './column-filter.component';
import { BADGE_TONE, DOT_TONE, PILL_TONE, avatarTint, initials } from './data-grid.tokens';
import type {
  DataGridAction,
  DataGridActionEvent,
  DataGridActionStyle,
  DataGridColumn,
  DataGridDensity,
  DataGridRow,
  DataGridSort,
  DataGridSortDirection,
  DataGridTone,
} from './data-grid.model';

/**
 * Generic, signal-driven data grid: KPI-free table with a global search
 * toolbar, per-column sort/value filtering, column visibility, row selection,
 * row actions and pagination. All state is local; the host supplies rows.
 */
@Component({
  selector: 'app-data-grid',
  standalone: true,
  imports: [FormsModule, LucideAngularModule, ColumnFilterComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './data-grid.component.html',
  host: {
    '(document:click)': 'closeOverlays()',
    '(document:keydown.escape)': 'onEscape()',
    class: 'block',
  },
})
export class DataGridComponent<T extends DataGridRow = DataGridRow> implements OnDestroy {
  private readonly hostRef = inject(ElementRef<HTMLElement>);
  /** Marks where the grid sat before it was portalled to the body. */
  private placeholder: Comment | null = null;
  /** The node currently living on `document.body`, if any. */
  private portalled: HTMLElement | null = null;

  // ── Inputs ──────────────────────────────────────────────────────
  readonly rows = input.required<readonly T[]>();
  readonly columns = input.required<readonly DataGridColumn<T>[]>();
  readonly actions = input<readonly DataGridAction<T>[]>([]);
  /** Row property used as the stable track key. */
  readonly rowKey = input<string>('id');
  readonly pageSize = input<number>(12);
  readonly searchPlaceholder = input<string>('Search records...');
  readonly selectable = input<boolean>(true);
  /**
   * Server-side paging. When set, `rows` is treated as one already-paged slice:
   * the grid stops slicing locally and emits `pageChange` instead. Leave unset
   * for the default client-side behaviour.
   */
  readonly serverTotal = input<number | null>(null);
  readonly serverPage = input<number>(1);
  readonly loading = input<boolean>(false);
  /** Optional hint shown under the toolbar, e.g. the scope of a search. */
  readonly searchNote = input<string | null>(null);
  /**
   * Whether the search box filters the loaded rows. Set false when the host
   * answers `searchChange` by refetching, so results are not filtered twice.
   */
  readonly localSearch = input<boolean>(true);

  // ── Outputs ─────────────────────────────────────────────────────
  readonly actionInvoked = output<DataGridActionEvent<T>>();
  readonly selectionChange = output<readonly T[]>();
  readonly exportRequested = output<readonly T[]>();
  /** Emitted instead of local paging when `serverTotal` is set. */
  readonly pageChange = output<number>();
  /** Emitted on every search keystroke so a host can query the server. */
  readonly searchChange = output<string>();

  // ── Local state ─────────────────────────────────────────────────
  readonly search = signal('');
  readonly sort = signal<DataGridSort | null>(null);
  /** columnKey → checked display values. Empty set means unfiltered. */
  readonly columnFilters = signal<ReadonlyMap<string, ReadonlySet<string>>>(new Map());
  readonly hiddenColumns = signal<ReadonlySet<string>>(new Set());
  readonly selectedKeys = signal<ReadonlySet<string>>(new Set());
  readonly page = signal(1);
  readonly isFullscreen = signal(false);
  readonly actionStyle = signal<DataGridActionStyle>('dropdown');
  readonly showActionsColumn = signal(true);
  readonly density = signal<DataGridDensity>('compact');
  /** Display value most recently copied, for the transient check-mark. */
  readonly copiedValue = signal<string | null>(null);

  /** Which overlay is open — only one at a time. */
  readonly openFilterKey = signal<string | null>(null);
  readonly openActionRow = signal<string | null>(null);
  readonly showSettings = signal(false);

  // ── Derived data ────────────────────────────────────────────────
  readonly visibleColumns = computed(() => {
    const hidden = this.hiddenColumns();
    return this.columns().filter((c) => !c.hidden && !hidden.has(c.key));
  });

  /** Global search across every column's display text. */
  private readonly searched = computed(() => {
    const query = this.search().trim().toLowerCase();
    if (!query || !this.localSearch()) return this.rows();
    const columns = this.columns();
    return this.rows().filter((row) =>
      columns.some((column) => {
        if (this.display(row, column).toLowerCase().includes(query)) return true;
        const secondary = column.secondaryKey;
        return secondary
          ? String(row[secondary] ?? '')
              .toLowerCase()
              .includes(query)
          : false;
      }),
    );
  });

  /** Per-column value filters applied on top of the search. */
  private readonly filtered = computed(() => {
    const filters = this.columnFilters();
    if (filters.size === 0) return this.searched();
    const columns = this.columns();
    return this.searched().filter((row) =>
      [...filters].every(([key, allowed]) => {
        if (allowed.size === 0) return true;
        const column = columns.find((c) => c.key === key);
        return column ? allowed.has(this.display(row, column)) : true;
      }),
    );
  });

  readonly sorted = computed(() => {
    const sort = this.sort();
    if (!sort) return this.filtered();
    const direction = sort.direction === 'asc' ? 1 : -1;
    return [...this.filtered()].sort((a, b) => compareValues(a[sort.key], b[sort.key]) * direction);
  });

  /** True when the host drives paging and `rows` is a single server page. */
  readonly isServerPaged = computed(() => this.serverTotal() !== null);

  readonly total = computed(() => this.serverTotal() ?? this.sorted().length);
  readonly pageCount = computed(() => Math.max(1, Math.ceil(this.total() / this.pageSize())));

  /** Page clamped to the available range, so filtering never strands the view. */
  readonly currentPage = computed(() =>
    this.isServerPaged() ? this.serverPage() : Math.min(this.page(), this.pageCount()),
  );

  readonly pagedRows = computed(() => {
    // In server mode the rows handed in are already the page to show.
    if (this.isServerPaged()) return this.sorted();
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.sorted().slice(start, start + this.pageSize());
  });

  readonly rangeStart = computed(() =>
    this.total() === 0 ? 0 : (this.currentPage() - 1) * this.pageSize() + 1,
  );
  readonly rangeEnd = computed(() =>
    this.isServerPaged()
      ? Math.min(this.rangeStart() + this.pagedRows().length - 1, this.total())
      : Math.min(this.currentPage() * this.pageSize(), this.total()),
  );

  /** Windowed page numbers, max five, centred on the current page. */
  readonly pageNumbers = computed(() => {
    const count = this.pageCount();
    const current = this.currentPage();
    const window = Math.min(5, count);
    let start = Math.max(1, current - Math.floor(window / 2));
    start = Math.min(start, count - window + 1);
    return Array.from({ length: window }, (_, i) => start + i);
  });

  /** Toggle options for the settings menu, typed so no `$any` cast is needed. */
  readonly densityModes: readonly DataGridDensity[] = ['normal', 'compact'];
  readonly actionStyles: readonly DataGridActionStyle[] = ['dropdown', 'inline'];

  /**
   * Header cell padding for the active density. Compact trims the horizontal
   * gutter but keeps enough vertical room for the text to stay readable.
   */
  readonly headPadding = computed(() =>
    this.density() === 'compact' ? 'px-2.5 py-2' : 'px-3.5 py-3',
  );

  /** Body cell padding for the active density. */
  readonly cellPadding = computed(() =>
    this.density() === 'compact' ? 'px-2.5 py-1.5' : 'px-3.5 py-2.5',
  );

  /** Avatar size, scaled down so compact rows stay tight. */
  readonly avatarSize = computed(() =>
    this.density() === 'compact' ? 'w-7 h-7 text-[10px]' : 'w-8 h-8 text-[11px]',
  );

  readonly allOnPageSelected = computed(() => {
    const page = this.pagedRows();
    if (page.length === 0) return false;
    const selected = this.selectedKeys();
    return page.every((row) => selected.has(this.keyOf(row)));
  });

  // ── Icons ───────────────────────────────────────────────────────
  readonly SearchIcon = Search;
  readonly Maximize2Icon = Maximize2;
  readonly Minimize2Icon = Minimize2;
  readonly DownloadIcon = Download;
  readonly SettingsIcon = Settings;
  readonly FilterIcon = Filter;
  readonly MoreHorizontalIcon = MoreHorizontal;
  readonly CheckIcon = Check;
  readonly EyeIcon = Eye;
  readonly EyeOffIcon = EyeOff;
  readonly ChevronLeftIcon = ChevronLeft;
  readonly ChevronRightIcon = ChevronRight;
  readonly ArrowUpIcon = ArrowUp;
  readonly ArrowDownIcon = ArrowDown;
  readonly CopyIcon = Copy;

  // ── Cell rendering helpers ──────────────────────────────────────
  keyOf(row: T): string {
    return String(row[this.rowKey()] ?? '');
  }

  /** The formatted display string for a cell — the basis of search and filters. */
  display(row: T, column: DataGridColumn<T>): string {
    const raw = row[column.key];
    if (column.format) return column.format(raw, row);
    if (raw instanceof Date) return formatDate(raw);
    return raw == null ? '' : String(raw);
  }

  secondary(row: T, column: DataGridColumn<T>): string {
    return column.secondaryKey ? String(row[column.secondaryKey] ?? '') : '';
  }

  tone(row: T, column: DataGridColumn<T>): DataGridTone {
    return column.toneMap?.[this.display(row, column)] ?? 'slate';
  }

  badgeClass(row: T, column: DataGridColumn<T>): string {
    return BADGE_TONE[this.tone(row, column)];
  }

  pillClass(row: T, column: DataGridColumn<T>): string {
    return PILL_TONE[this.tone(row, column)];
  }

  dotClass(row: T, column: DataGridColumn<T>): string {
    return DOT_TONE[this.tone(row, column)];
  }

  cellIcon(row: T, column: DataGridColumn<T>) {
    return column.iconMap?.[this.display(row, column)] ?? column.icon;
  }

  avatarClass(row: T, column: DataGridColumn<T>): string {
    return avatarTint(this.display(row, column));
  }

  avatarInitials(row: T, column: DataGridColumn<T>): string {
    return initials(this.display(row, column));
  }

  dateValue(row: T, column: DataGridColumn<T>): Date | string {
    const raw = row[column.key];
    return raw instanceof Date ? raw : String(raw ?? '');
  }

  /** Copies a cell's display text, flashing a check-mark for two seconds. */
  async copyText(text: string, event: Event): Promise<void> {
    event.stopPropagation();
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Clipboard is unavailable without a secure context or permission.
      return;
    }
    this.copiedValue.set(text);
    clearTimeout(this.copyResetTimer);
    this.copyResetTimer = setTimeout(() => {
      if (this.copiedValue() === text) this.copiedValue.set(null);
    }, COPY_FEEDBACK_MS);
  }

  private copyResetTimer?: ReturnType<typeof setTimeout>;

  ngOnDestroy(): void {
    clearTimeout(this.copyResetTimer);
    // Destroying while portalled would strand the node on <body>.
    this.portalled?.remove();
    this.placeholder?.remove();
    this.portalled = null;
    this.placeholder = null;
    document.body.classList.remove('overflow-hidden');
  }

  // ── Column filter plumbing ──────────────────────────────────────
  /** Unique display values for a column, drawn from the full row set. */
  optionsFor(column: DataGridColumn<T>): readonly string[] {
    const seen = new Set<string>();
    for (const row of this.rows()) {
      const value = this.display(row, column);
      if (value) seen.add(value);
    }
    return [...seen].sort((a, b) => a.localeCompare(b));
  }

  selectionFor(key: string): ReadonlySet<string> {
    return this.columnFilters().get(key) ?? new Set<string>();
  }

  isFilterActive(key: string): boolean {
    return this.selectionFor(key).size > 0;
  }

  sortFor(key: string): DataGridSortDirection | null {
    const sort = this.sort();
    return sort?.key === key ? sort.direction : null;
  }

  applyColumnFilter(key: string, selected: ReadonlySet<string>): void {
    const next = new Map(this.columnFilters());
    if (selected.size === 0) {
      next.delete(key);
    } else {
      next.set(key, selected);
    }
    this.columnFilters.set(next);
    this.page.set(1);
  }

  applySort(key: string, direction: DataGridSortDirection): void {
    this.sort.set({ key, direction });
    this.openFilterKey.set(null);
  }

  toggleFilterMenu(key: string, event: Event): void {
    event.stopPropagation();
    this.openActionRow.set(null);
    this.showSettings.set(false);
    this.openFilterKey.update((current) => (current === key ? null : key));
  }

  // ── Selection ───────────────────────────────────────────────────
  toggleRow(row: T, event?: Event): void {
    event?.stopPropagation();
    const next = new Set(this.selectedKeys());
    const key = this.keyOf(row);
    if (next.has(key)) {
      next.delete(key);
    } else {
      next.add(key);
    }
    this.selectedKeys.set(next);
    this.emitSelection();
  }

  isRowSelected(row: T): boolean {
    return this.selectedKeys().has(this.keyOf(row));
  }

  togglePageSelection(): void {
    const next = new Set(this.selectedKeys());
    const page = this.pagedRows();
    if (this.allOnPageSelected()) {
      page.forEach((row) => next.delete(this.keyOf(row)));
    } else {
      page.forEach((row) => next.add(this.keyOf(row)));
    }
    this.selectedKeys.set(next);
    this.emitSelection();
  }

  private emitSelection(): void {
    const selected = this.selectedKeys();
    this.selectionChange.emit(this.rows().filter((row) => selected.has(this.keyOf(row))));
  }

  // ── Row actions ─────────────────────────────────────────────────
  toggleActionMenu(row: T, event: Event): void {
    event.stopPropagation();
    this.openFilterKey.set(null);
    this.showSettings.set(false);
    const key = this.keyOf(row);
    this.openActionRow.update((current) => (current === key ? null : key));
  }

  runAction(action: DataGridAction<T>, row: T, event: Event): void {
    event.stopPropagation();
    this.openActionRow.set(null);
    action.run(row);
    this.actionInvoked.emit({ actionId: action.id, row });
  }

  // ── Toolbar ─────────────────────────────────────────────────────
  onSearch(value: string): void {
    this.search.set(value);
    this.searchChange.emit(value);
    this.page.set(1);
  }

  toggleSettings(event: Event): void {
    event.stopPropagation();
    this.openFilterKey.set(null);
    this.openActionRow.set(null);
    this.showSettings.update((open) => !open);
  }

  toggleColumn(key: string, event: Event): void {
    event.stopPropagation();
    const next = new Set(this.hiddenColumns());
    if (next.has(key)) {
      next.delete(key);
    } else {
      next.add(key);
    }
    this.hiddenColumns.set(next);
  }

  isColumnHidden(key: string): boolean {
    return this.hiddenColumns().has(key);
  }

  /**
   * Fullscreen moves the grid's root to `document.body`.
   *
   * The app shell has fixed, higher-stacked siblings (the sidebar and footer
   * sit above the routed page), so a `position:fixed` panel rendered inside the
   * page still paints beneath them. Escaping to the body is the only reliable
   * fix — raising z-index inside the page cannot win against a sibling
   * stacking context.
   */
  toggleFullscreen(): void {
    const next = !this.isFullscreen();
    this.isFullscreen.set(next);
    if (next) {
      this.enterFullscreen();
    } else {
      this.exitFullscreen();
    }
  }

  private enterFullscreen(): void {
    const root = this.hostRef.nativeElement.firstElementChild as HTMLElement | null;
    if (!root || this.placeholder) return;
    // Leave a marker so the grid can be put back exactly where it was. The
    // node is cached because once portalled it is no longer a host child.
    this.portalled = root;
    this.placeholder = document.createComment('data-grid-fullscreen');
    root.parentNode?.insertBefore(this.placeholder, root);
    document.body.appendChild(root);
    document.body.classList.add('overflow-hidden');
  }

  private exitFullscreen(): void {
    const root = this.portalled;
    const marker = this.placeholder;
    document.body.classList.remove('overflow-hidden');
    if (!root || !marker) return;
    marker.parentNode?.insertBefore(root, marker);
    marker.remove();
    this.placeholder = null;
    this.portalled = null;
  }

  onExport(): void {
    this.exportRequested.emit(this.sorted());
  }

  // ── Pagination ──────────────────────────────────────────────────
  goToPage(page: number): void {
    const target = Math.min(Math.max(1, page), this.pageCount());
    if (this.isServerPaged()) {
      if (target !== this.currentPage()) this.pageChange.emit(target);
      return;
    }
    this.page.set(target);
  }

  closeOverlays(): void {
    this.openFilterKey.set(null);
    this.openActionRow.set(null);
    this.showSettings.set(false);
  }

  /** Escape closes any open popover first, then leaves fullscreen. */
  onEscape(): void {
    const hadOverlay =
      this.openFilterKey() !== null || this.openActionRow() !== null || this.showSettings();
    this.closeOverlays();
    if (!hadOverlay && this.isFullscreen()) this.toggleFullscreen();
  }
}

/** Natural comparison that keeps numbers and dates ordered correctly. */
function compareValues(a: unknown, b: unknown): number {
  if (a == null && b == null) return 0;
  if (a == null) return -1;
  if (b == null) return 1;
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return String(a).localeCompare(String(b), undefined, { numeric: true });
}

/** How long the copied check-mark stays visible. */
const COPY_FEEDBACK_MS = 2000;

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sept',
  'Oct',
  'Nov',
  'Dec',
];

/** DD-Mon-YYYY, matching the JOINED column in the design. */
function formatDate(date: Date): string {
  const day = String(date.getDate()).padStart(2, '0');
  return `${day}-${MONTHS[date.getMonth()]}-${date.getFullYear()}`;
}
