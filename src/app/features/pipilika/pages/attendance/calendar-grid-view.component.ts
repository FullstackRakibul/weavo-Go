import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { StatusConfig } from './attendance.config';
import { AttendanceDay } from './attendance.model';

@Component({
  selector: 'app-pl-calendar-grid-view',
  standalone: true,
  imports: [],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex-1 min-h-0 overflow-auto custom-scrollbar p-3 bg-muted/5">
      <div class="grid grid-cols-7 gap-px bg-border/40 border border-border/40 rounded-lg overflow-hidden shadow-sm">
        @for (d of weekdays; track d) {
          <div class="bg-muted/50 p-2 text-center text-[10px] font-bold text-muted-foreground/70 tracking-wider">{{ d }}</div>
        }
        @let offset = (allData[0]?.date?.getDay() || 0) === 0 ? 6 : ((allData[0]?.date?.getDay() ?? 1) - 1);
        @for (i of offsetArray(offset); track $index) { <div class="bg-background min-h-[100px]"></div> }
        @for (day of allData; track day.date) {
          @let isFiltered = filteredIds.has(day.date.toISOString());
          <div class="bg-background min-h-[100px] p-2 flex flex-col justify-between hover:bg-muted/10 transition-colors relative group" [class.opacity-30]="!isFiltered" [class.grayscale]="!isFiltered">
            <div class="flex items-center justify-between"><span class="text-xs font-bold" [class.text-muted-foreground]="day.status === 'Weekend'">{{ day.date.getDate() }}</span>@if (day.status !== 'Weekend') {<div class="w-1.5 h-1.5 rounded-full" [class]="StatusConfig[day.status].dot"></div>}</div>
            @if (isFiltered) {
              <div class="space-y-1 mt-2"><div class="text-[10px] font-medium px-1.5 py-0.5 rounded-sm truncate border" [class]="StatusConfig[day.status].bg + ' ' + StatusConfig[day.status].text + ' ' + StatusConfig[day.status].border + ' bg-opacity-20 border-opacity-30'">{{ day.status === 'Weekend' ? 'Off' : (day.leaveType || StatusConfig[day.status].label) }}</div>@if (day.status !== 'Weekend' && day.status !== 'Holiday' && day.status !== 'Absent') {<div class="flex items-center justify-between text-[9px] text-muted-foreground font-mono mt-1"><span>{{ day.workHrs }}</span></div>}</div>
            } @else { <div class="h-full flex items-center justify-center"><span class="text-[9px] text-muted-foreground/30 italic">Filtered</span></div> }
          </div>
        }
      </div>
    </div>
  `,
})
export class PlCalendarGridViewComponent {
  @Input() allData: AttendanceDay[] = [];
  @Input() filteredData: AttendanceDay[] = [];
  @Input() currentMonth: Date = new Date();

  readonly StatusConfig = StatusConfig;
  readonly weekdays = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

  get filteredIds(): Set<string> {
    return new Set(this.filteredData.map(d => d.date.toISOString()));
  }

  offsetArray(n: number): number[] {
    return Array.from({ length: n }, (_, i) => i);
  }
}
