import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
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
} from 'lucide-angular';
import { ColumnFilterComponent } from './column-filter.component';
import { BADGE_TONE, DOT_TONE, PILL_TONE, avatarTint, initials } from './data-grid.tokens';
import type {
  DataGridAction,
  DataGridActionEvent,
  DataGridActionStyle,
  DataGridColumn,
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
    '(document:keydown.escape)': 'closeOverlays()',
    class: 'block',
  },
})
export class DataGridComponent<T extends DataGridRow = DataGridRow> {
  // ── Inputs ──────────────────────────────────────────────────────
  readonly rows = input.required<readonly T[]>();
  readonly columns = input.required<readonly DataGridColumn<T>[]>();
  readonly actions = input<readonly DataGridAction<T>[]>([]);
  /** Row property used as the stable track key. */
  readonly rowKey = input<string>('id');
  readonly pageSize = input<number>(12);
  readonly searchPlaceholder = input<string>('Search records...');
  readonly selectable = input<boolean>(true);

  // ── Outputs ─────────────────────────────────────────────────────
  readonly actionInvoked = output<DataGridActionEvent<T>>();
  readonly selectionChange = output<readonly T[]>();
  readonly exportRequested = output<readonly T[]>();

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
    if (!query) return this.rows();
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

  readonly total = computed(() => this.sorted().length);
  readonly pageCount = computed(() => Math.max(1, Math.ceil(this.total() / this.pageSize())));

  /** Page clamped to the available range, so filtering never strands the view. */
  readonly currentPage = computed(() => Math.min(this.page(), this.pageCount()));

  readonly pagedRows = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.sorted().slice(start, start + this.pageSize());
  });

  readonly rangeStart = computed(() =>
    this.total() === 0 ? 0 : (this.currentPage() - 1) * this.pageSize() + 1,
  );
  readonly rangeEnd = computed(() => Math.min(this.currentPage() * this.pageSize(), this.total()));

  /** Windowed page numbers, max five, centred on the current page. */
  readonly pageNumbers = computed(() => {
    const count = this.pageCount();
    const current = this.currentPage();
    const window = Math.min(5, count);
    let start = Math.max(1, current - Math.floor(window / 2));
    start = Math.min(start, count - window + 1);
    return Array.from({ length: window }, (_, i) => start + i);
  });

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

  toggleFullscreen(): void {
    this.isFullscreen.update((on) => !on);
  }

  onExport(): void {
    this.exportRequested.emit(this.sorted());
  }

  // ── Pagination ──────────────────────────────────────────────────
  goToPage(page: number): void {
    this.page.set(Math.min(Math.max(1, page), this.pageCount()));
  }

  closeOverlays(): void {
    this.openFilterKey.set(null);
    this.openActionRow.set(null);
    this.showSettings.set(false);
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
