import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injectable,
  afterNextRender,
  effect,
  inject,
  signal,
  viewChild,
  Injector,
} from '@angular/core';
import { AlertTriangle, LucideAngularModule } from 'lucide-angular';
import { McBodyPortalDirective } from './feedback';
import { UI } from './mc-ui';

export interface ConfirmOptions {
  title: string;
  message: string;
  /** Extra lines, e.g. the clients that use a profile. */
  details?: string[];
  confirmLabel: string;
  cancelLabel?: string;
  tone?: 'danger' | 'default';
  /** Hide the confirm button (information only). */
  infoOnly?: boolean;
}

interface Pending extends ConfirmOptions {
  resolve: (ok: boolean) => void;
}

/** Promise-based confirm dialog for Mail Console (one at a time). */
@Injectable()
export class MailDialog {
  readonly current = signal<Pending | null>(null);

  confirm(options: ConfirmOptions): Promise<boolean> {
    this.current()?.resolve(false);
    return new Promise<boolean>((resolve) => this.current.set({ ...options, resolve }));
  }

  close(ok: boolean): void {
    const c = this.current();
    if (!c) return;
    this.current.set(null);
    c.resolve(ok);
  }
}

@Component({
  selector: 'mc-dialog-outlet',
  standalone: true,
  imports: [LucideAngularModule],
  hostDirectives: [McBodyPortalDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (dialog.current(); as d) {
      <div class="fixed inset-0 z-[95] flex items-center justify-center p-4">
        <div class="absolute inset-0 bg-black/40" (click)="dialog.close(false)" aria-hidden="true"></div>
        <div
          #panel
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="mc-dialog-title"
          aria-describedby="mc-dialog-message"
          (keydown)="onKey($event)"
          class="relative w-full max-w-md rounded-xl border border-border bg-card p-5 text-card-foreground shadow-card"
        >
          <div class="flex items-start gap-3">
            @if (d.tone === 'danger') {
              <div class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-300">
                <lucide-icon [img]="AlertIcon" class="h-4 w-4" aria-hidden="true" />
              </div>
            }
            <div class="min-w-0 space-y-2">
              <h2 id="mc-dialog-title" class="text-sm font-semibold text-foreground">{{ d.title }}</h2>
              <p id="mc-dialog-message" class="text-xs leading-relaxed text-muted-foreground">{{ d.message }}</p>
              @if (d.details?.length) {
                <ul class="list-disc space-y-0.5 pl-4 text-xs text-foreground">
                  @for (line of d.details; track $index) {
                    <li>{{ line }}</li>
                  }
                </ul>
              }
            </div>
          </div>
          <div class="mt-5 flex justify-end gap-2">
            <button type="button" data-autofocus [class]="ui.btnSoft" (click)="dialog.close(false)">
              {{ d.cancelLabel ?? (d.infoOnly ? 'Close' : 'Cancel') }}
            </button>
            @if (!d.infoOnly) {
              <button
                type="button"
                [class]="d.tone === 'danger' ? ui.btnDanger : ui.btnPrimary"
                (click)="dialog.close(true)"
              >
                {{ d.confirmLabel }}
              </button>
            }
          </div>
        </div>
      </div>
    }
  `,
})
export class McDialogOutletComponent {
  protected readonly dialog = inject(MailDialog);
  protected readonly ui = UI;
  protected readonly AlertIcon = AlertTriangle;
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');
  private readonly injector = inject(Injector);
  private returnFocus: HTMLElement | null = null;

  constructor() {
    effect(() => {
      const open = this.dialog.current() !== null;
      if (open) {
        this.returnFocus = document.activeElement as HTMLElement | null;
        // Focus Cancel first: the safe choice for destructive actions.
        afterNextRender(
          () => this.panel()?.nativeElement.querySelector<HTMLElement>('[data-autofocus]')?.focus(),
          { injector: this.injector },
        );
      } else if (this.returnFocus) {
        const el = this.returnFocus;
        this.returnFocus = null;
        queueMicrotask(() => el.isConnected && el.focus());
      }
    });
  }

  protected onKey(e: KeyboardEvent): void {
    if (e.key === 'Escape') {
      e.stopPropagation();
      this.dialog.close(false);
      return;
    }
    if (e.key !== 'Tab') return;
    const panel = this.panel()?.nativeElement;
    if (!panel) return;
    const items = Array.from(panel.querySelectorAll<HTMLElement>('button:not([disabled]), [href], input, select, textarea'));
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }
}
