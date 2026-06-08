import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { LucideAngularModule, Target, Timer, CircleAlert, CalendarCheck, ArrowUpRight, ArrowDownRight } from 'lucide-angular';
import { LucideIconType } from '../../../../core/models/module.model';

type StatIcon = 'Target' | 'Timer' | 'CircleAlert' | 'CalendarCheck';

@Component({
  selector: 'app-pl-stat-card',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="bg-card border border-border rounded-lg px-4 py-3 flex flex-col justify-between hover:border-primary/50 transition-colors duration-200 h-full min-h-[80px] shadow-sm">
      <div class="flex items-center justify-between w-full mb-1">
        <p class="text-xs font-medium text-muted-foreground uppercase tracking-wider">{{ label }}</p>
        <div class="w-6 h-6 rounded-full bg-muted flex items-center justify-center border border-border shrink-0">
          <lucide-icon [img]="getIcon()" [size]="14" strokeWidth="1.5"></lucide-icon>
        </div>
      </div>
      <div>
        <h3 class="text-xl sm:text-2xl font-bold text-foreground tracking-tight leading-none mb-1">{{ value }}</h3>
        <div class="flex items-center gap-1 text-[11px] font-medium leading-none" [class.text-emerald-600]="trend === 'up'" [class.text-rose-600]="trend === 'down'">
          <lucide-icon [img]="trend === 'up' ? ArrowUpRightIcon : ArrowDownRightIcon" [size]="12"></lucide-icon>
          <span>{{ change }} vs last month</span>
        </div>
      </div>
    </div>
  `,
})
export class PlStatCardComponent {
  @Input() label = '';
  @Input() value = '';
  @Input() change = '';
  @Input() trend: 'up' | 'down' = 'up';
  @Input() icon: StatIcon = 'Target';

  readonly TargetIcon = Target;
  readonly TimerIcon = Timer;
  readonly CircleAlertIcon = CircleAlert;
  readonly CalendarCheckIcon = CalendarCheck;
  readonly ArrowUpRightIcon = ArrowUpRight;
  readonly ArrowDownRightIcon = ArrowDownRight;

  getIcon(): LucideIconType {
    const map: Record<StatIcon, LucideIconType> = {
      Target: this.TargetIcon,
      Timer: this.TimerIcon,
      CircleAlert: this.CircleAlertIcon,
      CalendarCheck: this.CalendarCheckIcon,
    };
    return map[this.icon] ?? this.TargetIcon;
  }
}
