import {
  Component,
  ChangeDetectionStrategy,
  inject,
  signal,
  computed,
  OnInit,
  OnDestroy,
  ElementRef,
  ViewChild,
  DestroyRef,
} from '@angular/core';
import { Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  LucideAngularModule, Calendar as CalendarIcon, Clock, ChevronRight, ChevronLeft, Filter,
  Download, Printer, Users, Check, X, Timer, CircleAlert, MapPin, Activity,
  MessageSquare, Phone, UserCog, Laptop, Zap, MoreVertical, LayoutTemplate, Table,
  Maximize2, Minimize2, FileText, FileSpreadsheet, RefreshCw, TriangleAlert, Inbox,
} from 'lucide-angular';
import { PageHeaderService } from '../../../../core/services/page-header.service';
import { LucideIconType } from '../../../../core/models/module.model';
import { PipilikaAttendanceService } from './attendance.service';
import { StatusConfig, MemberStatusConfig } from './attendance.config';
import { AttendanceDay, DayStatus } from './attendance.model';
import { PlStatCardComponent } from './stat-card.component';
import { PlQuickActionBtnComponent } from './quick-action-btn.component';
import { PlListViewComponent } from './list-view.component';
import { PlCalendarGridViewComponent } from './calendar-grid-view.component';

type ViewMode = 'template' | 'list' | 'calendar';

