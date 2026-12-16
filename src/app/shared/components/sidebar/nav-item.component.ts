import { Component, ChangeDetectionStrategy, inject, input, output, computed } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { NavItem } from './sidebar.types';
import { LucideIconType, ModuleId } from '../../../core/models/module.model';
import { TabService } from '../../../core/services/tab.service';
import { tabPathFor } from '../../../core/services/tab-identity';

export interface NavClickEvent {
  item: NavItem;
  parentLabel?: string;
  parentIcon?: LucideIconType;
}

/**
 * One entry of a module's page tree. A level-0 item with children renders as a
 * section label; deeper items with children render as a label row followed by
 * their indented children; leaves are rows that open a tab.
 */
@Component({
  selector: 'app-nav-item',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (hasChildren()) {
      @if (level() === 0) {
        <div class="shell-label">{{ item().label }}</div>
      } @else {
        <div class="shell-row nav-parent" [style.padding-left.px]="indent()">
          <lucide-icon [img]="item().icon" [size]="16" [strokeWidth]="1.75" />
          <span class="nav-text">{{ item().label }}</span>
        </div>
      }
      <div role="group" [attr.aria-label]="item().label">
        @for (child of item().children; track child.id) {
          <app-nav-item
            [item]="child"
            [level]="level() + 1"
            [moduleId]="moduleId()"
            [parentLabel]="item().label"
            [parentIcon]="item().icon"
            (navClick)="navClick.emit($event)"
          />
        }
      </div>
    } @else {
      @let isActive = tabService.activeTabId() === path();
      <button
        type="button"
        class="shell-row"
        [style.padding-left.px]="indent()"
        [attr.aria-current]="isActive ? 'page' : null"
        (click)="onItemClick()"
      >
        <lucide-icon [img]="item().icon" [size]="16" [strokeWidth]="1.75" />
        <span class="nav-text">{{ item().label }}</span>
        @if (item().badge) {
          <small class="nav-badge">{{ item().badge }}</small>
        }
      </button>
    }
  `,
  styles: [`
    :host { display: block; }
    .nav-text { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .nav-parent { cursor: default; color: hsl(var(--shell-label)); }
    .nav-parent:hover { background: none; color: hsl(var(--shell-label)); }
    .nav-badge {
      font-size: 12px; font-weight: 600; font-variant-numeric: tabular-nums;
      color: hsl(var(--shell-label));
    }
  `],
})
export class NavItemComponent {
  readonly tabService = inject(TabService);

  readonly item = input.required<NavItem>();
  readonly level = input<number>(0);
  readonly parentLabel = input<string | undefined>(undefined);
  readonly parentIcon = input<LucideIconType | undefined>(undefined);
  /** Module the page belongs to; with the item id it gives the page's path. */
  readonly moduleId = input<ModuleId | null>(null);
  readonly navClick = output<NavClickEvent>();

  readonly hasChildren = computed(() => !!this.item().children?.length);

  /** The page's path, which is also the id of its tab. */
  readonly path = computed(() => tabPathFor({ id: this.item().id, moduleId: this.moduleId() }));

  /** Rows under a section label sit at level 1; each deeper level adds 16px. */
  readonly indent = computed(() => 8 + Math.max(0, this.level() - 1) * 16);

  onItemClick(): void {
    this.navClick.emit({
      item: this.item(),
      parentLabel: this.parentLabel(),
      parentIcon: this.parentIcon(),
    });
  }
}
