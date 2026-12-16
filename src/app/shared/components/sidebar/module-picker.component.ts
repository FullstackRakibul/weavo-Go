/**
 * Module changer + picker. Collapsed it is one button showing the open module;
 * expanded, the button becomes the header of a panel that lists the modules
 * inside the sidebar. With no module open the panel is always expanded.
 *
 * List logic (sections, ranking, highlighting) lives in module-search.ts.
 */
import {
  ChangeDetectionStrategy, Component, ElementRef, Injector,
  afterNextRender, computed, inject, input, output, signal, viewChild,
} from '@angular/core';
import { LucideAngularModule, ChevronsUpDown, LayoutGrid, Search, X } from 'lucide-angular';
import { Module, ModuleId, NavItem, Tab } from '../../../core/models/module.model';
import { ModuleRegistryService } from '../../../core/services/module-registry.service';
import { TabService } from '../../../core/services/tab.service';
import { buildModuleSections, highlightMatch, TextPart } from './module-search';

const countLeaves = (items: NavItem[]): number =>
  items.reduce((n, item) => n + (item.children?.length ? countLeaves(item.children) : 1), 0);

@Component({
  selector: 'app-module-picker',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.mp-expanded]': 'expanded()' },
  template: `
    @let mod = current();
    <button
      #changer
      type="button"
      class="mp-changer"
      [class.mp-has]="!!mod"
      [attr.aria-expanded]="expanded()"
      aria-controls="mp-panel"
      [attr.aria-label]="mod ? 'Switch module. Current: ' + mod.label : 'Choose a module'"
      (click)="toggle()"
    >
      <span class="mp-square shell-solid">
        <lucide-icon [img]="mod?.icon ?? LayoutGridIcon" [size]="expanded() ? 18 : 15" [strokeWidth]="1.75" />
      </span>
      <span class="mp-who">
        {{ mod?.label ?? 'Choose a module' }}
        @if (expanded()) {
          <em>{{ mod ? mod.description : modules().length + ' modules' }}</em>
        }
      </span>
      @if (!expanded() && currentOpenCount()) {
        <small>{{ currentOpenCount() }} open</small>
      }
      @if (mod) {
        <span class="mp-end" aria-hidden="true">
          <lucide-icon [img]="expanded() ? XIcon : ChevronsUpDownIcon" [size]="14" [strokeWidth]="1.75" />
        </span>
      }
    </button>

    @if (expanded()) {
      <div id="mp-panel" class="mp-body shell-in">
        <label class="shell-field mp-search">
          <lucide-icon [img]="SearchIcon" [size]="14" [strokeWidth]="1.75" />
          <input
            #search
            type="text"
            placeholder="Find a module"
            aria-label="Find a module"
            aria-controls="mp-list"
            autocomplete="off"
            spellcheck="false"
            [value]="query()"
            [attr.aria-activedescendant]="hot() >= 0 ? 'mp-row-' + hot() : null"
            (input)="onQuery(search.value)"
            (keydown)="onKey($event)"
          />
        </label>

        @let s = sections();
        <div id="mp-list" (keydown)="onKey($event)">
          @if (s.switchBack.length) {
            <div class="shell-label">Switch back to</div>
            @for (m of s.switchBack; track m.id; let i = $index) {
              @let titles = openTitles(m.id);
              <button
                type="button"
                class="mp-row mp-two"
                [id]="'mp-row-' + i"
                [class.mp-hot]="hot() === i"
                [title]="titles"
                (click)="pick(m.id)"
                (mouseenter)="hot.set(i)"
              >
                <span class="mp-chip shell-chip"><lucide-icon [img]="m.icon" [size]="14" [strokeWidth]="1.75" /></span>
                <span class="mp-text">
                  <b>@for (p of parts(m.label); track $index) {@if (p.hit) {<mark>{{ p.text }}</mark>} @else {<span>{{ p.text }}</span>}}</b>
                  <em>{{ titles }}</em>
                </span>
                <span class="mp-count" [attr.aria-label]="openCount(m.id) + ' tabs open'">{{ openCount(m.id) }}</span>
              </button>
            }
          }

          @if (s.rest.length) {
            <div class="shell-label">{{ s.query ? 'Results' : 'All modules' }}</div>
            @for (m of s.rest; track m.id; let i = $index) {
              @let idx = s.switchBack.length + i;
              <button
                type="button"
                class="mp-row"
                [id]="'mp-row-' + idx"
                [class.mp-hot]="hot() === idx"
                [title]="m.description"
                (click)="pick(m.id)"
                (mouseenter)="hot.set(idx)"
              >
                <span class="mp-chip shell-chip"><lucide-icon [img]="m.icon" [size]="14" [strokeWidth]="1.75" /></span>
                <span class="mp-text">@for (p of parts(m.label); track $index) {@if (p.hit) {<mark>{{ p.text }}</mark>} @else {<span>{{ p.text }}</span>}}</span>
                <small>{{ pageCount(m.id) }} pages</small>
              </button>
            }
          }

          @if (!s.switchBack.length && !s.rest.length) {
            <p class="mp-none">No module matches “{{ query().trim() }}”. Try a shorter word.</p>
          }
        </div>
      </div>
    }
  `,
  styles: [`
    :host { display: flex; flex-direction: column; flex: none; }
    :host(.mp-expanded) { flex: 1 1 0; min-height: 0; }

    .mp-changer {
      display: flex; align-items: center; gap: 10px; flex: none;
      height: 42px; margin: 0 8px 2px; padding: 0 10px 0 8px; border-radius: 8px;
      font-size: 13px; font-weight: 600; text-align: left; color: hsl(var(--foreground));
      background: hsl(var(--shell-hover)); cursor: pointer;
      transition: background-color 140ms;
    }
    .mp-changer.mp-has { background: color-mix(in srgb, hsl(var(--foreground)) 9%, hsl(var(--shell))); }
    .mp-changer.mp-has:hover { background: color-mix(in srgb, hsl(var(--foreground)) 14%, hsl(var(--shell))); }
    .mp-changer[aria-expanded='true'] {
      height: 54px; margin-bottom: 0; padding: 0 8px; border-radius: 12px 12px 0 0;
      background: hsl(var(--shell-tile));
    }
    .mp-changer[aria-expanded='true']:hover { background: hsl(var(--shell-tile)); }

    .mp-square { display: grid; place-items: center; flex: none; width: 26px; height: 26px; border-radius: 7px; }
    [aria-expanded='true'] .mp-square { width: 34px; height: 34px; border-radius: 9px; }

    .mp-who { flex: 1; min-width: 0; line-height: 1.3; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .mp-who em, .mp-text em {
      display: block; font-style: normal; font-size: 12px; font-weight: 400; line-height: 1.3;
      color: hsl(var(--shell-label)); overflow: hidden; text-overflow: ellipsis;
    }
    .mp-changer small { font-size: 12px; font-weight: 400; color: hsl(var(--shell-foreground)); white-space: nowrap; }
    .mp-end {
      display: grid; place-items: center; flex: none; width: 24px; height: 24px; border-radius: 6px;
      color: hsl(var(--shell-foreground));
    }
    [aria-expanded='true']:hover .mp-end { background: hsl(var(--foreground) / .08); }

    .mp-body {
      flex: 1 1 0; min-height: 0; overflow-y: auto;
      margin: 0 8px; padding: 0 6px 6px; border-radius: 0 0 12px 12px;
      background: hsl(var(--shell-tile));
    }
    .mp-search {
      position: sticky; top: 0; z-index: 1; margin: 0 2px;
      background: color-mix(in srgb, hsl(var(--foreground)) 7%, hsl(var(--shell-tile)));
      box-shadow: 0 0 0 2px hsl(var(--shell-tile)), 0 6px 0 2px hsl(var(--shell-tile));
    }
    .mp-search:hover, .mp-search:focus-within {
      background: color-mix(in srgb, hsl(var(--foreground)) 9%, hsl(var(--shell-tile)));
    }

    .mp-row {
      display: flex; align-items: center; gap: 10px; width: 100%;
      height: 30px; padding: 0 6px; border-radius: 8px;
      font-size: 13px; text-align: left; color: hsl(var(--foreground)); cursor: pointer;
      transition: background-color 140ms;
    }
    .mp-row.mp-two { height: 42px; }
    .mp-row:hover, .mp-row.mp-hot { background: hsl(var(--foreground) / .07); }
    .mp-chip { display: grid; place-items: center; flex: none; width: 24px; height: 24px; border-radius: 7px; }
    .mp-text { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; line-height: 1.3; }
    .mp-text b { display: block; font-weight: 500; overflow: hidden; text-overflow: ellipsis; }
    .mp-row small {
      font-size: 12px; font-variant-numeric: tabular-nums; color: hsl(var(--shell-label));
      white-space: nowrap; opacity: 0;
    }
    .mp-row:hover small, .mp-row.mp-hot small { opacity: 1; color: hsl(var(--shell-foreground)); }
    .mp-count {
      display: grid; place-items: center; flex: none; min-width: 20px; height: 20px; padding: 0 5px;
      border-radius: 6px; background: hsl(var(--foreground) / .09);
      font-size: 11px; font-weight: 600; font-variant-numeric: tabular-nums;
    }
    mark {
      background: none; color: inherit; font-weight: 700;
      text-decoration: underline; text-underline-offset: 2px;
    }
    .mp-none { padding: 14px 8px; font-size: 13px; color: hsl(var(--shell-label)); }

    @media (max-width: 1023px) {
      .mp-changer { height: 44px; }
      .mp-changer[aria-expanded='true'] { height: 58px; }
      .mp-row { height: 44px; }
      .mp-row.mp-two { height: 50px; }
      .mp-row small { opacity: 1; }
    }
    @media (hover: none) { .mp-row small { opacity: 1; } }
  `],
})
export class ModulePickerComponent {
  private readonly registry = inject(ModuleRegistryService);
  private readonly tabService = inject(TabService);
  private readonly injector = inject(Injector);

