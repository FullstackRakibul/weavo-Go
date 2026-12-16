/**
 * ══════════════════════════════════════════════════════════════════
 * MODULE LAUNCHER ("All modules")
 *
 * Apps-menu style popover: a grid of modules, the open one solid, the
 * rest grey, each with a badge for its open tabs. Reads modules from
 * ModuleRegistryService and open tabs from TabService.
 * ══════════════════════════════════════════════════════════════════
 */
import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy, computed, inject } from '@angular/core';
import { LucideAngularModule, Users, Lock, Database, Timer } from 'lucide-angular';
import { ModuleRegistryService } from '../../../core/services/module-registry.service';
import { TabService } from '../../../core/services/tab.service';
import { ModuleId } from '../../../core/models/module.model';

@Component({
  selector: 'app-module-launcher',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (isOpen) {
      <div class="ml-pop shell-pop shell-in shell-scope" role="dialog" aria-labelledby="ml-title">
        <h2 id="ml-title">Modules</h2>

        <div class="ml-grid">
          @for (module of modules(); track module.id) {
            @let isActive = module.id === activeModule;
            @let open = openCounts().get(module.id) ?? 0;
            <button
              type="button"
              class="ml-app"
              [class.ml-on]="isActive"
              [title]="module.description"
              [attr.aria-current]="isActive ? 'true' : null"
              [attr.aria-label]="module.label + (open ? ', ' + open + ' tabs open' : '')"
              (click)="selectModule(module.id)"
            >
              <span class="ml-chip" [class.shell-solid]="isActive" [class.shell-chip]="!isActive">
                <lucide-icon [img]="module.icon" [size]="20" [strokeWidth]="1.75" />
              </span>
              <span class="ml-name">{{ module.label }}</span>
              @if (open) {
                <span class="ml-badge" aria-hidden="true">{{ open }}</span>
              }
            </button>
          }
        </div>

        @if (isAdmin) {
          <div class="shell-label">Administration</div>
          <div class="ml-adm">
            @for (btn of adminButtons; track btn.label) {
              <button type="button" class="shell-row">
                <lucide-icon class="ml-adm-icon" [img]="btn.icon" [size]="16" [strokeWidth]="1.75" />
                <span class="ml-adm-name">{{ btn.label }}</span>
              </button>
            }
          </div>
        }
      </div>
    }
  `,
  styles: [`
    :host { display: contents; }

    .ml-pop {
      position: absolute; top: calc(100% + 7px); right: 0; z-index: 50;
      width: 332px; max-width: calc(100vw - 24px); max-height: calc(100dvh - 76px); overflow: auto;
    }
    h2 { margin: 0; padding: 6px 8px 7px; font-size: 13px; font-weight: 600; line-height: 1.4; color: hsl(var(--foreground)); }

    .ml-grid {
      display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 2px;
      padding: 6px; border-radius: 10px; background: hsl(var(--shell));
    }
    .ml-app {
      position: relative; display: flex; flex-direction: column; align-items: center; gap: 6px;
      padding: 10px 4px 8px; border-radius: 10px;
      font-size: 12px; line-height: 1.25; text-align: center; color: hsl(var(--foreground));
      cursor: pointer; transition: background-color 140ms;
    }
    .ml-app:hover, .ml-app.ml-on { background: hsl(var(--shell-active)); }
    .ml-app.ml-on { font-weight: 600; }
    .ml-chip { display: grid; place-items: center; width: 40px; height: 40px; border-radius: 11px; }
    .ml-name {
      display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;
      overflow: hidden; overflow-wrap: anywhere;
    }
    .ml-badge {
      position: absolute; top: 6px; left: calc(50% + 12px);
      min-width: 16px; height: 16px; padding: 0 4px; border-radius: 6px;
      background: hsl(var(--foreground)); color: hsl(var(--background));
      font-size: 10px; font-weight: 700; line-height: 16px; font-variant-numeric: tabular-nums;
    }

    .ml-adm { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 2px; padding-top: 4px; }
    .ml-adm-icon { color: hsl(var(--shell-label)); display: flex; }
    .ml-adm-name { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  `],
})
export class ModuleLauncherComponent {
  @Input() isOpen = false;
  @Input() activeModule: ModuleId | null = null;
  @Input() isAdmin = true;
  @Output() onClose = new EventEmitter<void>();
  @Output() onModuleChange = new EventEmitter<ModuleId>();

  private readonly registry = inject(ModuleRegistryService);
  private readonly tabService = inject(TabService);

  /** The four admin shortcuts. They have no action yet, as before. */
  readonly adminButtons = [
    { icon: Users, label: 'User Mgmt' },
    { icon: Lock, label: 'Access Control' },
    { icon: Database, label: 'System Config' },
    { icon: Timer, label: 'Audit Logs' },
  ];

  readonly modules = this.registry.enabledModules;

  /** Open tabs per module, for the badge on each chip. */
  readonly openCounts = computed(() => {
    const counts = new Map<string, number>();
    for (const tab of this.tabService.tabs()) {
      if (tab.moduleId) counts.set(tab.moduleId, (counts.get(tab.moduleId) ?? 0) + 1);
    }
    return counts;
  });

  selectModule(moduleId: ModuleId): void {
    this.onModuleChange.emit(moduleId);
    this.onClose.emit();
  }
}
