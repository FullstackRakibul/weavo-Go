import { Routes } from '@angular/router';
import { mailConsoleGuard } from './mail-console.guard';
import { templatesLeaveGuard } from './pages/templates/templates-leave.guard';

/**
 * /mail_console (the `mail_console` module). The shell provides MailConsoleStore, so the store (and any
 * credentials in it) lives exactly as long as the user stays in here.
 */
export const MAIL_CONSOLE_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/mail-console-shell.component').then((m) => m.MailConsoleShellComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'clients' },
      {
        path: 'no-access',
        loadComponent: () => import('./pages/no-access.component').then((m) => m.MailNoAccessComponent),
      },
      {
        path: '',
        canActivateChild: [mailConsoleGuard],
        children: [
          {
            path: 'clients',
            loadComponent: () =>
              import('./pages/clients/clients-page.component').then((m) => m.ClientsPageComponent),
          },
          {
            path: 'templates',
            canDeactivate: [templatesLeaveGuard],
            loadComponent: () =>
              import('./pages/templates/templates-page.component').then((m) => m.TemplatesPageComponent),
          },
          {
            path: 'delivery',
            loadComponent: () =>
              import('./pages/delivery/delivery-page.component').then((m) => m.DeliveryPageComponent),
          },
          {
            path: 'console',
            loadComponent: () =>
              import('./pages/api-console/api-console-page.component').then((m) => m.ApiConsolePageComponent),
          },
        ],
      },
    ],
  },
];
