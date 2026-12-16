import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { LucideAngularModule, Check, Pencil, Plus, X } from 'lucide-angular';
import { QuickAction } from '../../../core/models/quick-action.model';
import { normalizePath } from '../../../core/services/tab-identity';

export interface QuickActionDragEvent {
  event: DragEvent;
  index: number;
}

/**
 * Quick Access tiles in the sidebar. Every item is visible: tiles wrap and are
 * as wide as their name, so names are never cut. Grey only; the current page
 * gets a darker tile and a solid icon chip.
 */
@Component({
  selector: 'app-quick-access',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="qa-head">
      <span id="qa-label">Quick access</span>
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

    <div class="qa-tiles" [class.qa-list]="quickAccessStyle() === 'list'" role="list" aria-labelledby="qa-label">
      @for (action of items(); track action.id; let idx = $index) {
        @let label = action.label;
        @if (isReorderMode()) {
          <div
            role="listitem"
            class="qa-tile qa-drag"
            draggable="true"
            [class.qa-over]="dragOverIndex() === idx"
            (dragstart)="onDragStart.emit({ event: $event, index: idx })"
            (dragover)="handleDragOver($event, idx)"
            (dragleave)="dragOverIndex.set(null)"
            (drop)="handleDrop($event, idx)"
            (dragend)="dragOverIndex.set(null)"
          >
            <span class="qa-chip shell-chip"><lucide-icon [img]="action.icon" [size]="13" [strokeWidth]="1.75" /></span>
            <span>{{ label }}</span>
            @if (!fixedIds().includes(action.id)) {
              <button
                type="button"
                class="qa-x"
                (click)="onRemoveAction.emit({ id: action.id, event: $event })"
                [attr.aria-label]="'Remove ' + label + ' from Quick access'"
              >
                <lucide-icon [img]="XIcon" [size]="13" [strokeWidth]="1.75" />
              </button>
            }
          </div>
        } @else {
          @let current = activeId() === normalizePath(action.path);
          <button
            type="button"
            role="listitem"
            class="qa-tile"
            [attr.aria-current]="current ? 'page' : null"
            [title]="action.description || label"
            (click)="onQuickActionClick.emit(action)"
          >
            <span class="qa-chip" [class.shell-solid]="current" [class.shell-chip]="!current">
              <lucide-icon [img]="action.icon" [size]="13" [strokeWidth]="1.75" />
            </span>
            <span>{{ label }}</span>
            @if (action.badge) {
              <small [attr.aria-label]="action.badge + ' pending'">{{ action.badge }}</small>
            }
          </button>
        }
      }
    </div>

    @if (isReorderMode() && availableItems().length) {
      <p class="qa-hint">Drag to reorder. Select one to add it:</p>
      <div class="qa-tiles" [class.qa-list]="quickAccessStyle() === 'list'">
        @for (action of availableItems(); track action.id) {
          <button
            type="button"
            class="qa-tile qa-add"
            [title]="action.description || action.label"
            [attr.aria-label]="'Add ' + action.label + ' to Quick access'"
            (click)="onAddAction.emit(action)"
          >
            <span class="qa-chip shell-chip"><lucide-icon [img]="action.icon" [size]="13" [strokeWidth]="1.75" /></span>
            <span>{{ action.label }}</span>
            <lucide-icon class="qa-plus" [img]="PlusIcon" [size]="13" [strokeWidth]="1.75" />
          </button>
        }
      </div>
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
    .qa-edit {
      display: grid; place-items: center; width: 24px; height: 24px; border-radius: 6px;
      color: hsl(var(--shell-foreground)); cursor: pointer;
      transition: background-color 140ms, color 140ms;
    }
    .qa-edit:hover, .qa-edit[aria-pressed='true'] {
      background: hsl(var(--shell-active)); color: hsl(var(--foreground));
    }

    .qa-tiles { display: flex; flex-wrap: wrap; gap: 4px; }
    .qa-list .qa-tile { flex-basis: 100%; }

    .qa-tile {
      flex: 1 1 auto; display: flex; align-items: center; gap: 4px;
      height: 32px; padding: 0 5px 0 4px; border-radius: 8px;
      white-space: nowrap; letter-spacing: -.01em; font-size: 12px; font-weight: 500;
      color: hsl(var(--foreground)); background: hsl(var(--shell-tile));
      text-align: left; cursor: pointer;
      transition: background-color 140ms;
    }
    button.qa-tile:hover { background: color-mix(in srgb, hsl(var(--foreground)) 7%, hsl(var(--shell-tile))); }
    button.qa-tile:active { background: color-mix(in srgb, hsl(var(--foreground)) 14%, hsl(var(--shell-tile))); }
    .qa-tile[aria-current='page'],
    .qa-tile[aria-current='page']:hover {
      background: color-mix(in srgb, hsl(var(--foreground)) 15%, hsl(var(--shell-tile)));
      font-weight: 600;
    }
    .qa-tile small {
      margin-left: auto; padding-left: 4px;
      font-size: 12px; font-weight: 700; font-variant-numeric: tabular-nums;
      color: hsl(var(--foreground));
    }

    .qa-chip { display: grid; place-items: center; flex: none; width: 20px; height: 20px; border-radius: 6px; }

    .qa-drag { cursor: grab; }
    .qa-drag:active { cursor: grabbing; }
    .qa-over { box-shadow: inset 3px 0 0 hsl(var(--foreground)); }
    .qa-x {
      display: grid; place-items: center; width: 20px; height: 20px; margin: 0 -3px 0 auto;
      border-radius: 6px; color: hsl(var(--shell-label)); cursor: pointer;
    }
    .qa-x:hover { background: hsl(var(--shell-active)); color: hsl(var(--foreground)); }

    .qa-hint { margin: 10px 0 6px; padding-left: 8px; font-size: 12px; color: hsl(var(--shell-label)); }
    .qa-add { background: hsl(var(--shell-hover)); }
    .qa-plus { margin-left: auto; color: hsl(var(--shell-label)); }

    @media (max-width: 1023px) {
      .qa-head { height: 36px; }
      .qa-edit, .qa-x { width: 36px; height: 36px; }
      .qa-tile { height: 44px; font-size: 13px; }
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
  /** Id (= path) of the active tab; a tile whose path matches it is the current page. */
  readonly activeId = input<string | null>(null);

  readonly onQuickActionClick = output<QuickAction>();
  readonly onRemoveAction = output<{ id: string; event: MouseEvent }>();
  readonly onReorderToggle = output<void>();
  readonly onAddAction = output<QuickAction>();
  readonly onDragStart = output<QuickActionDragEvent>();
  readonly onDrop = output<QuickActionDragEvent>();

  /** Index of the tile being dragged over; it shows the drop bar. */
  readonly dragOverIndex = signal<number | null>(null);

  readonly CheckIcon = Check;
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
