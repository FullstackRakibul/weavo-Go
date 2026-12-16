import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Eye, EyeOff, LucideAngularModule, Play, RotateCcw } from 'lucide-angular';
import { MailConsoleStore } from '../data/mail-console.store';
import { UI } from './mc-ui';

/**
 * API console step 1: the client ID and token, the session's profile and
 * lifetime, and "Open session". Not a <form>: nothing here is submitted or
 * saved. The token lives in the store's memory only.
 */
@Component({
  selector: 'mc-connect-step',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section [class]="ui.card" aria-labelledby="mc-con-title">
      <div [class]="ui.cardHeader">
        <h3 id="mc-con-title" [class]="ui.cardTitle">1 · Connect</h3>
        <span [class]="ui.sub">Memory only · cleared when you leave Mail Console</span>
      </div>
      <div class="space-y-3 p-5">
        <div>
          <label for="mc-cid" [class]="ui.label">Client ID <span class="font-mono font-normal text-muted-foreground">X-Client-Id</span></label>
          <input id="mc-cid" type="text" autocomplete="off" spellcheck="false" [class]="ui.inputMono"
            [value]="store.credentials().clientId" (input)="setCredential('clientId', $event)" />
          @if (client(); as c) {
            <p class="mt-1 text-xs text-muted-foreground">
              {{ c.name }} · {{ c.team }} · default profile <span class="font-mono">{{ c.defaultProfile }}</span>
              @if (!c.enabled) {
                · <span [class]="ui.warn">disabled</span>
              }
            </p>
          }
        </div>
        <div>
          <label for="mc-token" [class]="ui.label">Token <span class="font-mono font-normal text-muted-foreground">X-Client-Token</span></label>
          <div class="flex gap-1.5">
            <input id="mc-token" [type]="showToken() ? 'text' : 'password'" autocomplete="off" spellcheck="false" [class]="ui.inputMono"
              [value]="store.credentials().token" (input)="setCredential('token', $event)" />
            <button type="button" [class]="ui.iconBtn + ' h-[34px] w-[34px] border border-input'"
              [attr.aria-label]="showToken() ? 'Hide token' : 'Show token'" [attr.aria-pressed]="showToken()" (click)="showToken.set(!showToken())">
              <lucide-icon [img]="showToken() ? Icons.eyeOff : Icons.eye" class="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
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
        <p class="text-xs text-muted-foreground">
          Filled by <span class="font-medium text-foreground">Use in API console</span> on the Clients screen, or paste them.
          The token only opens sessions.
        </p>
      </div>
      <div class="flex items-center justify-end gap-3 border-t border-border px-5 py-3">
        <span class="mr-auto text-xs text-muted-foreground">POST /mail/session</span>
        <button type="button" [class]="store.session() ? ui.btnSoft : ui.btnPrimary" [disabled]="store.openingSession()" (click)="store.openSession()">
          <lucide-icon [img]="store.session() ? Icons.again : Icons.play" class="h-3.5 w-3.5" aria-hidden="true" />
          {{ store.openingSession() ? 'Opening…' : store.session() ? 'Open a new session' : 'Open session' }}
        </button>
      </div>
    </section>
  `,
})
export class ConnectStepComponent {
  protected readonly store = inject(MailConsoleStore);
  protected readonly ui = UI;
  protected readonly Icons = { eye: Eye, eyeOff: EyeOff, play: Play, again: RotateCcw };

  protected readonly showToken = signal(false);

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

  protected setCredential(field: 'clientId' | 'token', event: Event): void {
    const value = (event.target as HTMLInputElement).value.trim();
    this.store.credentials.update((c) => ({ ...c, [field]: value }));
  }

  protected onProfile(event: Event): void {
    const profile = (event.target as HTMLSelectElement).value;
    this.store.sessionRequest.update((r) => ({ ...r, profile }));
  }

  protected onLifetime(event: Event): void {
    const lifetimeSeconds = (event.target as HTMLInputElement).value;
    this.store.sessionRequest.update((r) => ({ ...r, lifetimeSeconds }));
  }
}
