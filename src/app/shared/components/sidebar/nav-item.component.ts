import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy, inject } from '@angular/core';
import { LucideAngularModule, ChevronRight, ChevronsRight } from 'lucide-angular';
import { NavItem } from './sidebar.types';
import { TabService } from '../../../core/services/tab.service';

@Component({
  selector: 'app-nav-item',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div>
      <!-- Section header (level 0 with children) -->
      @if (level === 0 && hasChildren) {
        <div class="mb-2 mt-2 first:mt-0 pb-1 py-2 animate-in fade-in slide-in-from-left-2 duration-400">
          <div class="flex items-center gap-1.5 mb-1 px-1">
            <span class="text-[10px] font-bold uppercase tracking-wider text-muted-foreground/50 select-none transition-colors duration-200 group-hover:text-primary">
              {{ item.label }}
            </span>
            <div class="h-px bg-linear-to-r from-border/40 to-transparent flex-1"></div>
          </div>
          <div class="space-y-px">
            @for (child of item.children; track child.id) {
              <app-nav-item
                [item]="child"
                [level]="level + 1"
                [parentLabel]="item.label"
                [parentIcon]="item.icon"
                [isDark]="isDark"
                (navClick)="navClick.emit($event)">
              </app-nav-item>
            }
          </div>
        </div>
      } @else {
        <!-- Regular nav item -->
        @let isActive = !hasChildren && tabService.activeTabId() === item.id;
        <div class="relative group/item">
          <button
            (click)="onItemClick()"
            [class]="'w-full flex items-center justify-between transition-all duration-200 ease-out group select-none relative overflow-hidden ' +
              (level === 0
                ? 'py-1.5 px-2.5 rounded-md mx-1 w-[calc(100%-8px)]'
                : 'py-1.5 px-2.5 rounded-sm ml-1 w-[calc(100%-4px)]') +
              (!hasChildren
                ? (isActive
                    ? ' cursor-pointer bg-white text-foreground border border-dashed border-primary/20'
                    : ' cursor-pointer hover:bg-muted/40 text-muted-foreground hover:text-foreground active:bg-muted/60 hover:shadow-sm border border-transparent hover:border-border/30')
                : ' cursor-default font-semibold text-muted-foreground/70 mt-1.5 mb-0.5 hover:text-foreground')">

            <!-- Hover Glint Effect -->
            @if (!hasChildren) {
              <div class="absolute inset-0 bg-gradient-to-r from-primary/0 via-primary/5 to-primary/0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 ease-out pointer-events-none"></div>
            }

            <div class="flex items-center gap-2 min-w-0 relative z-10 transition-transform duration-200 group-hover:translate-x-0.5">
              <!-- Icon Logic -->
              @if (level === 0) {
                <div [class]="'w-6 h-6 rounded-md flex items-center justify-center transition-all duration-200 ' +
                  (!hasChildren
                    ? (isActive
                        ? 'bg-primary text-white'
                        : 'bg-muted/30 text-primary group-hover:bg-primary/10 group-hover:text-primary group-hover:scale-105')
                    : 'bg-transparent')">
                  <lucide-icon [img]="item.icon" [strokeWidth]="2.2" class="w-3.5 h-3.5"></lucide-icon>
                </div>
              }

              @if (level > 0) {
                <div class="flex items-center justify-center w-4 h-4">
                  <lucide-icon [img]="item.icon" [strokeWidth]="2.2"
                    [class]="'w-3.5 h-3.5 transition-all duration-200 ' +
                      (hasChildren ? 'text-foreground' : (isActive ? 'text-primary' : 'text-muted-foreground/60 group-hover:text-primary'))">
                  </lucide-icon>
                </div>
              }

              <span [class]="'truncate transition-colors duration-200 text-xs tracking-tight ' +
                (level === 0 ? 'font-medium' : 'font-medium')">
                {{ item.label }}
              </span>
            </div>

            <div class="flex items-center gap-1.5 relative z-10 shrink-0">
              @if (item.badge) {
                <span class="px-1.5 py-px rounded-sm text-[9px] font-bold bg-primary/10 text-primary border border-primary/20 leading-none transition-all duration-200 group-hover:scale-105">
                  {{ item.badge }}
                </span>
              }
              <!-- B. Right-side arrow: hasChildren folder indicator -->
              @if (hasChildren) {
                <lucide-icon [img]="ChevronRightIcon" [strokeWidth]="2.2"
                  class="w-3 h-3 text-muted-foreground/50 opacity-0 translate-x-1 scale-90 group-hover:opacity-100 group-hover:translate-x-0 group-hover:scale-100 transition-all duration-200 ease-out shrink-0">
                </lucide-icon>
              }
              <!-- B. Right-side arrow: leaf nav indicator -->
              @if (!hasChildren) {
                <lucide-icon [img]="ChevronRightIcon" [strokeWidth]="2.2"
                  class="w-3 h-3 text-primary/60 opacity-0 translate-x-1 scale-90 group-hover:opacity-100 group-hover:translate-x-0 group-hover:scale-100 transition-all duration-200 ease-out shrink-0">
                </lucide-icon>
              }
            </div>

            <!-- A. Left-side border indicator: h-0 → h-3/5 + opacity on hover -->
            @if (!hasChildren) {
              <div class="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-0 group-hover:h-3/5 bg-primary opacity-0 group-hover:opacity-100 transition-all duration-150 ease-out rounded-r-md"></div>
            }
          </button>

          <!-- D. Submenu accordion with weave animation and token-based border -->
          @if (hasChildren) {
            <div class="pl-2 border-l border-border/40 my-0.5 space-y-px animate-weaving">
              @for (child of item.children; track child.id) {
                <app-nav-item
                  [item]="child"
                  [level]="level + 1"
                  [parentLabel]="item.label"
                  [parentIcon]="item.icon"
                  [isDark]="isDark"
                  (navClick)="navClick.emit($event)">
                </app-nav-item>
              }
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    :host { display: block; }

    @keyframes weaveIn {
      0%   { opacity: 0; max-height: 0; transform: scaleY(0.85); transform-origin: top center; }
      55%  { opacity: 1; transform: scaleY(1.03); }
      75%  { transform: scaleY(0.98); }
      100% { opacity: 1; max-height: 600px; transform: scaleY(1); transform-origin: top center; }
    }

    .animate-weaving {
      animation: weaveIn 320ms cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
      overflow: hidden;
    }
  `]
})
export class NavItemComponent {
  readonly tabService = inject(TabService);

  @Input() item!: NavItem;
  @Input() level = 0;
  @Input() parentLabel?: string;
  @Input() parentIcon?: any;
  @Input() isDark = false;
  @Output() navClick = new EventEmitter<{ item: NavItem; parentLabel?: string; parentIcon?: any }>();

  protected readonly ChevronRightIcon = ChevronsRight;

  get hasChildren(): boolean {
    return !!this.item.children && this.item.children.length > 0;
  }

  onItemClick(): void {
    if (!this.hasChildren) {
      this.navClick.emit({ item: this.item, parentLabel: this.parentLabel, parentIcon: this.parentIcon });
    }
  }
}
