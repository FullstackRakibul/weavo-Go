/**
 * ══════════════════════════════════════════════════════════════════
 * MODULE REGISTRY SERVICE
 *
 * Single source of truth for all module & navigation data.
 *
 * Responsibilities:
 *  1. Hold the module registry (list of all modules with metadata)
 *  2. Hold the navigation structure per module
 *  3. Track the currently active module
 *  4. Synchronise with the Angular Router (NavigationEnd → activeModuleId)
 *  5. Provide helpers consumed by Sidebar, Header, ModuleLauncher, TabBar
 *  6. Be API-ready: data can be swapped from static constants to HTTP
 *
 * Reactive flow:
 *   Router URL changes → ModuleRegistryService detects moduleId from URL
 *   → updates `_activeModuleId` signal → all computed signals recalculate
 *   → Sidebar / Header / TabBar re-render via OnPush + signals
 * ══════════════════════════════════════════════════════════════════
 */
import { Injectable, signal, computed, inject, DestroyRef } from '@angular/core';
import { Router, NavigationEnd, Event as RouterEvent, Routes } from '@angular/router';
import { filter } from 'rxjs/operators';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Module, ModuleId, NavItem } from '../models/module.model';
import { MODULES } from '../../shared/components/sidebar/sidebar.constants';
import { moduleNavigation } from '../models/module.models.NavigationItem';
// ── Static Import Map (for build-time resolution) ────────────────
// Every module with an implemented route file must be listed here.
// Modules not listed will show a placeholder "Under Development" page.
const MODULE_IMPORT_MAP: Record<string, () => Promise<unknown>> = {
  hcm: () => import('../../features/hcm/hcm.routes'),
  merchandising: () => import('../../features/merchandising/merchandising.routes'),
  administration: () => import('../../features/administration/administration.routes'),
  projects: () => import('../../features/projects/projects.routes'),
  mail_console: () => import('../../features/mail-console/mail-console.routes'),
  // Add new module route entries here as they are implemented:
  // production:  () => import('../../features/production/production.routes'),
};

@Injectable({ providedIn: 'root' })
export class ModuleRegistryService {
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  // ── Private state ──────────────────────────────────────────────
  private readonly _modules = signal<Module[]>(
    [...MODULES].sort((a, b) => a.order - b.order)
  );
  private readonly _navigation = signal<Record<string, NavItem[]>>(moduleNavigation);
  private readonly _activeModuleId = signal<ModuleId | null>(null);

  // ── Public readonly signals ────────────────────────────────────
  /** All registered modules, sorted by `order` */
  readonly modules = this._modules.asReadonly();

  /** Navigation tree lookup keyed by module id */
  readonly navigation = this._navigation.asReadonly();

  /** Currently active module id (synced from URL) */
  readonly activeModuleId = this._activeModuleId.asReadonly();

  /** The full Module object for the active module */
  readonly activeModule = computed<Module | undefined>(() => {
    const id = this._activeModuleId();
    return id ? this._modules().find(m => m.id === id) : undefined;
  });

  /** Navigation tree for the currently active module */
  readonly activeNav = computed<NavItem[]>(() => {
    const id = this._activeModuleId();
    return id ? (this._navigation()[id] ?? []) : [];
  });

  /**
   * Modules filtered by `enabled` flag.
   * In the future this can also incorporate user permissions.
   */
  readonly enabledModules = computed<Module[]>(() =>
    this._modules().filter(m => m.enabled)
  );

  /**
   * Flat list of all searchable nav items across all modules.
   * Used by GlobalSearch to search pages without hardcoded lists.
   */
  readonly searchablePages = computed(() => {
    const pages: Array<{ moduleId: ModuleId; moduleName: string; item: NavItem; parentLabel?: string }> = [];
    const nav = this._navigation();
    this._modules().forEach(mod => {
      const items = nav[mod.id] ?? [];
      this.flattenNavItems(items, mod.id, mod.label, pages);
    });
    return pages;
  });

