import {
  Component,
  ChangeDetectionStrategy,
  OnInit,
  OnDestroy,
  inject,
  signal,
  computed,
  DestroyRef,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  LucideAngularModule,
  Filter,
  Search,
  Download,
  RefreshCw,
  Inbox,
  TriangleAlert,
  CalendarDays,
} from 'lucide-angular';
import { PageHeaderService } from '../../../../core/services/page-header.service';
import { ResponsiveService } from '../../../../core/services/responsive.service';
import { PipilikaApiService } from '../../services/pipilika-api.service';
import { StatusBadgeComponent } from '../../components/status-badge.component';
import {
  AttendanceRecord,
  AttendanceStatus,
  AttendanceQueryParams,
} from '../../models/pipilika.model';

interface StatusFilterOption {
  value: AttendanceStatus | '';
  label: string;
}

@Component({
  selector: 'app-pipilika-history',
  standalone: true,
  imports: [LucideAngularModule, StatusBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex-1 min-h-0 overflow-y-auto bg-background p-3 sm:p-4 lg:p-6">
      <!-- ── Filter row ──────────────────────────────────────────── -->
      <div class="mb-3 rounded-lg border border-border bg-card shadow-sm">
        <div class="flex items-center gap-2 border-b border-border px-3 py-2">
          <lucide-icon [img]="FilterIcon" [size]="14" class="text-muted-foreground"></lucide-icon>
          <span class="text-xs font-semibold tracking-tight text-foreground">Filters</span>
          <span class="ml-auto text-[10px] font-medium text-muted-foreground">
            {{ filteredRecords().length }} of {{ records().length }} records
          </span>
        </div>

        <div class="grid grid-cols-1 gap-2.5 p-3 sm:grid-cols-2 lg:grid-cols-5">
          <label class="flex flex-col gap-1">
            <span class="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">From</span>
            <input
              type="date"
              [value]="fromDate()"
              (change)="fromDate.set($any($event.target).value)"
              class="h-8 rounded-md border border-border bg-background px-2 text-xs text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-primary/30"
            />
          </label>

          <label class="flex flex-col gap-1">
            <span class="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">To</span>
            <input
              type="date"
              [value]="toDate()"
              (change)="toDate.set($any($event.target).value)"
              class="h-8 rounded-md border border-border bg-background px-2 text-xs text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-primary/30"
            />
          </label>

          <label class="flex flex-col gap-1">
            <span class="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Status</span>
            <select
              [value]="status()"
              (change)="status.set($any($event.target).value)"
              class="h-8 rounded-md border border-border bg-background px-2 text-xs text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-primary/30"
            >
              @for (opt of statusOptions; track opt.value) {
                <option [value]="opt.value">{{ opt.label }}</option>
              }
            </select>
          </label>

          <label class="flex flex-col gap-1">
            <span class="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Search</span>
            <div class="relative">
              <lucide-icon
                [img]="SearchIcon"
                [size]="13"
                class="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground"
              ></lucide-icon>
              <input
                type="text"
                [value]="search()"
                (input)="search.set($any($event.target).value)"
                placeholder="Name or location…"
                class="h-8 w-full rounded-md border border-border bg-background pl-7 pr-2 text-xs text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-primary/30"
              />
            </div>
          </label>

          <div class="flex items-end gap-2">
            <button
              type="button"
              (click)="applyFilters()"
              [disabled]="loading()"
              class="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
            >
              @if (loading()) {
                <lucide-icon [img]="RefreshCwIcon" [size]="13" class="animate-spin"></lucide-icon>
              } @else {
                <lucide-icon [img]="FilterIcon" [size]="13"></lucide-icon>
              }
              Apply
            </button>
            <button
              type="button"
              (click)="exportCsv()"
              [disabled]="exporting() || filteredRecords().length === 0"
              title="Export to spreadsheet"
              class="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-border bg-background px-3 text-xs font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-50"
            >
              <lucide-icon [img]="exporting() ? RefreshCwIcon : DownloadIcon" [size]="13" [class.animate-spin]="exporting()"></lucide-icon>
              Export
            </button>
          </div>
        </div>
      </div>

      @if (errorMessage(); as err) {
        <div
          role="status"
          aria-live="polite"
          class="mb-3 flex items-center gap-2 rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-xs text-rose-500"
        >
          <lucide-icon [img]="TriangleAlertIcon" [size]="14"></lucide-icon>
          <span class="tracking-tight">{{ err }}</span>
        </div>
      }

      <!-- ── Loading ─────────────────────────────────────────────── -->
      @if (loading()) {
        <div class="flex flex-col items-center justify-center rounded-lg border border-border bg-card py-16 text-muted-foreground">
          <lucide-icon [img]="RefreshCwIcon" [size]="24" class="animate-spin opacity-60"></lucide-icon>
          <span class="mt-2 text-xs tracking-tight">Loading attendance history…</span>
        </div>
      } @else if (filteredRecords().length === 0) {
        <!-- ── Empty ─────────────────────────────────────────────── -->
        <div class="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/5 py-16 text-muted-foreground">
          <lucide-icon [img]="InboxIcon" [size]="34" class="opacity-30"></lucide-icon>
          <p class="mt-3 text-sm font-medium tracking-tight text-foreground">No records found</p>
          <p class="text-xs tracking-tight">Adjust your filters and try again.</p>
        </div>
      } @else if (isMobile()) {
        <!-- ── Mobile: stacked cards ─────────────────────────────── -->
        <div class="space-y-2">
          @for (rec of filteredRecords(); track rec.id) {
            <div class="rounded-lg border border-border bg-card px-3 py-2.5 shadow-sm">
              <div class="flex items-center justify-between">
                <div class="flex items-center gap-2">
                  <lucide-icon [img]="CalendarDaysIcon" [size]="13" class="text-muted-foreground"></lucide-icon>
                  <span class="text-xs font-semibold tracking-tight text-foreground">{{ formatDate(rec.date) }}</span>
                </div>
                <app-status-badge [status]="rec.status" />
              </div>
              <div class="mt-2 text-xs font-medium text-foreground">{{ rec.employeeName }}</div>
              <div class="mt-2 grid grid-cols-3 gap-2 text-[11px]">
                <div>
                  <div class="text-[9px] uppercase tracking-wider text-muted-foreground">In</div>
                  <div class="font-mono text-foreground">{{ formatTime(rec.checkInTime) }}</div>
                </div>
                <div>
                  <div class="text-[9px] uppercase tracking-wider text-muted-foreground">Out</div>
                  <div class="font-mono text-foreground">{{ formatTime(rec.checkOutTime) }}</div>
                </div>
                <div>
                  <div class="text-[9px] uppercase tracking-wider text-muted-foreground">Hours</div>
                  <div class="font-mono text-foreground">{{ rec.workHours ?? '--' }}</div>
                </div>
              </div>
              @if (rec.location || rec.notes) {
                <div class="mt-2 border-t border-border/50 pt-1.5 text-[10px] text-muted-foreground">
                  @if (rec.location) { <span class="mr-2">📍 {{ rec.location }}</span> }
                  @if (rec.notes) { <span>{{ rec.notes }}</span> }
                </div>
              }
            </div>
          }
        </div>
      } @else {
        <!-- ── Desktop: dense table ──────────────────────────────── -->
        <div class="overflow-x-auto rounded-lg border border-border bg-card shadow-sm">
          <table class="w-full min-w-[860px] border-collapse text-left">
            <thead>
              <tr class="border-b border-border bg-muted/30 text-[10px] uppercase tracking-tight text-muted-foreground">
                <th class="px-2.5 py-1.5 font-semibold">Date</th>
                <th class="px-2.5 py-1.5 font-semibold">Employee</th>
                <th class="px-2.5 py-1.5 font-semibold">Check In</th>
                <th class="px-2.5 py-1.5 font-semibold">Check Out</th>
                <th class="px-2.5 py-1.5 text-right font-semibold">Work Hrs</th>
                <th class="px-2.5 py-1.5 font-semibold">Status</th>
                <th class="px-2.5 py-1.5 font-semibold">Location</th>
                <th class="px-2.5 py-1.5 font-semibold">Notes</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-border/50">
              @for (rec of filteredRecords(); track rec.id) {
                <tr class="text-xs tracking-tight transition-colors hover:bg-muted/20">
                  <td class="whitespace-nowrap px-2.5 py-1 font-medium text-foreground">{{ formatDate(rec.date) }}</td>
                  <td class="px-2.5 py-1 text-foreground">{{ rec.employeeName }}</td>
                  <td class="whitespace-nowrap px-2.5 py-1 font-mono text-foreground/90">{{ formatTime(rec.checkInTime) }}</td>
                  <td class="whitespace-nowrap px-2.5 py-1 font-mono text-foreground/90">{{ formatTime(rec.checkOutTime) }}</td>
                  <td class="whitespace-nowrap px-2.5 py-1 text-right font-mono text-foreground/90">{{ rec.workHours ?? '--' }}</td>
                  <td class="px-2.5 py-1"><app-status-badge [status]="rec.status" /></td>
                  <td class="max-w-[140px] truncate px-2.5 py-1 text-muted-foreground" [attr.title]="rec.location">{{ rec.location || '—' }}</td>
                  <td class="max-w-[180px] truncate px-2.5 py-1 text-muted-foreground" [attr.title]="rec.notes">{{ rec.notes || '—' }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>
  `,
})
export class PipilikaHistoryComponent implements OnInit, OnDestroy {
  private readonly api = inject(PipilikaApiService);
  private readonly pageHeader = inject(PageHeaderService);
  private readonly responsive = inject(ResponsiveService);
  private readonly destroyRef = inject(DestroyRef);

  // Icons
  readonly FilterIcon = Filter;
  readonly SearchIcon = Search;
  readonly DownloadIcon = Download;
  readonly RefreshCwIcon = RefreshCw;
  readonly InboxIcon = Inbox;
  readonly TriangleAlertIcon = TriangleAlert;
  readonly CalendarDaysIcon = CalendarDays;

  readonly isMobile = this.responsive.isMobile;

  // Filter state
  readonly fromDate = signal<string>('');
  readonly toDate = signal<string>('');
  readonly status = signal<AttendanceStatus | ''>('');
  readonly search = signal<string>('');

  // Data state
  readonly records = signal<AttendanceRecord[]>([]);
  readonly loading = signal<boolean>(false);
  readonly exporting = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);

  readonly statusOptions: StatusFilterOption[] = [
    { value: '', label: 'All Statuses' },
    { value: 'present', label: 'Present' },
    { value: 'late', label: 'Late' },
    { value: 'absent', label: 'Absent' },
    { value: 'half-day', label: 'Half Day' },
    { value: 'on-leave', label: 'On Leave' },
  ];

  // Client-side search over the server-filtered set
  readonly filteredRecords = computed<AttendanceRecord[]>(() => {
    const term = this.search().trim().toLowerCase();
    const rows = this.records().filter(r => !r.isDeleted);
    if (!term) return rows;
    return rows.filter(
      r =>
        r.employeeName.toLowerCase().includes(term) ||
        (r.location ?? '').toLowerCase().includes(term)
    );
  });

  ngOnInit(): void {
    this.pageHeader.setHeader({
      title: 'Attendance History',
      description: 'Browse, filter, and export historical attendance transactions.',
      breadcrumbs: ['Pipilika', 'History'],
      buttons: [
        { label: 'Refresh', icon: RefreshCw, variant: 'secondary', action: () => this.applyFilters() },
      ],
    });
    this.applyFilters();
  }

  ngOnDestroy(): void {
    this.pageHeader.clearHeader();
  }

  applyFilters(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    const params: AttendanceQueryParams = {};
    if (this.fromDate()) params.fromDate = this.fromDate();
    if (this.toDate()) params.toDate = this.toDate();
    if (this.status()) params.status = this.status();

    this.api
      .getAttendanceList(params)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: rows => {
          this.records.set(rows ?? []);
          this.loading.set(false);
        },
        error: () => {
          this.records.set([]);
          this.loading.set(false);
          this.errorMessage.set('Unable to load attendance history. Please try again.');
        },
      });
  }

  exportCsv(): void {
    if (this.exporting()) return;
    this.exporting.set(true);

    const params: AttendanceQueryParams = {};
    if (this.fromDate()) params.fromDate = this.fromDate();
    if (this.toDate()) params.toDate = this.toDate();
    if (this.status()) params.status = this.status();

    this.api
      .exportAttendance(params)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: blob => {
          this.triggerDownload(blob, `attendance-${new Date().toISOString().slice(0, 10)}.csv`);
          this.exporting.set(false);
        },
        error: () => {
          // Fallback: export the currently loaded rows client-side
          this.triggerDownload(this.buildCsvBlob(), `attendance-${new Date().toISOString().slice(0, 10)}.csv`);
          this.exporting.set(false);
        },
      });
  }

  // ── Formatting helpers ─────────────────────────────────────────
  formatDate(value: string): string {
    const d = new Date(value);
    return isNaN(d.getTime())
      ? value
      : d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  formatTime(value: string | null): string {
    if (!value) return '—';
    const raw = value.includes('T') ? value : `1970-01-01T${value}`;
    const d = new Date(raw);
    return isNaN(d.getTime())
      ? value
      : d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
  }

  // ── CSV fallback ───────────────────────────────────────────────
  private buildCsvBlob(): Blob {
    const header = ['Date', 'Employee', 'Check In', 'Check Out', 'Work Hours', 'Status', 'Location', 'Notes'];
    const escape = (v: string): string => `"${v.replace(/"/g, '""')}"`;
    const lines = this.filteredRecords().map(r =>
      [
        r.date,
        r.employeeName,
        r.checkInTime ?? '',
        r.checkOutTime ?? '',
        r.workHours?.toString() ?? '',
        r.status,
        r.location ?? '',
        r.notes ?? '',
      ]
        .map(c => escape(String(c)))
        .join(',')
    );
    return new Blob([[header.join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
  }

  private triggerDownload(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }
}
