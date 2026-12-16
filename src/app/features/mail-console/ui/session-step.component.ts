import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Copy, Eye, EyeOff, LucideAngularModule, Pencil, Play, RotateCcw, Timer } from 'lucide-angular';
import { MailConsoleStore } from '../data/mail-console.store';
import { splitJwt } from '../lib/mail-jwt';
import { MailFeedback } from './feedback';
import { UI } from './mc-ui';

/**
 * API console step 2: start a session with the client ID and token, then
 * show its secret (masked) and JWT (three colours, decoded claims) with a
 * live countdown. Both stay editable: sending a wrong or expired one is how
 * the errors are tested. Nothing here is stored outside the store's memory.
 */
@Component({
  selector: 'mc-session-step',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section [class]="ui.card" aria-labelledby="mc-ses-title">
      <div [class]="ui.cardHeader">
        <h3 id="mc-ses-title" [class]="ui.cardTitle">2 · Session</h3>
        @if (store.session()) {
          @if (store.sessionExpired()) {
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
        <div class="grid gap-3 sm:grid-cols-2">
          <div>
            <label for="mc-ses-prof" [class]="ui.label">Profile <span class="font-normal text-muted-foreground">(optional)</span></label>
            <select id="mc-ses-prof" [class]="ui.inputMono" (change)="onProfile($event)">
              <option value="" [selected]="!store.sessionRequest().profile">Client default{{ client() ? ': ' + client()!.defaultProfile : '' }}</option>
              @for (p of profileOptions(); track p.name) {
                <option [value]="p.name" [selected]="store.sessionRequest().profile === p.name">
                  {{ p.name }}{{ p.allowed === false ? ' (not allowed for this client)' : '' }}
                </option>
              }
            </select>
          </div>
          <div>
            <label for="mc-ses-life" [class]="ui.label">Lifetime <span class="font-normal text-muted-foreground">(seconds, optional)</span></label>
            <input id="mc-ses-life" type="number" min="1" inputmode="numeric" placeholder="profile default"
              [class]="ui.inputMono + ' tabular-nums'" [value]="store.sessionRequest().lifetimeSeconds" (input)="onLifetime($event)" />
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2">
          <p class="text-xs text-muted-foreground">Sends <span class="font-mono text-foreground">X-Client-Id</span> and <span class="font-mono text-foreground">X-Client-Token</span>.</p>
          <button type="button" [class]="store.session() ? ui.btnSoft : ui.btnPrimary" [disabled]="store.startingSession()" (click)="store.startSession()">
            <lucide-icon [img]="store.sessionExpired() ? Icons.again : Icons.play" class="h-3.5 w-3.5" aria-hidden="true" />
            {{ store.startingSession() ? 'Starting…' : store.sessionExpired() ? 'Start again' : store.session() ? 'Start a new session' : 'Start session' }}
          </button>
        </div>

        @if (store.session(); as s) {
          @if (store.sessionExpired()) {
            <div [class]="ui.noteErr" role="status">
              Session expired. The mail form is kept; start again to send. You can still send with the expired JWT to see the
              error.
            </div>
          }
          @if (s.requestedSeconds !== null && s.requestedSeconds !== s.lifetimeSeconds) {
            <div [class]="ui.noteInfo">
              Asked for {{ s.requestedSeconds }} s; profile {{ s.profile }} granted {{ s.lifetimeSeconds }} s.
            </div>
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
        } @else {
          <p class="text-xs text-muted-foreground">
            The session returns a secret and a JWT. Send uses both; status reads use the JWT. Reuse them until they expire.
          </p>
        }
      </div>
    </section>
  `,
})
export class SessionStepComponent {
  protected readonly store = inject(MailConsoleStore);
  protected readonly feedback = inject(MailFeedback);
  protected readonly ui = UI;
  protected readonly Icons = { copy: Copy, eye: Eye, eyeOff: EyeOff, edit: Pencil, play: Play, again: RotateCcw, timer: Timer };

  protected readonly showSecret = signal(false);
  protected readonly editJwt = signal(false);

  protected readonly client = computed(
    () => this.store.clients().data.find((c) => c.clientId === this.store.credentials().clientId) ?? null,
  );
  protected readonly profileOptions = computed(() => {
    const allowed = this.client()?.profiles ?? null;
    return this.store.profiles().data.map((p) => ({
      name: p.profileName,
      allowed: allowed === null ? null : allowed.includes(p.profileName),
    }));
  });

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

  protected onProfile(event: Event): void {
    const profile = (event.target as HTMLSelectElement).value;
    this.store.sessionRequest.update((r) => ({ ...r, profile }));
  }

  protected onLifetime(event: Event): void {
    const lifetimeSeconds = (event.target as HTMLInputElement).value;
    this.store.sessionRequest.update((r) => ({ ...r, lifetimeSeconds }));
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
