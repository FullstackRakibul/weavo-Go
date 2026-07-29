import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy, inject } from '@angular/core';
import { LucideAngularModule, MoveRight } from 'lucide-angular';
import { NavItem } from './sidebar.types';
import { TabService } from '../../../core/services/tab.service';

/**
 * Alignment contract (keeps every row on the same vertical rails):
 *  - Rows:            mx-2 (8px) + px-2 (8px)  → content rail at 16px
 *  - Icon slot:       fixed w-5 for every level → text rail at 46px
 *  - Section heading: pl-4 (16px)              → aligned with the icon rail
 */
@Component({
  selector: 'app-nav-item',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- Section header (level 0 with children) -->
    @if (level === 0 && hasChildren) {
      <div class="nav-section animate-in fade-in slide-in-from-left-2 duration-400">
        <div class="flex items-center gap-2 pl-4 pr-3 mb-1">
          <span
            class="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground/60 select-none whitespace-nowrap"
          >
            {{ item.label }}
          </span>
          <div class="h-px flex-1 bg-linear-to-r from-border/60 to-transparent"></div>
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
      @let isActive = !hasChildren && tabService.activeTabId() === item.id;
      <div class="relative">
        <!-- Active left border indicator — sits at the sidebar edge, outside the row padding -->
        @if (isActive) {
          <span
            class="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-0.75 rounded-r-full bg-primary"
            aria-hidden="true"
          ></span>
        }

        <button
          type="button"
          (click)="onItemClick()"
          [attr.aria-current]="isActive ? 'page' : null"
          [attr.aria-label]="item.label"
          [class]="'group flex items-center gap-2.5 mx-2 w-[calc(100%-16px)] rounded-md py-1.5 px-2 min-h-8 text-left transition-colors duration-150 select-none ' +
            (!hasChildren
              ? (isActive
                  ? 'cursor-pointer bg-background text-foreground shadow-sm border border-border/60'
                  : 'cursor-pointer text-muted-foreground hover:text-foreground hover:bg-background/60 border border-transparent hover:border-border/40')
              : 'cursor-default text-foreground/80 border border-transparent')">

          <!-- Icon: fixed-width slot so every icon starts on the same rail -->
          <span class="w-5 h-5 flex items-center justify-center shrink-0">
            <lucide-icon
              [img]="item.icon"
              [strokeWidth]="2"
              [class]="'w-4 h-4 transition-colors duration-150 ' +
                (isActive
                  ? 'text-primary'
                  : 'text-muted-foreground/70 group-hover:text-foreground')">
            </lucide-icon>
          </span>

          <span
            [class]="'flex-1 truncate text-[13px] leading-5 tracking-tight transition-colors duration-150 ' +
              (isActive ? 'font-semibold' : 'font-medium')"
          >
            {{ item.label }}
          </span>

          <span class="flex items-center gap-1.5 shrink-0">
            @if (item.badge) {
              <span
                class="px-1.5 py-px rounded-sm text-[9px] font-bold bg-primary/10 text-primary border border-primary/20 leading-none"
              >
                {{ item.badge }}
              </span>
            }
            @if (!hasChildren) {
              <lucide-icon
                [img]="ArrowRightIcon"
                [strokeWidth]="2"
                [class]="'w-3.5 h-3.5 transition-all duration-200 ease-out ' +
                  (isActive
                    ? 'opacity-100 translate-x-0 text-foreground/70'
                    : 'opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 text-muted-foreground/60')">
              </lucide-icon>
            }
          </span>
        </button>

        <!-- Nested submenu (level > 0 with children) -->
        @if (hasChildren) {
          <div class="ml-6 pl-1 border-l border-border/50 mt-0.5 space-y-0.5 animate-weaving">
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
  `,
  styles: [`
    :host { display: block; }

    /* Section spacing — Tailwind's first: variant can't cross the host
       boundary, so the first-section override lives here instead. */
    .nav-section { margin-top: 1rem; }
    :host(:first-child) .nav-section { margin-top: 0.25rem; }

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
  @Input() parentIcon?: unknown;
  @Input() isDark = false;
  @Output() navClick = new EventEmitter<{ item: NavItem; parentLabel?: string; parentIcon?: unknown }>();

  protected readonly ArrowRightIcon = MoveRight;

  get hasChildren(): boolean {
    return !!this.item.children && this.item.children.length > 0;
  }

  onItemClick(): void {
    if (!this.hasChildren) {
      this.navClick.emit({ item: this.item, parentLabel: this.parentLabel, parentIcon: this.parentIcon });
    }
  }
}
