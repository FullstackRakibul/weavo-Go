/**
 * ══════════════════════════════════════════════════════════════════
 * PROJECTS ROUTES
 *
 * Registered in MODULE_IMPORT_MAP in BOTH:
 *   • src/app/app.routes.ts
 *   • src/app/core/services/module-registry.service.ts
 *
 * Sidebar nav item ids map to these paths (`/projects/<navItemId>`).
 * ══════════════════════════════════════════════════════════════════
 */
import { Routes } from '@angular/router';
import { ProjectsComponent } from './projects.component';

export const PROJECTS_ROUTES: Routes = [
  {
    path: '',
    component: ProjectsComponent,
    children: [
      {
        path: '',
        redirectTo: 'task-manager',
        pathMatch: 'full',
      },
      {
        path: 'task-manager',
        loadComponent: () =>
          import('./pages/task-manager/task-manager.component').then(m => m.TaskManagerComponent),
      },
      {
        // Project nav items without a dedicated page yet (dashboard,
        // project list, details) keep the standard placeholder.
        path: '**',
        loadComponent: () =>
          import('../../pages/module-placeholder/module-placeholder.component').then(
            m => m.ModulePlaceholderComponent
          ),
        data: { moduleId: 'projects', title: 'Projects' },
      },
    ],
  },
];
