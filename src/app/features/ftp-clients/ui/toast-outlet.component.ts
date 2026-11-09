import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AlertCircle, Check, Info, LucideAngularModule } from 'lucide-angular';
import { BodyPortalDirective } from './overlay';
import { FtpFeedbackService } from './ftp-feedback.service';

@Component({
  selector: 'ftp-toast-outlet',
  standalone: true,
  imports: [LucideAngularModule],
  hostDirectives: [BodyPortalDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'pointer-events-none fixed bottom-4 left-1/2 z-[90] flex -translate-x-1/2 flex-col items-center gap-2' },
  template: `
    <div aria-live="polite" class="contents">
      @for (t of feedback.toasts(); track t.id) {
        <div
          role="status"
          class="pointer-events-auto flex items-center gap-2 rounded-lg bg-foreground px-3.5 py-2 text-[13px] font-medium text-background shadow-card"
        >
          <lucide-icon
            [img]="t.tone === 'error' ? AlertIcon : t.tone === 'info' ? InfoIcon : CheckIcon"
            [class]="'h-4 w-4 ' + (t.tone === 'error' ? 'text-rose-300 dark:text-rose-600' : t.tone === 'success' ? 'text-emerald-300 dark:text-emerald-600' : '')"
          />
          {{ t.message }}
        </div>
      }
    </div>
  `,
})
export class ToastOutletComponent {
  protected readonly feedback = inject(FtpFeedbackService);
  protected readonly CheckIcon = Check;
  protected readonly AlertIcon = AlertCircle;
  protected readonly InfoIcon = Info;
}
