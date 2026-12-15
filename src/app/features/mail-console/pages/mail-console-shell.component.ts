import { ChangeDetectionStrategy, Component, OnInit, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { environment } from '../../../../environment';
import { AuthService } from '../../../core/auth/services/auth.service';
import { MailConsoleStore } from '../data/mail-console.store';
import { hostOf } from '../data/mail-console.models';
import { canUseMailConsole } from '../mail-console.guard';
import { McDialogOutletComponent, MailDialog } from '../ui/confirm-dialog';
import { McToastOutletComponent, MailFeedback } from '../ui/feedback';

interface ScreenInfo {
  path: string;
  label: string;
  description: string;
}

/**
 * Mail Console frame for the `mail_console` module. Screen navigation is the
 * app sidebar (mailConsoleNavigation in module.models.NavigationItem.ts), so
 * this only adds a title line, the connection facts and the routed screen.
 * Each screen puts its one primary action in the app header through
 * PageHeaderService.
 *
 * MailConsoleStore is provided here so it is destroyed on leaving.
 */
@Component({
  selector: 'app-mail-console-shell',
  standalone: true,
  imports: [RouterOutlet, McToastOutletComponent, McDialogOutletComponent],
  providers: [MailConsoleStore, MailFeedback, MailDialog],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block min-h-full bg-muted/40' },
  template: `
    <div class="min-w-0 p-4 sm:p-6">
      <div class="mx-auto max-w-[1440px] space-y-6">
        <div class="space-y-2">
          <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <div class="flex items-center gap-2 text-sm">
              <span class="text-muted-foreground">Mail Console</span>
              <span class="text-muted-foreground/50" aria-hidden="true">/</span>
              <h2 class="font-semibold text-foreground">{{ current()?.label ?? 'No access' }}</h2>
            </div>
            @if (current(); as c) {
              <p class="text-xs text-muted-foreground">{{ c.description }}</p>
            }
          </div>

          <dl class="flex flex-wrap gap-x-6 gap-y-1 text-xs text-muted-foreground">
            <div class="flex min-w-0 gap-1.5">
              <dt>mail-api</dt>
              <dd class="truncate font-mono text-foreground" [title]="apiHost">{{ apiHost }}</dd>
            </div>
            <div class="flex min-w-0 gap-1.5">
              <dt>Client sends</dt>
              <dd class="font-mono text-foreground">id + token + secret</dd>
            </div>
            <div class="flex min-w-0 gap-1.5">
              <dt>Mailing API</dt>
              <dd class="truncate font-mono text-foreground" [title]="mailingHost()">{{ mailingHost() }}</dd>
            </div>
            @if (store.isMock) {
              <div class="text-amber-700 dark:text-amber-400">Demo data · mail-api not connected</div>
            }
          </dl>
        </div>

        <router-outlet />
      </div>
    </div>

    <mc-toast-outlet />
    <mc-dialog-outlet />
  `,
})
export class MailConsoleShellComponent implements OnInit {
  protected readonly store = inject(MailConsoleStore);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  protected readonly apiHost = hostOf(environment.mailConsole.apiBaseUrl);

  private readonly screens: readonly ScreenInfo[] = [
    {
      path: 'clients',
      label: 'Clients',
      description: 'Issue the client ID, token and secret an app uses to send mail.',
    },
    {
      path: 'templates',
      label: 'Templates',
      description: 'Edit, preview and publish the templates clients send with.',
    },
    {
      path: 'delivery',
      label: 'Mailing API',
      description: 'Where mail-api forwards mail, how it signs, and the Database Mail profiles.',
    },
    {
      path: 'console',
      label: 'API console',
      description: 'Send a request exactly as a client app does, and follow it.',
    },
  ];

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  protected readonly current = computed(() => {
    const path = this.url().split('?')[0].split('/').filter(Boolean)[1] ?? '';
    return this.screens.find((r) => r.path === path) ?? null;
  });

  protected readonly mailingHost = computed(() => {
    const d = this.store.delivery().data;
    return d ? hostOf(d.url) : 'mail.hameemgroup.com';
  });

  ngOnInit(): void {
    // Footer fact: the mailing API host. Each screen loads its own lists.
    if (canUseMailConsole(this.auth)) void this.store.loadDelivery();
  }
}
