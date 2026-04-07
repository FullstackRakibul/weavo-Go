/**
 * ══════════════════════════════════════════════════════════════════
 * MODULE SERVICE  (Backward-Compatibility Façade)
 *
 * This service now delegates entirely to ModuleRegistryService.
 * Existing components that inject `ModuleService` will continue to
 * work without any changes, while new code should prefer injecting
 * `ModuleRegistryService` directly.
 *
 * TODO: Once all consumers are migrated, this file can be removed.
 * ══════════════════════════════════════════════════════════════════
 */
import { Injectable, inject } from '@angular/core';
import { ModuleId, NavItem } from '../models/module.model';
import { Routes } from '@angular/router';
import { ModuleRegistryService } from './module-registry.service';

@Injectable({ providedIn: 'root' })
export class ModuleService {
  private readonly registry = inject(ModuleRegistryService);

  // ── Re-exposed signals ────────────────────────────────────────
  readonly modules = this.registry.modules;
  readonly navigation = this.registry.navigation;
  readonly activeModuleId = this.registry.activeModuleId;
  readonly activeModule = this.registry.activeModule;
  readonly activeNav = this.registry.activeNav;

  // ── Re-exposed methods ────────────────────────────────────────
  setActiveModule(id: ModuleId): void {
    this.registry.setActiveModule(id);
  }

  getModuleById(id: ModuleId) {
    return this.registry.getModuleById(id);
  }

  getNavigationForModule(id: ModuleId): NavItem[] {
    return this.registry.getNavigationForModule(id);
  }

  getFeatureRoutes(): Routes {
    return this.registry.getFeatureRoutes();
  }
}