  // ── Constructor: Router Sync ───────────────────────────────────
  constructor() {
    // Sync active module from the current URL on startup
    this.syncModuleFromUrl(this.router.url);

    // Listen to future navigations
    this.router.events.pipe(
      filter((event: RouterEvent): event is NavigationEnd => event instanceof NavigationEnd),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe((event: NavigationEnd) => {
      this.syncModuleFromUrl(event.urlAfterRedirects);
    });
  }

  // ══════════════════════════════════════════════════════════════
  //  PUBLIC METHODS
  // ══════════════════════════════════════════════════════════════

  /** Manually set the active module (e.g. from sidebar module selector) */
  setActiveModule(id: ModuleId): void {
    this._activeModuleId.set(id);
  }

  /** Look up a module by its id */
  getModuleById(id: ModuleId): Module | undefined {
    return this._modules().find(m => m.id === id);
  }

  /** Look up the gradient CSS class for a module */
  getModuleGradient(id: string): string {
    return this._modules().find(m => m.id === id)?.gradient
      ?? 'bg-gradient-to-br from-gray-500 to-gray-700';
  }

  /** Get navigation items for a specific module */
  getNavigationForModule(id: ModuleId): NavItem[] {
    return this._navigation()[id] ?? [];
  }

  /** Register / override navigation for a specific module at runtime */
  registerNavigation(moduleId: ModuleId, navItems: NavItem[]): void {
    this._navigation.update(nav => ({ ...nav, [moduleId]: navItems }));
  }

  /**
   * Dynamically load modules from an API (future-ready).
   * Call this from an APP_INITIALIZER or ngOnInit.
   */
  loadModulesFromApi(modules: Module[], navMap?: Record<string, NavItem[]>): void {
    this._modules.set([...modules].sort((a, b) => a.order - b.order));
    if (navMap) {
      this._navigation.set(navMap);
    }
  }

  // ── Route Generation ───────────────────────────────────────────

  /**
   * Generate Angular Routes for all registered modules.
   * Modules with entries in MODULE_IMPORT_MAP get lazy-loaded;
   * others fall back to a placeholder component.
   */
  getFeatureRoutes(): Routes {
    return this._modules().map(mod => ({
      path: mod.id,
      loadChildren: this.loadModuleRoutes(mod.id),
      data: { moduleId: mod.id },
    }));
  }

  /**
   * Check whether a module has an implemented route file.
   */
  isModuleImplemented(moduleId: string): boolean {
    return moduleId in MODULE_IMPORT_MAP;
  }

  // ══════════════════════════════════════════════════════════════
  //  PRIVATE HELPERS
  // ══════════════════════════════════════════════════════════════

  /**
   * Extract the module id from the current URL.
   * URL pattern: `/moduleId/...` or `#/moduleId/...` (HashLocationStrategy)
   */
  private syncModuleFromUrl(url: string): void {
    // Strip any leading hash for hash-based routing
    const path = url.replace(/^#/, '');
    const segments = path.split('/').filter(Boolean);
    if (segments.length === 0) return;

    const first = segments[0] as ModuleId;
    const exists = this._modules().some(m => m.id === first);
    if (exists && this._activeModuleId() !== first) {
      this._activeModuleId.set(first);
    }
  }

  /**
   * Create a lazy-loader function for a single module's routes.
   * If the module isn't in MODULE_IMPORT_MAP it resolves to a placeholder.
   */
  private loadModuleRoutes(moduleId: string): () => Promise<Routes> {
    const importFn = MODULE_IMPORT_MAP[moduleId];

    // No route file → placeholder
    if (!importFn) {
      return () => Promise.resolve([{
        path: '',
        loadComponent: () =>
          import('../../pages/module-placeholder/module-placeholder.component').then(
            c => c.ModulePlaceholderComponent
          ),
        data: {
          moduleId,
          title: moduleId.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
        },
      }] as Routes);
    }

    // Route file exists → try to load with fallback
    return () =>
      importFn()
        .then((m: unknown) => {
          const mod = m as Record<string, unknown>;
          const routeKey = `${moduleId.toUpperCase()}_ROUTES`;
          if (mod[routeKey]) return mod[routeKey] as Routes;
          if (mod['default']) return mod['default'] as Routes;

          // Heuristic: first exported array
          const fallbackKey = Object.keys(mod).find(
            key => Array.isArray(mod[key]) && (mod[key] as unknown[]).length > 0
          );
          if (fallbackKey) {
            console.warn(`[ModuleRegistry] Using fallback export '${fallbackKey}' for: ${moduleId}`);
            return mod[fallbackKey] as Routes;
          }

          console.warn(`[ModuleRegistry] No routes export found for: ${moduleId}`);
          return [] as Routes;
        })
        .catch((error: unknown) => {
          console.error(`[ModuleRegistry] Failed to load module '${moduleId}':`, error);
          return [{
            path: '',
            loadComponent: () =>
              import('../../pages/module-placeholder/module-placeholder.component').then(
                c => c.ModulePlaceholderComponent
              ),
            data: {
              moduleId,
              title: moduleId.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
            },
          }] as Routes;
        });
  }

  /**
   * Recursively flatten nav items for search indexing.
   */
  private flattenNavItems(
    items: NavItem[],
    moduleId: ModuleId,
    moduleName: string,
    result: Array<{ moduleId: ModuleId; moduleName: string; item: NavItem; parentLabel?: string }>,
    parentLabel?: string,
  ): void {
    for (const item of items) {
      if (item.children?.length) {
        this.flattenNavItems(item.children, moduleId, moduleName, result, item.label);
      } else {
        result.push({ moduleId, moduleName, item, parentLabel });
      }
    }
  }
}
