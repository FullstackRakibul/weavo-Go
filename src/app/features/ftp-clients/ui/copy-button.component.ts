import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { Check, Link2, Copy, LucideAngularModule } from 'lucide-angular';
import { FtpFeedbackService } from './ftp-feedback.service';

/**
 * Icon (or labelled) button that copies `value` and swaps to a check for 1.5s.
 * `icon="link"` for public URLs, `icon="copy"` for paths.
 */
@Component({
  selector: 'ftp-copy-button',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      type="button"
      [attr.aria-label]="label()"
      [title]="label()"
      (click)="onCopy($event)"
      [class]="
        'inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md transition-colors cursor-pointer ' +
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background ' +
        (text()
          ? 'h-8 border border-border bg-background px-2.5 text-[13px] font-medium text-foreground hover:bg-muted'
          : 'h-8 w-8 text-muted-foreground hover:bg-muted hover:text-foreground') +
        (copied() ? ' !text-emerald-700 dark:!text-emerald-400' : '')
      "
    >
      <lucide-icon [img]="copied() ? CheckIcon : icon() === 'link' ? LinkIcon : CopyIcon" class="h-4 w-4" />
      @if (text()) {
        <span>{{ copied() ? 'Copied' : text() }}</span>
      }
    </button>
  `,
})
export class CopyButtonComponent {
  private readonly feedback = inject(FtpFeedbackService);

  readonly value = input.required<string>();
  readonly label = input('Copy link');
  readonly text = input<string>('');
  readonly icon = input<'link' | 'copy'>('link');
  readonly toastMessage = input('Link copied');

  protected readonly copied = signal(false);
  private timer: ReturnType<typeof setTimeout> | null = null;

  protected readonly CheckIcon = Check;
  protected readonly LinkIcon = Link2;
  protected readonly CopyIcon = Copy;

  protected async onCopy(event: Event): Promise<void> {
    event.stopPropagation();
    const ok = await this.feedback.copy(this.value(), this.toastMessage());
    if (!ok) return;
    this.copied.set(true);
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => this.copied.set(false), 1500);
  }
}
