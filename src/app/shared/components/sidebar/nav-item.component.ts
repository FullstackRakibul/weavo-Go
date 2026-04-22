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
        <div class="mb-4 mt-2 first:mt-0 px-2 animate-in fade-in slide-in-from-left-2 duration-400">
          <div class="flex items-center gap-2 mb-1.5">
            <span class="text-[10px] px-2 font-bold uppercase tracking-widest text-muted-foreground/60 select-none group-hover:text-primary transition-colors">
              {{ item.label }}
            </span>
            <div class="h-px bg-linear-to-r from-border/60 to-transparent flex-1"></div>
          </div>
          <div class="space-y-0.5">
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
            [class]="'w-full px-1 flex items-center justify-between transition-all duration-300 ease-out group select-none relative overflow-hidden ' +
              (level === 0
                ? 'py-2 px-1 mb-1 hover:pl-3 hover:w-[calc(100%-12px)] rounded-sm mx-2 w-[calc(100%-16px)]'
                : 'py-1.5 px-1 rounded-sm text-[12px] ml-1 w-[calc(100%-4px)]') +
              (!hasChildren
                ? ' cursor-pointer  hover:bg-muted/60 text-muted-foreground hover:text-foreground active:bg-muted hover:shadow-sm border border-transparent hover:border-border/20'
                : ' cursor-default font-semibold text-muted-foreground mt-2 mb-1 hover:text-foreground')">
            <!-- Hover Glint Effect -->
            @if (!hasChildren) {
              <div class="absolute inset-0 bg-linear-to-r from-primary/0 via-primary/5 to-primary/0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 ease-in-out pointer-events-none"></div>
            }

            <div class="flex items-center gap-2.5 min-w-0 hover:pl-2 hover:w-[calc(100%-12px)] relative z-10 transition-all duration-300 ease-out">
              <!-- Icon Logic -->
              @if (level === 0) {
                <div [class]="'w-6 h-6 rounded-sm flex items-center justify-center transition-all duration-300 ' +
                  (!hasChildren
                    ? 'bg-muted/30 text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary group-hover:scale-110 shadow-sm'
                    : 'bg-transparent')">
                  <lucide-icon [img]="item.icon" class="w-3.5 h-3.5"></lucide-icon>
                </div>
              }

              @if (level > 0) {
                <div class="flex items-center justify-center w-4 h-4">
                  <lucide-icon [img]="item.icon"
                    [class]="'w-3.5 h-3.5 transition-colors duration-200 ' +
                      (hasChildren ? 'text-foreground' : 'text-muted-foreground/70 group-hover:text-primary')">
                  </lucide-icon>
                </div>
              }

              <span [class]="'truncate transition-colors duration-200 ' +
                (level === 0 ? 'font-medium text-[13px]' : 'font-medium')">
                {{ item.label }}
              </span>
            </div>

            @if (item.badge) {
              <span class="px-1.5 py-0.5 rounded-sm text-[9px] font-bold bg-primary/10 text-primary border border-primary/20 leading-none shadow-sm relative z-10">
                {{ item.badge }}
              </span>
            }

            <!-- Active Indicator Line (Left) -->
            @if (!hasChildren) {
              <div class="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-0 bg-primary opacity-0 group-hover:h-3/5 group-hover:opacity-100 transition-all duration-300 ease-out rounded-r-full"></div>
            }
          </button>

          @if (hasChildren) {
            <div [class]="'ml-5 pl-2 border-l ' + (isDark ? 'border-gray-800' : 'border-gray-200/60') + ' my-1 space-y-0.5'">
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
  styles: [`:host { display: block; }`]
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