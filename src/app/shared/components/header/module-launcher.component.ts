import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  LucideAngularModule,
  Grip,
  X,
  Users,
  Shirt,
  Scissors,
  Factory,
  Package,
  Truck,
  ClipboardCheck,
  DollarSign,
  Timer,
  Ship,
  Shield,
  Lock,
  Database
} from 'lucide-angular';
import { ModuleService } from '../../../core/services/module.service';
import { ModuleId } from '../../../core/models/module.model';

@Component({
  selector: 'app-module-launcher',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (isOpen) {
      <div
        class="fixed inset-0 z-50 flex flex-col bg-background animate-in fade-in slide-in-from-bottom-10 sm:slide-in-from-bottom-0 sm:zoom-in-95 duration-200
               sm:absolute sm:inset-auto sm:top-full sm:right-0 sm:mt-2 sm:w-[680px] sm:max-h-[80vh] sm:rounded-xl sm:border sm:border-border sm:shadow-xl sm:origin-top-right"
      >
        <!-- Header -->
        <div class="flex items-center justify-between px-4 py-3 sm:px-5 sm:py-4 border-b border-border/40 shrink-0 bg-muted/20">
          <div class="flex items-center gap-3">
            <div class="flex items-center justify-center w-8 h-8 bg-primary/10 text-primary ring-1 ring-inset ring-primary/20 rounded-[10px]">
              <lucide-icon [img]="GripIcon" class="w-4.5 h-4.5" [strokeWidth]="2.5"></lucide-icon>
            </div>
            <div>
              <h2 class="text-sm font-bold text-foreground tracking-tight leading-none">WeavoGo Modules</h2>
              <p class="text-[10px] text-muted-foreground font-medium uppercase tracking-wider mt-1">Enterprise Suite</p>
            </div>
          </div>
          <button
            (click)="onClose.emit()"
            class="sm:hidden p-2 -mr-2 text-muted-foreground hover:text-foreground"
          >
            <lucide-icon [img]="XIcon" class="w-5 h-5"></lucide-icon>
          </button>
        </div>

        <!-- Scrollable Grid Area -->
        <div class="flex-1 overflow-y-auto min-h-0 p-4 sm:p-5 custom-scrollbar bg-background">
          <div class="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
            @for (module of modules(); track module.id) {
              @let isActive = module.id === activeModule;
              <button
                (click)="selectModule(module.id)"
                class="group relative flex flex-col p-4 text-left transition-all duration-200 border rounded-xl hover:shadow-md hover:-translate-y-0.5"
                [class.bg-primary/5]="isActive"
                [class.border-primary/30]="isActive"
                [class.ring-1]="isActive"
                [class.ring-primary/20]="isActive"
                [class.bg-card]="!isActive"
                [class.border-border/60]="!isActive"
                [class.hover:border-primary/20]="!isActive"
                [class.hover:bg-muted/30]="!isActive"
              >
                <div class="flex items-start justify-between w-full mb-3">
                  <div
                    class="w-10 h-10 rounded-lg flex items-center justify-center transition-colors duration-200"
                    [class.bg-primary]="isActive"
                    [class.text-primary-foreground]="isActive"
                    [class.shadow-sm]="isActive"
                    [class.bg-muted]="!isActive"
                    [class.text-muted-foreground]="!isActive"
                    [class.group-hover:bg-primary/10]="!isActive"
                    [class.group-hover:text-primary]="!isActive"
                  >
                    <lucide-icon [img]="moduleIcon(module.id)" class="w-5 h-5"></lucide-icon>
                  </div>
                  @if (isActive) {
                    <span class="flex h-2 w-2 rounded-full bg-primary animate-pulse shadow-sm shadow-primary/50"></span>
                  }
                </div>

                <div class="space-y-1">
                  <span
                    class="text-xs font-bold tracking-tight block"
                    [class.text-primary]="isActive"
                    [class.text-foreground]="!isActive"
                    [class.group-hover:text-foreground]="!isActive"
                  >
                    {{ module.label }}
                  </span>
                  <p class="text-[10px] text-muted-foreground leading-relaxed line-clamp-2">
                    {{ module.description }}
                  </p>
                </div>
              </button>
            }
          </div>
        </div>

        <!-- Footer (Admin Tools) -->
        @if (isAdmin) {
          <div class="border-t border-border/40 bg-muted/30 shrink-0 p-3 sm:p-4 pb-8 sm:pb-4">
            <div class="flex items-center gap-2 mb-3 px-1">
              <lucide-icon [img]="ShieldIcon" class="w-3 h-3 text-muted-foreground"></lucide-icon>
              <span class="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Administration</span>
            </div>

            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
              @for (btn of adminButtons; track btn.label) {
                <button
                  class="flex items-center gap-2.5 px-3 py-2 rounded-lg border border-border/40 bg-background hover:border-border/80 hover:shadow-sm transition-all group text-left"
                >
                  <div
                    class="w-6 h-6 rounded flex items-center justify-center transition-colors shrink-0"
                    [class]="btn.colorClass + ' ' + btn.bgClass + ' group-hover:text-white'"
                  >
                    <lucide-icon [img]="btn.icon" class="w-3.5 h-3.5"></lucide-icon>
                  </div>
                  <span class="text-[10px] font-medium text-muted-foreground group-hover:text-foreground truncate transition-colors">
                    {{ btn.label }}
                  </span>
                </button>
              }
            </div>
          </div>
        }
      </div>
    }
  `,
  styles: [`
    :host {
      display: contents;
    }
  `]
})
export class ModuleLauncherComponent {
  @Input() isOpen = false;
  @Input() activeModule: ModuleId | null = null;
  @Input() isAdmin = true;
  @Output() onClose = new EventEmitter<void>();
  @Output() onModuleChange = new EventEmitter<ModuleId>();

  private moduleService = inject(ModuleService);

  // Icons used in template
  readonly GripIcon = Grip;
  readonly XIcon = X;
  readonly ShieldIcon = Shield;
  readonly UsersIcon = Users;
  readonly LockIcon = Lock;
  readonly DatabaseIcon = Database;
  readonly TimerIcon = Timer;

  // Admin quick buttons data (same as React)
  readonly adminButtons = [
    { icon: Users, label: 'User Mgmt', colorClass: 'text-blue-500', bgClass: 'bg-blue-500/10 group-hover:bg-blue-500' },
    { icon: Lock, label: 'Access Control', colorClass: 'text-purple-500', bgClass: 'bg-purple-500/10 group-hover:bg-purple-500' },
    { icon: Database, label: 'System Config', colorClass: 'text-amber-500', bgClass: 'bg-amber-500/10 group-hover:bg-amber-500' },
    { icon: Timer, label: 'Audit Logs', colorClass: 'text-emerald-500', bgClass: 'bg-emerald-500/10 group-hover:bg-emerald-500' },
  ];

  // Get modules from service
  modules = this.moduleService.modules; // This is a signal in ModuleService

  // Map module id to icon (could also be stored in module object)
  moduleIcon(moduleId: ModuleId): any {
    const iconMap: Record<ModuleId, any> = {
      hcm: Users,
      merchandising: Shirt,
      sample_development: Scissors,
      production: Factory,
      inventory: Package,
      supply_chain: Truck,
      quality: ClipboardCheck,
      finance: DollarSign,
      ie: Timer,
      sales: Ship,
      compliance: Shield,
      administration: Shield, // fallback
      mis: Timer,
      projects: Package,
      office_docs: Package
    };
    return iconMap[moduleId] || Package;
  }

  selectModule(moduleId: ModuleId): void {
    this.onModuleChange.emit(moduleId);
    this.onClose.emit();
  }
}
