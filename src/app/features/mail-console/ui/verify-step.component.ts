import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CheckCircle2, Circle, Copy, Eye, EyeOff, LucideAngularModule, Pencil, Timer, XCircle } from 'lucide-angular';
import { MailConsoleStore } from '../data/mail-console.store';
import { CheckState, checkStates, checksFor } from '../data/mail-problems';
import { splitJwt } from '../lib/mail-jwt';
import { MailFeedback } from './feedback';
import { UI } from './mc-ui';

/**
 * API console step 2: the checks of the last "Open session" call, then the
 * session's secret (masked) and JWT (three colours, decoded claims) with a
 * live countdown. Both stay editable, and stay after the session expires or
 * is closed: sending a wrong, expired or closed one is how the errors are
 * tested. Nothing here is stored outside the store's memory.
 */
@Component({
  selector: 'mc-verify-step',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section [class]="ui.card" aria-labelledby="mc-ver-title">
      <div [class]="ui.cardHeader">
        <h3 id="mc-ver-title" [class]="ui.cardTitle">2 · Verify</h3>
        @if (store.session()) {
          @if (store.sessionClosed()) {
            <span [class]="'text-xs font-medium ' + ui.err">Session closed</span>
          } @else if (store.sessionExpired()) {
            <span [class]="'text-xs font-medium ' + ui.err">Session expired</span>
          } @else {
            <span [class]="'inline-flex items-center gap-1 font-mono text-xs tabular-nums ' + (urgent() ? ui.warn : 'text-muted-foreground')" aria-live="off">
              <lucide-icon [img]="Icons.timer" class="h-3.5 w-3.5" aria-hidden="true" />
              expires in {{ countdown() }}
            </span>
          }
        } @else {
          <span [class]="ui.sub">id + token → secret + JWT</span>
        }
      </div>

      <div class="space-y-4 p-5">
        @if (store.sessionCall(); as call) {
          <!-- The checks of the open-session call, in the API's order -->
          <div>
            <div class="mb-1.5 flex flex-wrap items-baseline justify-between gap-2 text-xs">
              <span class="font-medium text-foreground/80">Checks</span>
              <span [class]="call.outcome.kind === 'ok' ? ui.ok : ui.err">
                <span class="font-mono">{{ call.status || 'no response' }}</span> · {{ call.outcome.message }}
              </span>
            </div>
            <ol class="space-y-1.5" aria-label="Open session checks">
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
                    <span [class]="s === 'passed' ? ui.ok : s === 'failed' ? ui.err : 'text-muted-foreground'">· {{ stateLabel(s) }}</span>
                    @if (s === 'failed' && call.outcome.detail) {
                      <span class="block text-muted-foreground">{{ call.outcome.detail }}</span>
                    }
                  </span>
                </li>
              }
            </ol>
            @if (fieldErrors().length) {
              <ul [class]="'mt-2 space-y-0.5 font-mono text-xs ' + ui.err">
                @for (e of fieldErrors(); track e) {
                  <li>{{ e }}</li>
                }
              </ul>
            }
            @if (call.outcome.kind !== 'ok' && call.outcome.hint) {
              <p class="mt-2 text-xs text-muted-foreground">{{ call.outcome.hint }}</p>
            }
          </div>
        }

        @if (store.session(); as s) {
          @if (store.sessionClosed()) {
            <div [class]="ui.noteErr" role="status">
              Session closed. The secret and JWT are kept below, so you can send with them to see session_closed. Open a new
              session in step 1 to continue.
            </div>
          } @else if (store.sessionExpired()) {
            <div [class]="ui.noteErr" role="status">
              Session expired. The mail form is kept; open a new session in step 1 to send. You can still send with the expired
              JWT to see the error.
            </div>
          }
          @if (s.requestedSeconds !== null && s.requestedSeconds !== s.lifetimeSeconds) {
            <div [class]="ui.noteInfo">Asked for {{ s.requestedSeconds }} s; profile {{ s.profile }} granted {{ s.lifetimeSeconds }} s.</div>
          }

          <dl class="grid grid-cols-[5rem_1fr] gap-x-3 gap-y-1 text-xs">
            <dt class="text-muted-foreground">Profile</dt>
            <dd class="font-mono text-foreground">{{ s.profile }}</dd>
            <dt class="text-muted-foreground">Lifetime</dt>
            <dd class="font-mono text-foreground">{{ s.lifetimeSeconds }} s · until {{ until(s.expiresAt) }}</dd>
          </dl>

          <!-- Secret -->
          <div>
            <label for="mc-ses-secret" [class]="ui.label">Secret <span class="font-mono font-normal text-muted-foreground">X-Client-Secret</span></label>
            <div class="flex gap-1.5">
              <input id="mc-ses-secret" [type]="showSecret() ? 'text' : 'password'" autocomplete="off" spellcheck="false"
                [class]="ui.inputMono" [value]="store.sessionSecret()" (input)="onSecret($event)" />
              <button type="button" [class]="ui.iconBtn + ' h-[34px] w-[34px] border border-input'"
                [attr.aria-label]="showSecret() ? 'Hide secret' : 'Show secret'" [attr.aria-pressed]="showSecret()" (click)="showSecret.set(!showSecret())">
                <lucide-icon [img]="showSecret() ? Icons.eyeOff : Icons.eye" class="h-4 w-4" aria-hidden="true" />
              </button>
              <button type="button" [class]="ui.iconBtn + ' h-[34px] w-[34px] border border-input'" aria-label="Copy secret"
                (click)="feedback.copy(store.sessionSecret(), 'Secret')">
                <lucide-icon [img]="Icons.copy" class="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <!-- JWT -->
          <div>
            <div class="mb-1 flex flex-wrap items-center justify-between gap-2">
              <span class="text-xs font-medium text-foreground/80">
                JWT <span class="font-mono font-normal text-muted-foreground">Authorization: Bearer</span>
              </span>
              <span class="inline-flex gap-1">
                <button type="button" [class]="ui.btnSoft + ' ' + ui.btnSmall" [attr.aria-pressed]="editJwt()" (click)="editJwt.set(!editJwt())">
                  <lucide-icon [img]="Icons.edit" class="h-3 w-3" aria-hidden="true" />
                  {{ editJwt() ? 'Done' : 'Edit' }}
                </button>
                <button type="button" [class]="ui.btnSoft + ' ' + ui.btnSmall" (click)="feedback.copy(store.sessionJwt(), 'JWT')">
                  <lucide-icon [img]="Icons.copy" class="h-3 w-3" aria-hidden="true" />
                  Copy
                </button>
              </span>
            </div>
            @if (editJwt()) {
              <label for="mc-ses-jwt" class="sr-only">JWT</label>
              <textarea id="mc-ses-jwt" rows="5" spellcheck="false" [class]="ui.codeArea + ' break-all border-transparent focus-visible:ring-blue-500'"
                [value]="store.sessionJwt()" (input)="onJwt($event)"></textarea>
            } @else {
              <pre [class]="ui.code + ' whitespace-pre-wrap break-all'"><span class="text-rose-300">{{ jwt().header }}</span><span class="text-slate-500">.</span><span class="text-violet-300">{{ jwt().payload }}</span><span class="text-slate-500">.</span><span class="text-sky-300">{{ jwt().signature }}</span></pre>
            }
            @if (edited()) {
              <p [class]="'mt-1 flex flex-wrap items-center gap-x-2 text-xs ' + ui.warn">
                Edited · the API checks the values as typed.
                <button type="button" [class]="ui.link" (click)="store.resetSessionValues()">Put back the issued values</button>
              </p>
            }
            @if (jwt().claims) {
              <pre [class]="ui.code + ' mt-2 text-violet-200'">{{ claimsText() }}</pre>
            } @else {
              <p [class]="'mt-1 text-xs ' + ui.err">The middle part is not base64url JSON, so the claims cannot be read.</p>
            }
          </div>
        } @else if (!store.sessionCall()) {
          <p class="text-xs text-muted-foreground">
            Open a session in step 1. This shows the API's checks, then the secret and JWT it returns. Send uses both; status
            reads use the JWT. Reuse them until they expire.
          </p>
        }
      </div>
    </section>
  `,
})
export class VerifyStepComponent {
  protected readonly store = inject(MailConsoleStore);
  protected readonly feedback = inject(MailFeedback);
  protected readonly ui = UI;
  protected readonly Icons = {
    copy: Copy,
    eye: Eye,
    eyeOff: EyeOff,
    edit: Pencil,
    timer: Timer,
    ok: CheckCircle2,
    fail: XCircle,
    idle: Circle,
  };

  protected readonly checks = checksFor('session');
  protected readonly showSecret = signal(false);
  protected readonly editJwt = signal(false);

  protected readonly states = computed<Record<string, CheckState>>(() => {
    const c = this.store.sessionCall();
    return c ? checkStates('session', c.outcome) : {};
  });

  /** `data.errors` of a refused open-session call, e.g. a bad lifetimeSeconds. */
  protected readonly fieldErrors = computed(() =>
    Object.entries(this.store.sessionCall()?.outcome.fieldErrors ?? {}).map(([field, msgs]) => `${field}: ${msgs.join(' ')}`),
  );

  protected readonly jwt = computed(() => splitJwt(this.store.sessionJwt()));
  protected readonly claimsText = computed(() => {
    const p = this.jwt();
    return JSON.stringify({ header: p.headerJson, claims: p.claims }, null, 2);
  });
  protected readonly edited = computed(() => {
    const s = this.store.session();
    return !!s && (s.issuedJwt !== this.store.sessionJwt() || s.issuedSecret !== this.store.sessionSecret());
  });

  protected readonly countdown = computed(() => {
    const left = this.store.sessionRemaining() ?? 0;
    return `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  });
  protected readonly urgent = computed(() => (this.store.sessionRemaining() ?? 0) <= 30);

  protected stateLabel(s: CheckState): string {
    return s === 'passed' ? 'passed' : s === 'failed' ? 'failed' : 'not reached';
  }

  protected onSecret(event: Event): void {
    this.store.sessionSecret.set((event.target as HTMLInputElement).value.trim());
  }

  protected onJwt(event: Event): void {
    this.store.sessionJwt.set((event.target as HTMLTextAreaElement).value.replace(/\s+/g, ''));
  }

  protected until(ms: number): string {
    return new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }
}
