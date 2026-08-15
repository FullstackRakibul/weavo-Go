import { Component, ChangeDetectionStrategy, inject, input, output, computed } from '@angular/core';
import { LucideAngularModule, ChevronsRight, ArrowRight } from 'lucide-angular';
import { NavItem } from './sidebar.types';
import { LucideIconType } from '../../../core/models/module.model';
import { TabService } from '../../../core/services/tab.service';

export interface NavClickEvent {
  item: NavItem;
  parentLabel?: string;
  parentIcon?: LucideIconType;
}

@Component({
  selector: 'app-nav-item',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div>
      <!-- Section header (level 0 with children) -->
      @if (level() === 0 && hasChildren()) {
        <!-- mt-3 = 12px between categories; :host:first-of-type resets it for the first one. -->
        <div class="mb-1.5 mt-3 animate-in fade-in slide-in-from-left-2 duration-400">
          <!-- Category label + one-sided fading divider. mb-1 = 4px to its own children. -->
          <!-- Section Header with Dark Divider -->
        <div class="flex items-center gap-2 mb-1 pl-4.5 pr-2.5">
          <span class="text-[11px] font-bold uppercase tracking-wider text-muted-foreground select-none whitespace-nowrap">
            {{ item().label }}
          </span>
          <div class="h-px flex-1 bg-linear-to-r from-foreground/30 via-foreground/15 to-transparent" aria-hidden="true"></div>
        </div>
          <!-- Children share the exact same horizontal icon axis as level-0 leaves -->
          <div class="space-y-px" role="group" [attr.aria-label]="item().label">
            @for (child of item().children; track child.id) {
              <app-nav-item
                [item]="child"
                [level]="level() + 1"
                [parentLabel]="item().label"
                [parentIcon]="item().icon"
                [isDark]="isDark()"
                (navClick)="navClick.emit($event)">
              </app-nav-item>
            }
          </div>
        </div>
      } @else {
        <!-- Regular nav item -->
        @let isActive = !hasChildren() && tabService.activeTabId() === item().id;
        <div class="relative group/item">
          <!-- Left border indicator: inset from the sidebar wall, floating just before the box.
               Light (border token) on hover, primary when active. -->
          @if (!hasChildren()) {
            <div [class]="'absolute left-1 top-1/2 -translate-y-1/2 w-0.5 rounded-full transition-all duration-150 ease-out pointer-events-none ' +
              (isActive
                ? 'h-3/5 opacity-100 bg-primary'
                : 'h-0 opacity-0 bg-muted-foreground/60 group-hover/item:h-3/5 group-hover/item:opacity-100')"></div>
          }
          <button
            (click)="onItemClick()"
            [attr.aria-current]="isActive ? 'page' : null"
            [class]="'flex items-center justify-between transition-colors duration-200 ease-out group select-none relative ' +
              'py-1.5 px-2.5 rounded-md mr-1 ml-2 w-[calc(100%-14px)]' +
              (!hasChildren()
                ? (isActive
                    ? ' cursor-pointer text-primary bg-linear-to-r from-card via-card/60 to-transparent '
                    : ' cursor-pointer text-foreground/80 hover:text-foreground hover:bg-linear-to-r hover:from-card/90 hover:via-card/45 hover:to-transparent ')
                : ' cursor-default font-semibold text-muted-foreground mt-1.5 mb-0.5 hover:text-foreground')">

            <div class="flex items-center gap-2 min-w-0 relative z-10">
              <!-- Icon: fixed w-4 box so every glyph starts on one shared axis -->
              <div class="w-4 h-4 flex items-center justify-center shrink-0">
                <lucide-icon
                  [img]="item().icon"
                  [strokeWidth]="isActive ? 2.4 : 2"
                  [class]="'w-3.5 h-3.5 transition-colors duration-200 ' +
                    (hasChildren()
                      ? 'text-foreground'
                      : (isActive
                          ? 'text-primary icon-filled'
                          : 'text-muted-foreground/60 group-hover:text-foreground'))">
                </lucide-icon>
              </div>

              <span [class]="'truncate transition-colors duration-200 text-xs tracking-tight ' +
                (isActive ? 'font-semibold' : 'font-medium')">
                {{ item().label }}
              </span>
            </div>

            <div class="flex items-center gap-1.5 relative z-10 shrink-0">
              @if (item().badge) {
                <span class="px-1.5 py-px rounded-sm text-[9px] font-bold bg-primary/10 text-primary border border-primary/20 leading-none">
                  {{ item().badge }}
                </span>
              }
              <!-- Right-side arrow: hasChildren folder indicator -->
              @if (hasChildren()) {
                <lucide-icon [img]="ChevronRightIcon" [strokeWidth]="2.2"
                  class="w-3 h-3 text-muted-foreground/50 opacity-0 translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 ease-out shrink-0">
                </lucide-icon>
              } @else {
                <lucide-icon [img]="ArrowRightIcon" [strokeWidth]="2.2"
                  [class]="'w-3 h-3 transition-all duration-200 ease-out shrink-0 ' +
                    (isActive
                      ? 'text-primary/70 opacity-100 translate-x-0'
                      : 'text-primary/60 opacity-0 translate-x-1 group-hover:opacity-100 group-hover:translate-x-0')">
                </lucide-icon>
              }
            </div>
          </button>

          <!-- Submenu accordion: ml-1 indent, guide line under the parent icon axis -->
          @if (hasChildren()) {
            <div class="ml-1 pl-2 border-l border-border/40 my-0.5 space-y-px animate-weaving">
              @for (child of item().children; track child.id) {
                <app-nav-item
                  [item]="child"
                  [level]="level() + 1"
                  [parentLabel]="item().label"
                  [parentIcon]="item().icon"
                  [isDark]="isDark()"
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

    /* The category top-gap must not apply to the first category in the tree.
       Tailwind's first: variant can't express this — each nav item is its own host,
       so the inner div is always :first-child. Reset from the host instead. */
    :host:first-of-type > div > div:first-child { margin-top: 0; }

    /* Active module glyph reads as "filled" (duotone) without losing stroke detail */
    :host ::ng-deep lucide-icon.icon-filled svg {
      fill: currentColor;
      fill-opacity: 0.15;
    }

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

  readonly item = input.required<NavItem>();
  readonly level = input<number>(0);
  readonly parentLabel = input<string | undefined>(undefined);
  readonly parentIcon = input<LucideIconType | undefined>(undefined);
  readonly isDark = input<boolean>(false);
  readonly navClick = output<NavClickEvent>();

  protected readonly ChevronRightIcon = ChevronsRight;
  protected readonly ArrowRightIcon = ArrowRight;

  readonly hasChildren = computed(() => {
    const children = this.item().children;
    return !!children && children.length > 0;
  });

  onItemClick(): void {
    if (!this.hasChildren()) {
      this.navClick.emit({
        item: this.item(),
        parentLabel: this.parentLabel(),
        parentIcon: this.parentIcon(),
      });
    }
  }
}
