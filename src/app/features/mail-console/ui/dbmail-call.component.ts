import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { DatabaseMailCall, DbMailParameters } from '../data/mail-console.models';
import { UI } from './mc-ui';

/**
 * Where the shown call comes from:
 * - `example`: nothing sent yet; built here from the current request.
 * - `pending`: sent, but `dispatch` is still null because the worker has not
 *   made its first send attempt. The example is shown until it has.
 * - `api`: the `dispatch` from the message status.
 * - `none`: the mail ended before any send attempt, so there is no call.
 */
export type DbMailSource = 'example' | 'pending' | 'api' | 'none';

/**
 * What the queue worker passes to Database Mail: the procedure and its
 * parameters, as `dispatch` in the message status.
 */
@Component({
  selector: 'mc-dbmail-call',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-3 text-xs">
      <p class="text-muted-foreground" aria-live="polite">
        @switch (source()) {
          @case ('api') {
            <span [class]="ui.ok + ' font-medium'">From the mail API</span> · the call its queue worker made.
          }
          @case ('pending') {
            <span [class]="ui.warn + ' font-medium'">Not called yet</span> · the mail is {{ state() ?? 'Queued' }}. The mail
            API fills this in at its first send attempt. Until then, an example built here from the current request.
          }
          @case ('none') {
            <span [class]="ui.err + ' font-medium'">No call</span> · the mail ended {{ state() }} before Database Mail was
            called.
          }
          @default {
            <span [class]="ui.warn + ' font-medium'">Example</span> · built here from the current request. After a send this
            shows the call the mail API actually made.
          }
        }
      </p>
      @if (source() !== 'none' && call(); as c) {
        <div>
          <div class="mb-1 font-medium text-foreground/80">{{ c.procedure }} · body cut to 500 characters</div>
          <pre [class]="ui.code + ' max-h-[420px] whitespace-pre-wrap break-all'">{{ sql() }}</pre>
        </div>
      }
    </div>
  `,
})
export class DbMailCallComponent {
  readonly call = input<DatabaseMailCall | null>(null);
  readonly source = input<DbMailSource>('example');
  /** The message state, for the `pending` and `none` notes. */
  readonly state = input<string | null>(null);

  protected readonly ui = UI;

  /** The call as T-SQL, for reading only: values are shown, never run. */
  protected readonly sql = computed(() => {
    const c = this.call();
    if (!c) return '';
    const params = Object.entries(c.parameters) as [keyof DbMailParameters, string | null][];
    const lines = params.map(([name, value]) => {
      // A purged body comes back empty or null.
      const text = value ?? '';
      const v = name === 'body' && text.length > 500 ? text.slice(0, 500) + '…' : text;
      return `    @${name} = N'${v.replace(/'/g, "''")}'`;
    });
    return `EXEC ${c.procedure}\n${lines.join(',\n')};`;
  });
}
