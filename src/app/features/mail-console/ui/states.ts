import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { AlertCircle, LucideAngularModule, RefreshCw } from 'lucide-angular';
import { UI } from './mc-ui';

/** Card-shaped loading placeholder (no full-page spinner). */
@Component({
  selector: 'mc-skeleton',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div [class]="ui.card + ' p-5'" aria-busy="true" aria-label="Loading">
      <div class="mb-4 h-4 w-40 animate-pulse rounded bg-muted"></div>
      @for (r of rowsArray(); track $index) {
        <div class="mb-3 h-8 animate-pulse rounded bg-muted/70"></div>
      }
    </div>
  `,
})
export class McSkeletonComponent {
  readonly rows = input(4);
  protected readonly ui = UI;
  protected rowsArray(): number[] {
    return Array.from({ length: this.rows() }, (_, i) => i);
  }
}

/** Load error with Retry. */
@Component({
  selector: 'mc-load-error',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      role="alert"
      class="space-y-3 rounded-xl border border-red-200 bg-card p-5 text-xs dark:border-red-500/30"
    >
      <div class="flex items-start gap-2 text-red-700 dark:text-red-300">
        <lucide-icon [img]="AlertIcon" class="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <div>
          <div class="font-medium">{{ title() }}</div>
          <div class="mt-0.5 text-red-700/90 dark:text-red-300/90">{{ message() }}</div>
        </div>
      </div>
      <button type="button" [class]="ui.btnSoft" (click)="retry.emit()">
        <lucide-icon [img]="RetryIcon" class="h-3.5 w-3.5" aria-hidden="true" />
        Retry
      </button>
    </div>
  `,
})
export class McLoadErrorComponent {
  readonly title = input('Could not load this screen.');
  readonly message = input.required<string>();
  readonly retry = output<void>();
  protected readonly ui = UI;
  protected readonly AlertIcon = AlertCircle;
  protected readonly RetryIcon = RefreshCw;
}
