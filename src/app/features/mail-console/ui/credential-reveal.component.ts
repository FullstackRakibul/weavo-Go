import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { ArrowUpRight, Copy, LucideAngularModule, ShieldAlert } from 'lucide-angular';
import { CredentialReveal } from '../data/mail-console.models';
import { MailFeedback } from './feedback';
import { UI } from './mc-ui';

interface RevealRow {
  label: string;
  value: string;
  header: string;
}

/**
 * Shows the client ID and token once, right after issue or rotation. Values
 * live only in the store's `pendingReveal` signal and leave with it.
 */
@Component({
  selector: 'mc-credential-reveal',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section [class]="ui.card + ' border-blue-200 dark:border-blue-500/40'" aria-labelledby="mc-reveal-title">
      <div [class]="ui.cardHeader + ' bg-blue-50/70 dark:bg-blue-500/10'">
        <div>
          <h3 id="mc-reveal-title" [class]="ui.cardTitle">{{ title() }}</h3>
          <p class="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-400">
            <lucide-icon [img]="WarnIcon" class="h-3.5 w-3.5" aria-hidden="true" />
            Shown only once. Copy the token now; it cannot be shown again.
          </p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            [class]="ui.btnBlue"
            [disabled]="!canUseInConsole()"
            [title]="canUseInConsole() ? '' : 'Needs the client ID and token.'"
            (click)="useInConsole.emit()"
          >
            Use in API console
            <lucide-icon [img]="OpenIcon" class="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button type="button" [class]="ui.btnPrimary" (click)="done.emit()">Done</button>
        </div>
      </div>
      <div class="grid gap-4 p-5 md:grid-cols-2">
        @for (row of rows(); track row.label) {
          <div class="min-w-0">
            <div class="mb-1 flex items-center justify-between gap-2">
              <span class="text-xs font-medium text-foreground/80">
                {{ row.label }} <span class="font-mono text-muted-foreground">{{ row.header }}</span>
              </span>
              <button
                type="button"
                [class]="ui.iconBtn + ' h-7 w-7'"
                [attr.aria-label]="'Copy ' + row.label.toLowerCase()"
                (click)="feedback.copy(row.value, row.label)"
              >
                <lucide-icon [img]="CopyIcon" class="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
            <div [class]="ui.code + ' break-all p-3'">{{ row.value }}</div>
          </div>
        }
      </div>
      <p class="px-5 pb-4 text-xs text-muted-foreground">
        The app uses these to start a session. The secret comes from the session.
        @if (reveal().kind === 'token') {
          The old token can no longer start sessions; sessions already running continue until they expire.
        }
      </p>
    </section>
  `,
})
export class CredentialRevealComponent {
  protected readonly feedback = inject(MailFeedback);
  readonly reveal = input.required<CredentialReveal>();
  readonly canUseInConsole = input(false);
  readonly useInConsole = output<void>();
  readonly done = output<void>();

  protected readonly ui = UI;
  protected readonly CopyIcon = Copy;
  protected readonly OpenIcon = ArrowUpRight;
  protected readonly WarnIcon = ShieldAlert;

  protected readonly title = computed(() => {
    const r = this.reveal();
    switch (r.kind) {
      case 'issued':
        return `Client issued: ${r.clientName}`;
      case 'token':
        return `New token for ${r.clientName}`;
    }
  });

  protected readonly rows = computed<RevealRow[]>(() => {
    const c = this.reveal().credentials;
    return [
      { label: 'Client ID', value: c.clientId, header: 'X-Client-Id' },
      { label: 'Token', value: c.token, header: 'X-Client-Token' },
    ];
  });
}
