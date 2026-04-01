import { Injectable, signal, computed } from '@angular/core';
import { Module, ModuleId, NavItem } from '../models/module.model';
import { MODULES, moduleNavigation } from '../../shared/components/sidebar/sidebar.constants';
import { Routes } from '@angular/router';

@Injectable({ providedIn: 'root' })
export class ModuleService {
  // ── Private state ──────────────────────────────────
  private readonly _modules = signal<Module[]>(MODULES);
  private readonly _navigation = signal<Record<ModuleId, NavItem[]>>(moduleNavigation);
  private readonly _activeModuleId = signal<ModuleId | null>(null);

  // ── Public readonly signals ────────────────────────
  readonly modules = this._modules.asReadonly();
  readonly navigation = this._navigation.asReadonly();
  readonly activeModuleId = this._activeModuleId.asReadonly();

  /** The currently active module object */
  readonly activeModule = computed<Module | undefined>(() => {
    const id = this._activeModuleId();
    return id ? this._modules().find(m => m.id === id) : undefined;
  });

  /** Navigation tree for the currently active module */
  readonly activeNav = computed<NavItem[]>(() => {
    const id = this._activeModuleId();
    return id ? (this._navigation()[id] ?? []) : [];
  });

  // ── Methods ────────────────────────────────────────

  setActiveModule(id: ModuleId) {
    this._activeModuleId.set(id);
  }

  getModuleById(id: ModuleId): Module | undefined {
    return this._modules().find(m => m.id === id);
  }

  getNavigationForModule(id: ModuleId): NavItem[] {
    return this._navigation()[id] ?? [];
  }

  /**
   * Generate lazy‑loaded feature routes based on the MODULES registry.
   * Each feature module should have a `<module-id>.routes.ts` file exporting
   * a constant `<MODULE_ID>_ROUTES`.
   */

  getFeatureRoutes(): Routes {
    const routes: Routes = [];
    this._modules().forEach((mod) => {
      routes.push({
        path: mod.id,
        loadChildren: () =>
          import(`../../features/${mod.id}/${mod.id}.routes`).then((m) => m[`${mod.id.toUpperCase()}_ROUTES`]),
        // Add guards if needed, e.g., canActivate: [ModuleGuard]
        data: { moduleId: mod.id },
      });
    });
    return routes;
  }
}
