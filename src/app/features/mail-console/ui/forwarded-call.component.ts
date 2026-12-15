import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { ForwardedCall } from '../data/mail-console.models';
import { UI } from './mc-ui';
import { JWT_HEADER } from './samples';

/**
 * What the queue worker sends to the mailing API: URL, JWT header and
 * claims, and the seven-field body. The signed JWT itself is never shown or
 * stored; the signature part always reads "signature hidden".
 */
@Component({
  selector: 'mc-forwarded-call',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (call(); as c) {
      <div class="space-y-4 text-xs">
        <p class="text-muted-foreground">
          @if (example()) {
            <span [class]="ui.warn + ' font-medium'">Example</span> · built here from the current request.
            After a send this shows the claims mail-api actually used.
          } @else {
            <span [class]="ui.ok + ' font-medium'">From mail-api</span> · the call its queue worker made.
          }
        </p>

        <div class="flex flex-wrap items-center gap-2">
          <span class="rounded-md bg-blue-50 px-2 py-1 font-mono font-semibold text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">POST</span>
          <code class="break-all font-mono text-foreground">{{ c.url }}</code>
        </div>

        <div>
          <div class="mb-1 font-medium text-foreground/80">Authorization: Bearer &lt;JWT&gt;</div>
          <pre [class]="ui.code"><span class="text-rose-300">{{ header }}</span><span class="text-slate-500">.</span>
<span class="text-violet-300">{{ claimsText() }}</span><span class="text-slate-500">.</span>
<span class="text-sky-300">signature hidden</span></pre>
          <dl class="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-muted-foreground">
            <dt>iat</dt>
            <dd class="font-mono">{{ when(c.claims.iat) }}</dd>
            <dt>exp</dt>
            <dd class="font-mono">{{ when(c.claims.exp) }} · {{ c.claims.exp - c.claims.iat }} s after iat</dd>
          </dl>
        </div>

        <div>
          <div class="mb-1 font-medium text-foreground/80">Body · HTML cut to 500 characters</div>
          <pre [class]="ui.code + ' max-h-[360px]'">{{ bodyText() }}</pre>
        </div>
      </div>
    } @else {
      <p class="text-xs text-muted-foreground">{{ emptyText() }}</p>
    }
  `,
})
export class ForwardedCallComponent {
  readonly call = input<ForwardedCall | null>(null);
  readonly example = input(true);
  readonly emptyText = input('Nothing to show yet.');

  protected readonly ui = UI;
  protected readonly header = JSON.stringify(JWT_HEADER, null, 2);
  protected readonly claimsText = computed(() => JSON.stringify(this.call()?.claims ?? {}, null, 2));
  protected readonly bodyText = computed(() => {
    const b = this.call()?.body;
    if (!b) return '';
    return JSON.stringify({ ...b, body: b.body.length > 500 ? b.body.slice(0, 500) + '…' : b.body }, null, 2);
  });

  protected when(epochSeconds: number): string {
    return new Date(epochSeconds * 1000).toLocaleString();
  }
}
