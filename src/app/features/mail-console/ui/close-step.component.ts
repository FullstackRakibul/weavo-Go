import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { CheckCircle2, LogOut, LucideAngularModule } from 'lucide-angular';
import { MailConsoleStore } from '../data/mail-console.store';
import { UI } from './mc-ui';

/**
 * API console step 4: "Close session" calls POST /mail/session/close with
 * the session's secret and JWT. The values stay in step 2 and the mail form
 * is kept, so a refused call (session_closed) can be tested afterwards.
 */
@Component({
  selector: 'mc-close-step',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section [class]="ui.card" aria-labelledby="mc-close-title">
      <div [class]="ui.cardHeader">
        <h3 id="mc-close-title" [class]="ui.cardTitle">4 · Close</h3>
        <span [class]="ui.sub">X-Client-Id · X-Client-Secret · Authorization: Bearer</span>
      </div>
      <div class="space-y-3 p-5 text-xs" aria-live="polite">
        @if (store.sessionClosed()) {
          <p [class]="'flex items-center gap-1.5 font-medium ' + ui.ok">
            <lucide-icon [img]="Icons.ok" class="h-4 w-4" aria-hidden="true" />
            Session closed
            <span class="font-normal text-muted-foreground">· {{ closedAt() }}</span>
          </p>
          <p class="text-muted-foreground">
            Its secret and JWT no longer work. They stay in step 2 and the mail form is kept, so a send now shows the API's
            refusal. Open a new session in step 1 to send again.
          </p>
        } @else if (closeError(); as err) {
          <p [class]="ui.err">Could not close the session: {{ err }}</p>
        } @else {
          <p class="text-muted-foreground">
            Close the session when the app is done, so its secret and JWT stop working before they expire.
          </p>
        }
      </div>
      <div class="flex items-center justify-end gap-3 border-t border-border px-5 py-3">
        <span class="mr-auto text-xs text-muted-foreground">POST /mail/session/close</span>
        <button type="button" [class]="ui.btnSoft" [disabled]="!canClose()" (click)="store.closeSession()">
          <lucide-icon [img]="Icons.close" class="h-3.5 w-3.5" aria-hidden="true" />
          {{ store.closingSession() ? 'Closing…' : 'Close session' }}
        </button>
      </div>
    </section>
  `,
})
export class CloseStepComponent {
  protected readonly store = inject(MailConsoleStore);
  protected readonly ui = UI;
  protected readonly Icons = { close: LogOut, ok: CheckCircle2 };

  protected readonly canClose = computed(
    () => this.store.session() !== null && !this.store.sessionClosed() && !this.store.closingSession(),
  );

  protected readonly closedAt = computed(() => {
    const at = this.store.session()?.closedAt;
    return at ? new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '';
  });

  /** The refusal of the last close call, while the session is still open. */
  protected readonly closeError = computed(() => {
    const c = this.store.lastCall();
    if (!c || c.kind !== 'close' || c.outcome.kind === 'ok') return null;
    return [c.outcome.message, c.outcome.detail].filter(Boolean).join(' · ');
  });
}
