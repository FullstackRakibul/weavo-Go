import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  Injectable,
  OnDestroy,
  inject,
  signal,
} from '@angular/core';
import { AlertCircle, Check, LucideAngularModule } from 'lucide-angular';

/** Moves the host to <body> so overlays escape the tab and header stacking contexts. */
@Directive({ selector: '[mcBodyPortal]', standalone: true })
export class McBodyPortalDirective implements AfterViewInit, OnDestroy {
  private readonly el = inject(ElementRef<HTMLElement>);
  ngAfterViewInit(): void {
    document.body.appendChild(this.el.nativeElement);
  }
  ngOnDestroy(): void {
    this.el.nativeElement.remove();
  }
}

export interface McToast {
  id: number;
  message: string;
  tone: 'success' | 'error';
}

/**
 * Toasts and clipboard for Mail Console. Messages are fixed text written
 * here or by the pages: never a token, secret or request value.
 */
@Injectable()
export class MailFeedback {
  readonly toasts = signal<McToast[]>([]);
  private seq = 0;

  toast(message: string, tone: McToast['tone'] = 'success'): void {
    const id = ++this.seq;
    this.toasts.update((t) => [...t.slice(-2), { id, message, tone }]);
    setTimeout(() => this.toasts.update((t) => t.filter((x) => x.id !== id)), tone === 'error' ? 5000 : 2200);
  }

  /** `what` names the value ("Token"), never the value itself. */
  async copy(text: string, what: string): Promise<boolean> {
    let ok = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        ok = true;
      }
    } catch {
      ok = false;
    }
    if (!ok) ok = copyWithTextarea(text);
    this.toast(ok ? `${what} copied` : `Couldn't copy ${what.toLowerCase()}. Select it and copy by hand.`, ok ? 'success' : 'error');
    return ok;
  }
}

function copyWithTextarea(text: string): boolean {
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

@Component({
  selector: 'mc-toast-outlet',
  standalone: true,
  imports: [LucideAngularModule],
  hostDirectives: [McBodyPortalDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'pointer-events-none fixed bottom-4 left-1/2 z-[90] flex -translate-x-1/2 flex-col items-center gap-2' },
  template: `
    <div aria-live="polite" class="contents">
      @for (t of feedback.toasts(); track t.id) {
        <div
          role="status"
          class="pointer-events-auto flex items-center gap-2 rounded-lg bg-foreground px-3.5 py-2 text-xs font-medium text-background shadow-card"
        >
          <lucide-icon
            [img]="t.tone === 'error' ? AlertIcon : CheckIcon"
            aria-hidden="true"
            [class]="'h-4 w-4 ' + (t.tone === 'error' ? 'text-red-300 dark:text-red-600' : 'text-emerald-300 dark:text-emerald-600')"
          />
          {{ t.message }}
        </div>
      }
    </div>
  `,
})
export class McToastOutletComponent {
  protected readonly feedback = inject(MailFeedback);
  protected readonly CheckIcon = Check;
  protected readonly AlertIcon = AlertCircle;
}
