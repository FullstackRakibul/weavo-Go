/**
 * ══════════════════════════════════════════════════════════════════
 * AGENT SIDEBAR
 *
 * The "Co-Worker Agent" section of the Task Manager workspace
 * sidebar (rendered directly under Reports).
 *
 * Per project it shows live health — progress, overdue count and the
 * allocated team — plus two agent actions:
 *   • Summarize → natural-language project summary
 *   • Suggest   → actionable recommendations that can be applied
 *
 * A compact "Quick Ask" command bar sits at the bottom and shares the
 * same parser as the floating chat.
 * ══════════════════════════════════════════════════════════════════
 */
import { ChangeDetectionStrategy, Component, computed, inject, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  LucideAngularModule,
  ChevronDown,
  ChevronRight,
  Lightbulb,
  Send,
  Sparkles,
  TriangleAlert,
  Users,
  Wand,
} from 'lucide-angular';
import { AgentSuggestion } from '../../models/agent.model';
import { Project } from '../../models/task.model';
import { CoWorkerAgentService } from '../../services/co-worker-agent.service';
import { TaskBoardService } from '../../services/task-board.service';
import { AgentSuggestionComponent } from './agent-suggestion.component';

@Component({
  selector: 'app-agent-sidebar',
  standalone: true,
  imports: [FormsModule, LucideAngularModule, AgentSuggestionComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="mt-5" aria-labelledby="co-worker-agent-heading">
      <!-- Section header -->
      <button
        type="button"
        (click)="expanded.set(!expanded())"
        class="mb-2 flex w-full cursor-pointer items-center justify-between rounded-md px-2 py-1 text-left transition-colors hover:bg-muted/60"
        [attr.aria-expanded]="expanded()"
        aria-controls="co-worker-agent-body"
      >
        <span class="flex items-center gap-2">
          <lucide-icon
            [img]="SparklesIcon"
            [size]="13"
            class="text-primary"
            aria-hidden="true"
          ></lucide-icon>
          <span
            id="co-worker-agent-heading"
            class="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground"
          >
            Co-Worker Agent
          </span>
        </span>
        <span class="flex items-center gap-1.5">
          @if (agent.attentionCount() > 0) {
            <span
              class="rounded-full border border-rose-500/20 bg-rose-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-rose-600 dark:text-rose-400"
              [attr.aria-label]="agent.attentionCount() + ' items need attention'"
            >
              {{ agent.attentionCount() }}
            </span>
          }
          <lucide-icon
            [img]="expanded() ? ChevronDownIcon : ChevronRightIcon"
            [size]="14"
            class="text-muted-foreground"
            aria-hidden="true"
          ></lucide-icon>
        </span>
      </button>

      @if (expanded()) {
        <div id="co-worker-agent-body" class="space-y-1.5">
          @for (project of projects(); track project.id) {
            @let health = agent.health()[project.id];
            @let isOpen = openProjectId() === project.id;

            <div
              class="rounded-md border transition-colors"
              [class]="isOpen ? 'border-primary/30 bg-muted/40' : 'border-border/60 bg-card'"
            >
              <!-- Project row -->
              <button
                type="button"
                (click)="toggleProject(project.id)"
                class="flex w-full cursor-pointer flex-col gap-1.5 rounded-md px-2.5 py-2 text-left transition-colors hover:bg-muted/60"
                [attr.aria-expanded]="isOpen"
                [attr.aria-label]="'Co-worker insights for ' + project.name"
              >
                <span class="flex items-center gap-2">
                  <span class="h-2 w-2 shrink-0 rounded-full" [class]="project.color"></span>
                  <span class="min-w-0 flex-1 truncate text-xs font-medium text-foreground">
                    {{ project.name }}
                  </span>
                  @if (health.overdue > 0) {
                    <span
                      class="flex shrink-0 items-center gap-1 rounded-full border border-rose-500/20 bg-rose-500/10 px-1.5 py-0.5 text-[10px] font-medium text-rose-600 dark:text-rose-400"
                    >
                      <lucide-icon
                        [img]="TriangleAlertIcon"
                        [size]="9"
                        aria-hidden="true"
                      ></lucide-icon>
                      {{ health.overdue }}
                    </span>
                  }
                  <span class="shrink-0 text-[10px] font-medium text-muted-foreground">
                    {{ health.progress }}%
                  </span>
                </span>

                <!-- Progress bar -->
                <span class="block h-1 w-full overflow-hidden rounded-full bg-muted">
                  <span
                    class="block h-full rounded-full transition-all duration-500"
                    [class]="project.color"
                    [style.width.%]="health.progress"
                  ></span>
                </span>

                <span class="flex items-center justify-between">
                  <span class="text-[10px] text-muted-foreground">
                    {{ health.completed }}/{{ health.total }} done · capacity {{ health.capacity }}%
                  </span>
                  <span class="flex items-center -space-x-1.5">
                    @for (member of board.membersOfProject(project.id); track member.id) {
                      <span
                        class="flex h-4 w-4 items-center justify-center rounded-full border text-[8px] font-semibold"
                        [class]="member.accent"
                        [title]="member.name + ' — ' + member.role"
                      >
                        {{ member.initials }}
                      </span>
                    }
                  </span>
                </span>
              </button>

              <!-- Expanded body -->
              @if (isOpen) {
                <div class="space-y-2 border-t border-border/60 px-2.5 py-2">
                  <div class="flex items-center gap-1.5">
                    <button
                      type="button"
                      (click)="summarize(project.id)"
                      class="inline-flex h-7 min-h-7 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-border bg-background px-2 text-[11px] font-medium text-foreground transition-colors hover:bg-muted"
                      [attr.aria-label]="'Summarize ' + project.name"
                    >
                      <lucide-icon [img]="WandIcon" [size]="12" aria-hidden="true"></lucide-icon>
                      Summarize
                    </button>
                    <button
                      type="button"
                      (click)="suggest(project.id)"
                      class="inline-flex h-7 min-h-7 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-border bg-background px-2 text-[11px] font-medium text-foreground transition-colors hover:bg-muted"
                      [attr.aria-label]="'Suggest next actions for ' + project.name"
                    >
                      <lucide-icon
                        [img]="LightbulbIcon"
                        [size]="12"
                        aria-hidden="true"
                      ></lucide-icon>
                      Suggest
                    </button>
                  </div>

                  <!-- Summary -->
                  @let summary = agent.summaries()[project.id];
                  @if (summary) {
                    <div
                      class="rounded-md border border-border/60 bg-background p-2.5"
                      role="status"
                    >
                      <p class="text-[11px] font-medium leading-relaxed text-foreground">
                        {{ summary.headline }}
                      </p>
                      <ul class="mt-1.5 space-y-1">
                        @for (bullet of summary.bullets; track bullet) {
                          <li
                            class="flex gap-1.5 text-[10px] leading-relaxed text-muted-foreground"
                          >
                            <span class="mt-1 h-1 w-1 shrink-0 rounded-full bg-muted-foreground/50"></span>
                            <span>{{ bullet }}</span>
                          </li>
                        }
                      </ul>
                      <p class="mt-1.5 text-[9px] uppercase tracking-wider text-muted-foreground/70">
                        Generated {{ summary.generatedAt }}
                      </p>
                    </div>
                  }

                  <!-- Suggestions -->
                  @let list = agent.suggestions()[project.id];
                  @if (list && list.length > 0) {
                    <div class="space-y-1.5">
                      @for (suggestion of list; track suggestion.id) {
                        <app-agent-suggestion
                          [suggestion]="suggestion"
                          (apply)="applySuggestion($event)"
                          (dismiss)="agent.dismissSuggestion($event)"
                        />
                      }
                    </div>
                  } @else if (list) {
                    <p class="px-1 text-[10px] italic text-muted-foreground">
                      Nothing to recommend — this project is under control.
                    </p>
                  }
                </div>
              }
            </div>
          }

          <!-- Quick ask -->
          <form
            class="mt-3 flex items-center gap-1.5 rounded-md border border-border bg-background px-2 py-1.5 focus-within:border-primary/40"
            (submit)="submitQuickAsk($event)"
          >
            <lucide-icon
              [img]="SparklesIcon"
              [size]="12"
              class="shrink-0 text-primary"
              aria-hidden="true"
            ></lucide-icon>
            <input
              type="text"
              name="quickAsk"
              [(ngModel)]="quickAsk"
              placeholder="Quick ask the agent…"
              aria-label="Quick ask the co-worker agent"
              class="min-w-0 flex-1 bg-transparent text-[11px] text-foreground placeholder:text-muted-foreground/60 focus:outline-none"
            />
            <button
              type="submit"
              class="shrink-0 cursor-pointer rounded p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
              [disabled]="quickAsk.trim().length === 0"
              aria-label="Send quick ask"
            >
              <lucide-icon [img]="SendIcon" [size]="12" aria-hidden="true"></lucide-icon>
            </button>
          </form>

          <button
            type="button"
            (click)="openChat.emit()"
            class="mt-1 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-[10px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <lucide-icon [img]="UsersIcon" [size]="11" aria-hidden="true"></lucide-icon>
            Open full conversation
          </button>
        </div>
      }
    </section>
  `,
  styles: [':host { display: block; }'],
})
export class AgentSidebarComponent {
  readonly board = inject(TaskBoardService);
  readonly agent = inject(CoWorkerAgentService);

  /** Ask the host page to open the floating chat panel */
  readonly openChat = output<void>();

  readonly expanded = signal<boolean>(true);
  readonly openProjectId = signal<string | null>(null);
  quickAsk = '';

  readonly SparklesIcon = Sparkles;
  readonly ChevronDownIcon = ChevronDown;
  readonly ChevronRightIcon = ChevronRight;
  readonly TriangleAlertIcon = TriangleAlert;
  readonly LightbulbIcon = Lightbulb;
  readonly WandIcon = Wand;
  readonly SendIcon = Send;
  readonly UsersIcon = Users;

  /** Projects that actually carry tasks, riskiest first */
  readonly projects = computed<Project[]>(() => {
    const health = this.agent.health();
    return [...this.board.projects()]
      .filter(project => (health[project.id]?.total ?? 0) > 0)
      .sort((a, b) => (health[b.id]?.overdue ?? 0) - (health[a.id]?.overdue ?? 0));
  });

  toggleProject(projectId: string): void {
    this.openProjectId.update(current => (current === projectId ? null : projectId));
  }

  summarize(projectId: string): void {
    const summary = this.agent.getProjectSummary(projectId);
    this.agent.notify(summary.headline, 'info');
  }

  suggest(projectId: string): void {
    const suggestions = this.agent.getTaskSuggestions(projectId);
    const project = this.board.projectById(projectId);
    this.agent.notify(
      suggestions.length > 0
        ? `${suggestions.length} suggestion(s) ready for ${project?.name ?? 'this project'}.`
        : `${project?.name ?? 'This project'} needs no action right now.`,
      suggestions.length > 0 ? 'info' : 'success'
    );
  }

  applySuggestion(suggestion: AgentSuggestion): void {
    this.agent.applySuggestion(suggestion);
  }

  submitQuickAsk(event: Event): void {
    event.preventDefault();
    const value = this.quickAsk.trim();
    if (!value) return;
    this.agent.ask(value);
    this.quickAsk = '';
    this.openChat.emit();
  }
}