  readonly activeModule = input<ModuleId | null>(null);
  /** Whether the list is open. Ignored (always open) while no module is chosen. */
  readonly open = input(false);
  /** Touch layout: do not pull up the on-screen keyboard by focusing the field. */
  readonly touch = input(false);

  readonly openChange = output<boolean>();
  readonly select = output<ModuleId>();

  private readonly changer = viewChild<ElementRef<HTMLButtonElement>>('changer');
  private readonly search = viewChild<ElementRef<HTMLInputElement>>('search');

  readonly query = signal('');
  /** Highlighted row index across both sections, or -1. */
  readonly hot = signal(-1);

  readonly modules = this.registry.enabledModules;
  readonly current = computed<Module | undefined>(() => {
    const id = this.activeModule();
    return id ? this.registry.getModuleById(id) : undefined;
  });
  readonly expanded = computed(() => this.open() || !this.current());

  private readonly tabsByModule = computed(() => {
    const map = new Map<string, Tab[]>();
    for (const tab of this.tabService.tabs()) {
      if (!tab.moduleId) continue;
      const list = map.get(tab.moduleId);
      if (list) list.push(tab);
      else map.set(tab.moduleId, [tab]);
    }
    return map;
  });

  readonly currentOpenCount = computed(() => this.openCount(this.activeModule() ?? ''));

