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
import { FormBuilder, Validators, ReactiveFormsModule } from '@angular/forms';
import {
  LucideAngularModule,
  ClipboardPen,
  Save,
  Download,
  RefreshCw,
  Trash2,
  TriangleAlert,
  Check,
  FileSpreadsheet,
} from 'lucide-angular';
import { PageHeaderService } from '../../../../core/services/page-header.service';
import { PipilikaApiService } from '../../services/pipilika-api.service';
import {
  AttendanceRecord,
  AttendanceStatus,
  AttendanceUpdateRequest,
  AttendanceQueryParams,
} from '../../models/pipilika.model';

interface StatusOption {
  value: AttendanceStatus;
  label: string;
}

@Component({
  selector: 'app-pipilika-admin',
  standalone: true,
  imports: [ReactiveFormsModule, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex-1 min-h-0 overflow-y-auto bg-background p-3 sm:p-4 lg:p-6">
      @if (errorMessage(); as err) {
        <div role="status" aria-live="polite" class="mb-3 flex items-center gap-2 rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-xs text-rose-500">
          <lucide-icon [img]="TriangleAlertIcon" [size]="14"></lucide-icon>
          <span class="tracking-tight">{{ err }}</span>
        </div>
      }
      @if (successMessage(); as ok) {
        <div role="status" aria-live="polite" class="mb-3 flex items-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-500">
          <lucide-icon [img]="CheckIcon" [size]="14"></lucide-icon>
          <span class="tracking-tight">{{ ok }}</span>
        </div>
      }

      <div class="grid grid-cols-1 gap-3 lg:grid-cols-12">
        <!-- ── Manual Punch Correction ─────────────────────────────── -->
        <section class="lg:col-span-7 rounded-lg border border-border bg-card shadow-sm">
          <div class="flex items-center gap-2 border-b border-border px-4 py-3">
            <lucide-icon [img]="ClipboardPenIcon" [size]="15" class="text-primary"></lucide-icon>
            <span class="text-sm font-semibold tracking-tight text-foreground">Manual Punch Correction</span>
            <button
              type="button"
              (click)="loadRecords()"
              [disabled]="loading()"
              class="ml-auto inline-flex h-7 items-center gap-1.5 rounded-md border border-border bg-background px-2.5 text-[11px] font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-50"
            >
              <lucide-icon [img]="RefreshCwIcon" [size]="12" [class.animate-spin]="loading()"></lucide-icon>
              Reload
            </button>
          </div>

          <div class="p-4">
            <label class="mb-3 flex flex-col gap-1">
              <span class="text-[11px] font-medium tracking-tight text-foreground">Select Record</span>
              <select
                [value]="selectedId() ?? ''"
                (change)="onSelect($any($event.target).value)"
                class="h-9 rounded-md border border-border bg-background px-2 text-xs text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-primary/30"
              >
                <option value="" disabled>— choose an attendance row —</option>
                @for (rec of records(); track rec.id) {
                  <option [value]="rec.id">
                    {{ formatDate(rec.date) }} · {{ rec.employeeName }} ({{ rec.status }})
                  </option>
                }
              </select>
              @if (records().length === 0 && !loading()) {
                <span class="text-[10px] text-muted-foreground">No records loaded. Click “Reload” to fetch.</span>
              }
            </label>

            <form [formGroup]="form" (ngSubmit)="save()" class="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label class="flex flex-col gap-1">
                <span class="text-[11px] font-medium tracking-tight text-foreground">Check In</span>
                <input type="time" formControlName="checkInTime"
                  class="h-9 rounded-md border border-border bg-background px-2 text-xs text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-primary/30" />
              </label>

              <label class="flex flex-col gap-1">
                <span class="text-[11px] font-medium tracking-tight text-foreground">Check Out</span>
                <input type="time" formControlName="checkOutTime"
                  class="h-9 rounded-md border border-border bg-background px-2 text-xs text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-primary/30" />
              </label>

              <label class="flex flex-col gap-1">
                <span class="text-[11px] font-medium tracking-tight text-foreground">Status</span>
                <select formControlName="status"
                  class="h-9 rounded-md border border-border bg-background px-2 text-xs text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-primary/30">
                  @for (opt of statusOptions; track opt.value) {
                    <option [value]="opt.value">{{ opt.label }}</option>
                  }
                </select>
              </label>

              <label class="flex flex-col gap-1">
                <span class="text-[11px] font-medium tracking-tight text-foreground">Location</span>
                <input type="text" formControlName="location" placeholder="e.g. Head Office"
                  class="h-9 rounded-md border border-border bg-background px-2 text-xs text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-primary/30" />
              </label>

              <label class="flex flex-col gap-1 sm:col-span-2">
                <span class="text-[11px] font-medium tracking-tight text-foreground">Notes</span>
                <textarea formControlName="notes" rows="2" placeholder="Reason for manual correction…"
                  class="resize-none rounded-md border border-border bg-background px-2.5 py-2 text-xs text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-primary/30"></textarea>
              </label>

              <div class="flex items-center justify-between gap-2 sm:col-span-2">
                <button
                  type="button"
                  (click)="remove()"
                  [disabled]="selectedId() === null || deleting()"
                  class="inline-flex h-9 items-center gap-1.5 rounded-md border border-rose-500/30 bg-rose-500/10 px-3 text-xs font-medium text-rose-500 transition-colors hover:bg-rose-500/20 disabled:opacity-50"
                >
                  <lucide-icon [img]="deleting() ? RefreshCwIcon : Trash2Icon" [size]="14" [class.animate-spin]="deleting()"></lucide-icon>
                  Soft Delete
                </button>

                <button
                  type="submit"
                  [disabled]="selectedId() === null || saving()"
                  class="inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
                >
                  <lucide-icon [img]="saving() ? RefreshCwIcon : SaveIcon" [size]="14" [class.animate-spin]="saving()"></lucide-icon>
                  Save Correction
                </button>
              </div>
            </form>
          </div>
        </section>

        <!-- ── Bulk Export ─────────────────────────────────────────── -->
        <section class="lg:col-span-5 rounded-lg border border-border bg-card shadow-sm">
          <div class="flex items-center gap-2 border-b border-border px-4 py-3">
            <lucide-icon [img]="FileSpreadsheetIcon" [size]="15" class="text-primary"></lucide-icon>
            <span class="text-sm font-semibold tracking-tight text-foreground">Bulk Data Export</span>
          </div>

          <div class="p-4">
            <p class="mb-3 text-xs leading-relaxed text-muted-foreground tracking-tight">
              Stream a spreadsheet of attendance transactions for the selected range. If the
              server export is unavailable, the currently loaded rows are exported client-side.
            </p>

            <div class="grid grid-cols-2 gap-2.5">
              <label class="flex flex-col gap-1">
                <span class="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">From</span>
                <input type="date" [value]="exportFrom()" (change)="exportFrom.set($any($event.target).value)"
                  class="h-8 rounded-md border border-border bg-background px-2 text-xs text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-primary/30" />
              </label>
              <label class="flex flex-col gap-1">
                <span class="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">To</span>
                <input type="date" [value]="exportTo()" (change)="exportTo.set($any($event.target).value)"
                  class="h-8 rounded-md border border-border bg-background px-2 text-xs text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-primary/30" />
              </label>
            </div>

            <button
              type="button"
              (click)="exportData()"
              [disabled]="exporting()"
              class="mt-3 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-md bg-emerald-500 px-4 text-xs font-semibold text-white transition-colors hover:bg-emerald-600 disabled:opacity-60"
            >
              <lucide-icon [img]="exporting() ? RefreshCwIcon : DownloadIcon" [size]="14" [class.animate-spin]="exporting()"></lucide-icon>
              Export Spreadsheet
            </button>

            <div class="mt-3 rounded-md border border-border bg-muted/10 px-3 py-2 text-[11px] text-muted-foreground">
              <span class="font-medium text-foreground">{{ records().length }}</span> rows currently available for client-side fallback.
            </div>
          </div>
        </section>
      </div>
    </div>
  `,
})
export class PipilikaAdminComponent implements OnInit, OnDestroy {
  private readonly api = inject(PipilikaApiService);
  private readonly pageHeader = inject(PageHeaderService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  // Icons
  readonly ClipboardPenIcon = ClipboardPen;
  readonly SaveIcon = Save;
  readonly DownloadIcon = Download;
  readonly RefreshCwIcon = RefreshCw;
  readonly Trash2Icon = Trash2;
  readonly TriangleAlertIcon = TriangleAlert;
  readonly CheckIcon = Check;
  readonly FileSpreadsheetIcon = FileSpreadsheet;

  readonly records = signal<AttendanceRecord[]>([]);
  readonly selectedId = signal<number | null>(null);
  readonly loading = signal<boolean>(false);
  readonly saving = signal<boolean>(false);
  readonly deleting = signal<boolean>(false);
  readonly exporting = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);

  readonly exportFrom = signal<string>('');
  readonly exportTo = signal<string>('');

  readonly statusOptions: StatusOption[] = [
    { value: 'present', label: 'Present' },
    { value: 'late', label: 'Late' },
    { value: 'absent', label: 'Absent' },
    { value: 'half-day', label: 'Half Day' },
    { value: 'on-leave', label: 'On Leave' },
  ];

  readonly form = this.fb.nonNullable.group({
    checkInTime: [''],
    checkOutTime: [''],
    status: this.fb.nonNullable.control<AttendanceStatus>('present', Validators.required),
    location: [''],
    notes: [''],
  });

  readonly selectedRecord = computed<AttendanceRecord | null>(() => {
    const id = this.selectedId();
    return id === null ? null : this.records().find(r => r.id === id) ?? null;
  });

  ngOnInit(): void {
    this.pageHeader.setHeader({
      title: 'Attendance Administration',
      description: 'Correct forgotten punches and export attendance data in bulk.',
      breadcrumbs: ['Pipilika', 'Admin'],
      badge: { label: 'Admin', variant: 'warning' },
    });
    this.loadRecords();
  }

  ngOnDestroy(): void {
    this.pageHeader.clearHeader();
  }

  loadRecords(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.api
      .getAttendanceList({ limit: 200 })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: rows => {
          this.records.set((rows ?? []).filter(r => !r.isDeleted));
          this.loading.set(false);
        },
        error: () => {
          this.records.set([]);
          this.loading.set(false);
          this.errorMessage.set('Unable to load attendance records.');
        },
      });
  }

  onSelect(rawId: string): void {
    const id = Number(rawId);
    if (!rawId || isNaN(id)) {
      this.selectedId.set(null);
      return;
    }
    this.selectedId.set(id);
    const rec = this.records().find(r => r.id === id);
    if (rec) {
      this.form.reset({
        checkInTime: this.toTimeInput(rec.checkInTime),
        checkOutTime: this.toTimeInput(rec.checkOutTime),
        status: rec.status,
        location: rec.location ?? '',
        notes: rec.notes ?? '',
      });
    }
  }

  save(): void {
    const id = this.selectedId();
    if (id === null || this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    const v = this.form.getRawValue();
    const payload: AttendanceUpdateRequest = {
      checkInTime: v.checkInTime || undefined,
      checkOutTime: v.checkOutTime || null,
      status: v.status,
      location: v.location || null,
      notes: v.notes || null,
    };

    this.api
      .updateAttendance(id, payload)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: updated => {
          this.records.update(rows => rows.map(r => (r.id === id ? (updated ?? { ...r, ...payload }) : r)));
          this.saving.set(false);
          this.successMessage.set('Attendance record corrected successfully.');
        },
        error: () => {
          this.saving.set(false);
          this.errorMessage.set('Failed to save correction. Please try again.');
        },
      });
  }

  remove(): void {
    const id = this.selectedId();
    if (id === null) return;
    this.deleting.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    this.api
      .deleteAttendance(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.records.update(rows => rows.filter(r => r.id !== id));
          this.selectedId.set(null);
          this.form.reset({ checkInTime: '', checkOutTime: '', status: 'present', location: '', notes: '' });
          this.deleting.set(false);
          this.successMessage.set('Record soft-deleted.');
        },
        error: () => {
          this.deleting.set(false);
          this.errorMessage.set('Failed to delete record.');
        },
      });
  }

  exportData(): void {
    if (this.exporting()) return;
    this.exporting.set(true);
    this.errorMessage.set(null);

    const params: AttendanceQueryParams = {};
    if (this.exportFrom()) params.fromDate = this.exportFrom();
    if (this.exportTo()) params.toDate = this.exportTo();

    this.api
      .exportAttendance(params)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: blob => {
          this.triggerDownload(blob, this.exportFilename());
          this.exporting.set(false);
        },
        error: () => {
          this.triggerDownload(this.buildCsvBlob(), this.exportFilename());
          this.exporting.set(false);
        },
      });
  }

  // ── Helpers ────────────────────────────────────────────────────
  formatDate(value: string): string {
    const d = new Date(value);
    return isNaN(d.getTime())
      ? value
      : d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  private toTimeInput(value: string | null): string {
    if (!value) return '';
    const raw = value.includes('T') ? value : `1970-01-01T${value}`;
    const d = new Date(raw);
    if (isNaN(d.getTime())) return '';
    return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
  }

  private exportFilename(): string {
    return `attendance-export-${new Date().toISOString().slice(0, 10)}.csv`;
  }

  private buildCsvBlob(): Blob {
    const header = ['Date', 'Employee', 'Check In', 'Check Out', 'Work Hours', 'Status', 'Location', 'Notes'];
    const escape = (v: string): string => `"${v.replace(/"/g, '""')}"`;
    const lines = this.records().map(r =>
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
