import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  OnDestroy,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { LucideAngularModule, MoreHorizontal } from 'lucide-angular';
import type { LucideIconType } from '../../../core/models/module.model';

/**
 * Moves the host element to <body> so fixed overlays escape the tab-content
 * and header stacking contexts (see CLAUDE.md "Header Stacking Context").
 * Restores focus to the previously focused element on destroy.
 */
@Directive({ selector: '[ftpBodyPortal]', standalone: true })
export class BodyPortalDirective implements AfterViewInit, OnDestroy {
  private readonly el = inject(ElementRef<HTMLElement>);
  private readonly previousFocus = document.activeElement as HTMLElement | null;

  ngAfterViewInit(): void {
    document.body.appendChild(this.el.nativeElement);
  }

  ngOnDestroy(): void {
    this.el.nativeElement.remove();
    this.previousFocus?.focus?.();
  }
}

export interface FtpMenuItem {
  id: string;
  label: string;
  icon: LucideIconType;
}

/** Overflow ("…") menu: Esc / outside click closes; arrow keys move focus. */
@Component({
  selector: 'ftp-menu',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'relative inline-flex',
    '(document:click)': 'onDocClick($event)',
    '(keydown.escape)': 'close(true)',
  },
  template: `
    <button
      type="button"
      #trigger
      [attr.aria-label]="label()"
      [title]="label()"
      aria-haspopup="menu"
      [attr.aria-expanded]="open()"
      (click)="toggle($event)"
      [class]="
        'inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors cursor-pointer hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ' +
        triggerClass()
      "
    >
      <lucide-icon [img]="MoreIcon" class="h-4 w-4" />
    </button>
    @if (open()) {
      <div
        role="menu"
        (keydown)="onMenuKey($event)"
        class="absolute right-0 top-full z-30 mt-1 min-w-44 rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-card"
      >
        @for (item of items(); track item.id) {
          <button
            type="button"
            role="menuitem"
            (click)="pick($event, item.id)"
            class="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[13px] hover:bg-muted focus-visible:bg-muted focus-visible:outline-none cursor-pointer"
          >
            <lucide-icon [img]="item.icon" class="h-4 w-4 text-muted-foreground" />
            {{ item.label }}
          </button>
        }
      </div>
    }
  `,
})
export class FtpMenuComponent {
  private readonly host = inject(ElementRef<HTMLElement>);

  readonly items = input.required<readonly FtpMenuItem[]>();
  readonly label = input('More actions');
  readonly triggerClass = input('');
  readonly picked = output<string>();

  protected readonly open = signal(false);
  protected readonly MoreIcon = MoreHorizontal;

  protected toggle(event: Event): void {
    event.stopPropagation();
    this.open.update((v) => !v);
    if (this.open()) {
      queueMicrotask(() => this.menuButtons()[0]?.focus());
    }
  }

  protected pick(event: Event, id: string): void {
    event.stopPropagation();
    this.close(true);
    this.picked.emit(id);
  }

  close(refocus = false): void {
    if (!this.open()) return;
    this.open.set(false);
    if (refocus) this.host.nativeElement.querySelector('button')?.focus();
  }

  protected onDocClick(event: Event): void {
    if (!this.host.nativeElement.contains(event.target as Node)) this.close();
  }

  protected onMenuKey(event: KeyboardEvent): void {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    const buttons = this.menuButtons();
    const i = buttons.indexOf(document.activeElement as HTMLButtonElement);
    const next = event.key === 'ArrowDown' ? (i + 1) % buttons.length : (i - 1 + buttons.length) % buttons.length;
    buttons[next]?.focus();
  }

  private menuButtons(): HTMLButtonElement[] {
    return Array.from(this.host.nativeElement.querySelectorAll('[role="menuitem"]'));
  }
}
