import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { Copy, LucideAngularModule } from 'lucide-angular';
import { SendRequest } from '../data/mail-console.models';
import { SNIPPET_LANGS, SnippetLang, buildSnippet } from '../lib/mail-snippets';
import { MailFeedback } from './feedback';
import { UI } from './mc-ui';
import { SegmentedComponent } from './segmented.component';

/** One short file per language, built from the current request. */
@Component({
  selector: 'mc-client-code',
  standalone: true,
  imports: [LucideAngularModule, SegmentedComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <mc-segmented label="Language" [options]="langs" [(value)]="lang" />
        <button type="button" [class]="ui.btnSoft" (click)="feedback.copy(code(), 'Code')">
          <lucide-icon [img]="CopyIcon" class="h-3.5 w-3.5" aria-hidden="true" />
          Copy code
        </button>
      </div>
      <p class="text-xs text-muted-foreground">
        Credentials come from the environment variables
        <span class="font-mono text-foreground">MAIL_CLIENT_ID</span>,
        <span class="font-mono text-foreground">MAIL_CLIENT_TOKEN</span> and
        <span class="font-mono text-foreground">MAIL_CLIENT_SECRET</span>. Never put them in code.
      </p>
      <pre [class]="ui.code + ' max-h-[520px]'">{{ code() }}</pre>
    </div>
  `,
})
export class ClientCodeComponent {
  protected readonly feedback = inject(MailFeedback);
  readonly request = input.required<SendRequest>();
  readonly baseUrl = input.required<string>();

  protected readonly ui = UI;
  protected readonly CopyIcon = Copy;
  protected readonly langs = SNIPPET_LANGS;
  protected readonly lang = signal<string>('csharp');
  protected readonly code = computed(() => buildSnippet(this.lang() as SnippetLang, this.request(), this.baseUrl()));
}