  readonly sections = computed(() =>
    buildModuleSections(this.modules(), this.activeModule(), (id) => this.openCount(id), this.query()),
  );
  private readonly flatRows = computed(() => [...this.sections().switchBack, ...this.sections().rest]);

  readonly LayoutGridIcon = LayoutGrid;
  readonly ChevronsUpDownIcon = ChevronsUpDown;
  readonly SearchIcon = Search;
  readonly XIcon = X;

  openCount(id: string): number {
    return this.tabsByModule().get(id)?.length ?? 0;
  }

  openTitles(id: string): string {
    return (this.tabsByModule().get(id) ?? []).map((t) => t.title).join(', ');
  }

  pageCount(id: ModuleId): number {
    return countLeaves(this.registry.getNavigationForModule(id));
  }

  parts(text: string): TextPart[] {
    return highlightMatch(text, this.sections().query);
  }

  toggle(): void {
    if (!this.current()) {
      this.focusSearch();
      return;
    }
    const next = !this.open();
    this.reset();
    this.openChange.emit(next);
    if (next) this.focusSearch();
  }

  onQuery(value: string): void {
    this.query.set(value);
    this.hot.set(value.trim() ? 0 : -1);
  }

  onKey(event: KeyboardEvent): void {
    const rows = this.flatRows();
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        event.preventDefault();
        if (!rows.length) return;
        const step = event.key === 'ArrowDown' ? 1 : -1;
        const from = this.hot() < 0 && step < 0 ? 0 : this.hot();
        this.hot.set((from + step + rows.length) % rows.length);
        this.scrollHotIntoView();
        break;
      }
      case 'Enter': {
        // Rows are buttons and handle Enter themselves; only the field picks here.
        if (event.target !== this.search()?.nativeElement) return;
        const row = rows[this.hot()] ?? (this.query().trim() ? rows[0] : undefined);
        if (row) {
          event.preventDefault();
          this.pick(row.id);
        }
        break;
      }
      case 'Escape':
        if (this.current()) {
          event.preventDefault();
          this.close();
        }
        break;
    }
  }

  pick(id: ModuleId): void {
    this.reset();
    this.select.emit(id);
  }

  /** Close and return focus to the changer. */
  close(): void {
    this.reset();
    this.openChange.emit(false);
    this.changer()?.nativeElement.focus();
  }

  private reset(): void {
    this.query.set('');
    this.hot.set(-1);
  }

  private focusSearch(): void {
    if (this.touch()) return;
    afterNextRender(() => this.search()?.nativeElement.focus(), { injector: this.injector });
  }

  private scrollHotIntoView(): void {
    afterNextRender(
      () => document.getElementById('mp-row-' + this.hot())?.scrollIntoView({ block: 'nearest' }),
      { injector: this.injector },
    );
  }
}
