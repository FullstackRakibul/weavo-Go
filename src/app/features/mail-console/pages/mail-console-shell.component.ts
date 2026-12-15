import { ChangeDetectionStrategy, Component, OnInit, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { KeyRound, LayoutTemplate, LucideAngularModule, Server, SquareTerminal } from 'lucide-angular';
import { environment } from '../../../../environment';
import { AuthService } from '../../../core/auth/services/auth.service';
import type { LucideIconType } from '../../../core/models/module.model';
import { MailConsoleStore } from '../data/mail-console.store';
import { hostOf } from '../data/mail-console.models';
import { canUseMailConsole } from '../mail-console.guard';
import { McDialogOutletComponent, MailDialog } from '../ui/confirm-dialog';
import { McToastOutletComponent, MailFeedback } from '../ui/feedback';
import { UI } from '../ui/mc-ui';

interface RailItem {
  path: string;
  label: string;
  description: string;
  icon: LucideIconType;
  count: () => number | null;
}

/**
 * Mail Console frame: left rail and the routed screen. It lives inside the
 * app's tab content, so the app header stays the only top bar; each screen
 * puts its one primary action there through PageHeaderService.
 *
 * MailConsoleStore is provided here so it is destroyed on leaving.
 */
@Component({
  selector: 'app-mail-console-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, LucideAngularModule, McToastOutletComponent, McDialogOutletComponent],
  providers: [MailConsoleStore, MailFeedback, MailDialog],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block min-h-full bg-muted/40' },
  template: `
    <div class="flex min-h-full flex-col lg:flex-row">
      <aside
        class="shrink-0 border-b border-border bg-card lg:w-[220px] lg:border-b-0 lg:border-r"
        aria-label="Mail Console"
      >
        <nav class="flex gap-1 overflow-x-auto p-2 lg:flex-col lg:p-3">
          @for (item of rail; track item.path) {
            <a
              [routerLink]="item.path"
              routerLinkActive=""
              #rla="routerLinkActive"
              [attr.aria-current]="rla.isActive ? 'page' : null"
              [class]="
                'flex shrink-0 items-center justify-between gap-3 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors ' +
                ui.focus +
                (rla.isActive
                  ? ' bg-foreground text-background'
                  : ' text-muted-foreground hover:bg-muted hover:text-foreground')
              "
            >
              <span class="flex items-center gap-2.5 whitespace-nowrap">
                <lucide-icon [img]="item.icon" class="h-4 w-4 shrink-0" aria-hidden="true" />
                {{ item.label }}
              </span>
              <span [class]="'font-mono text-xs tabular-nums ' + (rla.isActive ? 'opacity-70' : 'text-muted-foreground/70')">
                {{ item.count() ?? '–' }}
              </span>
            </a>
          }
        </nav>

        <dl class="hidden space-y-2 border-t border-border p-4 text-xs text-muted-foreground lg:block">
          <div>
            <dt>mail-api</dt>
            <dd class="truncate font-mono text-foreground" [title]="apiHost">{{ apiHost }}</dd>
          </div>
          <div>
            <dt>Client sends</dt>
            <dd class="font-mono text-foreground">id + token + secret</dd>
          </div>
          <div>
            <dt>Mailing API</dt>
            <dd class="truncate font-mono text-foreground" [title]="mailingHost()">{{ mailingHost() }}</dd>
          </div>
          @if (store.isMock) {
            <div class="pt-1 text-amber-700 dark:text-amber-400">Demo data · mail-api not connected</div>
          }
        </dl>
      </aside>

      <main class="min-w-0 flex-1 p-4 sm:p-6">
        <div class="mx-auto max-w-[1440px] space-y-6">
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
          <router-outlet />
        </div>
      </main>
    </div>

    <mc-toast-outlet />
    <mc-dialog-outlet />
  `,
})
export class MailConsoleShellComponent implements OnInit {
  protected readonly store = inject(MailConsoleStore);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  protected readonly ui = UI;
  protected readonly apiHost = hostOf(environment.mailConsole.apiBaseUrl);

  protected readonly rail: readonly RailItem[] = [
    {
      path: 'clients',
      label: 'Clients',
      description: 'Issue the client ID, token and secret an app uses to send mail.',
      icon: KeyRound,
      count: () => this.countOf(this.store.clients()),
    },
    {
      path: 'templates',
      label: 'Templates',
      description: 'Edit, preview and publish the templates clients send with.',
      icon: LayoutTemplate,
      count: () => this.countOf(this.store.templates()),
    },
    {
      path: 'delivery',
      label: 'Mailing API',
      description: 'Where mail-api forwards mail, how it signs, and the Database Mail profiles.',
      icon: Server,
      count: () => this.countOf(this.store.profiles()),
    },
    {
      path: 'console',
      label: 'API console',
      description: 'Send a request exactly as a client app does, and follow it.',
      icon: SquareTerminal,
      count: () => this.store.calls().length,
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
    return this.rail.find((r) => r.path === path) ?? null;
  });

  protected readonly mailingHost = computed(() => {
    const d = this.store.delivery().data;
    return d ? hostOf(d.url) : 'mail.hameemgroup.com';
  });

  ngOnInit(): void {
    if (!canUseMailConsole(this.auth)) return;
    // Rail counters and footer facts.
    void this.store.loadClients();
    void this.store.loadTemplates();
    void this.store.loadProfiles();
    void this.store.loadDelivery();
  }

  private countOf(l: { state: string; data: readonly unknown[] }): number | null {
    return l.state === 'ready' || l.data.length ? l.data.length : null;
  }
}
