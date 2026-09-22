import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule, ArrowUp, ArrowDown, Filter, Check } from 'lucide-angular';
import type { DataGridSortDirection } from './data-grid.model';

/**
 * Header popover: sort controls plus a searchable multi-select of the unique
 * values present in the column. Positioning is owned by the parent.
 */
@Component({
  selector: 'app-column-filter',
  standalone: true,
  imports: [FormsModule, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="w-64 rounded-lg border border-border bg-popover shadow-card overflow-hidden"
      (click)="$event.stopPropagation()"
    >
      <!-- Sort -->
      <div class="p-1.5 border-b border-border">
        <button
          type="button"
          class="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-sm text-foreground hover:bg-muted transition-colors"
          [class.text-primary]="activeSort() === 'asc'"
          (click)="sortChange.emit('asc')"
        >
          <lucide-icon [img]="ArrowUpIcon" [size]="14"></lucide-icon>
          Sort Ascending
        </button>
        <button
          type="button"
          class="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-sm text-foreground hover:bg-muted transition-colors"
          [class.text-primary]="activeSort() === 'desc'"
          (click)="sortChange.emit('desc')"
        >
          <lucide-icon [img]="ArrowDownIcon" [size]="14"></lucide-icon>
          Sort Descending
        </button>
      </div>

      <!-- Value filter -->
      <div class="p-2.5 space-y-2">
        <p
          class="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground"
        >
          <lucide-icon [img]="FilterIcon" [size]="12"></lucide-icon>
          Filter {{ header() }}
        </p>

        <input
          type="text"
          [ngModel]="query()"
          (ngModelChange)="query.set($event)"
          placeholder="Search values..."
          class="w-full px-2.5 py-1.5 text-sm bg-background border border-input rounded-md focus:outline-none focus:ring-1 focus:ring-ring transition-all"
        />

        <div class="flex items-center justify-between px-0.5">
          <button
            type="button"
            class="text-xs font-medium text-foreground hover:text-primary transition-colors"
            (click)="toggleAll()"
          >
            Select All
          </button>
          <span class="text-[11px] text-muted-foreground">{{ options().length }} VALUES</span>
        </div>

        <ul class="max-h-52 overflow-y-auto space-y-0.5 -mx-1 px-1">
          @for (option of visibleOptions(); track option) {
            <li>
              <button
                type="button"
                class="w-full flex items-center gap-2.5 px-1.5 py-1.5 rounded-md text-sm text-left hover:bg-muted transition-colors"
                (click)="toggleValue(option)"
              >
                <span
                  class="w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors"
                  [class]="
                    isSelected(option)
                      ? 'bg-primary border-primary text-primary-foreground'
                      : 'border-input bg-background'
                  "
                >
                  @if (isSelected(option)) {
                    <lucide-icon [img]="CheckIcon" [size]="11"></lucide-icon>
                  }
                </span>
                <span class="truncate">{{ option }}</span>
              </button>
            </li>
          } @empty {
            <li class="px-1.5 py-2 text-xs text-muted-foreground">No matching values</li>
          }
        </ul>
      </div>
    </div>
  `,
})
export class ColumnFilterComponent {
  readonly header = input.required<string>();
  /** Every unique value present in this column, already display-formatted. */
  readonly options = input.required<readonly string[]>();
  /** Currently checked values. Empty means "no filter" (show everything). */
  readonly selected = input.required<ReadonlySet<string>>();
  readonly activeSort = input<DataGridSortDirection | null>(null);

  readonly sortChange = output<DataGridSortDirection>();
  readonly selectionChange = output<ReadonlySet<string>>();

  readonly query = signal('');

  readonly visibleOptions = computed(() => {
    const q = this.query().toLowerCase();
    const all = this.options();
    return q ? all.filter((o) => o.toLowerCase().includes(q)) : all;
  });

  readonly ArrowUpIcon = ArrowUp;
  readonly ArrowDownIcon = ArrowDown;
  readonly FilterIcon = Filter;
  readonly CheckIcon = Check;

  isSelected(value: string): boolean {
    const selected = this.selected();
    return selected.size === 0 || selected.has(value);
  }

  toggleValue(value: string): void {
    const current = this.selected();
    // An empty set means "all". Materialise it before removing one value.
    const next = new Set(current.size === 0 ? this.options() : current);
    if (next.has(value)) {
      next.delete(value);
    } else {
      next.add(value);
    }
    // Everything checked collapses back to the unfiltered state.
    this.selectionChange.emit(next.size === this.options().length ? new Set<string>() : next);
  }

  toggleAll(): void {
    const allSelected = this.selected().size === 0;
    this.selectionChange.emit(allSelected ? new Set(['\u0000__none__']) : new Set<string>());
  }
}
