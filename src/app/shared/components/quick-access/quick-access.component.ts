import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { LucideAngularModule, Check, ChevronDown, Pencil, Plus, X } from 'lucide-angular';
import { QuickAction } from '../../../core/models/quick-action.model';
import { normalizePath } from '../../../core/services/tab-identity';

export interface QuickActionDragEvent {
  event: DragEvent;
  index: number;
}

/**
 * Quick Access: app icons inside the sidebar's Quick Access card.
 *
 * Open, each shortcut is an app icon with its name below, three to a row;
 * names wrap and are never cut. Collapsed, the same buttons show only the
 * icon, seven to a row; the name moves to the tooltip and accessible name.
 * Edit mode always shows the open layout, with × to remove and + to add.
 * List (chosen in the profile panel) applies only while open.
 */
@Component({
  selector: 'app-quick-access',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="qa-head">
      <button
        type="button"
        id="qa-label"
        class="qa-toggle"
        (click)="onCollapseToggle.emit()"
        [attr.aria-expanded]="!iconsOnly()"
        aria-controls="qa-body"
        [title]="iconsOnly() ? 'Show names' : 'Show icons only'"
      >
        Quick access
        <lucide-icon [img]="ChevronIcon" [size]="12" [strokeWidth]="2" />
      </button>
      <button
        type="button"
        class="qa-edit"
        (click)="onReorderToggle.emit()"
        [attr.aria-pressed]="isReorderMode()"
        [attr.aria-label]="isReorderMode() ? 'Done editing Quick access' : 'Edit Quick access'"
        [title]="isReorderMode() ? 'Done' : 'Edit'"
      >
        <lucide-icon [img]="isReorderMode() ? CheckIcon : PencilIcon" [size]="14" [strokeWidth]="1.75" />
      </button>
    </div>

    <!-- Keyed on the layout so the content fades in again when it changes. -->
    @for (shut of [iconsOnly()]; track shut) {
      <div
        id="qa-body"
        class="qa-grid qa-in"
        [class.qa-list]="isList()"
        [class.qa-dock]="shut"
        role="group"
        aria-labelledby="qa-label"
      >
        @for (action of items(); track action.id; let idx = $index) {
          @let label = action.label;
          @if (isReorderMode()) {
            <div
              class="qa-tile qa-drag"
              draggable="true"
              [class.qa-over]="dragOverIndex() === idx"
              (dragstart)="onDragStart.emit({ event: $event, index: idx })"
              (dragover)="handleDragOver($event, idx)"
              (dragleave)="dragOverIndex.set(null)"
              (drop)="handleDrop($event, idx)"
              (dragend)="dragOverIndex.set(null)"
            >
              <span class="qa-chip"><lucide-icon [img]="action.icon" [size]="iconSize()" [strokeWidth]="1.75" /></span>
              <span class="qa-name">{{ label }}</span>
              @if (!fixedIds().includes(action.id)) {
                <button
                  type="button"
                  class="qa-x"
                  title="Remove"
                  (click)="onRemoveAction.emit({ id: action.id, event: $event })"
                  [attr.aria-label]="'Remove ' + label + ' from Quick access'"
                >
                  <lucide-icon [img]="XIcon" [size]="11" [strokeWidth]="2.5" />
                </button>
              }
            </div>
          } @else {
            @let current = activeId() === normalizePath(action.path);
            <button
              type="button"
              class="qa-tile"
              [class.qa-on]="current"
              [attr.aria-current]="current ? 'page' : null"
              [attr.aria-label]="shut ? label + (action.badge ? ', ' + action.badge + ' waiting' : '') : null"
              [title]="shut ? label : action.description || label"
              (click)="onQuickActionClick.emit(action)"
            >
              <span class="qa-chip"><lucide-icon [img]="action.icon" [size]="iconSize()" [strokeWidth]="1.75" /></span>
              @if (!shut) {
                <span class="qa-name">{{ label }}</span>
              }
              @if (action.badge) {
                <small [attr.aria-label]="action.badge + ' waiting'">{{ action.badge }}</small>
              }
            </button>
          }
        }
      </div>
    }

    @if (isReorderMode()) {
      <p class="qa-hint">Drag to reorder{{ availableItems().length ? '. Select one to add it:' : '.' }}</p>
      @if (availableItems().length) {
        <div class="qa-grid" [class.qa-list]="isList()" role="group" aria-label="Shortcuts you can add">
          @for (action of availableItems(); track action.id) {
            <button
              type="button"
              class="qa-tile"
              [title]="action.description || action.label"
              [attr.aria-label]="'Add ' + action.label + ' to Quick access'"
              (click)="onAddAction.emit(action)"
            >
              <span class="qa-chip"><lucide-icon [img]="action.icon" [size]="iconSize()" [strokeWidth]="1.75" /></span>
              <span class="qa-name">{{ action.label }}</span>
              <span class="qa-plus" aria-hidden="true"><lucide-icon [img]="PlusIcon" [size]="12" [strokeWidth]="2.5" /></span>
            </button>
          }
        </div>
      }
    }
  `,
  styles: [`
    :host { display: block; }

    .qa-head {
      display: flex; align-items: center; justify-content: space-between;
      height: 26px; padding-left: 8px;
      font-size: 11px; letter-spacing: .04em; text-transform: uppercase;
      color: hsl(var(--shell-label)); user-select: none;
    }
    .qa-toggle {
      flex: 1; display: flex; align-items: center; gap: 4px;
      height: 24px; margin-left: -8px; padding-left: 8px; border-radius: 6px;
      letter-spacing: inherit; text-transform: inherit; color: inherit; cursor: pointer;
    }
    .qa-toggle:hover { color: hsl(var(--foreground)); }
    .qa-toggle lucide-icon { display: flex; transition: transform 180ms ease-out; }
    .qa-toggle[aria-expanded='false'] lucide-icon { transform: rotate(-90deg); }
    .qa-edit {
      display: grid; place-items: center; width: 24px; height: 24px; border-radius: 6px;
      color: hsl(var(--shell-foreground)); cursor: pointer;
      transition: background-color 140ms, color 140ms;
    }
    .qa-edit:hover, .qa-edit[aria-pressed='true'] {
      background: hsl(var(--foreground) / .07); color: hsl(var(--foreground));
    }

    /* Open: 3 equal columns. Collapsed: 7. List: one row per shortcut. */
    .qa-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 2px; padding-top: 2px; }
    .qa-dock { grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px 0; }
    .qa-list { grid-template-columns: minmax(0, 1fr); }
    .qa-in { animation: qa-in 180ms ease-out; }
    @keyframes qa-in { from { opacity: 0; } }

    .qa-tile {
      position: relative; display: flex; flex-direction: column; align-items: center; gap: 5px;
      padding: 6px 2px 5px; border-radius: 10px;
      font-size: 11px; line-height: 1.2; font-weight: 500; text-align: center;
      overflow-wrap: anywhere; color: hsl(var(--foreground));
      transition: background-color 140ms;
    }
    button.qa-tile { cursor: pointer; }
    button.qa-tile:hover { background: hsl(var(--foreground) / .05); }
    .qa-on { font-weight: 700; }

    /* The app icon: soft white-to-grey key with a small shadow */
    .qa-chip {
      display: grid; place-items: center; flex: none;
      width: 36px; height: 36px; border-radius: 11px;
      color: hsl(var(--foreground));
      background: linear-gradient(var(--shell-key-top), var(--shell-key-bottom));
      box-shadow: var(--shell-key);
      transition: transform 120ms ease-out;
    }
    button.qa-tile:active .qa-chip { transform: scale(.92); }
    .qa-on .qa-chip { background: hsl(var(--foreground)); color: hsl(var(--background)); }

    /* Badge, remove (×) and add (+) sit on the icon's top right corner */
    .qa-tile small, .qa-x, .qa-plus {
      position: absolute; top: 2px; left: calc(50% + 9px);
      background: hsl(var(--foreground)); color: hsl(var(--background));
      box-shadow: 0 0 0 2px hsl(var(--shell-raised));
    }
    .qa-tile small {
      min-width: 16px; height: 16px; padding: 0 4px; border-radius: 6px; white-space: nowrap;
      font-size: 10px; line-height: 16px; font-weight: 700; font-variant-numeric: tabular-nums;
    }
    .qa-x, .qa-plus { display: grid; place-items: center; width: 18px; height: 18px; border-radius: 6px; }
    .qa-x { cursor: pointer; }
    .qa-x::after { content: ''; position: absolute; inset: -6px; }

    /* Collapsed */
    .qa-dock .qa-tile { padding: 1px 0; }
    .qa-dock .qa-chip { width: 28px; height: 28px; border-radius: 9px; }
    .qa-dock button.qa-tile:hover { background: none; }
    .qa-dock button.qa-tile:not(.qa-on):hover .qa-chip { background: var(--shell-key-bottom); }
    .qa-dock .qa-tile small {
      top: -3px; left: calc(50% + 5px);
      min-width: 14px; height: 14px; padding: 0 3px; border-radius: 5px; line-height: 14px;
    }

    /* List */
    .qa-list .qa-tile { flex-direction: row; gap: 8px; height: 32px; padding: 0 6px; text-align: left; }
    .qa-list .qa-chip { width: 24px; height: 24px; border-radius: 7px; }
    .qa-list .qa-name { flex: 1; min-width: 0; }
    .qa-list .qa-tile small, .qa-list .qa-x, .qa-list .qa-plus { position: static; flex: none; }

    /* Edit */
    .qa-drag { cursor: grab; }
    .qa-drag:active { cursor: grabbing; }
    .qa-over { background: hsl(var(--foreground) / .09); }
    .qa-hint { margin: 10px 0 4px; padding-left: 8px; font-size: 12px; color: hsl(var(--shell-label)); }

    @media (max-width: 1023px) {
      .qa-head, .qa-toggle { height: 36px; }
      .qa-edit { width: 36px; height: 36px; }
      .qa-tile { font-size: 12px; }
      .qa-chip { width: 44px; height: 44px; border-radius: 13px; }
      .qa-tile small, .qa-x, .qa-plus { left: calc(50% + 13px); }
      .qa-dock .qa-tile { padding: 3px 0; }
      .qa-dock .qa-chip { width: 34px; height: 34px; border-radius: 10px; }
      .qa-dock .qa-tile small { left: calc(50% + 7px); }
      .qa-list .qa-tile { height: 44px; }
    }
    @media (prefers-reduced-motion: reduce) {
      .qa-toggle lucide-icon, .qa-chip { transition: none; }
      .qa-in { animation: none; }
    }
  `],
})
export class QuickAccessComponent {
  protected readonly normalizePath = normalizePath;
  readonly items = input<QuickAction[]>([]);
  readonly availableItems = input<QuickAction[]>([]);
  readonly isReorderMode = input(false);
  readonly quickAccessStyle = input<'grid' | 'list'>('grid');
  readonly fixedIds = input<readonly string[]>([]);
  /** Icons only (saved in QuickAccessStateService). Ignored in edit mode. */
  readonly collapsed = input(false);
  /** Id (= path) of the active tab; a tile whose path matches it is the current page. */
  readonly activeId = input<string | null>(null);

  readonly onQuickActionClick = output<QuickAction>();
  readonly onRemoveAction = output<{ id: string; event: MouseEvent }>();
  readonly onReorderToggle = output<void>();
  readonly onCollapseToggle = output<void>();
  readonly onAddAction = output<QuickAction>();
  readonly onDragStart = output<QuickActionDragEvent>();
  readonly onDrop = output<QuickActionDragEvent>();

  /** Edit mode always shows the open layout. */
  readonly iconsOnly = computed(() => this.collapsed() && !this.isReorderMode());
  /** List applies only while open. */
  readonly isList = computed(() => this.quickAccessStyle() === 'list' && !this.iconsOnly());
  readonly iconSize = computed(() => (this.iconsOnly() ? 15 : this.isList() ? 14 : 17));

  /** Index of the tile being dragged over; it gets the drop fill. */
  readonly dragOverIndex = signal<number | null>(null);

  readonly CheckIcon = Check;
  readonly ChevronIcon = ChevronDown;
  readonly PencilIcon = Pencil;
  readonly PlusIcon = Plus;
  readonly XIcon = X;

  handleDragOver(event: DragEvent, index: number): void {
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
    this.dragOverIndex.set(index);
  }

  handleDrop(event: DragEvent, index: number): void {
    this.dragOverIndex.set(null);
    this.onDrop.emit({ event, index });
  }
}
