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
 * Shows credentials once, right after issue or rotation. Values live only in
 * the store's `pendingReveal` signal and leave with it.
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
            @if (rows().length > 1) {
              Shown only once. Copy them now; they cannot be shown again.
            } @else {
              Shown only once. Copy it now; it cannot be shown again.
            }
          </p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            [class]="ui.btnBlue"
            [disabled]="!canUseInConsole()"
            [title]="canUseInConsole() ? '' : 'Needs the client ID, token and secret together in this session.'"
            (click)="useInConsole.emit()"
          >
            Use in API console
            <lucide-icon [img]="OpenIcon" class="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button type="button" [class]="ui.btnPrimary" (click)="done.emit()">Done</button>
        </div>
      </div>
      <div class="grid gap-4 p-5 md:grid-cols-3">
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
      @if (reveal().kind !== 'issued') {
        <p class="px-5 pb-4 text-xs text-muted-foreground">
          Apps using the old {{ reveal().kind }} stopped working when you rotated it. Give them this value.
        </p>
      }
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
      case 'secret':
        return `New secret for ${r.clientName}`;
    }
  });

  protected readonly rows = computed<RevealRow[]>(() => {
    const { kind, credentials: c } = this.reveal();
    // After a rotation only the new value is shown.
    const rows: RevealRow[] = kind === 'issued' ? [{ label: 'Client ID', value: c.clientId, header: 'X-Client-Id' }] : [];
    if (c.token) rows.push({ label: 'Token', value: c.token, header: 'X-Client-Token' });
    if (c.secret) rows.push({ label: 'Secret', value: c.secret, header: 'X-Client-Secret' });
    return rows;
  });
}
