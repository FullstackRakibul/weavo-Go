import {
  Component, Input, Output, EventEmitter, ChangeDetectionStrategy,
  computed, inject
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule, Pin, X, Plus, ChevronLeft, ChevronRight, Settings2, Check, ArrowUpDown, Sparkles, Grip } from 'lucide-angular';
import { ThemeService } from '../../../core/services/theme.service';
import { NavItem } from '../sidebar/sidebar.types';

@Component({
  selector: 'app-quick-access',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- px-2 + each button's px-2.5 puts icons on the same 18px axis as the nav items
         (nav = ml-2 + px-2.5). Outer gap is owned by the parent's mt-*, not this component. -->
    <div class="shrink-0 px-2 pt-2">
      <!-- Header row -->
      <div class="flex items-center justify-between h-7 mb-1">
        <div class="flex items-center gap-1.5">
          <!-- pl-2.5 replaces the old ml-2, landing the label on the shared 18px icon axis. -->
          <span
            class="text-[10px] uppercase tracking-wider text-muted-foreground select-none pl-2.5"
            style="font-weight: 700; letter-spacing: 0.07em"
          >
            Quick Access
          </span>
        </div>
        <div class="flex items-center gap-0.5">
          <!-- Pagination -->
          @if (totalPages > 1) {
            <div class="flex items-center">
              <button
                (click)="onPrevPage.emit()"
                class="w-5 h-5 flex items-center justify-center rounded-md text-muted-foreground/70 hover:text-foreground hover:bg-muted/40 transition-colors cursor-pointer"
                [disabled]="currentPage === 0"
              >
                <lucide-icon [img]="ChevronLeftIcon" class="w-3 h-3"></lucide-icon>
              </button>
              <div class="flex items-center gap-3 px-1">
                @for (i of [].constructor(totalPages); track i; let idx = $index) {
                  <div
                    [class]="
                      'rounded-full transition-all duration-200 ' +
                      (idx === currentPage
                        ? 'w-3 h-1 bg-foreground'
                        : 'w-1 h-1 bg-muted-foreground/50')
                    "
                  ></div>
                }
              </div>
              <button
                (click)="onNextPage.emit()"
                class="w-5 h-5 flex items-center justify-center rounded-md text-muted-foreground/70 hover:text-foreground hover:bg-muted/40 transition-colors cursor-pointer"
                [disabled]="currentPage === totalPages - 1"
              >
                <lucide-icon [img]="ChevronRightIcon" class="w-3 h-3"></lucide-icon>
              </button>
            </div>
          }

          <!-- Customize (Reorder) -->
          <button
            (click)="onReorderToggle.emit()"
            [class]="
              'w-5 h-5 flex items-center justify-center rounded-md transition-all duration-200 cursor-pointer ' +
              (isReorderMode
                ? 'bg-foreground text-background shadow-sm'
                : 'text-muted-foreground/70 hover:text-foreground hover:bg-muted/40')
            "
            [attr.title]="isReorderMode ? 'Done' : 'Customize'"
          >
            @if (isReorderMode) {
              <lucide-icon [img]="CheckIcon" class="w-3 h-3"></lucide-icon>
            } @else {
              <lucide-icon [img]="Settings2Icon" class="w-3 h-3 text-primary/50"></lucide-icon>
            }
          </button>

          <!-- Pin (desktop only) -->
          @if (!isMobile) {
            <button
              (click)="onPinChange.emit(!pinned)"
              [class]="
                'w-5 h-5 flex items-center justify-center rounded-md transition-colors cursor-pointer ' +
                (pinned
                  ? 'text-foreground'
                  : 'text-muted-foreground/70 hover:text-foreground hover:bg-muted/40 ')
              "
              [attr.title]="pinned ?  'Pin Sidebar':'Unpin' "
            >
              <lucide-icon
                [img]="PinIcon"
                [class]="'w-3 h-3 transition-transform duration-200 ' + (pinned ? '-rotate-45' : 'fill-foreground rotate-0')"
              ></lucide-icon>
            </button>
          }

          <!-- Mobile close -->
          @if (isMobile) {
            <button
              (click)="onClose.emit()"
              class="w-8 h-8 flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors ml-1 cursor-pointer"
              style="min-width: 44px; min-height: 44px"
            >
              <lucide-icon [img]="XIcon" class="w-4 h-4"></lucide-icon>
            </button>
          }
        </div>
      </div>

      <!-- Quick Access Items -->
      <div #quickAccessRef>
        <!-- Items grid -->
        <div
          [class]="
            quickAccessStyle === 'list'
              ? 'flex flex-col gap-0.5'
              : 'grid grid-cols-2 gap-1'
          "
        >
          @for (action of visibleItems; track action.id; let idx = $index) {
            @if (action.id === 'ADD_ACTION' && isReorderMode) {
              <!-- Add Action button (only in reorder mode) -->
              <button
                (click)="onAddActionOpen.emit()"
                [class]="'flex items-center px-2.5 rounded-md border border-dashed border-muted-foreground hover:border-foreground/50 text-muted-foreground/60 hover:text-muted-foreground transition-colors cursor-pointer ' +
                  (quickAccessStyle === 'list' ? 'gap-2 py-1.5' : 'gap-1.5 py-1')"
                [style.minHeight]="isMobile ? '44px' : quickAccessStyle === 'list' ? '32px' : '28px'"
              >
                <span class="w-4 h-4 flex items-center justify-center shrink-0"><lucide-icon [img]="PlusIcon" class="w-3.5 h-3.5"></lucide-icon></span>
                <span [class]="quickAccessStyle === 'list' ? 'text-[12px]' : 'text-[11px]'" style="font-weight: 500">Add</span>
              </button>
            } @else if (action.id !== 'ADD_ACTION') {
              <!-- Regular action button -->
              <button
                #actionBtn
                [attr.draggable]="isReorderMode"
                (dragstart)="isReorderMode && onDragStart.emit({ event: $event, index: idx })"
                (dragover)="isReorderMode && onDragOver.emit({ event: $event, index: idx })"
                (drop)="isReorderMode && onDrop.emit({ event: $event, targetIndex: idx })"
                (click)="!isReorderMode && onQuickActionClick.emit(action)"
                [class]="
                  'flex items-center transition-all duration-200 cursor-pointer border border-dashed border-foreground/30 ' +
                  (quickAccessStyle === 'list' ? 'gap-2 px-2.5 py-1.5' : 'gap-1.5 px-2.5 py-1') + ' ' +
                  (isReorderMode
                    ? 'relative rounded-md cursor-grab active:cursor-grabbing border border-dashed border-foreground/40 bg-muted/30'
                    : quickAccessStyle === 'list'
                      ? 'rounded-md hover:bg-muted/40 text-foreground/80 hover:text-foreground'
                      : 'rounded-md border border-border/50 hover:border-foreground/20 hover:bg-muted/40 hover:shadow-sm text-foreground/80 hover:text-foreground')
                "
                [style.minHeight]="isMobile ? '44px' : quickAccessStyle === 'list' ? '32px' : '28px'"
              >
                <!-- Remove button (reorder mode) -->
                @if (isReorderMode && !fixedIds.includes(action.id)) {
                  <div
                    (click)="$event.stopPropagation(); onRemoveAction.emit({ id: action.id, event: $event })"
                    class="absolute -top-1.5 -right-1.5 w-3.5 h-3.5 flex items-center justify-center rounded-full bg-destructive text-destructive-foreground z-10 cursor-pointer shadow-sm"
                  >
                    <lucide-icon [img]="XIcon" class="w-2 h-2"></lucide-icon>
                  </div>
                }

                <!-- Drag handle (reorder mode) -->
                @if (isReorderMode) {
                  <lucide-icon [img]="GripIcon" class="w-2.5 h-2.5 text-muted-foreground/30 shrink-0"></lucide-icon>
                }

                <!-- Icon: fixed w-4 container so every glyph shares one left axis -->
                <span class="w-4 h-4 flex items-center justify-center shrink-0">
                  <lucide-icon
                    [img]="action.icon"
                    [class]="
                      'w-3.5 h-3.5 shrink-0 ' +
                      (isReorderMode ? 'text-muted-foreground' : 'text-foreground/90')
                    "
                  ></lucide-icon>
                </span>

                <!-- Label -->
                <span
                  [class]="
                    (quickAccessStyle === 'list' ? 'text-[12px]' : 'text-[11px]') + ' flex-1 min-w-0 text-left truncate ' +
                    (isReorderMode ? 'text-muted-foreground' : '')
                  "
                  style="font-weight: 500"
                >
                  {{ action.id === 'todo' ? 'Task Manager' : action.label }}
                </span>

                <!-- Badge -->
                @if (!isReorderMode && action.badge) {
                  <span
                    class="flex h-[14px] min-w-[14px] px-0.5 items-center justify-center rounded-full bg-foreground text-background text-[8px] shrink-0 ml-auto"
                    style="font-weight: 700"
                  >
                    {{ action.badge }}
                  </span>
                }
              </button>
            }
          }
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; }
  `]
})
export class QuickAccessComponent {
  private themeService = inject(ThemeService);

  // Inputs
  @Input() visibleItems: NavItem[] = [];
  @Input() isReorderMode = false;
  @Input() currentPage = 0;
  @Input() totalPages = 0;
  @Input() isMobile = false;
  @Input() pinned = true;
  @Input() quickAccessStyle: 'grid' | 'list' = 'grid';
  @Input() fixedIds: string[] = [];

  // Outputs
  @Output() onPinChange = new EventEmitter<boolean>();
  @Output() onClose = new EventEmitter<void>();
  @Output() onQuickActionClick = new EventEmitter<NavItem>();
  @Output() onRemoveAction = new EventEmitter<{ id: string; event: MouseEvent }>();
  @Output() onReorderToggle = new EventEmitter<void>();
  @Output() onAddActionOpen = new EventEmitter<void>();
  @Output() onPrevPage = new EventEmitter<void>();
  @Output() onNextPage = new EventEmitter<void>();
  @Output() onDragStart = new EventEmitter<{ event: DragEvent; index: number }>();
  @Output() onDragOver = new EventEmitter<{ event: DragEvent; index: number }>();
  @Output() onDrop = new EventEmitter<{ event: DragEvent; targetIndex: number }>();

  // Icons
  readonly PinIcon = Pin;
  readonly XIcon = X;
  readonly PlusIcon = Plus;
  readonly ChevronLeftIcon = ChevronLeft;
  readonly ChevronRightIcon = ChevronRight;
  readonly Settings2Icon = Settings2;
  readonly CheckIcon = Check;
  readonly ArrowUpDownIcon = ArrowUpDown;
  readonly SparklesIcon = Sparkles;
  readonly GripIcon = Grip;

  // Color helper (uses theme service)
  getColorClasses(color: string | undefined, isDark: boolean): string {
    const base: Record<string, { light: string; dark: string }> = {
      blue: { light: 'bg-blue-50 text-blue-600', dark: 'bg-blue-900/20 text-blue-400' },
      purple: { light: 'bg-purple-50 text-purple-600', dark: 'bg-purple-900/20 text-purple-400' },
      green: { light: 'bg-green-50 text-green-600', dark: 'bg-green-900/20 text-green-400' },
      orange: { light: 'bg-orange-50 text-orange-600', dark: 'bg-orange-900/20 text-orange-400' },
      gray: { light: 'bg-gray-100 text-gray-600', dark: 'bg-gray-800 text-gray-400' },
      indigo: { light: 'bg-indigo-50 text-indigo-600', dark: 'bg-indigo-900/20 text-indigo-400' },
      pink: { light: 'bg-pink-50 text-pink-600', dark: 'bg-pink-900/20 text-pink-400' },
      cyan: { light: 'bg-cyan-50 text-cyan-600', dark: 'bg-cyan-900/20 text-cyan-400' },
      rose: { light: 'bg-rose-50 text-rose-600', dark: 'bg-rose-900/20 text-rose-400' },
      emerald: { light: 'bg-emerald-50 text-emerald-600', dark: 'bg-emerald-900/20 text-emerald-400' },
      lime: { light: 'bg-lime-50 text-lime-600', dark: 'bg-lime-900/20 text-lime-400' },
      amber: { light: 'bg-amber-50 text-amber-600', dark: 'bg-amber-900/20 text-amber-400' },
      teal: { light: 'bg-teal-50 text-teal-600', dark: 'bg-teal-900/20 text-teal-400' },
    };
    const scheme = base[color || 'blue'];
    return isDark ? scheme.dark : scheme.light;
  }

  get isDark(): boolean {
    return this.themeService.effectiveMode() === 'dark';
  }
}
