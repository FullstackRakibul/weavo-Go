import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { NavItem } from './sidebar.types';

@Component({
  selector: 'app-nav-item',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div>
      <!-- Section header (level 0 with children) -->
      @if (level === 0 && hasChildren) {
        <div class="mb-2 mt-2 first:mt-0 px-2 animate-in fade-in slide-in-from-left-2 duration-400">
          <div class="flex items-center gap-1.5 mb-1 px-1">
            <span class="text-[10px] font-bold uppercase tracking-wider text-muted-foreground/50 select-none transition-colors duration-200 group-hover:text-primary">
              {{ item.label }}
            </span>
            <div class="h-px bg-gradient-to-r from-border/40 to-transparent flex-1"></div>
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
        <div class="relative group/item">
          <button
            (click)="onItemClick()"
            [class]="'w-full flex items-center justify-between transition-all duration-200 ease-out group select-none relative overflow-hidden ' +
              (level === 0
                ? 'py-1.5 px-2 rounded-md mx-1 w-[calc(100%-8px)]'
                : 'py-1 px-2 rounded-sm text-[12px] ml-1 w-[calc(100%-4px)]') +
              (!hasChildren
                ? ' cursor-pointer hover:bg-muted/40 text-muted-foreground hover:text-foreground active:bg-muted/60 hover:shadow-sm border border-transparent hover:border-border/30'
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
                    ? 'bg-muted/30 text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary group-hover:scale-105'
                    : 'bg-transparent')">
                  <lucide-icon [img]="item.icon" class="w-3.5 h-3.5"></lucide-icon>
                </div>
              }

              @if (level > 0) {
                <div class="flex items-center justify-center w-4 h-4">
                  <lucide-icon [img]="item.icon"
                    [class]="'w-3.5 h-3.5 transition-all duration-200 ' +
                      (hasChildren ? 'text-foreground' : 'text-muted-foreground/60 group-hover:text-primary')">
                  </lucide-icon>
                </div>
              }

              <span [class]="'truncate transition-colors duration-200 ' +
                (level === 0 ? 'font-medium text-[12.5px]' : 'text-[12px] font-medium')">
                {{ item.label }}
              </span>
            </div>

            @if (item.badge) {
              <span class="px-1.5 py-px rounded-sm text-[9px] font-bold bg-primary/10 text-primary border border-primary/20 leading-none relative z-10 transition-all duration-200 group-hover:scale-105">
                {{ item.badge }}
              </span>
            }

            <!-- Hover Indicator Line (Left) -->
            @if (!hasChildren) {
              <div class="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-0 bg-primary/40 opacity-0 group-hover:h-3/5 group-hover:opacity-100 transition-all duration-300 ease-out rounded-r-full"></div>
            }
          </button>

          @if (hasChildren) {
            <div [class]="'ml-5 pl-2 border-l ' + (isDark ? 'border-gray-800/50' : 'border-gray-200/50') + ' my-0.5 space-y-px transition-all duration-200'">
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
  `]
})
export class NavItemComponent {
  @Input() item!: NavItem;
  @Input() level = 0;
  @Input() parentLabel?: string;
  @Input() parentIcon?: any;
  @Input() isDark = false;
  @Output() navClick = new EventEmitter<{ item: NavItem; parentLabel?: string; parentIcon?: any }>();

  get hasChildren(): boolean {
    return !!this.item.children && this.item.children.length > 0;
  }

  onItemClick(): void {
    if (!this.hasChildren) {
      this.navClick.emit({ item: this.item, parentLabel: this.parentLabel, parentIcon: this.parentIcon });
    }
  }
}