@Component({
  selector: 'app-pipilika-attendance',
  standalone: true,
  imports: [
    LucideAngularModule,
    PlStatCardComponent,
    PlQuickActionBtnComponent,
    PlListViewComponent,
    PlCalendarGridViewComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex-1 min-h-0 overflow-y-auto bg-background p-3 sm:p-4 lg:p-6">
      <div class="space-y-3">
        @if (error(); as err) {
          <div role="status" aria-live="polite" class="flex items-center gap-2 rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-xs text-rose-500">
            <lucide-icon [img]="TriangleAlertIcon" [size]="14"></lucide-icon>
            <span class="tracking-tight">{{ err }}</span>
            <button (click)="refresh()" class="ml-auto rounded-md border border-rose-500/30 px-2 py-0.5 text-[10px] font-medium hover:bg-rose-500/10">Retry</button>
          </div>
        }
        @if (notice(); as msg) {
          <div role="status" aria-live="polite" class="flex items-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-500">
            <lucide-icon [img]="CheckIcon" [size]="14"></lucide-icon>
            <span class="tracking-tight">{{ msg }}</span>
          </div>
        }

        <!-- 1. Top Stat Cards -->
        <div class="flex md:grid md:grid-cols-4 gap-3 md:gap-2.5 overflow-x-auto md:overflow-visible pb-1 md:pb-0 scrollbar-hide snap-x snap-mandatory">
          <app-pl-stat-card label="ATTENDANCE SCORE" [value]="attendanceScore() + '%'" change="+3%" trend="up" icon="Target" class="min-w-[calc(50%-6px)] md:min-w-0 snap-start" />
          <app-pl-stat-card label="AVERAGE HOURS" [value]="avgHours()" change="+51m" trend="up" icon="Timer" class="min-w-[calc(50%-6px)] md:min-w-0 snap-start" />
          <app-pl-stat-card label="LATE ARRIVALS" [value]="(counts()['Late'] || 0).toString()" change="-1" trend="down" icon="CircleAlert" class="min-w-[calc(50%-6px)] md:min-w-0 snap-start" />
          <app-pl-stat-card label="PAYABLE DAYS" [value]="payableDays().toString()" change="+2" trend="up" icon="CalendarCheck" class="min-w-[calc(50%-6px)] md:min-w-0 snap-start" />
        </div>

        <!-- 2. Main Content -->
        <div class="flex flex-col xl:flex-row gap-3 items-start">
          <!-- Left: My Attendance -->
          <div class="flex flex-col border border-border bg-card overflow-hidden shadow-sm transition-all duration-200 w-full xl:w-[60%] min-w-0 rounded-lg relative"
               [style.height]="!isFullScreen() && rightSidebarHeight() ? rightSidebarHeight() + 'px' : 'auto'">
            <!-- Header -->
            <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between px-3 sm:px-4 lg:px-6 py-3 border-b border-border shrink-0 bg-background z-10 gap-3 sm:gap-0">
              <div class="flex items-center justify-between sm:justify-start gap-2 w-full sm:w-auto">
                <h2 class="text-sm font-semibold text-foreground tracking-tight">MY ATTENDANCE</h2>
                <div class="px-2 py-0.5 rounded-full bg-muted text-[10px] font-medium text-muted-foreground border border-border/50">{{ monthLabel() }}</div>
              </div>
              <div class="flex items-center justify-between w-full sm:w-auto gap-2">
                <!-- Month Nav -->
                <div class="flex items-center bg-muted/30 rounded-md border border-border/50 p-0.5">
                  <button (click)="prevMonth()" class="w-6 h-6 flex items-center justify-center rounded hover:bg-background hover:shadow-sm text-muted-foreground transition-all"><lucide-icon [img]="ChevronLeftIcon" [size]="14"></lucide-icon></button>
                  <span class="text-[11px] font-medium px-2 min-w-[70px] text-center text-foreground">{{ monthLabel() }}</span>
                  <button (click)="nextMonth()" class="w-6 h-6 flex items-center justify-center rounded hover:bg-background hover:shadow-sm text-muted-foreground transition-all"><lucide-icon [img]="ChevronRightIcon" [size]="14"></lucide-icon></button>
                </div>
                <div class="h-4 w-px bg-border/60 mx-1"></div>
                <!-- View toggle -->
                <div class="flex items-center bg-muted/30 rounded-md border border-border/50 p-0.5">
                  <button (click)="viewMode.set('template')" [class]="toggleClass('template')"><lucide-icon [img]="LayoutTemplateIcon" [size]="14"></lucide-icon></button>
                  <button (click)="viewMode.set('list')" [class]="toggleClass('list')"><lucide-icon [img]="TableIcon" [size]="14"></lucide-icon></button>
                  <button (click)="viewMode.set('calendar')" [class]="toggleClass('calendar')"><lucide-icon [img]="CalendarIcon" [size]="14"></lucide-icon></button>
                </div>
                <!-- Actions -->
                <div class="flex items-center gap-1">
                  <button (click)="isFullScreen.set(!isFullScreen())" class="w-7 h-7 flex items-center justify-center rounded-md border border-border/50 transition-colors bg-background text-muted-foreground hover:text-foreground hover:bg-muted/30"><lucide-icon [img]="isFullScreen() ? Minimize2Icon : Maximize2Icon" [size]="14"></lucide-icon></button>
                  <div class="relative">
                    <button (click)="toggleFilter()" [class]="'w-7 h-7 flex items-center justify-center rounded-md border border-border/50 transition-colors ' + (isFilterOpen() || activeFilters().length > 0 ? 'bg-muted text-foreground' : 'bg-background text-muted-foreground hover:text-foreground hover:bg-muted/30')"><lucide-icon [img]="FilterIcon" [size]="14"></lucide-icon></button>
                    @if (isFilterOpen()) {
                      <div class="absolute right-0 top-full mt-2 z-30 w-48 bg-background border border-border rounded-lg shadow-xl py-2">
                        <div class="flex items-center justify-between px-3 pb-2 border-b border-border/50 mb-1">
                          <span class="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Filter Status</span>
                          @if (activeFilters().length > 0) { <button (click)="clearFilters()" class="text-[10px] text-primary hover:text-primary/80 font-medium">Clear</button> }
                        </div>
                        <div class="max-h-[240px] overflow-y-auto custom-scrollbar p-1">
                          @for (status of filterOptions; track status) {
                            @let cfg = statusConfig[status];
                            @let isChecked = activeFilters().includes(status);
                            <button (click)="toggleFilterOption(status)" class="flex items-center gap-2.5 w-full px-2 py-1.5 text-xs rounded-md transition-colors hover:bg-muted/50">
                              <div class="w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0 transition-colors" [class.bg-primary]="isChecked" [class.border-primary]="isChecked" [class.border-muted-foreground/30]="!isChecked" [class.bg-background]="!isChecked">
                                @if (isChecked) { <lucide-icon [img]="CheckIcon" [size]="10" class="text-primary-foreground"></lucide-icon> }
                              </div>
                              <div class="w-1.5 h-1.5 rounded-full" [class]="cfg.dot"></div>
                              <span class="font-medium">{{ cfg.label }}</span>
                            </button>
                          }
                        </div>
                      </div>
                    }
                  </div>
                  <div class="flex items-center bg-background rounded-md border border-border/50 relative">
                    <button (click)="exportData()" [disabled]="exporting()" class="w-7 h-7 flex items-center justify-center border-r border-border/50 transition-colors text-muted-foreground hover:text-foreground hover:bg-muted/30 disabled:opacity-50"><lucide-icon [img]="DownloadIcon" [size]="14" [class.animate-spin]="exporting()"></lucide-icon></button>
                    <button (click)="printReport()" class="w-7 h-7 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors hover:bg-muted/30"><lucide-icon [img]="PrinterIcon" [size]="14"></lucide-icon></button>
                  </div>
                </div>
              </div>
            </div>

            <!-- Active Filters -->
            @if (activeFilters().length > 0) {
              <div class="flex items-center flex-wrap gap-2 px-3 sm:px-4 lg:px-6 py-2 bg-muted/10 border-b border-border/50">
                <span class="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">Active Filters:</span>
                @for (f of activeFilters(); track f) {
                  @let cfg = statusConfig[f];
                  <span class="inline-flex items-center gap-1.5 pl-2 pr-1 py-0.5 rounded-full text-[10px] font-medium border" [class]="cfg.bg + ' ' + cfg.text + ' ' + cfg.border">
                    {{ cfg.label }}
                    <button (click)="removeFilter(f)" class="hover:bg-black/5 dark:hover:bg-white/10 rounded-full p-0.5"><lucide-icon [img]="XIcon" [size]="10"></lucide-icon></button>
                  </span>
                }
              </div>
            }

            <!-- Content -->
            <div class="flex flex-col bg-background relative flex-1 min-h-0">
              @if (loading()) {
                <div class="flex flex-col items-center justify-center py-16 text-muted-foreground">
                  <lucide-icon [img]="RefreshCwIcon" [size]="24" class="animate-spin opacity-60"></lucide-icon>
                  <span class="mt-2 text-xs tracking-tight">Loading attendance…</span>
                </div>
              } @else if (attendanceData().length === 0) {
                <div class="flex flex-col items-center justify-center py-16 text-muted-foreground">
                  <lucide-icon [img]="InboxIcon" [size]="32" class="opacity-30"></lucide-icon>
                  <p class="mt-3 text-sm font-medium tracking-tight text-foreground">No attendance for this month</p>
                  <p class="text-xs tracking-tight">Clock in to start building your record.</p>
                </div>
              } @else if (viewMode() === 'template') {
                <div class="flex-1 min-h-0 overflow-auto custom-scrollbar p-2">
                  <div class="space-y-2">
                    @for (day of filteredAttendance(); track day.date) {
                      @let cfg = statusConfig[day.status];
                      @let isWeekendOrHoliday = day.status === 'Weekend' || day.status === 'Holiday';
                      <div class="flex flex-col xl:flex-row border border-border/40 rounded-lg overflow-hidden bg-background shadow-sm hover:shadow-md transition-shadow" [class.ring-1]="day.isActive" [class.ring-primary]="day.isActive">
                        <div class="w-full xl:w-[150px] bg-muted/5 border-b xl:border-b-0 xl:border-r border-border/40 p-2 flex flex-row xl:flex-col items-center xl:items-start justify-between shrink-0 gap-2 relative">
                          <div class="flex items-center gap-2 pl-1 overflow-hidden">
                            <div class="flex items-center justify-center w-9 h-9 rounded-full shrink-0 border" [class]="cfg.bg + ' ' + cfg.text + ' ' + cfg.border">
                              <span class="text-sm font-bold">{{ day.date.getDate().toString().padStart(2, '0') }}</span>
                            </div>
                            <div class="flex flex-col justify-center min-w-0 flex-1">
                              <div class="font-bold text-foreground tracking-tight leading-none text-xs whitespace-nowrap truncate">{{ monthShort(day.date) }}, {{ day.date.getFullYear() }}</div>
                              <div class="text-[10px] text-muted-foreground font-medium uppercase tracking-tight truncate leading-none mt-0.5">{{ weekdayLong(day.date) }}</div>
                            </div>
                          </div>
                          <span class="inline-flex items-center justify-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium border xl:w-full xl:mt-2" [class]="cfg.bg + ' ' + cfg.text + ' ' + cfg.border">
                            {{ day.status === 'Weekend' ? 'Weekly Off' : (day.leaveType || cfg.label) }}
                          </span>
                          <div class="absolute left-0 top-0 bottom-0 w-0.5 rounded-r-full" [class]="cfg.dot"></div>
                        </div>
                        <div class="flex-1 p-2 grid grid-cols-1 md:grid-cols-12 gap-2 min-w-0 items-stretch">
                          <div class="md:col-span-7 flex flex-col min-w-0 md:border-r border-border/30 md:pr-2">
                            <div class="flex items-center gap-2 pb-1.5 border-b border-border/30 mb-2 shrink-0">
                              <lucide-icon [img]="ClockIcon" [size]="12"></lucide-icon>
                              <span class="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Shift Details</span>
                            </div>
                            @if (isWeekendOrHoliday || day.status === 'Absent' || day.status === 'Leave') {
                              <div class="flex-1 flex items-center justify-center text-muted-foreground/30 text-xs italic bg-muted/5 rounded-md border border-border/30 border-dashed min-h-[48px]">No shift data</div>
                            } @else {
                              <div class="grid grid-cols-3 gap-y-2 gap-x-1 w-full">
                                <div><div class="text-[9px] text-muted-foreground font-medium uppercase truncate mb-0.5">Check In</div><div class="text-xs font-mono font-medium text-foreground whitespace-nowrap truncate">{{ day.inTime || '--:--' }}</div></div>
                                <div class="text-center"><div class="text-[9px] text-muted-foreground font-medium uppercase truncate mb-0.5">Check Out</div><div class="text-xs font-mono font-medium text-foreground whitespace-nowrap truncate">{{ day.outTime || '--:--' }}</div></div>
                                <div class="text-right"><div class="text-[9px] text-muted-foreground font-medium uppercase truncate mb-0.5">Work Hrs</div><div class="text-xs font-mono font-medium text-foreground whitespace-nowrap truncate">{{ day.workHrs || '--' }}</div></div>
                              </div>
                            }
                          </div>
                          <div class="md:col-span-5 flex flex-col min-w-0">
                            <div class="flex items-center gap-2 pb-1.5 border-b border-border/30 mb-2 shrink-0">
                              <lucide-icon [img]="ActivityIcon" [size]="12"></lucide-icon>
                              <span class="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Status</span>
                            </div>
                            <div class="flex items-center gap-2">
                              <div class="w-2 h-2 rounded-full" [class]="cfg.dot"></div>
                              <span class="text-xs font-medium" [class]="cfg.text">{{ day.leaveType || cfg.label }}</span>
                              @if (day.isActive) { <span class="ml-auto text-[9px] font-bold text-emerald-500 uppercase tracking-wider animate-pulse">● Live</span> }
                            </div>
                          </div>
                        </div>
                      </div>
                    }
                  </div>
                </div>
              } @else if (viewMode() === 'list') {
                <app-pl-list-view [data]="filteredAttendance()" />
              } @else {
                <app-pl-calendar-grid-view [allData]="attendanceData()" [filteredData]="filteredAttendance()" [currentMonth]="currentMonth()" />
              }
            </div>

            <!-- Footer Summary -->
            <div class="px-3 sm:px-4 lg:px-6 py-3 border-t border-border bg-muted/5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-0 text-[10px] text-muted-foreground shrink-0">
              <div class="flex flex-wrap items-center gap-x-3 gap-y-2 w-full sm:w-auto flex-1 mr-4">
                @for (status of summaryStatuses; track status) {
                  @let count = counts()[status];
                  @if (count) {
                    @let cfg = statusConfig[status];
                    <div class="flex items-center gap-1.5">
                      <div class="w-1.5 h-1.5 rounded-full" [class]="cfg.dot"></div>
                      <span>{{ status === 'Weekend' ? 'Weekly Off' : cfg.label }}</span>
                      <span class="px-1.5 h-[16px] min-w-[18px] flex items-center justify-center rounded-full bg-muted border border-border/50 text-foreground font-semibold text-[9px]">{{ count }}</span>
                    </div>
                  }
                }
              </div>
              <div class="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end pt-2 sm:pt-0 border-t sm:border-t-0 border-border/40 sm:pl-4 shrink-0">
                <div class="flex items-center gap-1.5"><span class="font-medium text-foreground whitespace-nowrap">Total Days</span><span class="px-2 h-[18px] flex items-center justify-center rounded-full bg-muted border border-border/50 text-foreground font-semibold text-[10px]">{{ attendanceData().length }}</span></div>
                <div class="h-3 w-px bg-border/60 hidden sm:block"></div>
                <div class="flex items-center gap-1.5"><span class="font-medium text-foreground whitespace-nowrap">Payable Days</span><span class="px-2 h-[18px] flex items-center justify-center rounded-full bg-primary/10 border border-primary/20 text-primary font-bold text-[10px]">{{ payableDays() }}</span></div>
              </div>
            </div>
          </div>

          <!-- Right: Sidebar Widgets -->
          <div #rightSidebar class="w-full xl:w-[40%] shrink-0 space-y-3">
            <!-- Quick Actions -->
            <div class="border border-border rounded-lg bg-card shadow-sm overflow-hidden">
              <div class="flex items-center justify-between px-4 py-3 border-b border-border bg-muted/5">
                <span class="text-sm font-semibold text-foreground">Quick Actions</span>
                @if (isCheckedIn()) {
                  <span class="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-500"><span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>On shift</span>
                }
              </div>
              <div class="p-2 grid grid-cols-2 gap-2">
                @if (isCheckedIn()) {
                  <app-pl-quick-action-btn icon="LogOut" label="Clock Out" [disabled]="processing()" [spinning]="processing()" (onClick)="clockOut()" />
                } @else {
                  <app-pl-quick-action-btn icon="LogIn" label="Clock In" [disabled]="processing()" [spinning]="processing()" (onClick)="clockIn()" />
                }
                <app-pl-quick-action-btn icon="Send" label="Apply Leave" (onClick)="goToLeave()" />
                <app-pl-quick-action-btn icon="Download" label="Export" [disabled]="exporting()" [spinning]="exporting()" (onClick)="exportData()" />
                <app-pl-quick-action-btn icon="RefreshCw" label="Refresh" [disabled]="loading()" [spinning]="loading()" (onClick)="refresh()" />
              </div>
            </div>

            <!-- Pending Requests -->
            <div class="border border-border rounded-lg bg-card shadow-sm">
              <div class="flex items-center justify-between px-4 py-3 border-b border-border bg-muted/5">
                <span class="text-sm font-semibold text-foreground">Pending Requests</span>
                <span class="px-1.5 py-0.5 rounded-md bg-muted text-[10px] font-bold text-foreground border border-border/50">{{ pendingRequests().length }}</span>
              </div>
              @if (pendingRequests().length === 0) {
                <div class="px-4 py-6 text-center text-xs text-muted-foreground">No pending requests.</div>
              } @else {
                <div class="divide-y divide-border/30">
                  @for (req of pendingRequests(); track req.id) {
                    <div class="flex items-center gap-3 px-4 py-3 hover:bg-muted/20 transition-colors">
                      <div class="w-8 h-8 rounded-full flex items-center justify-center shrink-0" [class]="req.color"><lucide-icon [img]="CircleAlertIcon" [size]="16"></lucide-icon></div>
                      <div class="flex-1 min-w-0">
                        <div class="text-xs font-semibold text-foreground truncate">{{ req.type }}</div>
                        <div class="text-[10px] text-muted-foreground mt-0.5">From: <span class="font-medium text-foreground/80">{{ req.pending }}</span></div>
                      </div>
                      <span class="text-[10px] font-medium text-muted-foreground shrink-0 bg-muted/30 px-1.5 py-0.5 rounded border border-border/30">{{ req.time }}</span>
                    </div>
                  }
                </div>
              }
            </div>

            <!-- Leave Balance -->
            <div class="border border-border rounded-lg bg-card shadow-sm">
              <div class="px-4 py-3 border-b border-border bg-muted/5"><span class="text-sm font-semibold text-foreground">Leave Balance</span></div>
              <div class="px-4 py-4 space-y-4">
                @if (leaveBalance().length === 0) {
                  <div class="text-center text-xs text-muted-foreground">No leave data available.</div>
                } @else {
                  @for (leave of leaveBalance(); track leave.type) {
                    <div>
                      <div class="flex items-center justify-between mb-1.5"><span class="text-xs font-medium text-foreground">{{ leave.type }}</span><span class="text-[10px] text-muted-foreground font-medium"><span class="text-foreground">{{ leave.used }}</span> / {{ leave.total }}</span></div>
                      <div class="h-2 bg-muted/50 rounded-full overflow-hidden"><div class="h-full rounded-full transition-all" [class]="leave.color" [style.width.%]="leave.total ? (leave.used / leave.total) * 100 : 0"></div></div>
                    </div>
                  }
                }
              </div>
            </div>

            <!-- Upcoming Holidays -->
            <div class="border border-border rounded-lg bg-card shadow-sm">
              <div class="px-4 py-3 border-b border-border bg-muted/5"><span class="text-[10px] font-bold text-muted-foreground tracking-wider uppercase">Upcoming Holidays</span></div>
              <div class="divide-y divide-border/30">
                @for (h of upcomingHolidays(); track h.name) {
                  <div class="flex items-center gap-3 px-4 py-3 hover:bg-muted/20 transition-colors">
                    <div class="w-10 h-10 rounded-lg bg-background border border-border flex flex-col items-center justify-center shrink-0 shadow-sm"><span class="text-[8px] font-bold text-red-500 uppercase tracking-widest leading-none mb-0.5">{{ h.month }}</span><span class="text-sm font-bold text-foreground leading-none">{{ h.day }}</span></div>
                    <div><div class="text-xs font-semibold text-foreground">{{ h.name }}</div><div class="text-[10px] text-muted-foreground mt-0.5">{{ h.weekday }}</div></div>
                  </div>
                }
              </div>
            </div>
          </div>
        </div>

        <!-- 3. Team Availability Overview -->
        <div class="border border-border rounded-lg bg-card shadow-sm w-full overflow-hidden">
          <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between px-6 py-4 border-b border-border bg-muted/5 gap-4 sm:gap-0">
            <div>
              <h2 class="text-lg font-bold text-foreground tracking-tight">Team Availability</h2>
              <p class="text-xs text-muted-foreground">Real-time status of the workforce checked in today.</p>
            </div>
            <div class="relative w-full sm:w-64">
              <lucide-icon [img]="UsersIcon" [size]="14" class="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground"></lucide-icon>
              <input type="text" [value]="teamSearch()" (input)="teamSearch.set($any($event.target).value)" placeholder="Search employee…" class="h-8 w-full rounded-md border border-border bg-background pl-8 pr-2 text-xs text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-primary/30" />
            </div>
          </div>

          <div class="bg-background pb-6">
            <div class="overflow-x-auto px-6 mt-4">
              @if (filteredMembers().length > 0) {
                <table class="w-full text-left border-collapse min-w-[820px]">
                  <thead class="bg-muted/30 text-[10px] uppercase font-semibold text-muted-foreground border-b border-border">
                    <tr><th class="px-4 py-3 w-[260px]">Employee</th><th class="px-4 py-3 w-[140px]">Status</th><th class="px-4 py-3 w-[220px]">Shift</th><th class="px-4 py-3">Current Focus</th><th class="px-4 py-3 text-center w-[110px]">Efficiency</th><th class="px-4 py-3 text-right w-[120px]">Actions</th></tr>
                  </thead>
                  <tbody class="divide-y divide-border/40 bg-background">
                    @for (member of filteredMembers(); track member.id) {
                      @let cfg = memberStatusConfig[member.status];
                      @let effColor = member.efficiency < 70 ? 'bg-rose-500' : (member.efficiency < 90 ? 'bg-amber-500' : 'bg-emerald-500');
                      <tr class="group hover:bg-muted/10 transition-colors">
                        <td class="px-4 py-3">
                          <div class="flex items-center gap-3">
                            <div class="relative">
                              <div class="w-9 h-9 rounded-full bg-muted flex items-center justify-center text-xs font-bold text-muted-foreground border border-border">{{ initials(member.name) }}</div>
                              <div class="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-background" [class]="cfg.dot"></div>
                            </div>
                            <div><div class="text-sm font-medium text-foreground">{{ member.name }}</div><div class="text-[11px] text-muted-foreground">{{ member.role }}</div></div>
                          </div>
                        </td>
                        <td class="px-4 py-3"><div class="flex flex-col gap-1"><span class="inline-flex items-center w-fit px-2 py-0.5 rounded-full text-[10px] font-medium border border-transparent" [class]="cfg.bg + ' ' + cfg.text">{{ member.status }}</span><div class="flex items-center gap-1 text-[10px] text-muted-foreground"><lucide-icon [img]="MapPinIcon" [size]="10"></lucide-icon><span class="truncate max-w-[90px]">{{ member.location }}</span></div></div></td>
                        <td class="px-4 py-3"><div class="flex flex-col gap-1.5 w-full"><div class="flex items-center justify-between text-[9px] text-muted-foreground font-mono"><span>{{ member.inTime || '--:--' }}</span><span>{{ member.outTime || '--:--' }}</span></div><div class="relative h-2 w-full bg-muted rounded-full overflow-hidden"><div class="h-full rounded-full" [class.bg-muted-foreground/30]="member.status === 'Offline'" [class.bg-primary]="member.status !== 'Offline'" [style.width.%]="member.progress"></div></div><div class="text-[9px] text-muted-foreground">{{ member.lastActive }}</div></div></td>
                        <td class="px-4 py-3"><div class="flex items-start gap-2"><div class="mt-0.5 p-1 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400"><lucide-icon [img]="LaptopIcon" [size]="12"></lucide-icon></div><div class="text-xs font-medium text-foreground">{{ member.currentTask }}</div></div></td>
                        <td class="px-4 py-3 text-center"><div class="flex flex-col items-center gap-1"><span class="text-sm font-bold text-foreground">{{ member.efficiency }}%</span><div class="w-12 h-1 bg-muted rounded-full overflow-hidden"><div class="h-full" [class]="effColor" [style.width.%]="member.efficiency"></div></div></div></td>
                        <td class="px-4 py-3 text-right"><div class="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity"><button class="p-1.5 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground" title="Message"><lucide-icon [img]="MessageSquareIcon" [size]="14"></lucide-icon></button><button class="p-1.5 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground" title="Profile"><lucide-icon [img]="UserCogIcon" [size]="14"></lucide-icon></button><button class="p-1.5 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground" title="Call"><lucide-icon [img]="PhoneIcon" [size]="14"></lucide-icon></button></div></td>
                      </tr>
                    }
                  </tbody>
                </table>
              } @else {
                <div class="py-12 flex flex-col items-center justify-center text-muted-foreground"><lucide-icon [img]="UsersIcon" [size]="40" class="mb-3 opacity-20"></lucide-icon><p class="text-sm">No workforce data for today.</p></div>
              }
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class PipilikaAttendanceComponent implements OnInit, OnDestroy {
  private readonly attendanceService = inject(PipilikaAttendanceService);
  private readonly pageHeader = inject(PageHeaderService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly statusConfig = StatusConfig;
  readonly memberStatusConfig = MemberStatusConfig;

  // UI state
  readonly viewMode = signal<ViewMode>('template');
  readonly isFilterOpen = signal(false);
  readonly activeFilters = signal<DayStatus[]>([]);
  readonly isFullScreen = signal(false);
  readonly teamSearch = signal('');
  readonly processing = signal(false);
  readonly exporting = signal(false);
  readonly notice = signal<string | null>(null);
  readonly rightSidebarHeight = signal<number | undefined>(undefined);

  @ViewChild('rightSidebar') rightSidebarRef?: ElementRef<HTMLElement>;
  private resizeObserver?: ResizeObserver;
  private readonly onWindowResize = () => this.updateRightSidebarHeight();

  // Service signals
  readonly currentMonth = this.attendanceService.currentMonth;
  readonly attendanceData = this.attendanceService.attendanceData;
  readonly leadsData = this.attendanceService.leadsData;
  readonly pendingRequests = this.attendanceService.pendingRequests;
  readonly leaveBalance = this.attendanceService.leaveBalance;
  readonly upcomingHolidays = this.attendanceService.upcomingHolidays;
  readonly todayRecord = this.attendanceService.todayRecord;
  readonly loading = this.attendanceService.loading;
  readonly error = this.attendanceService.error;

  // Icons
  readonly ChevronLeftIcon = ChevronLeft;
  readonly ChevronRightIcon = ChevronRight;
  readonly LayoutTemplateIcon = LayoutTemplate;
  readonly TableIcon = Table;
  readonly CalendarIcon = CalendarIcon;
  readonly Maximize2Icon = Maximize2;
  readonly Minimize2Icon = Minimize2;
  readonly FilterIcon = Filter;
  readonly DownloadIcon = Download;
  readonly PrinterIcon = Printer;
  readonly FileTextIcon = FileText;
  readonly FileSpreadsheetIcon = FileSpreadsheet;
  readonly CheckIcon = Check;
  readonly XIcon = X;
  readonly MoreVerticalIcon = MoreVertical;
  readonly ClockIcon = Clock;
  readonly TimerIcon = Timer;
  readonly CircleAlertIcon = CircleAlert;
  readonly UsersIcon = Users;
  readonly MapPinIcon = MapPin;
  readonly LaptopIcon = Laptop;
  readonly ActivityIcon = Activity;
  readonly MessageSquareIcon = MessageSquare;
  readonly UserCogIcon = UserCog;
  readonly PhoneIcon = Phone;
  readonly ZapIcon = Zap;
  readonly RefreshCwIcon = RefreshCw;
  readonly TriangleAlertIcon = TriangleAlert;
  readonly InboxIcon = Inbox;

  readonly filterOptions: DayStatus[] = ['Present', 'Late', 'Absent', 'Leave', 'Half Day', 'Weekend'];
  readonly summaryStatuses: DayStatus[] = ['Present', 'Late', 'Absent', 'Leave', 'Half Day', 'Holiday', 'Weekend'];

  // ── Computed ──────────────────────────────────────────────────
  readonly counts = computed<Record<string, number>>(() => {
    const acc: Record<string, number> = {};
    for (const d of this.attendanceData()) acc[d.status] = (acc[d.status] || 0) + 1;
    return acc;
  });
  readonly totalWorkDays = computed(() =>
    this.attendanceData().filter(d => d.status !== 'Weekend' && d.status !== 'Holiday').length
  );
  readonly presentCount = computed(() =>
    (this.counts()['Present'] || 0) + (this.counts()['Late'] || 0) + (this.counts()['Remote'] || 0)
  );
  readonly attendanceScore = computed(() =>
    this.totalWorkDays() > 0 ? Math.round((this.presentCount() / this.totalWorkDays()) * 100) : 0
  );
  readonly payableDays = computed(() =>
    this.presentCount() + (this.counts()['Leave'] || 0) + (this.counts()['Holiday'] || 0) + (this.counts()['Half Day'] || 0)
  );
  readonly avgHours = computed(() => {
    const worked = this.attendanceData().filter(d => d.workHrs);
    if (worked.length === 0) return '0h 0m';
    let totalMin = 0;
    for (const d of worked) {
      const match = d.workHrs?.match(/(\d+)H\s*(\d+)M/);
      if (match) totalMin += Number(match[1]) * 60 + Number(match[2]);
    }
    const avg = Math.round(totalMin / worked.length);
    return `${Math.floor(avg / 60)}h ${avg % 60}m`;
  });
  readonly monthLabel = computed(() =>
    this.currentMonth().toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
  );
  readonly filteredAttendance = computed<AttendanceDay[]>(() => {
    const filters = this.activeFilters();
    if (filters.length === 0) return this.attendanceData();
    return this.attendanceData().filter(d => filters.includes(d.status));
  });
  readonly isCheckedIn = computed<boolean>(() => {
    const rec = this.todayRecord();
    return !!rec && !rec.isDeleted && rec.checkOutTime === null;
  });
  readonly filteredMembers = computed(() => {
    const members = this.leadsData()[0]?.members ?? [];
    const term = this.teamSearch().trim().toLowerCase();
    if (!term) return members;
    return members.filter(m => m.name.toLowerCase().includes(term) || m.role.toLowerCase().includes(term));
  });

  ngOnInit(): void {
    this.pageHeader.setHeader({
      title: 'My Attendance',
      description: 'Monthly attendance sheet, shift tracking, and live team availability.',
      breadcrumbs: ['Pipilika', 'Attendance'],
      buttons: [
        { label: 'Refresh', icon: RefreshCw, variant: 'secondary', action: () => this.refresh() },
        { label: 'Export', icon: Download, variant: 'primary', action: () => this.exportData() },
      ],
    });

    this.attendanceService.load();

    setTimeout(() => this.updateRightSidebarHeight(), 120);
    if (this.rightSidebarRef?.nativeElement) {
      this.resizeObserver = new ResizeObserver(() => this.updateRightSidebarHeight());
      this.resizeObserver.observe(this.rightSidebarRef.nativeElement);
    }
    window.addEventListener('resize', this.onWindowResize);
  }

  ngOnDestroy(): void {
    this.pageHeader.clearHeader();
    this.resizeObserver?.disconnect();
    window.removeEventListener('resize', this.onWindowResize);
  }

  // ── Month nav ─────────────────────────────────────────────────
  prevMonth(): void {
    const c = this.currentMonth();
    this.attendanceService.setCurrentMonth(new Date(c.getFullYear(), c.getMonth() - 1, 1));
  }
  nextMonth(): void {
    const c = this.currentMonth();
    this.attendanceService.setCurrentMonth(new Date(c.getFullYear(), c.getMonth() + 1, 1));
  }

  // ── Filters / views ───────────────────────────────────────────
  toggleClass(mode: ViewMode): string {
    const base = 'w-6 h-6 flex items-center justify-center rounded transition-all ';
    return this.viewMode() === mode ? base + 'bg-background shadow-sm text-foreground' : base + 'text-muted-foreground hover:text-foreground';
  }
  toggleFilter(): void { this.isFilterOpen.update(v => !v); }
  toggleFilterOption(status: DayStatus): void {
    this.activeFilters.update(f => (f.includes(status) ? f.filter(s => s !== status) : [...f, status]));
  }
  clearFilters(): void { this.activeFilters.set([]); }
  removeFilter(status: DayStatus): void { this.activeFilters.update(f => f.filter(s => s !== status)); }

  // ── Clock in / out ────────────────────────────────────────────
  clockIn(): void {
    if (this.processing()) return;
    this.processing.set(true);
    this.notice.set(null);
    this.attendanceService
      .clockIn()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: rec => {
          this.attendanceService.applyTodayRecord(rec);
          this.processing.set(false);
          this.notice.set('Clocked in successfully.');
          this.attendanceService.load();
        },
        error: () => {
          this.processing.set(false);
          this.notice.set(null);
        },
      });
  }

  clockOut(): void {
    const rec = this.todayRecord();
    if (!rec || this.processing()) return;
    this.processing.set(true);
    this.notice.set(null);
    this.attendanceService
      .clockOut(rec.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: updated => {
          this.attendanceService.applyTodayRecord(updated);
          this.processing.set(false);
          this.notice.set('Clocked out successfully.');
          this.attendanceService.load();
        },
        error: () => {
          this.processing.set(false);
          this.notice.set(null);
        },
      });
  }

  // ── Export / print / refresh ──────────────────────────────────
  exportData(): void {
    if (this.exporting()) return;
    this.exporting.set(true);
    this.attendanceService
      .export()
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

  printReport(): void { window.print(); }

  refresh(): void { this.attendanceService.load(); }

  goToLeave(): void { this.router.navigate(['/pipilika/leave']); }

  // ── Template helpers ──────────────────────────────────────────
  monthShort(d: Date): string { return d.toLocaleDateString('en-US', { month: 'short' }); }
  weekdayLong(d: Date): string { return d.toLocaleDateString('en-US', { weekday: 'long' }).toUpperCase(); }
  initials(name: string): string {
    return name.split(' ').filter(Boolean).slice(0, 2).map(n => n[0]).join('').toUpperCase();
  }

  private updateRightSidebarHeight(): void {
    if (window.innerWidth >= 1280 && this.rightSidebarRef?.nativeElement) {
      this.rightSidebarHeight.set(this.rightSidebarRef.nativeElement.offsetHeight);
    } else {
      this.rightSidebarHeight.set(undefined);
    }
  }

  private exportFilename(): string {
    return `my-attendance-${this.toIso(this.currentMonth())}.csv`;
  }

  private buildCsvBlob(): Blob {
    const header = ['Date', 'Weekday', 'Status', 'Check In', 'Check Out', 'Work Hours'];
    const escape = (v: string): string => `"${v.replace(/"/g, '""')}"`;
    const lines = this.attendanceData().map(d =>
      [
        this.toIso(d.date),
        d.date.toLocaleDateString('en-US', { weekday: 'long' }),
        d.leaveType || d.status,
        d.inTime || '',
        d.outTime || '',
        d.workHrs || '',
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

  private toIso(d: Date): string {
    const y = d.getFullYear();
    const m = (d.getMonth() + 1).toString().padStart(2, '0');
    const day = d.getDate().toString().padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
}
