import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { Copy, LucideAngularModule } from 'lucide-angular';
import { SendRequest, SessionRequest } from '../data/mail-console.models';
import { SNIPPET_LANGS, SnippetLang, buildSnippet } from '../lib/mail-snippets';
import { MailFeedback } from './feedback';
import { UI } from './mc-ui';
import { SegmentedComponent } from './segmented.component';

/** One short file per language: open a session once, send the current request, then close the session. */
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
        Only the client ID and token come from the environment variables
        <span class="font-mono text-foreground">MAIL_CLIENT_ID</span> and
        <span class="font-mono text-foreground">MAIL_CLIENT_TOKEN</span>. Never put them in code. The secret and JWT come
        from the session.
        @if (fileNames().length) {
          File paths are placeholders.
        }
      </p>
      <pre [class]="ui.code + ' max-h-[520px]'">{{ code() }}</pre>
    </div>
  `,
})
export class ClientCodeComponent {
  protected readonly feedback = inject(MailFeedback);
  readonly request = input.required<SendRequest>();
  readonly baseUrl = input.required<string>();
  readonly session = input<SessionRequest>({});
  readonly fileNames = input<readonly string[]>([]);

  protected readonly ui = UI;
  protected readonly CopyIcon = Copy;
  protected readonly langs = SNIPPET_LANGS;
  protected readonly lang = signal<string>('csharp');
  protected readonly code = computed(() =>
    buildSnippet(this.lang() as SnippetLang, this.request(), {
      baseUrl: this.baseUrl(),
      session: this.session(),
      fileNames: this.fileNames(),
    }),
  );
}
