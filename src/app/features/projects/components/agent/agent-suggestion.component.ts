/**
 * ══════════════════════════════════════════════════════════════════
 * AGENT SUGGESTION
 *
 * Presentational card for a single Co-Worker Agent recommendation.
 * Emits `apply` (mutates the board through the agent service) or
 * `dismiss`. Reused by the sidebar panel and the floating chat.
 * ══════════════════════════════════════════════════════════════════
 */
import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import {
  LucideAngularModule,
  Check,
  CircleAlert,
  Target,
  TriangleAlert,
  UserPlus,
  X,
} from 'lucide-angular';
import { AgentSuggestion, AgentSuggestionKind } from '../../models/agent.model';
import { LucideIconType } from '../../../../core/models/module.model';

@Component({
  selector: 'app-agent-suggestion',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article
      class="group rounded-md border border-border bg-card p-2.5 shadow-sm transition-colors hover:border-primary/40"
      [attr.aria-label]="'Agent suggestion: ' + suggestion().title"
    >
      <div class="flex items-start gap-2">
        <span
          class="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border"
          [class]="toneClass()"
        >
          <lucide-icon [img]="kindIcon()" [size]="12" aria-hidden="true"></lucide-icon>
        </span>

        <div class="min-w-0 flex-1">
          <p class="truncate text-xs font-semibold text-foreground">{{ suggestion().title }}</p>
          <p class="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
            {{ suggestion().rationale }}
          </p>
        </div>

        <button
          type="button"
          (click)="dismiss.emit(suggestion().id)"
          class="shrink-0 cursor-pointer rounded p-1 text-muted-foreground/60 transition-colors hover:bg-muted hover:text-foreground"
          [attr.aria-label]="'Dismiss suggestion ' + suggestion().title"
        >
          <lucide-icon [img]="XIcon" [size]="12" aria-hidden="true"></lucide-icon>
        </button>
      </div>

      <div class="mt-2 flex items-center justify-between gap-2 pl-8">
        <span class="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
          {{ suggestion().taskId }}
        </span>
        <button
          type="button"
          (click)="apply.emit(suggestion())"
          class="inline-flex h-7 min-h-7 cursor-pointer items-center gap-1.5 rounded-md bg-primary px-2.5 text-[11px] font-medium text-primary-foreground shadow-sm transition-opacity hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1"
          [attr.aria-label]="suggestion().actionLabel + ' — ' + suggestion().title"
        >
          <lucide-icon [img]="CheckIcon" [size]="12" aria-hidden="true"></lucide-icon>
          {{ suggestion().actionLabel }}
        </button>
      </div>
    </article>
  `,
  styles: [':host { display: block; }'],
})
export class AgentSuggestionComponent {
  readonly suggestion = input.required<AgentSuggestion>();

  readonly apply = output<AgentSuggestion>();
  readonly dismiss = output<string>();

  readonly XIcon = X;
  readonly CheckIcon = Check;

  private readonly icons: Record<AgentSuggestionKind, LucideIconType> = {
    focus: Target,
    delegate: UserPlus,
    escalate: TriangleAlert,
    unblock: CircleAlert,
  };

  private readonly tones: Record<AgentSuggestionKind, string> = {
    focus: 'border-blue-500/20 bg-blue-500/10 text-blue-600 dark:text-blue-400',
    delegate: 'border-violet-500/20 bg-violet-500/10 text-violet-600 dark:text-violet-400',
    escalate: 'border-rose-500/20 bg-rose-500/10 text-rose-600 dark:text-rose-400',
    unblock: 'border-amber-500/20 bg-amber-500/10 text-amber-600 dark:text-amber-400',
  };

  readonly kindIcon = computed<LucideIconType>(() => this.icons[this.suggestion().kind]);
  readonly toneClass = computed<string>(() => this.tones[this.suggestion().kind]);
}
