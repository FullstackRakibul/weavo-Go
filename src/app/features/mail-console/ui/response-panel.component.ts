import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { JsonPipe } from '@angular/common';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Circle,
  Clock,
  Loader2,
  LucideAngularModule,
  Paperclip,
  Play,
  RefreshCw,
  XCircle,
} from 'lucide-angular';
import { MailWarning } from '../data/mail-console.models';
import { LastCall, Tracking } from '../data/mail-console.store';
import { CALL_LABELS, CheckState, checkStates, checksFor } from '../data/mail-problems';
import { formatBytes } from '../lib/mail-attachments';
import { UI } from './mc-ui';
import { EXPECTED, EXPECTED_ERROR } from './samples';

type StepState = 'done' | 'current' | 'pending' | 'failed' | 'waiting';
interface Step {
  label: string;
  state: StepState;
  detail: string | null;
}

/** Response tab: status line, the checks of the last call, warnings, delivery progress, raw body. */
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
            <span class="rounded-md bg-muted px-2 py-0.5 font-medium text-foreground">{{ callLabel() }}</span>
            <lucide-icon [img]="good() ? Icons.ok : Icons.err" [class]="'h-4 w-4 ' + (good() ? ui.ok : ui.err)" aria-hidden="true" />
            <span [class]="'font-mono font-semibold ' + (good() ? ui.ok : ui.err)">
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

        @if (warning(); as w) {
          <p [class]="ui.noteWarn" role="status">
            <lucide-icon [img]="Icons.warn" class="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Possible mail bombing: {{ w.message }}</span>
          </p>
        }

        <!-- The checks of this call, in the API's order -->
        <ol class="space-y-1.5" aria-label="Checks">
          @for (check of checks(); track check.id) {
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

        @if (c.outcome.kind === 'rate_limited') {
          <div [class]="ui.noteWarn" role="status">
            <lucide-icon [img]="Icons.wait" class="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            @if (retryAfterRemaining(); as left) {
              <span>Refused for possible mail bombing. Try again in <span class="font-mono tabular-nums">{{ left }} s</span>.</span>
            } @else {
              <span>Refused for possible mail bombing. You can try again now.</span>
            }
          </div>
        }

        @if (c.files.length) {
          <p class="text-xs text-muted-foreground">
            Sent as multipart with {{ c.files.length }} file{{ c.files.length === 1 ? '' : 's' }}:
            <span class="font-mono text-foreground">{{ fileList(c.files) }}</span>
          </p>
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
            @if (t.status?.attachments?.length) {
              <ul class="space-y-0.5 text-xs text-muted-foreground">
                @for (a of t.status!.attachments; track $index) {
                  <li class="flex items-center gap-1.5">
                    <lucide-icon [img]="Icons.clip" class="h-3 w-3" aria-hidden="true" />
                    <span class="font-mono text-foreground">{{ a.fileName }}</span> · {{ size(a.sizeBytes) }}
                  </li>
                }
              </ul>
            }
            @if (t.phase === 'expired' || t.phase === 'closed') {
              <div [class]="ui.noteWarn">
                <lucide-icon [img]="Icons.wait" class="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <div class="space-y-2">
                  <p>
                    {{ t.phase === 'closed' ? 'The session was closed' : 'The JWT expired' }} while checking, so polling
                    stopped. The mail itself is not affected.
                  </p>
                  <button type="button" [class]="ui.btnSoft + ' ' + ui.btnSmall" (click)="resumeSession.emit()">
                    <lucide-icon [img]="Icons.play" class="h-3.5 w-3.5" aria-hidden="true" />
                    Open a new session to continue
                  </button>
                </div>
              </div>
            } @else if (t.phase === 'stale' || t.phase === 'error') {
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
          Open a session, then send. This shows the API's answer, which of its checks passed, and the mail's progress
          into Database Mail. Every response has the same shape.
        </p>
        <div class="font-medium text-foreground/80">{{ expected.session.title }}</div>
        <pre [class]="ui.code">{{ expected.session.body }}</pre>
        <div class="font-medium text-foreground/80">{{ expected.send.title }}</div>
        <pre [class]="ui.code">{{ expected.send.body }}</pre>
        <div class="font-medium text-foreground/80">An error</div>
        <pre [class]="ui.code">{{ expectedError }}</pre>
      </div>
    }
  `,
})
export class ResponsePanelComponent {
  readonly call = input<LastCall | null>(null);
  readonly tracking = input<Tracking | null>(null);
  readonly warning = input<MailWarning | null>(null);
  readonly retryAfterRemaining = input<number | null>(null);
  readonly checkAgain = output<void>();
  readonly resumeSession = output<void>();

  protected readonly ui = UI;
  protected readonly expected = EXPECTED;
  protected readonly expectedError = EXPECTED_ERROR;
  protected readonly Icons = {
    ok: CheckCircle2,
    err: AlertCircle,
    warn: AlertTriangle,
    fail: XCircle,
    idle: Circle,
    wait: Clock,
    spin: Loader2,
    again: RefreshCw,
    play: Play,
    clip: Paperclip,
  };

  protected readonly good = computed(() => this.call()?.outcome.kind === 'ok');
  protected readonly callLabel = computed(() => {
    const c = this.call();
    return c ? CALL_LABELS[c.kind] : '';
  });
  protected readonly checks = computed(() => {
    const c = this.call();
    return c ? checksFor(c.kind) : [];
  });
  protected readonly states = computed<Record<string, CheckState>>(() => {
    const c = this.call();
    return c ? checkStates(c.kind, c.outcome) : {};
  });

  protected readonly steps = computed<Step[]>(() => {
    const t = this.tracking();
    const st = t?.status;
    const s = st?.status ?? 'Queued';
    const after = (list: string[]) => list.includes(s);
    const final: Step =
      s === 'Accepted'
        ? { label: 'Accepted by Database Mail', state: 'done', detail: `mailitem_id ${st?.mailItemId ?? '—'}` }
        : s === 'Retrying'
          ? { label: `Retrying · attempt ${st?.attempts ?? 1}`, state: 'waiting', detail: st?.lastError ?? null }
          : s === 'Failed'
            ? { label: 'Failed', state: 'failed', detail: st?.lastError ?? null }
            : { label: 'Accepted by Database Mail', state: 'pending', detail: null };
    const polling = t?.phase === 'polling';
    return [
      { label: 'Queued', state: s === 'Queued' ? (polling ? 'current' : 'waiting') : 'done', detail: null },
      {
        label: 'Calling msdb.dbo.sp_send_dbmail',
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

  protected fileList(files: readonly { fileName: string }[]): string {
    return files.map((f) => f.fileName).join(', ');
  }

  protected size(bytes: number): string {
    return formatBytes(bytes);
  }
}
