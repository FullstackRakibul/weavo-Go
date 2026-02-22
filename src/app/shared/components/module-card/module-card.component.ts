import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule, ArrowRight, Box } from 'lucide-angular';

/**
 * Module Interface
 */
export interface Module {
  id: string;
  label: string;
  description: string;
  icon?: any;
}

/**
 * ModuleCardComponent
 * Interactive card used to launch specific ERP modules.
 */
@Component({
  selector: 'app-module-card',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button 
      (click)="onSelect.emit(module.id)"
      class="group relative flex items-start gap-4 rounded-2xl border border-border-subtle bg-white p-5 text-left transition-all duration-300 hover:border-primary/30 hover:shadow-card hover:-translate-y-1 active:translate-y-0 active:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 w-full overflow-hidden"
      [attr.aria-label]="'Launch ' + module.label + ' module'">
      
      <!-- Background Pattern -->
      <div class="absolute right-0 top-0 opacity-[0.03] rotate-12 -translate-y-2 translate-x-4 pointer-events-none">
        <lucide-icon [img]="module.icon || BoxIcon" class="w-24 h-24"></lucide-icon>
      </div>

      <!-- Icon Section -->
      <div class="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-muted/50 text-muted-foreground transition-all duration-300 group-hover:bg-primary group-hover:text-primary-foreground group-hover:rotate-6 shadow-inner">
        <lucide-icon [img]="module.icon || BoxIcon" class="h-6 w-6"></lucide-icon>
      </div>

      <!-- Text Content -->
      <div class="flex-1 min-w-0 pr-2">
        <div class="flex items-center justify-between mb-1.5">
          <h3 class="font-bold text-sm text-foreground truncate group-hover:text-primary transition-colors">
            {{ module.label }}
          </h3>
          <div class="flex h-5 w-5 items-center justify-center rounded-full bg-primary/0 group-hover:bg-primary/10 transition-all">
            <lucide-icon [img]="ArrowRightIcon" 
                         class="h-3.5 w-3.5 text-primary opacity-0 -translate-x-2 transition-all duration-300 group-hover:opacity-100 group-hover:translate-x-0">
            </lucide-icon>
          </div>
        </div>
        <p class="text-xs text-muted-foreground/80 line-clamp-2 leading-relaxed font-medium">
          {{ module.description }}
        </p>
      </div>

      <!-- Decorative Hover Bar -->
      <div class="absolute bottom-0 left-0 h-full w-1.5 bg-primary/0 group-hover:bg-primary/40 transition-all duration-300"></div>
    </button>
  `
})
export class ModuleCardComponent {
  /** Module data object */
  @Input({ required: true }) module!: Module;
  /** Emits the module ID when the card is clicked */
  @Output() onSelect = new EventEmitter<string>();

  readonly ArrowRightIcon = ArrowRight;
  readonly BoxIcon = Box;
}
