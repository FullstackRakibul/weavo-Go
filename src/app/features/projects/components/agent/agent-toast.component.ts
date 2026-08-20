/**
 * ══════════════════════════════════════════════════════════════════
 * AGENT TOAST
 *
 * Stacked confirmations for actions the Co-Worker Agent applied.
 * Portals into <body> (same reason as AgentChatComponent) and sits
 * just above the floating chat bubble.
 * ══════════════════════════════════════════════════════════════════
 */
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  computed,
  inject,
} from '@angular/core';
import { LucideAngularModule, Check, Info, TriangleAlert, X } from 'lucide-angular';
import { AgentToastTone } from '../../models/agent.model';
import { LucideIconType } from '../../../../core/models/module.model';
import { CoWorkerAgentService } from '../../services/co-worker-agent.service';

const TONE_CLASS: Readonly<Record<AgentToastTone, string>> = {
  success: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  info: 'border-border bg-card text-foreground',
  warning: 'border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400',
};

const TONE_ICON: Readonly<Record<AgentToastTone, LucideIconType>> = {
  success: Check,
  info: Info,
  warning: TriangleAlert,
};

@Component({
  selector: 'app-agent-toast',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (toasts().length > 0) {
      <div
        class="fixed bottom-36 right-4 z-[75] flex w-[calc(100vw-2rem)] flex-col gap-2 md:bottom-24 md:right-6 md:w-[20rem]"
        role="status"
        aria-live="polite"
      >
        @for (toast of toasts(); track toast.id) {
          <div
            class="flex items-start gap-2 rounded-lg border px-3 py-2 shadow-card backdrop-blur-sm"
            [class]="toneClass(toast.tone)"
          >
            <lucide-icon
              [img]="toneIcon(toast.tone)"
              [size]="13"
              class="mt-0.5 shrink-0"
              aria-hidden="true"
            ></lucide-icon>
            <p class="min-w-0 flex-1 text-[11px] leading-relaxed">{{ toast.text }}</p>
            <button
              type="button"
              (click)="agent.dismissToast(toast.id)"
              class="shrink-0 cursor-pointer rounded p-0.5 opacity-60 transition-opacity hover:opacity-100"
              aria-label="Dismiss notification"
            >
              <lucide-icon [img]="XIcon" [size]="12" aria-hidden="true"></lucide-icon>
            </button>
          </div>
        }
      </div>
    }
  `,
  styles: [':host { display: contents; }'],
})
export class AgentToastComponent implements AfterViewInit, OnDestroy {
  readonly agent = inject(CoWorkerAgentService);
  private readonly hostEl = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Newest three notifications only — keeps the stack readable */
  readonly toasts = computed(() => this.agent.toasts().slice(-3));

  readonly XIcon = X;

  ngAfterViewInit(): void {
    document.body.appendChild(this.hostEl.nativeElement);
  }

  ngOnDestroy(): void {
    this.hostEl.nativeElement.remove();
  }

  toneClass(tone: AgentToastTone): string {
    return TONE_CLASS[tone];
  }

  toneIcon(tone: AgentToastTone): LucideIconType {
    return TONE_ICON[tone];
  }
}
