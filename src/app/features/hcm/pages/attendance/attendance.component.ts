// features/hcm/pages/attendance/attendance.component.ts
import { Component, ChangeDetectionStrategy, inject, signal, computed, effect, OnInit, OnDestroy, ElementRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import {
  LucideAngularModule, Calendar as CalendarIcon, Clock, ChevronRight, ChevronLeft, Filter,
  List, LayoutGrid, Download, Printer, Users, Check, X, ArrowUpRight, ArrowDownRight,
  Target, Timer, CircleAlert, CalendarCheck, Send, CreditCard, UserCog, Search, Radio,
  Briefcase, MoreHorizontal, Menu, MoreVertical, LayoutTemplate, Table, Maximize2, Minimize2,
  MessageSquare, Phone, MapPin, Laptop, Zap, Activity, ChevronDown, FileText, FileSpreadsheet, Copy
} from 'lucide-angular';
import { AttendanceService } from './attendance.service';
import { StatusConfig, MemberStatusConfig } from './attendance.config';
import { StatCardComponent } from './stat-card.component';
import { QuickActionBtnComponent } from './quick-action-btn.component';
import { ListViewComponent } from './list-view.component';
import { CalendarGridViewComponent } from './calendar-grid-view.component';

@Component({
  selector: 'app-attendance',
  standalone: true,
  imports: [
    CommonModule, FormsModule, RouterModule, LucideAngularModule,
    StatCardComponent, QuickActionBtnComponent, ListViewComponent, CalendarGridViewComponent
  ],
  template: `
    <div class="flex-1 min-h-0 overflow-y-auto bg-background">
      <div class="space-y-3">
        <!-- 1. Top Stat Cards -->
        <div class="flex md:grid md:grid-cols-4 gap-3 md:gap-2.5 overflow-x-auto md:overflow-visible pb-1 md:pb-0 scrollbar-hide -mx-3 sm:-mx-4 lg:-mx-6 px-3 sm:px-4 lg:px-6 md:mx-0 md:px-0 snap-x snap-mandatory">
          <app-stat-card label="ATTENDANCE SCORE" [value]="attendanceScore() + '%'" change="+3%" trend="up" icon="Target" class="min-w-[calc(50%-6px)] md:min-w-0 snap-start" />
          <app-stat-card label="AVERAGE HOURS" value="8h 42m" change="+51m" trend="up" icon="Timer" class="min-w-[calc(50%-6px)] md:min-w-0 snap-start" />
          <app-stat-card label="LATE ARRIVALS" [value]="(counts()['Late'] || 0).toString()" change="-1" trend="down" icon="CircleAlert" class="min-w-[calc(50%-6px)] md:min-w-0 snap-start" />
          <app-stat-card label="PAYABLE DAYS" [value]="payableDays().toString()" change="+2" trend="up" icon="CalendarCheck" class="min-w-[calc(50%-6px)] md:min-w-0 snap-start" />
        </div>

        <!-- 2. Main Content: Attendance Table + Right Sidebar -->
        <div class="flex flex-col xl:flex-row gap-3 items-start">
          <!-- Left: My Attendance — 60% -->
          <div class="flex flex-col border border-border bg-card overflow-hidden shadow-sm transition-all duration-200 w-full xl:w-[60%] min-w-0 rounded-lg relative"
               [style.height]="!isFullScreen() && rightSidebarHeight() ? rightSidebarHeight() + 'px' : 'auto'">
            <!-- Header -->
            <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between px-3 sm:px-4 lg:px-6 py-3 border-b border-border shrink-0 bg-background z-10 gap-3 sm:gap-0">
              <div class="flex flex-col gap-0.5 w-full sm:w-auto">
                <div class="flex items-center justify-between sm:justify-start gap-2">
                  <h2 class="text-sm font-semibold text-foreground tracking-tight">MY ATTENDANCE</h2>
                  <div class="px-2 py-0.5 rounded-full bg-muted text-[10px] font-medium text-muted-foreground border border-border/50">
                    {{ periodString() }}
                  </div>
                </div>
              </div>
              <div class="flex items-center justify-between w-full sm:w-auto gap-2">
                <!-- Month Nav -->
                <div class="flex items-center bg-muted/30 rounded-md border border-border/50 p-0.5">
                  <button (click)="prevMonth()" class="w-6 h-6 flex items-center justify-center rounded hover:bg-background hover:shadow-sm text-muted-foreground transition-all">
                    <lucide-icon [img]="ChevronLeftIcon" [size]="14"></lucide-icon>
                  </button>
                  <span class="text-[11px] font-medium px-2 min-w-[70px] text-center text-foreground">{{ monthLabel() }}</span>
                  <button (click)="nextMonth()" class="w-6 h-6 flex items-center justify-center rounded hover:bg-background hover:shadow-sm text-muted-foreground transition-all">
                    <lucide-icon [img]="ChevronRightIcon" [size]="14"></lucide-icon>
                  </button>
                </div>
                <div class="h-4 w-px bg-border/60 mx-1"></div>
                <!-- View toggle -->
                <div class="flex items-center bg-muted/30 rounded-md border border-border/50 p-0.5">
                  <button (click)="viewMode.set('template')" [class]="'w-6 h-6 flex items-center justify-center rounded transition-all ' + (viewMode() === 'template' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground')">
                    <lucide-icon [img]="LayoutTemplateIcon" [size]="14"></lucide-icon>
                  </button>
                  <button (click)="viewMode.set('list')" [class]="'w-6 h-6 flex items-center justify-center rounded transition-all ' + (viewMode() === 'list' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground')">
                    <lucide-icon [img]="TableIcon" [size]="14"></lucide-icon>
                  </button>
                  <button (click)="viewMode.set('calendar')" [class]="'w-6 h-6 flex items-center justify-center rounded transition-all ' + (viewMode() === 'calendar' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground')">
                    <lucide-icon [img]="CalendarIcon" [size]="14"></lucide-icon>
                  </button>
                </div>
                <!-- Actions -->
                <div class="flex items-center gap-1">
                  <button (click)="isFullScreen.set(!isFullScreen())" class="w-7 h-7 flex items-center justify-center rounded-md border border-border/50 transition-colors bg-background text-muted-foreground hover:text-foreground hover:bg-muted/30">
                    <lucide-icon [img]="isFullScreen() ? Minimize2Icon : Maximize2Icon" [size]="14"></lucide-icon>
                  </button>
                  <div class="relative" #filterButtonRef>
                    <button (click)="toggleFilter()" [class]="'w-7 h-7 flex items-center justify-center rounded-md border border-border/50 transition-colors ' + (isFilterOpen() || activeFilters().length > 0 ? 'bg-muted text-foreground' : 'bg-background text-muted-foreground hover:text-foreground hover:bg-muted/30')">
                      <lucide-icon [img]="FilterIcon" [size]="14"></lucide-icon>
                    </button>
                    @if (isFilterOpen()) {
                      <div #filterPopover class="absolute right-0 top-full mt-2 z-30 w-48 bg-background border border-border rounded-lg shadow-xl py-2">
                        <div class="flex items-center justify-between px-3 pb-2 border-b border-border/50 mb-1">
                          <span class="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Filter Status</span>
                          @if (activeFilters().length > 0) {
                            <button (click)="clearFilters()" class="text-[10px] text-primary hover:text-primary/80 font-medium">Clear</button>
                          }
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
                  <div class="flex items-center bg-background rounded-md border border-border/50 relative" #exportRef>
                    <button (click)="toggleExportMenu()" class="w-7 h-7 flex items-center justify-center border-r border-border/50 transition-colors text-muted-foreground hover:text-foreground hover:bg-muted/30">
                      <lucide-icon [img]="DownloadIcon" [size]="14"></lucide-icon>
                    </button>
                    <button (click)="printReport()" class="w-7 h-7 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors hover:bg-muted/30">
                      <lucide-icon [img]="PrinterIcon" [size]="14"></lucide-icon>
                    </button>
                    @if (showExportMenu()) {
                      <div #exportDropdown class="absolute right-0 top-full mt-2 z-[9999] w-48 rounded-md border border-border bg-background shadow-lg p-2">
                        <div class="text-[10px] font-semibold text-muted-foreground mb-2 px-1 uppercase tracking-wider">Export Options</div>
                        <div class="space-y-0.5">
                          <button (click)="exportCSV()" class="w-full flex items-center gap-2 px-2 py-1.5 text-xs rounded hover:bg-muted text-foreground/80 hover:text-foreground transition-colors text-left">
                            <lucide-icon [img]="FileTextIcon" [size]="14" class="text-emerald-600"></lucide-icon>
                            <span>Export as CSV</span>
                          </button>
                          <button (click)="exportExcel()" class="w-full flex items-center gap-2 px-2 py-1.5 text-xs rounded hover:bg-muted text-foreground/80 hover:text-foreground transition-colors text-left">
                            <lucide-icon [img]="FileSpreadsheetIcon" [size]="14" class="text-blue-600"></lucide-icon>
                            <span>Export as Excel</span>
                          </button>
                          <button (click)="exportPDF()" class="w-full flex items-center gap-2 px-2 py-1.5 text-xs rounded hover:bg-muted text-foreground/80 hover:text-foreground transition-colors text-left">
                            <lucide-icon [img]="FileTextIcon" [size]="14" class="text-red-600"></lucide-icon>
                            <span>Export as PDF</span>
                          </button>
                        </div>
                      </div>
                    }
                  </div>
                </div>
              </div>
            </div>
            <!-- Active Filters Bar -->
            @if (activeFilters().length > 0) {
              <div class="flex items-center flex-wrap gap-2 px-3 sm:px-4 lg:px-6 py-2 bg-muted/10 border-b border-border/50">
                <span class="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">Active Filters:</span>
                @for (f of activeFilters(); track f) {
                  @let cfg = statusConfig[f];
                  <span class="inline-flex items-center gap-1.5 pl-2 pr-1 py-0.5 rounded-full text-[10px] font-medium border" [class]="cfg.bg + ' ' + cfg.text + ' ' + cfg.border + ' bg-opacity-10'">
                    {{ cfg.label }}
                    <button (click)="removeFilter(f)" class="hover:bg-black/5 dark:hover:bg-white/10 rounded-full p-0.5">
                      <lucide-icon [img]="XIcon" [size]="10"></lucide-icon>
                    </button>
                  </span>
                }
              </div>
            }
            <!-- Content Area -->
            <div class="flex flex-col bg-background relative flex-1 min-h-0">
              @if (viewMode() === 'template') {
                <div class="flex-1 min-h-0 overflow-auto custom-scrollbar p-2">
                  <div class="space-y-2">
                    @for (day of filteredAttendance(); track day.date) {
                      @let cfg = statusConfig[day.status];
                      @let isWeekendOrHoliday = day.status === 'Weekend' || day.status === 'Holiday';
                      @let dateNum = day.date.getDate();
                      @let monthFull = day.date.toLocaleDateString('en-US', { month: 'long' });
                      @let year = day.date.getFullYear();
                      @let weekdayFull = day.date.toLocaleDateString('en-US', { weekday: 'long' }).toUpperCase();
                      <div class="flex flex-col xl:flex-row border border-border/40 rounded-lg overflow-hidden bg-background shadow-sm hover:shadow-md transition-shadow" [class.ring-1]="day.isActive" [class.ring-primary/20]="day.isActive">
                        <!-- Left panel: Date & Status -->
                        <div class="w-full xl:w-[140px] bg-muted/5 border-b xl:border-b-0 xl:border-r border-border/40 p-2 flex flex-row xl:flex-col items-center xl:items-start justify-between shrink-0 gap-2 relative group/card">
                          <div class="flex items-center justify-between xl:flex-col xl:items-start w-full">
                            <div class="flex items-center gap-2 pl-1 overflow-hidden">
                              <div class="flex items-center justify-center w-9 h-9 rounded-full shrink-0 border" [class]="cfg.bg + ' ' + cfg.text + ' ' + cfg.border + ' bg-opacity-20'">
                                <span class="text-sm font-bold">{{ dateNum.toString().padStart(2, '0') }}</span>
                              </div>
                              <div class="flex flex-col justify-center min-w-0 flex-1">
                                <div class="font-bold text-foreground tracking-tight leading-none text-xs whitespace-nowrap truncate">{{ monthFull.slice(0, 3) }}, {{ year }}</div>
                                <div class="text-[10px] text-muted-foreground font-medium uppercase tracking-tight truncate leading-none mt-0.5">{{ weekdayFull }}</div>
                              </div>
                            </div>
                            <div class="flex items-center gap-1 xl:w-full xl:mt-2">
                              <span class="flex-1 inline-flex items-center justify-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium border" [class]="cfg.bg + ' ' + cfg.text + ' ' + cfg.border + ' bg-opacity-10 min-w-[80px]'">
                                {{ day.status === 'Weekend' ? 'Weekly Off' : (day.leaveType || cfg.label) }}
                              </span>
                              @if (['Absent', 'Late', 'Early Exit'].includes(day.status)) {
                                <button class="h-5 w-5 flex items-center justify-center rounded-full bg-muted hover:bg-muted/80 text-muted-foreground transition-colors">
                                  <lucide-icon [img]="MoreVerticalIcon" [size]="12"></lucide-icon>
                                </button>
                              }
                            </div>
                          </div>
                          <div class="absolute left-0 top-0 bottom-0 w-0.5 rounded-r-full" [class]="cfg.dot.replace('bg-', 'bg-')"></div>
                        </div>
                        <!-- Details Grid -->
                        <div class="flex-1 p-2 grid grid-cols-1 md:grid-cols-12 gap-2 min-w-0 items-stretch">
                          <!-- Shift Details -->
                          <div class="md:col-span-6 flex flex-col min-w-0 border-r border-border/30 pr-2">
                            <div class="flex items-center gap-2 pb-1.5 border-b border-border/30 mb-2 shrink-0">
                              <lucide-icon [img]="ClockIcon" [size]="12"></lucide-icon>
                              <span class="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Shift Details</span>
                            </div>
                            @if (isWeekendOrHoliday) {
                              <div class="flex-1 flex items-center justify-center text-muted-foreground/30 text-xs italic bg-muted/5 rounded-md border border-border/30 border-dashed min-h-[60px]">No shift data available</div>
                            } @else {
                              <div class="grid grid-cols-3 gap-y-3 gap-x-1 w-full">
                                <div><div class="text-[9px] text-muted-foreground font-medium uppercase truncate mb-0.5">Check In</div><div class="text-xs font-mono font-medium text-foreground whitespace-nowrap truncate" [attr.title]="day.inTime || ''">{{ day.inTime || '--:--' }}</div></div>
                                <div class="text-center"><div class="text-[9px] text-muted-foreground font-medium uppercase flex items-center justify-center truncate mb-0.5">Check Out @if (day.outTime?.includes('+1')) {<span class="text-[7px] text-amber-500 ml-0.5 -mt-0.5 leading-none font-bold">+1</span>}</div><div class="text-xs font-mono font-medium text-foreground whitespace-nowrap truncate" [attr.title]="day.outTime?.replace('+1', '')?.trim() || ''">{{ day.outTime?.replace('+1', '')?.trim() || '--:--' }}</div></div>
                                <div class="text-right"><div class="text-[9px] text-muted-foreground font-medium uppercase truncate mb-0.5">Work Hrs</div><div class="text-xs font-mono font-medium text-foreground whitespace-nowrap truncate" [attr.title]="day.workHrs || ''">{{ day.workHrs || '--' }}</div></div>
                                <div><div class="text-[9px] text-muted-foreground font-medium uppercase truncate mb-0.5">Overtime</div><div class="text-xs font-mono font-medium text-foreground whitespace-nowrap truncate" [attr.title]="day.overtime || ''">{{ day.overtime || '--' }}</div></div>
                                @if (day.otApproval) { <div class="text-center"><div class="text-[9px] text-muted-foreground font-medium uppercase truncate mb-0.5">OT Appr.</div><div class="text-xs font-mono font-medium text-emerald-600 dark:text-emerald-400 whitespace-nowrap truncate">{{ day.otApproval }}</div></div> }
                                @if (day.excessOt) { <div class="text-right"><div class="text-[9px] text-muted-foreground font-medium uppercase truncate mb-0.5">Excess OT</div><div class="text-xs font-mono font-medium text-amber-600 dark:text-amber-400 whitespace-nowrap truncate">{{ day.excessOt }}</div></div> }
                              </div>
                            }
                          </div>
                          <!-- Breaks -->
                          <div class="md:col-span-3 flex flex-col min-w-0 border-r border-border/30 pr-2">
                            <div class="flex items-center gap-2 pb-1.5 border-b border-border/30 mb-2 shrink-0">
                              <lucide-icon [img]="TimerIcon" [size]="12"></lucide-icon>
                              <span class="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Breaks</span>
                            </div>
                            @if (!isWeekendOrHoliday && day.breaks && day.breaks.length > 0) {
                              <div class="space-y-2 w-full">
                                @for (brk of day.breaks; track brk.type) {
                                  <div class="flex flex-col text-[10px] border-b border-border/20 last:border-0 border-dashed pb-1 last:pb-0">
                                    <div class="flex items-center justify-between"><span class="font-medium text-muted-foreground uppercase truncate pr-1">{{ brk.type }}</span><span class="text-[9px] text-muted-foreground bg-muted/50 px-1 rounded shrink-0">{{ brk.duration }}</span></div>
                                    <div class="font-mono text-foreground/80 text-[9px] truncate w-full">{{ brk.outTime.split(' ')[0] }} - {{ brk.inTime.split(' ')[0] }}</div>
                                  </div>
                                }
                              </div>
                            } @else {
                              <div class="flex-1 flex items-center justify-center text-muted-foreground/30 text-xs italic bg-muted/5 rounded-md border border-border/30 border-dashed min-h-[60px]">No breaks</div>
                            }
                          </div>
                          <!-- Allowances -->
                          <div class="md:col-span-3 flex flex-col min-w-0">
                            <div class="flex items-center gap-2 pb-1.5 border-b border-border/30 mb-2 shrink-0">
                              <lucide-icon [img]="CheckIcon" [size]="12"></lucide-icon>
                              <span class="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Allowance</span>
                            </div>
                            @if (!isWeekendOrHoliday && day.allowances && day.allowances.length > 0) {
                              <div class="space-y-2 w-full">
                                @for (allowance of day.allowances; track allowance) {
                                  @let match = allowance.match(/\((\d+)\)\s*(.+)/);
                                  @let num = match ? match[1] : '01';
                                  @let content = match ? match[2] : allowance;
                                  <div class="flex items-center gap-2 text-[10px] font-medium text-foreground/90 leading-tight">
                                    <div class="w-5 h-5 rounded-full bg-primary/10 text-primary flex items-center justify-center text-[9px] font-bold border border-primary/20 shrink-0">{{ +num }}</div>
                                    <span class="truncate" [attr.title]="content">{{ content }}</span>
                                  </div>
                                }
                              </div>
                            } @else {
                              <div class="flex-1 flex items-center justify-center text-muted-foreground/30 text-xs italic bg-muted/5 rounded-md border border-border/30 border-dashed min-h-[60px]">No allowances</div>
                            }
                          </div>
                        </div>
                      </div>
                    }
                  </div>
                </div>
              } @else if (viewMode() === 'list') {
                <app-list-view [data]="filteredAttendance()" />
              } @else if (viewMode() === 'calendar') {
                <app-calendar-grid-view [allData]="attendanceData()" [filteredData]="filteredAttendance()" [currentMonth]="currentMonth()" />
              }
            </div>
            <!-- Footer Summary -->
            <div class="px-3 sm:px-4 lg:px-6 py-3 border-t border-border bg-muted/5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-0 text-[10px] text-muted-foreground shrink-0">
              <div class="flex flex-wrap items-center gap-x-3 gap-y-2 w-full sm:w-auto flex-1 mr-4">
                @for (status of summaryStatuses; track status) {
                  @let count = counts()[status];
                  @if (count) {
                    @let cfg = statusConfig[status];
                    @let label = status === 'Weekend' ? 'Weekly Off' : (status === 'Holiday' ? 'Holidays' : status);
                    <div class="flex items-center gap-1.5">
                      <div class="w-1.5 h-1.5 rounded-full" [class]="cfg.dot"></div>
                      <span [class.text-destructive/80]="status === 'Absent'">{{ label }}</span>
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

          <!-- Right: Sidebar Widgets — 40% -->
          <div #rightSidebar class="w-full xl:w-[40%] shrink-0 space-y-3">
            <!-- Quick Actions -->
            <div class="border border-border rounded-lg bg-card shadow-sm overflow-hidden">
              <div class="flex items-center justify-between px-4 py-3 border-b border-border bg-muted/5">
                <span class="text-sm font-semibold text-foreground">Quick Actions</span>
                <button class="text-[10px] font-medium text-primary hover:text-primary/80 transition-colors">View Policy</button>
              </div>
              <div class="p-2 grid grid-cols-2 gap-2">
                <app-quick-action-btn icon="Send" label="Apply Leave" (click)="openLeaveModal()" />
                <app-quick-action-btn icon="Clock" label="Missed Punch" (click)="openPunchModal()" />
                <app-quick-action-btn icon="CreditCard" label="Payslips" (click)="toastInfo('Payslip view not available in demo')" />
                <app-quick-action-btn icon="UserCog" label="Update Profile" (click)="toastInfo('Profile update not available in demo')" />
              </div>
            </div>

            <!-- My Pending Requests -->
            <div class="border border-border rounded-lg bg-card shadow-sm">
              <div class="flex items-center justify-between px-4 py-3 border-b border-border bg-muted/5">
                <span class="text-sm font-semibold text-foreground">My Pending Requests</span>
                <span class="px-1.5 py-0.5 rounded-md bg-muted text-[10px] font-bold text-foreground border border-border/50">{{ pendingRequests().length }}</span>
              </div>
              <div class="divide-y divide-border/30">
                @for (req of pendingRequests(); track req.id) {
                  <div class="flex items-center gap-3 px-4 py-3 hover:bg-muted/20 transition-colors">
                    <div class="w-8 h-8 rounded-full flex items-center justify-center shrink-0" [class]="req.color">
                      <lucide-icon [img]="CircleAlertIcon" [size]="16"></lucide-icon>
                    </div>
                    <div class="flex-1 min-w-0">
                      <div class="text-xs font-semibold text-foreground truncate">{{ req.type }}</div>
                      <div class="text-[10px] text-muted-foreground mt-0.5">Pending with: <span class="font-medium text-foreground/80">{{ req.pending }}</span></div>
                    </div>
                    <span class="text-[10px] font-medium text-muted-foreground shrink-0 bg-muted/30 px-1.5 py-0.5 rounded border border-border/30">{{ req.time }}</span>
                  </div>
                }
              </div>
            </div>

            <!-- Leave Balance -->
            <div class="border border-border rounded-lg bg-card shadow-sm">
              <div class="px-4 py-3 border-b border-border bg-muted/5"><span class="text-sm font-semibold text-foreground">Leave Balance</span></div>
              <div class="px-4 py-4 space-y-4">
                @for (leave of leaveBalance(); track leave.type) {
                  <div>
                    <div class="flex items-center justify-between mb-1.5"><span class="text-xs font-medium text-foreground">{{ leave.type }}</span><span class="text-[10px] text-muted-foreground font-medium"><span class="text-foreground">{{ leave.used }}</span> / {{ leave.total }}</span></div>
                    <div class="h-2 bg-muted/50 rounded-full overflow-hidden"><div class="h-full rounded-full transition-all" [class]="leave.color" [style.width.%]="(leave.used / leave.total) * 100"></div></div>
                  </div>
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
            <div><h2 class="text-lg font-bold text-foreground tracking-tight">Team Availability & Performance</h2><p class="text-xs text-muted-foreground">Monitor real-time status of Team Heads and their departments.</p></div>
            <div class="flex items-center gap-3 w-full sm:w-auto">
              <select [(ngModel)]="activeDepartment" class="h-8 text-xs rounded-md border border-border bg-background px-2">
                <option value="All">All Departments</option>
                <option value="Design">Design</option>
                <option value="Engineering">Engineering</option>
                <option value="QA">QA</option>
              </select>
            </div>
          </div>

          <!-- Team Heads Tabs -->
          <div class="px-6 py-2 bg-background border-b border-border overflow-x-auto scrollbar-hide">
            <div class="flex items-center gap-2">
              @for (lead of visibleLeads(); track lead.id) {
                @let isActive = activeLeadId() === lead.id;
                @let cfg = memberStatusConfig[lead.status];
                <button (click)="setActiveLead(lead.id)" class="flex items-center gap-3 px-3 py-2 rounded-lg border transition-all min-w-[200px]" [class.bg-primary/5]="isActive" [class.border-primary]="isActive" [class.shadow-sm]="isActive" [class.bg-background]="!isActive" [class.border-border]="!isActive" [class.hover:border-primary/50]="!isActive">
                  <div class="relative shrink-0">
                    @if (lead.avatar) { <img [src]="lead.avatar" class="w-8 h-8 rounded-full object-cover border border-border" onerror="this.style.display='none'"> }
                    @else { <div class="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-xs font-bold text-muted-foreground border border-border">{{ lead.name.split(' ').map(n => n[0]).join('') }}</div> }
                    <div class="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-background" [class]="cfg.dot"></div>
                  </div>
                  <div class="flex flex-col items-start min-w-0"><span class="text-xs font-semibold truncate">{{ lead.name }}</span><span class="text-[10px] font-medium truncate" [class]="cfg.text">{{ lead.status }}</span></div>
                </button>
              }
              @if (visibleLeads().length === 0) { <div class="py-2 text-muted-foreground text-xs">No team heads found.</div> }
            </div>
          </div>

          <!-- Team Detail -->
          <div class="bg-background pt-0 pb-6">
            @if (activeLead()) {
              <div class="border-b border-border/40 mb-2">
                <div class="flex flex-col md:flex-row md:items-center justify-between px-6 py-4 gap-4 bg-muted/5">
                  <div class="flex items-center gap-4">
                    <div><h3 class="text-sm font-bold text-foreground flex items-center gap-2">{{ activeLead()!.role }} Team <span class="px-2 py-0.5 rounded-full bg-muted border border-border text-[10px] font-medium text-muted-foreground">{{ activeLead()!.location }}</span></h3>
                    <div class="flex items-center gap-3 mt-1 text-xs text-muted-foreground"><div class="flex items-center gap-1"><lucide-icon [img]="ClockIcon" [size]="12"></lucide-icon><span>Check-in: <span class="font-mono text-foreground">{{ activeLead()!.inTime || '--:--' }}</span></span></div></div></div>
                  </div>
                  <div class="flex items-center gap-4 text-xs bg-background p-2 rounded-lg border border-border shadow-sm">
                    <div class="flex items-center gap-2"><span class="w-2 h-2 rounded-full bg-emerald-500"></span><span class="text-muted-foreground">Present:</span><span class="font-bold text-foreground">{{ teamPresent() }}</span></div>
                    <div class="w-px h-3 bg-border"></div>
                    <div class="flex items-center gap-2"><span class="w-2 h-2 rounded-full bg-cyan-500"></span><span class="text-muted-foreground">Remote:</span><span class="font-bold text-foreground">{{ teamRemote() }}</span></div>
                    <div class="w-px h-3 bg-border"></div>
                    <div class="flex items-center gap-1.5"><lucide-icon [img]="ZapIcon" [size]="14" class="text-amber-500 fill-amber-500"></lucide-icon><span class="text-muted-foreground">Avg Eff:</span><span class="font-bold text-foreground">{{ teamAvgEfficiency() }}%</span></div>
                  </div>
                </div>
              </div>
            }
            <div class="overflow-x-auto px-6 mt-4">
              @if (filteredMembers().length > 0) {
                <table class="w-full text-left border-collapse min-w-[900px]">
                  <thead class="bg-muted/30 text-[10px] uppercase font-semibold text-muted-foreground border-b border-border"><tr><th class="px-4 py-3 w-[250px]">Employee</th><th class="px-4 py-3 w-[120px]">Status</th><th class="px-4 py-3 w-[220px]">Shift Timeline (9AM - 6PM)</th><th class="px-4 py-3 w-[200px]">Current Focus</th><th class="px-4 py-3 text-center w-[100px]">Efficiency</th><th class="px-4 py-3 text-right w-[120px]">Actions</th></tr></thead>
                  <tbody class="divide-y divide-border/40 bg-background">
                    @for (member of filteredMembers(); track member.id) {
                      @let cfg = memberStatusConfig[member.status];
                      @let effColor = member.efficiency < 70 ? 'bg-rose-500' : (member.efficiency < 90 ? 'bg-amber-500' : 'bg-emerald-500');
                      <tr class="group hover:bg-muted/10 transition-colors">
                        <td class="px-4 py-3"><div class="flex items-center gap-3"><div class="relative"><img [src]="member.avatar" class="w-9 h-9 rounded-full object-cover border border-border shadow-sm" onerror="this.style.display='none'"><div class="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-background" [class]="cfg.dot"></div></div><div><div class="text-sm font-medium text-foreground">{{ member.name }}</div><div class="text-[11px] text-muted-foreground">{{ member.role }}</div></div></div></td>
                        <td class="px-4 py-3"><div class="flex flex-col gap-1"><span class="inline-flex items-center w-fit px-2 py-0.5 rounded-full text-[10px] font-medium border" [class]="cfg.bg + ' ' + cfg.text + ' border-transparent bg-opacity-10'">{{ member.status }}</span><div class="flex items-center gap-1 text-[10px] text-muted-foreground"><lucide-icon [img]="MapPinIcon" [size]="10"></lucide-icon><span class="truncate max-w-[80px]">{{ member.location }}</span></div></div></td>
                        <td class="px-4 py-3"><div class="flex flex-col gap-1.5 w-full"><div class="flex items-center justify-between text-[9px] text-muted-foreground font-mono"><span>{{ member.inTime || '09:00' }}</span><span>{{ member.outTime || '18:00' }}</span></div><div class="relative h-2 w-full bg-muted rounded-full overflow-hidden"><div class="h-full rounded-full" [class.bg-muted-foreground/30]="member.status === 'Offline'" [class.bg-primary]="member.status !== 'Offline'" [style.width.%]="member.progress"></div></div><div class="text-[9px] text-muted-foreground">Active: <span class="font-medium text-foreground">{{ member.lastActive }}</span></div></div></td>
                        <td class="px-4 py-3"><div class="flex items-start gap-2"><div class="mt-0.5 p-1 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400"><lucide-icon [img]="LaptopIcon" [size]="12"></lucide-icon></div><div><div class="text-xs font-medium text-foreground">{{ member.currentTask }}</div><div class="text-[10px] text-muted-foreground flex items-center gap-1 mt-0.5"><lucide-icon [img]="ActivityIcon" [size]="10"></lucide-icon> In Progress</div></div></div></td>
                        <td class="px-4 py-3 text-center"><div class="flex flex-col items-center gap-1"><span class="text-sm font-bold text-foreground">{{ member.efficiency }}%</span><div class="w-12 h-1 bg-muted rounded-full overflow-hidden"><div class="h-full" [class]="effColor" [style.width.%]="member.efficiency"></div></div></div></td>
                        <td class="px-4 py-3 text-right"><div class="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity"><button class="p-1.5 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground" title="Message"><lucide-icon [img]="MessageSquareIcon" [size]="14"></lucide-icon></button><button class="p-1.5 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground" title="View Profile"><lucide-icon [img]="UserCogIcon" [size]="14"></lucide-icon></button><button class="p-1.5 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground" title="Call"><lucide-icon [img]="PhoneIcon" [size]="14"></lucide-icon></button></div></td>
                      </tr>
                    }
                  </tbody>
                </table>
              } @else {
                <div class="py-12 flex flex-col items-center justify-center text-muted-foreground"><lucide-icon [img]="UsersIcon" [size]="40" class="mb-3 opacity-20"></lucide-icon><p class="text-sm">Select a team lead above to view department availability.</p></div>
              }
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AttendanceComponent implements OnInit, OnDestroy {
  private attendanceService = inject(AttendanceService);
  readonly statusConfig = StatusConfig;
  readonly memberStatusConfig = MemberStatusConfig;
  private exportTimer: any;

  // UI state
  readonly viewMode = signal<'template' | 'list' | 'calendar'>('template');
  readonly isFilterOpen = signal(false);
  readonly activeFilters = signal<string[]>([]);
  readonly isFullScreen = signal(false);
  readonly showExportMenu = signal(false);
  readonly activeDepartment = signal('All');
  readonly activeLeadId = signal('1');
  readonly teamSearch = signal('');

  // Data from service
  readonly currentMonth = this.attendanceService.currentMonth;
  readonly attendanceData = this.attendanceService.attendanceData;
  readonly leadsData = this.attendanceService.leadsData;
  readonly pendingRequests = this.attendanceService.pendingRequests;
  readonly leaveBalance = this.attendanceService.leaveBalance;
  readonly upcomingHolidays = this.attendanceService.upcomingHolidays;

  // Right sidebar height for left panel sync
  readonly rightSidebarHeight = signal<number | undefined>(undefined);
  @ViewChild('rightSidebar') rightSidebarRef?: ElementRef;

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

  readonly filterOptions = ['Present', 'Late', 'Absent', 'Leave', 'Remote', 'Tour', 'Holiday', 'Weekend'];

  // Computed
  readonly counts = computed(() => {
    const counts: Record<string, number> = {};
    for (const d of this.attendanceData()) counts[d.status] = (counts[d.status] || 0) + 1;
    return counts;
  });
  readonly totalWorkDays = computed(() => this.attendanceData().filter(d => d.status !== 'Weekend' && d.status !== 'Holiday').length);
  readonly presentCount = computed(() => (this.counts()['Present'] || 0) + (this.counts()['Late'] || 0) + (this.counts()['Remote'] || 0));
  readonly attendanceScore = computed(() => this.totalWorkDays() > 0 ? Math.round((this.presentCount() / this.totalWorkDays()) * 100) : 0);
  readonly payableDays = computed(() => this.presentCount() + (this.counts()['Leave'] || 0) + (this.counts()['Holiday'] || 0));
  readonly monthLabel = computed(() => this.currentMonth().toLocaleDateString('en-US', { month: 'short', year: 'numeric' }));
  readonly periodString = computed(() => {
    const start = new Date(this.currentMonth().getFullYear(), this.currentMonth().getMonth() - 1, 27);
    const end = new Date(this.currentMonth().getFullYear(), this.currentMonth().getMonth(), 26);
    const fmt = (d: Date) => d.toLocaleDateString('en-GB', { month: 'short', day: '2-digit' }).replace(/ /g, '-');
    return `${fmt(start)} - ${fmt(end)}, ${this.currentMonth().getFullYear()}`;
  });
  readonly filteredAttendance = computed(() => {
    const filters = this.activeFilters();
    if (filters.length === 0) return this.attendanceData();
    return this.attendanceData().filter(d => filters.includes(d.status));
  });
  readonly visibleLeads = computed(() => {
    if (this.activeDepartment() === 'All') return this.leadsData();
    return this.leadsData().filter(l => l.role.includes(this.activeDepartment()));
  });
  readonly activeLead = computed(() => this.visibleLeads().find(l => l.id === this.activeLeadId()) || null);
  readonly filteredMembers = computed(() => {
    const lead = this.activeLead();
    if (!lead) return [];
    const search = this.teamSearch().toLowerCase();
    if (!search) return lead.members;
    return lead.members.filter(m => m.name.toLowerCase().includes(search) || m.role.toLowerCase().includes(search));
  });
  readonly teamPresent = computed(() => this.activeLead()?.members.filter(m => ['Present', 'Remote', 'Late', 'Meeting'].includes(m.status)).length || 0);
  readonly teamRemote = computed(() => this.activeLead()?.members.filter(m => m.status === 'Remote').length || 0);
  readonly teamAvgEfficiency = computed(() => {
    const lead = this.activeLead();
    if (!lead || lead.members.length === 0) return 0;
    return Math.round(lead.members.reduce((acc, m) => acc + m.efficiency, 0) / lead.members.length);
  });
  readonly summaryStatuses = ['Present', 'Late', 'Remote', 'Absent', 'Leave', 'Tour', 'Holiday', 'Weekend'];

  ngOnInit(): void {
    this.attendanceService.startLiveUpdates();
    // Sync left panel height with right sidebar
    setTimeout(() => this.updateRightSidebarHeight(), 100);
    const observer = new ResizeObserver(() => this.updateRightSidebarHeight());
    if (this.rightSidebarRef?.nativeElement) observer.observe(this.rightSidebarRef.nativeElement);
    window.addEventListener('resize', () => this.updateRightSidebarHeight());
  }

  ngOnDestroy(): void {
    if (this.exportTimer) clearTimeout(this.exportTimer);
  }

  private updateRightSidebarHeight(): void {
    if (window.innerWidth >= 1280 && this.rightSidebarRef?.nativeElement) {
      this.rightSidebarHeight.set(this.rightSidebarRef.nativeElement.offsetHeight);
    } else {
      this.rightSidebarHeight.set(undefined);
    }
  }

  prevMonth(): void { this.attendanceService.setCurrentMonth(new Date(this.currentMonth().getFullYear(), this.currentMonth().getMonth() - 1, 1)); }
  nextMonth(): void { this.attendanceService.setCurrentMonth(new Date(this.currentMonth().getFullYear(), this.currentMonth().getMonth() + 1, 1)); }
  toggleFilter(): void { this.isFilterOpen.update(v => !v); }
  toggleFilterOption(status: string): void {
    this.activeFilters.update(filters => filters.includes(status) ? filters.filter(s => s !== status) : [...filters, status]);
  }
  clearFilters(): void { this.activeFilters.set([]); }
  removeFilter(status: string): void { this.activeFilters.update(filters => filters.filter(s => s !== status)); }
  toggleExportMenu(): void { this.showExportMenu.update(v => !v); }
  setActiveLead(id: string): void { this.activeLeadId.set(id); }
  openLeaveModal(): void { console.log('Leave modal'); }
  openPunchModal(): void { console.log('Punch modal'); }
  toastInfo(msg: string): void { console.info(msg); }

  // Export methods (simplified – implement with XLSX, jsPDF as needed)
  exportCSV(): void { console.log('Export CSV'); this.showExportMenu.set(false); }
  exportExcel(): void { console.log('Export Excel'); this.showExportMenu.set(false); }
  exportPDF(): void { console.log('Export PDF'); this.showExportMenu.set(false); }
  printReport(): void { window.print(); }
}