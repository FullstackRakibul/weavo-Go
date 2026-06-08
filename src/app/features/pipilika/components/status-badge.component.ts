import { Component, ChangeDetectionStrategy, input, computed } from '@angular/core';
import { AttendanceStatus, LeaveStatus } from '../models/pipilika.model';

type BadgeStatus = AttendanceStatus | LeaveStatus;

interface BadgeStyle {
  label: string;
  wrap: string;
  dot: string;
}

/**
 * High-density status pill shared across attendance & leave views.
 * Renders a soft-tinted, bordered label keyed to the status matrix.
 */
@Component({
  selector: 'app-status-badge',
  standalone: true,
  imports: [],
  template: `
    <span
      class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium border tracking-tight whitespace-nowrap"
      [class]="style().wrap"
    >
      <span class="w-1.5 h-1.5 rounded-full" [class]="style().dot"></span>
      {{ style().label }}
    </span>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatusBadgeComponent {
  readonly status = input.required<BadgeStatus>();

  private static readonly MATRIX: Record<BadgeStatus, BadgeStyle> = {
    present: {
      label: 'Present',
      wrap: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
      dot: 'bg-emerald-500',
    },
    late: {
      label: 'Late',
      wrap: 'bg-amber-500/10 text-amber-500 border-amber-500/20',
      dot: 'bg-amber-500',
    },
    absent: {
      label: 'Absent',
      wrap: 'bg-rose-500/10 text-rose-500 border-rose-500/20',
      dot: 'bg-rose-500',
    },
    'half-day': {
      label: 'Half Day',
      wrap: 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20',
      dot: 'bg-yellow-500',
    },
    'on-leave': {
      label: 'On Leave',
      wrap: 'bg-blue-500/10 text-blue-500 border-blue-500/20',
      dot: 'bg-blue-500',
    },
    pending: {
      label: 'Pending',
      wrap: 'bg-amber-500/10 text-amber-500 border-amber-500/20',
      dot: 'bg-amber-500',
    },
    approved: {
      label: 'Approved',
      wrap: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
      dot: 'bg-emerald-500',
    },
    rejected: {
      label: 'Rejected',
      wrap: 'bg-rose-500/10 text-rose-500 border-rose-500/20',
      dot: 'bg-rose-500',
    },
  };

  private static readonly FALLBACK: BadgeStyle = {
    label: 'Unknown',
    wrap: 'bg-muted text-muted-foreground border-border',
    dot: 'bg-muted-foreground',
  };

  readonly style = computed<BadgeStyle>(
    () => StatusBadgeComponent.MATRIX[this.status()] ?? StatusBadgeComponent.FALLBACK
  );
}
