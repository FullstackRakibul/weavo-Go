import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { DatePipe } from '@angular/common';
import { StatusConfig } from './attendance.config';
import { AttendanceDay } from './attendance.model';

@Component({
  selector: 'app-pl-list-view',
  standalone: true,
  imports: [DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex-1 min-h-0 overflow-auto custom-scrollbar">
      <table class="w-full text-left border-collapse min-w-max">
        <thead class="sticky top-0 z-10 bg-muted/50 backdrop-blur-sm text-[11px] uppercase font-semibold text-muted-foreground border-b border-border">
          <tr><th class="px-4 py-3 w-[150px]">Date</th><th class="px-4 py-3 w-[120px]">Status</th><th class="px-4 py-3">Shift Timing</th><th class="px-4 py-3 text-right">Work Hrs</th><th class="px-4 py-3 text-right">Overtime</th><th class="px-4 py-3">Breaks</th><th class="px-4 py-3">Allowances</th></tr>
        </thead>
        <tbody class="divide-y divide-border/40 bg-background">
          @for (day of data; track day.date) {
            @let cfg = StatusConfig[day.status];
            @let isWeekendOrHoliday = day.status === 'Weekend' || day.status === 'Holiday';
            <tr class="hover:bg-muted/30 transition-colors group">
              <td class="px-4 py-3"><div class="flex flex-col gap-0.5"><span class="text-sm font-medium text-foreground">{{ day.date | date:'dd MMM yyyy' }}</span><span class="text-xs text-muted-foreground">{{ day.date | date:'EEEE' }}</span></div></td>
              <td class="px-4 py-3"><span class="inline-flex items-center justify-center px-2.5 py-0.5 rounded-md text-[11px] font-medium border" [class]="cfg.bg + ' ' + cfg.text + ' ' + cfg.border + ' whitespace-nowrap'">{{ day.status === 'Weekend' ? 'Weekly Off' : (day.leaveType || cfg.label) }}</span></td>
              <td class="px-4 py-3">@if (!isWeekendOrHoliday) {<div class="text-xs font-mono text-foreground/80">{{ day.inTime || '--:--' }} <span class="text-muted-foreground mx-1">-</span> {{ day.outTime || '--:--' }}</div>} @else {<span class="text-xs text-muted-foreground/30 italic">-</span>}</td>
              <td class="px-4 py-3 text-right"><span class="text-xs font-mono font-medium text-foreground">{{ !isWeekendOrHoliday ? (day.workHrs || '--') : '-' }}</span></td>
              <td class="px-4 py-3 text-right"><span class="text-xs font-mono text-muted-foreground">{{ !isWeekendOrHoliday ? (day.overtime || '-') : '-' }}</span></td>
              <td class="px-4 py-3">@if (!isWeekendOrHoliday && day.breaks && day.breaks.length) {<div class="flex flex-wrap gap-1">@for (b of day.breaks; track b.type) {<span class="px-1.5 py-0.5 rounded bg-muted/50 border border-border/50 text-[10px] text-muted-foreground whitespace-nowrap">{{ b.type.charAt(0) }}: {{ b.duration }}</span>}</div>} @else {<span class="text-xs text-muted-foreground/30 italic">-</span>}</td>
              <td class="px-4 py-3">@if (!isWeekendOrHoliday && day.allowances && day.allowances.length) {<div class="flex flex-col gap-0.5">@for (a of day.allowances; track a) {<span class="text-[10px] text-foreground truncate max-w-[120px]">{{ extractAllowance(a) }}</span>}</div>} @else {<span class="text-xs text-muted-foreground/30 italic">-</span>}</td>
            </tr>
          }
          @if (data.length === 0) { <tr><td colspan="7" class="px-4 py-8 text-center text-xs text-muted-foreground">No records found matching your filters.</td></tr> }
        </tbody>
      </table>
    </div>
  `,
})
export class PlListViewComponent {
  @Input() data: AttendanceDay[] = [];
  readonly StatusConfig = StatusConfig;

  extractAllowance(value: string): string {
    return value.match(/\((\d+)\)\s*(.+)/)?.[2] ?? value;
  }
}
