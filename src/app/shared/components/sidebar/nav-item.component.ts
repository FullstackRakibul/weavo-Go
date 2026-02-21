import { Component, Input, Output, EventEmitter } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { NavItem } from './sidebar.types';

@Component({
    selector: 'app-nav-item',
    standalone: true,
    imports: [LucideAngularModule],
    template: `
    <div>
      <button
        (click)="onItemClick()"
        [class]="'w-full flex items-center justify-between py-1.5 pr-3 text-xs transition-colors group ' +
          (level === 0 ? 'text-muted-foreground hover:text-foreground' : 'text-muted-foreground hover:bg-muted/50 group-hover:text-foreground') +
          (hasChildren ? ' cursor-default' : ' hover:bg-muted/50 cursor-pointer')"
        [style.paddingLeft]="level === 0 ? '16px' : '0px'">
        <div class="flex items-center gap-3">
          <lucide-icon [img]="item.icon" class="w-4 h-4 flex-shrink-0 text-muted-foreground group-hover:text-foreground"></lucide-icon>
          <span class="truncate text-left">{{ item.label }}</span>
        </div>
        @if (item.badge) {
          <span class="px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-primary text-primary-foreground">
            {{ item.badge }}
          </span>
        }
      </button>
      @if (hasChildren) {
        <div [class]="'ml-[24px] pl-4 border-l ' + (isDark ? 'border-gray-800' : 'border-gray-200')">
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
