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
  Clock,
  LogIn,
  LogOut,
  MapPin,
  RefreshCw,
  Users,
  CircleCheck,
  UserX,
  Plane,
  TriangleAlert,
} from 'lucide-angular';
import { PageHeaderService } from '../../../../core/services/page-header.service';
import { PipilikaApiService } from '../../services/pipilika-api.service';
import { LucideIconType } from '../../../../core/models/module.model';
import { AttendanceRecord, AttendanceSummary } from '../../models/pipilika.model';

interface SummaryCard {
  key: string;
  label: string;
  value: number;
  icon: LucideIconType;
  tint: string;
  ring: string;
}

@Component({
  selector: 'app-pipilika-dashboard',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex-1 min-h-0 overflow-y-auto bg-background p-3 sm:p-4 lg:p-6">
      @if (errorMessage(); as err) {
        <div
          role="status"
          aria-live="polite"
          class="mb-3 flex items-center gap-2 rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-xs text-rose-500"
        >
          <lucide-icon [img]="TriangleAlertIcon" [size]="14"></lucide-icon>
          <span class="tracking-tight">{{ err }}</span>
          <button
            (click)="refreshAll()"
            class="ml-auto rounded-md border border-rose-500/30 px-2 py-0.5 text-[10px] font-medium hover:bg-rose-500/10"
          >
            Retry
          </button>
        </div>
      }

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <!-- ── LEFT: Today's Status Card ───────────────────────────── -->
        <section
          class="lg:col-span-5 xl:col-span-4 rounded-xl border border-border bg-card shadow-sm overflow-hidden"
          [attr.aria-busy]="processing()"
        >
          <div class="flex items-center justify-between px-4 py-3 border-b border-border bg-muted/5">
            <div class="flex items-center gap-2">
              <lucide-icon [img]="ClockIcon" [size]="15" class="text-primary"></lucide-icon>
              <span class="text-sm font-semibold text-foreground tracking-tight">Today's Status</span>
            </div>
            <span class="text-[10px] font-medium text-muted-foreground tracking-tight">{{ todayLabel() }}</span>
          </div>

          <div class="p-4">
            @if (loadingToday()) {
              <div class="flex flex-col items-center justify-center py-10 text-muted-foreground">
                <lucide-icon [img]="RefreshCwIcon" [size]="22" class="animate-spin opacity-60"></lucide-icon>
                <span class="mt-2 text-xs tracking-tight">Loading shift…</span>
              </div>
            } @else {
              @let rec = today();
              @if (isCheckedIn()) {
                <!-- Active shift → Clock Out -->
                <div class="flex flex-col items-center text-center">
                  <div class="relative flex h-28 w-28 items-center justify-center rounded-full border-4 border-rose-500/20 bg-rose-500/5">
                    <span class="absolute inset-0 animate-ping rounded-full border-2 border-rose-500/20"></span>
                    <div class="flex flex-col">
                      <span
                        class="font-mono text-2xl font-bold tracking-tight text-foreground tabular-nums"
                        role="status"
                        aria-live="polite"
                      >{{ elapsed() }}</span>
                      <span class="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">on shift</span>
                    </div>
                  </div>

                  <div class="mt-4 flex w-full flex-col gap-1 text-xs">
                    <div class="flex items-center justify-between">
                      <span class="text-muted-foreground">Checked in</span>
                      <span class="font-mono font-medium text-foreground">{{ checkInDisplay() }}</span>
                    </div>
                    @if (rec?.location) {
                      <div class="flex items-center justify-between">
                        <span class="text-muted-foreground">Location</span>
                        <span class="inline-flex items-center gap-1 font-medium text-foreground">
                          <lucide-icon [img]="MapPinIcon" [size]="11"></lucide-icon>{{ rec?.location }}
                        </span>
                      </div>
                    }
                  </div>

                  <button
                    type="button"
                    (click)="clockOut()"
                    [disabled]="processing()"
                    aria-label="Clock out"
                    class="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-rose-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-rose-600 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    @if (processing()) {
                      <lucide-icon [img]="RefreshCwIcon" [size]="16" class="animate-spin"></lucide-icon>
                    } @else {
                      <lucide-icon [img]="LogOutIcon" [size]="16"></lucide-icon>
                    }
                    Clock Out
                  </button>
                </div>
              } @else {
                <!-- Inactive → Clock In -->
                <div class="flex flex-col items-center text-center">
                  <div class="flex h-28 w-28 items-center justify-center rounded-full border-4 border-emerald-500/20 bg-emerald-500/5">
                    <lucide-icon [img]="ClockIcon" [size]="40" class="text-emerald-500/70"></lucide-icon>
                  </div>

                  @if (rec?.checkOutTime) {
                    <p class="mt-4 text-sm font-semibold text-foreground">Shift completed</p>
                    <p class="text-xs text-muted-foreground tracking-tight">
                      {{ checkInDisplay() }} — {{ checkOutDisplay() }}
                      @if (rec?.workHours != null) { · {{ rec?.workHours }}h }
                    </p>
                  } @else {
                    <p class="mt-4 text-sm font-semibold text-foreground">Not clocked in</p>
                    <p class="text-xs text-muted-foreground tracking-tight">Start your shift to begin tracking.</p>
                  }

                  <label class="mt-4 w-full text-left">
                    <span class="mb-1 block text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Location (optional)</span>
                    <input
                      type="text"
                      [value]="location()"
                      (input)="onLocationInput($event)"
                      placeholder="e.g. Head Office"
                      class="h-9 w-full rounded-md border border-border bg-background px-2.5 text-xs text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-primary/30"
                    />
                  </label>

                  <button
                    type="button"
                    (click)="clockIn()"
                    [disabled]="processing() || (rec?.checkOutTime != null)"
                    aria-label="Clock in"
                    class="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    @if (processing()) {
                      <lucide-icon [img]="RefreshCwIcon" [size]="16" class="animate-spin"></lucide-icon>
                    } @else {
                      <lucide-icon [img]="LogInIcon" [size]="16"></lucide-icon>
                    }
                    {{ rec?.checkOutTime ? 'Shift Done for Today' : 'Clock In' }}
                  </button>
                </div>
              }
            }
          </div>
        </section>

        <!-- ── RIGHT: Summary widget matrix ────────────────────────── -->
        <section class="lg:col-span-7 xl:col-span-8">
          <div class="flex items-center justify-between mb-2 px-0.5">
            <h2 class="text-sm font-semibold text-foreground tracking-tight">Today's Attendance Summary</h2>
            @if (summary(); as s) {
              <span class="text-[10px] font-medium text-muted-foreground">{{ s.totalEmployees }} employees</span>
            }
          </div>

          @if (loadingSummary()) {
            <div class="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-2.5">
              @for (n of skeletons; track n) {
                <div class="h-[92px] animate-pulse rounded-lg border border-border bg-muted/20"></div>
              }
            </div>
          } @else {
            <div class="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-2.5">
              @for (card of summaryCards(); track card.key) {
                <div class="rounded-lg border border-border bg-card px-3 py-3 shadow-sm transition-colors hover:border-primary/40">
                  <div class="mb-2 flex items-center justify-between">
                    <span class="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">{{ card.label }}</span>
                    <span class="flex h-6 w-6 items-center justify-center rounded-full border" [class]="card.ring">
                      <lucide-icon [img]="card.icon" [size]="13"></lucide-icon>
                    </span>
                  </div>
                  <div class="text-2xl font-bold leading-none tracking-tight" [class]="card.tint">{{ card.value }}</div>
                </div>
              }
            </div>

            @if (!summary()) {
              <div class="mt-3 rounded-lg border border-dashed border-border bg-muted/5 px-4 py-8 text-center">
                <p class="text-xs text-muted-foreground tracking-tight">No summary data available yet.</p>
              </div>
            }
          }
        </section>
      </div>
    </div>
  `,
})
export class PipilikaDashboardComponent implements OnInit, OnDestroy {
  private readonly api = inject(PipilikaApiService);
  private readonly pageHeader = inject(PageHeaderService);
  private readonly destroyRef = inject(DestroyRef);

  // Icons
  readonly ClockIcon = Clock;
  readonly LogInIcon = LogIn;
  readonly LogOutIcon = LogOut;
  readonly MapPinIcon = MapPin;
  readonly RefreshCwIcon = RefreshCw;
  readonly TriangleAlertIcon = TriangleAlert;

  // Demo employee context (would normally derive from AuthService session)
  private readonly employeeId = signal<number>(1001);

  // State
  readonly today = signal<AttendanceRecord | null>(null);
  readonly summary = signal<AttendanceSummary | null>(null);
  readonly loadingToday = signal<boolean>(false);
  readonly loadingSummary = signal<boolean>(false);
  readonly processing = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);
  readonly location = signal<string>('');
  private readonly now = signal<number>(Date.now());

  private tickHandle: ReturnType<typeof setInterval> | null = null;
  readonly skeletons = [1, 2, 3, 4, 5];

  // Derived
  readonly isCheckedIn = computed<boolean>(() => {
    const rec = this.today();
    return !!rec && !rec.isDeleted && rec.checkOutTime === null;
  });

  readonly todayLabel = computed(() =>
    new Date().toLocaleDateString('en-US', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })
  );

  readonly checkInDisplay = computed(() => this.formatTime(this.today()?.checkInTime ?? null));
  readonly checkOutDisplay = computed(() => this.formatTime(this.today()?.checkOutTime ?? null));

  readonly elapsed = computed<string>(() => {
    const rec = this.today();
    if (!rec || rec.checkOutTime) return '00:00:00';
    const start = this.checkInDate(rec);
    if (!start) return '00:00:00';
    const diffMs = Math.max(0, this.now() - start.getTime());
    const total = Math.floor(diffMs / 1000);
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    return [h, m, s].map(v => v.toString().padStart(2, '0')).join(':');
  });

  readonly summaryCards = computed<SummaryCard[]>(() => {
    const s = this.summary();
    return [
      { key: 'total', label: 'Total', value: s?.totalEmployees ?? 0, icon: Users, tint: 'text-foreground', ring: 'border-border bg-muted text-muted-foreground' },
      { key: 'present', label: 'Present', value: s?.present ?? 0, icon: CircleCheck, tint: 'text-emerald-500', ring: 'border-emerald-500/20 bg-emerald-500/10 text-emerald-500' },
      { key: 'late', label: 'Late', value: s?.late ?? 0, icon: TriangleAlert, tint: 'text-amber-500', ring: 'border-amber-500/20 bg-amber-500/10 text-amber-500' },
      { key: 'absent', label: 'Absent', value: s?.absent ?? 0, icon: UserX, tint: 'text-rose-500', ring: 'border-rose-500/20 bg-rose-500/10 text-rose-500' },
      { key: 'onLeave', label: 'On Leave', value: s?.onLeave ?? 0, icon: Plane, tint: 'text-blue-500', ring: 'border-blue-500/20 bg-blue-500/10 text-blue-500' },
    ];
  });

  ngOnInit(): void {
    this.pageHeader.setHeader({
      title: 'Attendance Dashboard',
      description: 'Clock in, track your shift, and monitor today’s workforce status.',
      breadcrumbs: ['Pipilika', 'Dashboard'],
      buttons: [
        { label: 'Refresh', icon: RefreshCw, variant: 'secondary', action: () => this.refreshAll() },
      ],
    });

    this.refreshAll();
    this.tickHandle = setInterval(() => this.now.set(Date.now()), 1000);
  }

  ngOnDestroy(): void {
    if (this.tickHandle) clearInterval(this.tickHandle);
    this.pageHeader.clearHeader();
  }

  refreshAll(): void {
    this.errorMessage.set(null);
    this.loadToday();
    this.loadSummary();
  }

  onLocationInput(event: Event): void {
    this.location.set((event.target as HTMLInputElement).value);
  }

  clockIn(): void {
    if (this.processing()) return;
    this.processing.set(true);
    this.errorMessage.set(null);
    const loc = this.location().trim();
    this.api
      .checkIn({ employeeId: this.employeeId(), location: loc || undefined })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: rec => {
          this.today.set(rec);
          this.now.set(Date.now());
          this.processing.set(false);
          this.loadSummary();
        },
        error: () => {
          this.errorMessage.set('Unable to clock in. Please check your connection and try again.');
          this.processing.set(false);
        },
      });
  }

  clockOut(): void {
    const rec = this.today();
    if (!rec || this.processing()) return;
    this.processing.set(true);
    this.errorMessage.set(null);
    this.api
      .checkOut(rec.id, { attendanceId: rec.id })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: updated => {
          this.today.set(updated);
          this.processing.set(false);
          this.loadSummary();
        },
        error: () => {
          this.errorMessage.set('Unable to clock out. Please try again.');
          this.processing.set(false);
        },
      });
  }

  private loadToday(): void {
    this.loadingToday.set(true);
    this.api
      .getTodayAttendance(this.employeeId())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: rec => {
          this.today.set(rec ?? null);
          this.loadingToday.set(false);
        },
        error: () => {
          this.today.set(null);
          this.loadingToday.set(false);
          this.errorMessage.set('Unable to load today’s attendance.');
        },
      });
  }

  private loadSummary(): void {
    this.loadingSummary.set(true);
    this.api
      .getSummary()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: s => {
          this.summary.set(s ?? null);
          this.loadingSummary.set(false);
        },
        error: () => {
          this.summary.set(null);
          this.loadingSummary.set(false);
        },
      });
  }

  private checkInDate(rec: AttendanceRecord): Date | null {
    if (!rec.checkInTime) return null;
    const raw = rec.checkInTime.includes('T') ? rec.checkInTime : `${rec.date}T${rec.checkInTime}`;
    const d = new Date(raw);
    return isNaN(d.getTime()) ? null : d;
  }

  private formatTime(value: string | null): string {
    if (!value) return '--:--';
    const raw = value.includes('T') ? value : `1970-01-01T${value}`;
    const d = new Date(raw);
    if (isNaN(d.getTime())) return value;
    return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
  }
}
