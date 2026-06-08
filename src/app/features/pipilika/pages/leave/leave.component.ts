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
  FormBuilder,
  Validators,
  ReactiveFormsModule,
  AbstractControl,
  ValidationErrors,
} from '@angular/forms';
import {
  LucideAngularModule,
  ListChecks,
  FilePlus2,
  Check,
  X,
  RefreshCw,
  Inbox,
  TriangleAlert,
  Send,
  CalendarRange,
} from 'lucide-angular';
import { PageHeaderService } from '../../../../core/services/page-header.service';
import { PipilikaApiService } from '../../services/pipilika-api.service';
import { StatusBadgeComponent } from '../../components/status-badge.component';
import { LeaveRequest, LeaveType, CreateLeaveRequest } from '../../models/pipilika.model';

type LeaveTab = 'log' | 'apply';

interface LeaveTypeOption {
  value: LeaveType;
  label: string;
}

/** Group-level validator: endDate must not precede startDate. */
function dateRangeValidator(group: AbstractControl): ValidationErrors | null {
  const start = group.get('startDate')?.value as string;
  const end = group.get('endDate')?.value as string;
  if (!start || !end) return null;
  return new Date(end) < new Date(start) ? { dateRange: true } : null;
}

@Component({
  selector: 'app-pipilika-leave',
  standalone: true,
  imports: [ReactiveFormsModule, LucideAngularModule, StatusBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex-1 min-h-0 overflow-y-auto bg-background p-3 sm:p-4 lg:p-6">
      <!-- ── Tabs ────────────────────────────────────────────────── -->
      <div class="mb-3 inline-flex rounded-lg border border-border bg-card p-0.5 shadow-sm" role="tablist">
        <button
          type="button"
          role="tab"
          [attr.aria-selected]="activeTab() === 'log'"
          (click)="activeTab.set('log')"
          [class]="tabClass('log')"
        >
          <lucide-icon [img]="ListChecksIcon" [size]="14"></lucide-icon>
          Leave Log
        </button>
        <button
          type="button"
          role="tab"
          [attr.aria-selected]="activeTab() === 'apply'"
          (click)="activeTab.set('apply')"
          [class]="tabClass('apply')"
        >
          <lucide-icon [img]="FilePlus2Icon" [size]="14"></lucide-icon>
          Apply for Leave
        </button>
      </div>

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

      <!-- ── Tab 1: Leave log ────────────────────────────────────── -->
      @if (activeTab() === 'log') {
        @if (loading()) {
          <div class="flex flex-col items-center justify-center rounded-lg border border-border bg-card py-16 text-muted-foreground">
            <lucide-icon [img]="RefreshCwIcon" [size]="24" class="animate-spin opacity-60"></lucide-icon>
            <span class="mt-2 text-xs tracking-tight">Loading leave requests…</span>
          </div>
        } @else if (leaves().length === 0) {
          <div class="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/5 py-16 text-muted-foreground">
            <lucide-icon [img]="InboxIcon" [size]="34" class="opacity-30"></lucide-icon>
            <p class="mt-3 text-sm font-medium tracking-tight text-foreground">No leave requests</p>
            <p class="text-xs tracking-tight">Submit a new application from the “Apply for Leave” tab.</p>
          </div>
        } @else {
          <div class="overflow-x-auto rounded-lg border border-border bg-card shadow-sm">
            <table class="w-full min-w-[760px] border-collapse text-left">
              <thead>
                <tr class="border-b border-border bg-muted/30 text-[10px] uppercase tracking-tight text-muted-foreground">
                  <th class="px-2.5 py-1.5 font-semibold">Employee</th>
                  <th class="px-2.5 py-1.5 font-semibold">Type</th>
                  <th class="px-2.5 py-1.5 font-semibold">From</th>
                  <th class="px-2.5 py-1.5 font-semibold">To</th>
                  <th class="px-2.5 py-1.5 text-right font-semibold">Days</th>
                  <th class="px-2.5 py-1.5 font-semibold">Reason</th>
                  <th class="px-2.5 py-1.5 font-semibold">Status</th>
                  <th class="px-2.5 py-1.5 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-border/50">
                @for (lv of leaves(); track lv.id) {
                  <tr class="text-xs tracking-tight transition-colors hover:bg-muted/20">
                    <td class="px-2.5 py-1 font-medium text-foreground">{{ lv.employeeName }}</td>
                    <td class="px-2.5 py-1 capitalize text-foreground/90">{{ lv.leaveType }}</td>
                    <td class="whitespace-nowrap px-2.5 py-1 text-foreground/90">{{ formatDate(lv.startDate) }}</td>
                    <td class="whitespace-nowrap px-2.5 py-1 text-foreground/90">{{ formatDate(lv.endDate) }}</td>
                    <td class="px-2.5 py-1 text-right font-mono text-foreground/90">{{ dayCount(lv) }}</td>
                    <td class="max-w-[200px] truncate px-2.5 py-1 text-muted-foreground" [attr.title]="lv.reason">{{ lv.reason }}</td>
                    <td class="px-2.5 py-1"><app-status-badge [status]="lv.status" /></td>
                    <td class="px-2.5 py-1">
                      @if (lv.status === 'pending') {
                        <div class="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            (click)="approve(lv)"
                            [disabled]="actingId() === lv.id"
                            title="Approve"
                            class="inline-flex h-6 w-6 items-center justify-center rounded-md border border-emerald-500/30 bg-emerald-500/10 text-emerald-500 transition-colors hover:bg-emerald-500/20 disabled:opacity-50"
                          >
                            <lucide-icon [img]="CheckIcon" [size]="13"></lucide-icon>
                          </button>
                          <button
                            type="button"
                            (click)="reject(lv)"
                            [disabled]="actingId() === lv.id"
                            title="Reject"
                            class="inline-flex h-6 w-6 items-center justify-center rounded-md border border-rose-500/30 bg-rose-500/10 text-rose-500 transition-colors hover:bg-rose-500/20 disabled:opacity-50"
                          >
                            <lucide-icon [img]="XIcon" [size]="13"></lucide-icon>
                          </button>
                        </div>
                      } @else {
                        <div class="text-right text-[10px] text-muted-foreground">
                          {{ lv.approvedBy ? ('by ' + lv.approvedBy) : '—' }}
                        </div>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      }

      <!-- ── Tab 2: Application form ──────────────────────────────── -->
      @if (activeTab() === 'apply') {
        <form
          [formGroup]="form"
          (ngSubmit)="submit()"
          class="max-w-2xl rounded-lg border border-border bg-card p-4 shadow-sm sm:p-5"
        >
          <div class="mb-4 flex items-center gap-2 border-b border-border pb-3">
            <lucide-icon [img]="CalendarRangeIcon" [size]="16" class="text-primary"></lucide-icon>
            <h2 class="text-sm font-semibold tracking-tight text-foreground">New Leave Application</h2>
          </div>

          <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <!-- Leave type -->
            <label class="flex flex-col gap-1">
              <span class="text-[11px] font-medium tracking-tight text-foreground">Leave Type <span class="text-rose-500">*</span></span>
              <select
                formControlName="leaveType"
                class="h-9 rounded-md border border-border bg-background px-2 text-xs text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-primary/30"
              >
                @for (opt of leaveTypeOptions; track opt.value) {
                  <option [value]="opt.value">{{ opt.label }}</option>
                }
              </select>
              @if (invalid('leaveType')) {
                <span class="text-[10px] text-rose-500">Please choose a leave type.</span>
              }
            </label>

            <!-- spacer -->
            <div class="hidden sm:block"></div>

            <!-- Start date -->
            <label class="flex flex-col gap-1">
              <span class="text-[11px] font-medium tracking-tight text-foreground">Start Date <span class="text-rose-500">*</span></span>
              <input
                type="date"
                formControlName="startDate"
                class="h-9 rounded-md border border-border bg-background px-2 text-xs text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-primary/30"
              />
              @if (invalid('startDate')) {
                <span class="text-[10px] text-rose-500">Start date is required.</span>
              }
            </label>

            <!-- End date -->
            <label class="flex flex-col gap-1">
              <span class="text-[11px] font-medium tracking-tight text-foreground">End Date <span class="text-rose-500">*</span></span>
              <input
                type="date"
                formControlName="endDate"
                class="h-9 rounded-md border border-border bg-background px-2 text-xs text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-primary/30"
              />
              @if (invalid('endDate')) {
                <span class="text-[10px] text-rose-500">End date is required.</span>
              }
            </label>

            <!-- Reason -->
            <label class="flex flex-col gap-1 sm:col-span-2">
              <span class="text-[11px] font-medium tracking-tight text-foreground">Reason <span class="text-rose-500">*</span></span>
              <textarea
                formControlName="reason"
                rows="3"
                placeholder="Briefly describe the reason for your leave…"
                class="resize-none rounded-md border border-border bg-background px-2.5 py-2 text-xs text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-primary/30"
              ></textarea>
              @if (invalid('reason')) {
                <span class="text-[10px] text-rose-500">Reason must be at least 5 characters.</span>
              }
            </label>
          </div>

          @if (form.errors?.['dateRange']) {
            <p class="mt-2 text-[11px] text-rose-500">End date cannot be earlier than the start date.</p>
          }

          <div class="mt-4 flex items-center justify-end gap-2 border-t border-border pt-3">
            <button
              type="button"
              (click)="resetForm()"
              class="inline-flex h-9 items-center rounded-md border border-border bg-background px-3 text-xs font-medium text-foreground transition-colors hover:bg-muted"
            >
              Reset
            </button>
            <button
              type="submit"
              [disabled]="submitting()"
              class="inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
            >
              @if (submitting()) {
                <lucide-icon [img]="RefreshCwIcon" [size]="14" class="animate-spin"></lucide-icon>
              } @else {
                <lucide-icon [img]="SendIcon" [size]="14"></lucide-icon>
              }
              Submit Application
            </button>
          </div>
        </form>
      }
    </div>
  `,
})
export class PipilikaLeaveComponent implements OnInit, OnDestroy {
  private readonly api = inject(PipilikaApiService);
  private readonly pageHeader = inject(PageHeaderService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  // Icons
  readonly ListChecksIcon = ListChecks;
  readonly FilePlus2Icon = FilePlus2;
  readonly CheckIcon = Check;
  readonly XIcon = X;
  readonly RefreshCwIcon = RefreshCw;
  readonly InboxIcon = Inbox;
  readonly TriangleAlertIcon = TriangleAlert;
  readonly SendIcon = Send;
  readonly CalendarRangeIcon = CalendarRange;

  private readonly employeeId = signal<number>(1001);

  readonly activeTab = signal<LeaveTab>('log');
  readonly leaves = signal<LeaveRequest[]>([]);
  readonly loading = signal<boolean>(false);
  readonly submitting = signal<boolean>(false);
  readonly actingId = signal<number | null>(null);
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);

  readonly leaveTypeOptions: LeaveTypeOption[] = [
    { value: 'casual', label: 'Casual Leave' },
    { value: 'sick', label: 'Sick Leave' },
    { value: 'annual', label: 'Annual Leave' },
    { value: 'unpaid', label: 'Unpaid Leave' },
  ];

  readonly form = this.fb.nonNullable.group(
    {
      leaveType: this.fb.nonNullable.control<LeaveType>('casual', Validators.required),
      startDate: ['', Validators.required],
      endDate: ['', Validators.required],
      reason: ['', [Validators.required, Validators.minLength(5)]],
    },
    { validators: dateRangeValidator }
  );

  ngOnInit(): void {
    this.pageHeader.setHeader({
      title: 'Leave Management',
      description: 'Review leave requests and submit new applications.',
      breadcrumbs: ['Pipilika', 'Leave'],
      buttons: [
        { label: 'Refresh', icon: RefreshCw, variant: 'secondary', action: () => this.loadLeaves() },
      ],
    });
    this.loadLeaves();
  }

  ngOnDestroy(): void {
    this.pageHeader.clearHeader();
  }

  tabClass(tab: LeaveTab): string {
    const base =
      'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium tracking-tight transition-colors';
    return this.activeTab() === tab
      ? `${base} bg-primary text-primary-foreground shadow-sm`
      : `${base} text-muted-foreground hover:text-foreground`;
  }

  invalid(control: string): boolean {
    const c = this.form.get(control);
    return !!c && c.invalid && (c.dirty || c.touched);
  }

  loadLeaves(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.api
      .getLeaveList()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: rows => {
          this.leaves.set(rows ?? []);
          this.loading.set(false);
        },
        error: () => {
          this.leaves.set([]);
          this.loading.set(false);
          this.errorMessage.set('Unable to load leave requests. Please try again.');
        },
      });
  }

  submit(): void {
    this.successMessage.set(null);
    this.errorMessage.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting.set(true);

    const value = this.form.getRawValue();
    const payload: CreateLeaveRequest = {
      employeeId: this.employeeId(),
      leaveType: value.leaveType,
      startDate: value.startDate,
      endDate: value.endDate,
      reason: value.reason,
    };

    this.api
      .createLeave(payload)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.submitting.set(false);
          this.successMessage.set('Leave application submitted successfully.');
          this.resetForm();
          this.activeTab.set('log');
          this.loadLeaves();
        },
        error: () => {
          this.submitting.set(false);
          this.errorMessage.set('Failed to submit leave application. Please try again.');
        },
      });
  }

  approve(lv: LeaveRequest): void {
    this.actingId.set(lv.id);
    this.api
      .approveLeave(lv.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: updated => {
          this.patchLeave(updated, lv.id, 'approved');
          this.actingId.set(null);
        },
        error: () => {
          this.actingId.set(null);
          this.errorMessage.set('Unable to approve this request.');
        },
      });
  }

  reject(lv: LeaveRequest): void {
    this.actingId.set(lv.id);
    this.api
      .rejectLeave(lv.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: updated => {
          this.patchLeave(updated, lv.id, 'rejected');
          this.actingId.set(null);
        },
        error: () => {
          this.actingId.set(null);
          this.errorMessage.set('Unable to reject this request.');
        },
      });
  }

  resetForm(): void {
    this.form.reset({ leaveType: 'casual', startDate: '', endDate: '', reason: '' });
  }

  formatDate(value: string): string {
    const d = new Date(value);
    return isNaN(d.getTime())
      ? value
      : d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  dayCount(lv: LeaveRequest): number {
    const start = new Date(lv.startDate);
    const end = new Date(lv.endDate);
    if (isNaN(start.getTime()) || isNaN(end.getTime())) return 0;
    const diff = Math.round((end.getTime() - start.getTime()) / 86_400_000);
    return Math.max(1, diff + 1);
  }

  private patchLeave(updated: LeaveRequest | null, id: number, fallbackStatus: LeaveRequest['status']): void {
    this.leaves.update(rows =>
      rows.map(r => (r.id === id ? (updated ?? { ...r, status: fallbackStatus }) : r))
    );
  }
}
