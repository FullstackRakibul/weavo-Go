/**
 * ══════════════════════════════════════════════════════════════════
 * AGENT CHAT (floating)
 *
 * Bottom-right command bubble for the Co-Worker Agent. Collapsed it
 * is a single sparkle button with an attention badge; expanded it is
 * a chat panel with transcript, applicable suggestions and a command
 * input.
 *
 * STACKING: the host element portals itself into <body> on
 * ngAfterViewInit (same pattern as MessagesPanelComponent) so the
 * fixed panel competes at the document root instead of being trapped
 * inside the page/tab stacking context.
 * ══════════════════════════════════════════════════════════════════
 */
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  effect,
  inject,
  model,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  LucideAngularModule,
  Bot,
  Minimize2,
  Send,
  Sparkles,
  X,
} from 'lucide-angular';
import { AgentSuggestion } from '../../models/agent.model';
import { CoWorkerAgentService } from '../../services/co-worker-agent.service';
import { AgentSuggestionComponent } from './agent-suggestion.component';

const QUICK_PROMPTS: readonly string[] = [
  'What is urgent?',
  'Show me tasks for Finance',
  'What should I work on next?',
  'Summarize Compliance',
];

@Component({
  selector: 'app-agent-chat',
  standalone: true,
  imports: [FormsModule, LucideAngularModule, AgentSuggestionComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- Collapsed bubble -->
    @if (!open()) {
      <button
        type="button"
        (click)="open.set(true)"
        class="fixed bottom-20 right-4 z-[70] flex h-12 w-12 min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full border border-border bg-primary text-primary-foreground shadow-lg transition-transform hover:scale-105 active:scale-95 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 md:bottom-6 md:right-6"
        aria-label="Open the project co-worker agent"
      >
        <lucide-icon [img]="SparklesIcon" [size]="18" aria-hidden="true"></lucide-icon>
        @if (agent.attentionCount() > 0) {
          <span
            class="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-background bg-rose-500 px-1 text-[10px] font-bold text-white"
          >
            {{ agent.attentionCount() }}
          </span>
        }
      </button>
    }

    <!-- Expanded panel -->
    @if (open()) {
      <div
        class="fixed bottom-20 right-4 z-[70] flex max-h-[min(32rem,calc(100dvh-11rem))] w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-xl border border-border bg-card shadow-card md:bottom-6 md:right-6 md:max-h-[min(32rem,calc(100dvh-6rem))] md:w-[22rem]"
        role="dialog"
        aria-label="Project co-worker agent"
      >
        <!-- Header -->
        <header
          class="flex shrink-0 items-center justify-between gap-2 border-b border-border bg-background px-3 py-2"
        >
          <div class="flex min-w-0 items-center gap-2">
            <span
              class="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground"
            >
              <lucide-icon [img]="BotIcon" [size]="14" aria-hidden="true"></lucide-icon>
            </span>
            <div class="min-w-0">
              <p class="truncate text-xs font-semibold text-foreground">Project Co-Worker</p>
              <p class="truncate text-[10px] text-muted-foreground">
                {{ agent.thinking() ? 'Thinking…' : 'Reads your live board' }}
              </p>
            </div>
          </div>
          <div class="flex shrink-0 items-center gap-0.5">
            <button
              type="button"
              (click)="open.set(false)"
              class="cursor-pointer rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              aria-label="Minimize agent chat"
            >
              <lucide-icon [img]="Minimize2Icon" [size]="14" aria-hidden="true"></lucide-icon>
            </button>
            <button
              type="button"
              (click)="close()"
              class="cursor-pointer rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              aria-label="Close agent chat"
            >
              <lucide-icon [img]="XIcon" [size]="14" aria-hidden="true"></lucide-icon>
            </button>
          </div>
        </header>

        <!-- Transcript -->
        <div #scrollBox class="flex-1 space-y-3 overflow-y-auto px-3 py-3" aria-live="polite">
          @for (message of agent.messages(); track message.id) {
            <div
              class="flex flex-col gap-1"
              [class]="message.role === 'user' ? 'items-end' : 'items-start'"
            >
              <div
                class="max-w-[85%] rounded-lg px-2.5 py-2 text-[11px] leading-relaxed"
                [class]="
                  message.role === 'user'
                    ? 'bg-primary text-primary-foreground'
                    : 'border border-border bg-muted/50 text-foreground'
                "
              >
                {{ message.text }}
              </div>
              <span class="px-1 text-[9px] text-muted-foreground/70">{{ message.at }}</span>

              @if (message.suggestions.length > 0) {
                <div class="mt-0.5 w-full space-y-1.5">
                  @for (suggestion of message.suggestions; track suggestion.id) {
                    <app-agent-suggestion
                      [suggestion]="suggestion"
                      (apply)="applySuggestion($event)"
                      (dismiss)="agent.dismissSuggestion($event)"
                    />
                  }
                </div>
              }
            </div>
          }
        </div>

        <!-- Quick prompts -->
        <div class="flex shrink-0 flex-wrap gap-1.5 border-t border-border px-3 py-2">
          @for (prompt of quickPrompts; track prompt) {
            <button
              type="button"
              (click)="send(prompt)"
              class="cursor-pointer rounded-full border border-border bg-background px-2 py-1 text-[10px] font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
            >
              {{ prompt }}
            </button>
          }
        </div>

        <!-- Composer -->
        <form
          class="flex shrink-0 items-center gap-2 border-t border-border bg-background px-3 py-2"
          (submit)="submit($event)"
        >
          <input
            type="text"
            name="agentCommand"
            [(ngModel)]="draft"
            placeholder="Ask or command the agent…"
            aria-label="Message the co-worker agent"
            class="h-9 min-w-0 flex-1 rounded-md border border-input bg-background px-2.5 text-xs text-foreground placeholder:text-muted-foreground/60 focus:border-primary/40 focus:outline-none focus:ring-1 focus:ring-ring"
          />
          <button
            type="submit"
            [disabled]="draft.trim().length === 0"
            class="flex h-9 w-9 min-h-9 shrink-0 cursor-pointer items-center justify-center rounded-md bg-primary text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            aria-label="Send message"
          >
            <lucide-icon [img]="SendIcon" [size]="14" aria-hidden="true"></lucide-icon>
          </button>
        </form>
      </div>
    }
  `,
  styles: [':host { display: contents; }'],
})
export class AgentChatComponent implements AfterViewInit, OnDestroy {
  readonly agent = inject(CoWorkerAgentService);
  private readonly hostEl = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Two-way bound so the sidebar can pop the panel open */
  readonly open = model<boolean>(false);

  /** Composer text (plain field — bound with ngModel) */
  draft = '';
  readonly quickPrompts = QUICK_PROMPTS;

  readonly SparklesIcon = Sparkles;
  readonly BotIcon = Bot;
  readonly SendIcon = Send;
  readonly XIcon = X;
  readonly Minimize2Icon = Minimize2;

  private readonly scrollBox = viewChild<ElementRef<HTMLDivElement>>('scrollBox');

  constructor() {
    // Keep the transcript pinned to the newest message
    effect(() => {
      this.agent.messages();
      const box = this.scrollBox()?.nativeElement;
      if (!box) return;
      queueMicrotask(() => {
        box.scrollTop = box.scrollHeight;
      });
    });
  }

  ngAfterViewInit(): void {
    // Portal into <body> so the fixed panel is not trapped by an
    // ancestor stacking context (see skill.md § stacking rule).
    document.body.appendChild(this.hostEl.nativeElement);
  }

  ngOnDestroy(): void {
    this.hostEl.nativeElement.remove();
  }

  submit(event: Event): void {
    event.preventDefault();
    this.send(this.draft);
  }

  send(text: string): void {
    const value = text.trim();
    if (!value) return;
    this.agent.ask(value);
    this.draft = '';
    this.open.set(true);
  }

  applySuggestion(suggestion: AgentSuggestion): void {
    this.agent.applySuggestion(suggestion);
  }

  close(): void {
    this.open.set(false);
  }
}
