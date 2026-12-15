import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { JsonPipe } from '@angular/common';
import { AlertCircle, CheckCircle2, Circle, Clock, Loader2, LucideAngularModule, RefreshCw, XCircle } from 'lucide-angular';
import { LastCall, Tracking } from '../data/mail-console.store';
import { CheckState, MAIL_CHECKS, MailCheck, checkStates } from '../data/mail-problems';
import { UI } from './mc-ui';
import { EXPECTED_202 } from './samples';

type StepState = 'done' | 'current' | 'pending' | 'failed' | 'waiting';
interface Step {
  label: string;
  state: StepState;
  detail: string | null;
}

/** Response tab: status line, the five checks, delivery progress, raw body. */
@Component({
  selector: 'mc-response-panel',
  standalone: true,
  imports: [LucideAngularModule, JsonPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (call(); as c) {
      <div class="space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3 text-xs">
          <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
            <lucide-icon [img]="c.status === 202 ? Icons.ok : Icons.err" [class]="'h-4 w-4 ' + (c.status === 202 ? ui.ok : ui.err)" aria-hidden="true" />
            <span [class]="'font-mono font-semibold ' + (c.status === 202 ? ui.ok : ui.err)">
              {{ c.status === 0 ? 'No response' : 'HTTP ' + c.status }}
            </span>
            @if (c.contentType) {
              <span class="text-muted-foreground/60" aria-hidden="true">·</span>
              <span class="font-mono text-muted-foreground">{{ c.contentType }}</span>
            }
          </div>
          <span class="font-mono tabular-nums text-muted-foreground">{{ c.ms }} ms</span>
        </div>

        <div class="space-y-1 text-xs">
          <p class="font-medium text-foreground">{{ c.outcome.message }}</p>
          <p class="text-muted-foreground">{{ c.outcome.hint }}</p>
        </div>

        <!-- The five checks, in mail-api's order -->
        <ol class="space-y-1.5" aria-label="Checks">
          @for (check of checks; track check.id) {
            @let s = states()[check.id];
            <li class="flex items-start gap-2 text-xs">
              <lucide-icon
                [img]="s === 'passed' ? Icons.ok : s === 'failed' ? Icons.fail : Icons.idle"
                [class]="'mt-0.5 h-3.5 w-3.5 shrink-0 ' + (s === 'passed' ? ui.ok : s === 'failed' ? ui.err : 'text-muted-foreground/50')"
                aria-hidden="true"
              />
              <span [class]="s === 'not_reached' ? 'text-muted-foreground' : 'text-foreground'">
                {{ check.label }}
                <span [class]="s === 'passed' ? ui.ok : s === 'failed' ? ui.err : 'text-muted-foreground'">
                  · {{ stateLabel(s) }}
                </span>
                @if (s === 'failed' && c.outcome.detail) {
                  <span class="block text-muted-foreground">{{ c.outcome.detail }}</span>
                }
              </span>
            </li>
          }
        </ol>

        @if (c.outcome.retryAfterSeconds) {
          <p [class]="ui.noteWarn">Retry-After: {{ c.outcome.retryAfterSeconds }} s</p>
        }

        <!-- Delivery progress after a 202 -->
        @if (tracking(); as t) {
          <section class="space-y-2" aria-labelledby="mc-progress-title">
            <h4 id="mc-progress-title" class="text-xs font-semibold text-foreground">
              Delivery · <span class="font-mono font-normal text-muted-foreground">{{ t.messageId }}</span>
            </h4>
            <ol class="space-y-1.5" aria-live="polite">
              @for (step of steps(); track step.label) {
                <li class="flex items-start gap-2 text-xs">
                  <lucide-icon
                    [img]="stepIcon(step.state)"
                    [class]="'mt-0.5 h-3.5 w-3.5 shrink-0 ' + stepClass(step.state) + (step.state === 'current' ? ' animate-spin' : '')"
                    aria-hidden="true"
                  />
                  <span [class]="step.state === 'pending' ? 'text-muted-foreground' : 'text-foreground'">
                    {{ step.label }}
                    @if (step.detail) {
                      <span class="block font-mono text-muted-foreground">{{ step.detail }}</span>
                    }
                  </span>
                </li>
              }
            </ol>
            @if (t.phase === 'stale' || t.phase === 'error') {
              <div [class]="ui.noteWarn">
                <lucide-icon [img]="Icons.wait" class="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <div class="space-y-2">
                  @if (t.phase === 'stale') {
                    <p>
                      Still {{ t.status?.status ?? 'Queued' }} after 2 minutes. Retries can take more than 2 hours,
                      so this is not an error.
                    </p>
                  } @else {
                    <p>Could not read the status: {{ t.error }}</p>
                  }
                  <button type="button" [class]="ui.btnSoft + ' ' + ui.btnSmall" (click)="checkAgain.emit()">
                    <lucide-icon [img]="Icons.again" class="h-3.5 w-3.5" aria-hidden="true" />
                    Check again
                  </button>
                </div>
              </div>
            }
          </section>
        }

        <div>
          <div class="mb-1 text-xs font-medium text-foreground/80">Body</div>
          <pre [class]="ui.code + ' max-h-[420px]'">{{ c.body === null || c.body === undefined ? '(empty)' : (c.body | json) }}</pre>
        </div>
      </div>
    } @else {
      <div class="space-y-3 text-xs">
        <p class="text-muted-foreground">
          Send the request to see mail-api's answer, which of its five checks passed, and the mail's
          progress to the mailing API.
        </p>
        <div class="font-medium text-foreground/80">A successful send returns 202</div>
        <pre [class]="ui.code">{{ expected }}</pre>
      </div>
    }
  `,
})
export class ResponsePanelComponent {
  readonly call = input<LastCall | null>(null);
  readonly tracking = input<Tracking | null>(null);
  readonly checkAgain = output<void>();

  protected readonly ui = UI;
  protected readonly checks = MAIL_CHECKS;
  protected readonly expected = EXPECTED_202;
  protected readonly Icons = {
    ok: CheckCircle2,
    err: AlertCircle,
    fail: XCircle,
    idle: Circle,
    wait: Clock,
    spin: Loader2,
    again: RefreshCw,
  };

  protected readonly states = computed<Record<MailCheck, CheckState>>(() => {
    const c = this.call();
    return c ? checkStates(c.outcome) : ({} as Record<MailCheck, CheckState>);
  });

  protected readonly steps = computed<Step[]>(() => {
    const t = this.tracking();
    const s = t?.status?.status ?? 'Queued';
    const after = (list: string[]) => list.includes(s);
    const final: Step =
      s === 'Accepted'
        ? { label: 'Accepted by mailing API', state: 'done', detail: `mailitem_id ${t?.status?.mailitemId ?? '—'}` }
        : s === 'Retrying'
          ? {
              label: `Retrying · attempt ${t?.status?.attempts ?? 1}`,
              state: 'waiting',
              detail: t?.status?.lastError ?? null,
            }
          : s === 'Failed'
            ? { label: 'Failed', state: 'failed', detail: t?.status?.lastError ?? null }
            : { label: 'Accepted by mailing API', state: 'pending', detail: null };
    const polling = t?.phase === 'polling';
    return [
      { label: 'Queued', state: s === 'Queued' ? (polling ? 'current' : 'waiting') : 'done', detail: null },
      {
        label: 'Signing JWT · forwarding',
        state: s === 'Queued' ? 'pending' : s === 'Forwarding' ? (polling ? 'current' : 'waiting') : 'done',
        detail: null,
      },
      after(['Accepted', 'Retrying', 'Failed']) ? final : { ...final, state: 'pending' },
    ];
  });

  protected stateLabel(s: CheckState): string {
    return s === 'passed' ? 'passed' : s === 'failed' ? 'failed' : 'not reached';
  }

  protected stepIcon(s: StepState) {
    return s === 'done' ? this.Icons.ok : s === 'failed' ? this.Icons.fail : s === 'current' ? this.Icons.spin : s === 'waiting' ? this.Icons.wait : this.Icons.idle;
  }

  protected stepClass(s: StepState): string {
    return s === 'done' ? UI.ok : s === 'failed' ? UI.err : s === 'waiting' || s === 'current' ? UI.warn : 'text-muted-foreground/50';
  }
}
