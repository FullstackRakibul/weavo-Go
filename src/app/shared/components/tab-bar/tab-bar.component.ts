/**
 * Chrome-style tab strip: fixed-width tabs, module groups that fold, a
 * scrolling strip with edge fades, a searchable tab list and a + button.
 *
 * Grouping and tab-list logic live in tab-groups.ts.
 */
import {
  ChangeDetectionStrategy, Component, DestroyRef, ElementRef, Injector,
  afterNextRender, computed, effect, inject, input, output, signal, untracked, viewChild,
} from '@angular/core';
import {
  LucideAngularModule, LucideIconData, ChevronDown, FileText, Home, Plus, Search, X,
} from 'lucide-angular';
import { ModuleId, Tab } from '../../../core/models/module.model';
import { ModuleRegistryService } from '../../../core/services/module-registry.service';
import { buildTabListSections, buildTabSegments } from './tab-groups';

type StripItem =
  | { kind: 'label'; moduleId: ModuleId; label: string; count: number; folded: boolean; current: boolean }
  | { kind: 'tab'; tab: Tab };

const HOME_ID = 'tab-home';

@Component({
  selector: 'app-tab-bar',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="strip shell-scope"
      [class.strip-phone]="isFooter()"
      [class.strip-clear]="transparent()"
      [class.fade-l]="canScrollLeft()"
      [class.fade-r]="canScrollRight()"
    >
      <!-- Tab list button + popover -->
      <div class="ts-slot">
        <button
          #listButton
          type="button"
          class="ts"
          aria-haspopup="dialog"
          aria-controls="tab-list"
          [attr.aria-expanded]="showDropdown()"
          [attr.aria-label]="'Show all ' + tabs().length + ' tabs'"
          title="Show all tabs"
          (click)="toggleList()"
        >
          {{ tabs().length }}
          <lucide-icon [img]="ChevronDownIcon" [size]="13" [strokeWidth]="1.75" />
        </button>

        @if (showDropdown()) {
          <div class="tsp-backdrop" (click)="closeList()"></div>
          <div
            id="tab-list"
            class="tsp shell-pop shell-in"
            role="dialog"
            aria-label="Open tabs"
            (keydown.escape)="$event.preventDefault(); closeList(true)"
          >
            <label class="shell-field tsp-field">
              <lucide-icon [img]="SearchIcon" [size]="16" [strokeWidth]="1.75" />
              <input
                #listSearch
                type="text"
                placeholder="Search tabs"
                aria-label="Search tabs"
                autocomplete="off"
                [value]="searchQuery()"
                (input)="searchQuery.set(listSearch.value)"
                (keydown.enter)="openFirstResult()"
              />
            </label>

            <div class="tsl">
              @for (section of listSections(); track section.moduleId ?? '_loose') {
                @if (section.moduleId) {
                  <div class="tsl-label"><b>{{ section.title }}</b><small>{{ section.tabs.length }}</small></div>
                }
                @for (tab of section.tabs; track tab.id) {
                  <div class="tr">
                    <button
                      type="button"
                      class="shell-row"
                      [class.is-selected]="tab.id === activeTabId()"
                      [attr.aria-current]="tab.id === activeTabId() ? 'true' : null"
                      (click)="pickFromList(tab.id)"
                    >
                      <lucide-icon [img]="getTabIcon(tab)" [size]="16" [strokeWidth]="1.75" />
                      <span class="tr-name">{{ tab.title }}</span>
                    </button>
                    @if (isClosable(tab)) {
                      <button
                        type="button"
                        class="tr-c"
                        [attr.aria-label]="'Close ' + tab.title"
                        (click)="tabClose.emit(tab.id)"
                      >
                        <lucide-icon [img]="XIcon" [size]="13" [strokeWidth]="1.75" />
                      </button>
                    }
                  </div>
                }
              } @empty {
                <p class="tsl-none">No tab matches “{{ searchQuery().trim() }}”.</p>
              }
            </div>

            <div class="tsf">
              @if (showCloseAllConfirm()) {
                <span>Close {{ closableCount() }} tabs?</span>
                <span class="tsf-actions">
                  <button type="button" (click)="showCloseAllConfirm.set(false)">Keep them</button>
                  <button type="button" class="tsf-solid" (click)="confirmCloseAllTabs()">Close all</button>
                </span>
              } @else {
                <span>{{ tabs().length }} open</span>
                @if (closableCount()) {
                  <button type="button" (click)="handleCloseAllTabs()">Close all tabs</button>
                }
              }
            </div>
          </div>
        }
      </div>

      <!-- Scrolling strip -->
      <div #tabContainer class="tabs" (scroll)="updateFades()" (wheel)="onWheel($event)">
        <div class="tablist" role="tablist" aria-label="Open tabs" (keydown)="onStripKey($event)">
          @for (item of stripItems(); track item.kind === 'tab' ? item.tab.id : 'group:' + item.moduleId) {
            @if (item.kind === 'label') {
              <button
                type="button"
                class="gc"
                data-nav
                tabindex="-1"
                [class.gc-cur]="item.current"
                [attr.aria-expanded]="!item.folded"
                [attr.aria-label]="item.label + ' group, ' + item.count + ' tabs, ' + (item.folded ? 'folded' : 'open')"
                [title]="item.folded ? 'Show ' + item.label + ' tabs' : 'Fold ' + item.label + ' tabs'"
                (click)="toggleFold(item.moduleId)"
              >
                <b>{{ item.label }}@if (item.folded) {<i>{{ item.count }}</i>}</b>
              </button>
            } @else {
              @let tab = item.tab;
              @let active = tab.id === activeTabId();
              @let home = !isClosable(tab);
              <div
                role="tab"
                class="tab"
                data-nav
                [id]="idPrefix() + 'tab-node-' + tab.id"
                [class.on]="active"
                [class.pin]="home"
                [attr.aria-selected]="active"
                [attr.tabindex]="active ? 0 : -1"
                [title]="tab.title"
                [attr.aria-label]="tab.title"
                (click)="tabChange.emit(tab.id)"
                (keydown.enter)="tabChange.emit(tab.id)"
                (keydown.space)="$event.preventDefault(); tabChange.emit(tab.id)"
                (keydown.delete)="closeTab(tab)"
                (auxclick)="onTabAuxClick($event, tab)"
                (mousedown)="onTabMouseDown($event, tab)"
                (mouseenter)="onTabHover(tab, $event)"
                (mouseleave)="onTabLeave()"
              >
                <div class="tab-in">
                  <span class="t">
                    <lucide-icon [img]="getTabIcon(tab)" [size]="14" [strokeWidth]="1.75" />
                    @if (!home) {
                      <span class="t-name">{{ tab.title }}</span>
                    }
                  </span>
                  @if (!home) {
                    <button
                      type="button"
                      class="c"
                      tabindex="-1"
                      [attr.aria-label]="'Close ' + tab.title"
                      (click)="$event.stopPropagation(); closeTab(tab)"
                    >
                      <lucide-icon [img]="XIcon" [size]="11" [strokeWidth]="2.25" />
                    </button>
                  }
                </div>
              </div>
            }
          }
        </div>

        <button type="button" class="new" aria-label="New tab" title="New tab" (click)="newTab.emit()">
          <lucide-icon [img]="PlusIcon" [size]="15" [strokeWidth]="1.75" />
        </button>
      </div>
    </div>

    <!-- Hover preview card (outside the scroll container so it is not clipped) -->
    @if (hoveredTab(); as preview) {
      <div
        class="tab-preview-card shell-pop"
        [style.left.px]="previewPos().x"
        [style.top.px]="previewPos().y"
      >
        <div class="pv-head">
          <lucide-icon [img]="getTabIcon(preview)" [size]="14" [strokeWidth]="1.75" />
          <span>{{ preview.title }}</span>
        </div>
        @if (getTabModuleName(preview)) {
          <div class="pv-line pv-strong">{{ getTabModuleName(preview) }}</div>
        }
        @if (preview.breadcrumbs?.length) {
          <div class="pv-line">{{ preview.breadcrumbs!.join(' › ') }}</div>
        }
        @if (preview.description) {
          <div class="pv-line pv-clamp">{{ preview.description }}</div>
        }
      </div>
    }
  `,
  styles: [`
    :host { display: block; }

    .strip {
      position: relative; display: flex; align-items: flex-end;
      height: 38px; padding: 0 6px 0 8px;
      background: hsl(var(--shell-strip));
    }
    .strip.strip-clear { background: transparent; }

    /* Tab list button */
    .ts-slot { position: relative; flex: none; align-self: stretch; display: flex; align-items: flex-end; z-index: 3; }
    .ts {
      display: flex; align-items: center; gap: 3px; height: 26px; margin: 0 2px 6px 0; padding: 0 5px 0 8px;
      border-radius: 8px; background: hsl(var(--shell) / .75);
      font-size: 12px; font-weight: 600; font-variant-numeric: tabular-nums;
      color: hsl(var(--shell-foreground)); cursor: pointer;
      transition: background-color 140ms, color 140ms;
    }
    .ts:hover, .ts[aria-expanded='true'] { background: hsl(var(--shell)); color: hsl(var(--foreground)); }
    .fade-l .ts-slot::after {
      content: ''; position: absolute; left: 100%; top: 0; bottom: 0; width: 22px; margin-left: 2px;
      pointer-events: none; background: linear-gradient(90deg, hsl(var(--shell-strip)), transparent);
    }

    /* Strip */
    .tabs {
      flex: 1; min-width: 0; display: flex; align-items: flex-end; height: 38px; padding-left: 8px;
      overflow-x: auto; overflow-y: hidden; scrollbar-width: none;
    }
    .tabs::-webkit-scrollbar { display: none; }
    .tablist { display: contents; }

    .tab {
      position: relative; flex: 0 0 176px; height: 32px; margin-right: 2px;
      font-size: 12px; color: hsl(var(--shell-foreground)); cursor: pointer; outline: none;
    }
    .tab.pin { flex-basis: 40px; }
    .tab-in {
      position: absolute; inset: 0 0 4px; display: flex; align-items: center;
      border-radius: 8px; transition: background-color 140ms;
    }
    .tab:not(.on):hover .tab-in { background: hsl(var(--shell) / .8); color: hsl(var(--foreground)); }
    .tab:focus-visible .tab-in { outline: 2px solid hsl(var(--foreground) / .55); outline-offset: -2px; }

    /* 1px separators, hidden next to the active or hovered tab */
    .tab::after {
      content: ''; position: absolute; right: -2px; top: 6px; width: 1px; height: 16px;
      background: hsl(var(--shell-label) / .45);
    }
    .tab:hover::after, .tab.on::after,
    .tab:has(+ .on)::after, .tab:has(+ .tab:hover)::after, .tab:has(+ :not(.tab))::after,
    .tab:last-child::after { opacity: 0; }

    .t { flex: 1; min-width: 0; display: flex; align-items: center; gap: 7px; height: 100%; padding-left: 11px; white-space: nowrap; overflow: hidden; }
    .pin .t { padding: 0; justify-content: center; }
    /* Long names fade out at the right edge, no ellipsis */
    .t-name {
      flex: 1; min-width: 0; overflow: hidden;
      -webkit-mask: linear-gradient(90deg, #000 calc(100% - 14px), transparent);
      mask: linear-gradient(90deg, #000 calc(100% - 14px), transparent);
    }
    .c {
      display: grid; place-items: center; flex: none; width: 18px; height: 18px; margin-right: 6px;
      border-radius: 50%; cursor: pointer;
    }
    .c:hover { background: hsl(var(--shell-label) / .28); }
    @media (hover: hover) {
      .tab:not(.on):not(:hover):not(:focus-within) .c { visibility: hidden; }
    }

    /* Active tab joins the page, with Chrome's curved feet */
    .tab.on {
      height: 34px; z-index: 2; border-radius: 10px 10px 0 0;
      background: hsl(var(--background)); color: hsl(var(--foreground)); font-weight: 600;
    }
    .tab.on .tab-in { inset: 0; }
    .tab.on::before {
      content: ''; position: absolute; left: -8px; right: -8px; bottom: 0; height: 8px; pointer-events: none;
      background:
        radial-gradient(circle at 0 0, transparent 7.5px, hsl(var(--background)) 8px) left / 8px 8px no-repeat,
        radial-gradient(circle at 100% 0, transparent 7.5px, hsl(var(--background)) 8px) right / 8px 8px no-repeat;
    }

    /* Module group label */
    .gc { position: relative; flex: none; height: 32px; margin: 0 4px 0 6px; padding-bottom: 4px; cursor: pointer; }
    .gc b {
      display: flex; align-items: center; gap: 6px; height: 22px; margin-top: 3px; padding: 0 8px;
      border-radius: 7px; background: hsl(var(--foreground) / .14); color: hsl(var(--foreground));
      font-size: 12px; font-weight: 600; white-space: nowrap; transition: background-color 140ms;
    }
    .gc:not(.gc-cur):hover b { background: hsl(var(--foreground) / .22); }
    .gc.gc-cur b { background: hsl(var(--foreground)); color: hsl(var(--background)); }
    .gc i { font-style: normal; font-variant-numeric: tabular-nums; opacity: .85; }

    /* + button stays at the right edge while the tabs scroll */
    .new {
      position: sticky; right: 0; z-index: 3; display: grid; place-items: center; flex: none;
      width: 28px; height: 26px; margin: 0 0 6px 4px; border-radius: 8px;
      background: hsl(var(--shell-strip)); box-shadow: 0 0 0 8px hsl(var(--shell-strip));
      color: hsl(var(--shell-foreground)); cursor: pointer;
      transition: background-color 140ms, color 140ms;
    }
    .new:hover { background: hsl(var(--shell)); color: hsl(var(--foreground)); }
    .fade-r .new::before {
      content: ''; position: absolute; right: 100%; top: -6px; bottom: -6px; width: 22px;
      pointer-events: none; background: linear-gradient(270deg, hsl(var(--shell-strip)), transparent);
    }

    /* Tab list popover */
    .tsp-backdrop { position: fixed; inset: 0; z-index: 11; }
    .tsp {
      position: absolute; top: 36px; left: 0; z-index: 12;
      width: 320px; max-width: calc(100vw - 16px); max-height: min(460px, calc(100dvh - 110px));
      display: flex; flex-direction: column; padding: 0; overflow: hidden;
    }
    .tsp-field { flex: none; height: 34px; margin: 6px; background: hsl(var(--shell-hover)); }
    .tsl { flex: 1; min-height: 0; overflow: auto; padding: 0 6px 6px; }
    .tsl-label {
      display: flex; align-items: center; gap: 7px; height: 24px; margin-top: 6px; padding: 0 8px;
      font-size: 12px; color: hsl(var(--foreground));
    }
    .tsl-label b { font-weight: 600; }
    .tsl-label small { font-size: 12px; color: hsl(var(--shell-label)); }
    .tr { position: relative; display: flex; align-items: center; }
    .tr .shell-row { height: 32px; padding-right: 34px; }
    .tr-name { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .tr-c {
      position: absolute; right: 6px; display: grid; place-items: center; width: 22px; height: 22px;
      border-radius: 6px; color: hsl(var(--shell-label)); opacity: 0; cursor: pointer;
    }
    .tr:hover .tr-c, .tr-c:focus-visible { opacity: 1; }
    .tr-c:hover { background: hsl(var(--shell-active)); color: hsl(var(--foreground)); }
    .tsl-none { padding: 14px 8px; font-size: 13px; color: hsl(var(--shell-label)); }
    .tsf {
      flex: none; display: flex; align-items: center; justify-content: space-between; gap: 6px;
      padding: 6px 6px 6px 14px; font-size: 12px; color: hsl(var(--shell-label));
    }
    .tsf-actions { display: flex; gap: 4px; }
    .tsf button {
      height: 28px; padding: 0 10px; border-radius: 8px; font-weight: 500;
      color: hsl(var(--foreground)); cursor: pointer;
    }
    .tsf button:hover { background: hsl(var(--shell-active)); }
    .tsf .tsf-solid, .tsf .tsf-solid:hover { background: hsl(var(--foreground)); color: hsl(var(--background)); }

    /* Hover preview card */
    .tab-preview-card {
      position: fixed; z-index: 60; width: 256px; padding: 8px 10px;
      pointer-events: none; animation: shell-in 160ms ease-out;
    }
    .pv-head { display: flex; align-items: center; gap: 8px; font-size: 12px; font-weight: 600; color: hsl(var(--foreground)); }
    .pv-head span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .pv-line { margin-top: 4px; font-size: 11px; color: hsl(var(--shell-label)); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .pv-strong { color: hsl(var(--shell-foreground)); font-weight: 500; }
    .pv-clamp { white-space: normal; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }

    /* Touch: 44px targets in the tab list */
    @media (max-width: 1023px) {
      .tr .shell-row { height: 44px; }
      .tr-c { opacity: 1; width: 36px; height: 36px; }
    }

    /* Phone: bar at the bottom, 140px tabs, no feet, list opens upwards */
    .strip-phone { height: 52px; align-items: center; padding: 0 8px; }
    .strip-phone .ts-slot { align-items: center; }
    .strip-phone .ts, .strip-phone .new { height: 40px; min-width: 40px; margin-top: 0; margin-bottom: 0; justify-content: center; }
    .strip-phone .tabs { height: 52px; align-items: center; }
    .strip-phone .tab, .strip-phone .tab.on { flex: 0 0 140px; height: 40px; border-radius: 8px; }
    .strip-phone .tab.pin { flex-basis: 40px; }
    .strip-phone .tab-in { inset: 0; }
    .strip-phone .tab.on::before { display: none; }
    .strip-phone .tab::after { top: 12px; }
    .strip-phone .gc { height: 40px; padding: 0; }
    .strip-phone .gc b { height: 30px; margin-top: 5px; }
    .strip-phone .c { width: 26px; height: 30px; margin-right: 2px; }
    .strip-phone .tsp { top: auto; bottom: 48px; }

    @media (prefers-reduced-motion: reduce) {
      .tab-preview-card { animation: none; }
    }
  `],
})
export class TabBarComponent {
  private readonly registry = inject(ModuleRegistryService);
  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  private readonly tabContainer = viewChild<ElementRef<HTMLDivElement>>('tabContainer');
  private readonly listButton = viewChild<ElementRef<HTMLButtonElement>>('listButton');
  private readonly listSearch = viewChild<ElementRef<HTMLInputElement>>('listSearch');

  // Inputs
  readonly tabs = input.required<Tab[]>();
  readonly activeTabId = input.required<string>();
  /** Kept for MainLayoutComponent; colours follow the theme tokens. */
  readonly effectiveTheme = input.required<'light' | 'dark'>();
  /** Phone layout: the bar sits below the page. */
  readonly isFooter = input(false);
  readonly transparent = input(false);
  /** Kept for MainLayoutComponent; Home is always pinned first. */
  readonly showHomeFixed = input(false);
  readonly idPrefix = input('');

  // Outputs
  readonly tabChange = output<string>();
  readonly tabClose = output<string>();
  readonly closeAllTabs = output<void>();
  /** The + button: the layout opens the search palette so the user can pick a page. */
  readonly newTab = output<void>();

  // State
  readonly canScrollLeft = signal(false);
  readonly canScrollRight = signal(false);
  readonly showDropdown = signal(false);
  readonly searchQuery = signal('');
  readonly showCloseAllConfirm = signal(false);
  readonly foldedGroups = signal<ReadonlySet<ModuleId>>(new Set());
  readonly hoveredTab = signal<Tab | null>(null);
  readonly previewPos = signal<{ x: number; y: number }>({ x: 0, y: 0 });
  private hoverTimer: ReturnType<typeof setTimeout> | undefined;

  // Computed
  readonly stripItems = computed<StripItem[]>(() => {
    const folded = this.foldedGroups();
    const activeId = this.activeTabId();
    const currentModule = this.registry.activeModuleId();
    const items: StripItem[] = [];
    for (const segment of buildTabSegments(this.tabs())) {
      if (segment.kind === 'tab') {
        items.push(segment);
        continue;
      }
      const isFolded = folded.has(segment.moduleId);
      items.push({
        kind: 'label',
        moduleId: segment.moduleId,
        label: this.moduleLabel(segment.moduleId),
        count: segment.tabs.length,
        folded: isFolded,
        current: segment.moduleId === currentModule,
      });
      for (const tab of segment.tabs) {
        // A folded group still shows the active tab.
        if (!isFolded || tab.id === activeId) items.push({ kind: 'tab', tab });
      }
    }
    return items;
  });

  readonly listSections = computed(() =>
    buildTabListSections(this.tabs(), (id) => this.moduleLabel(id), this.searchQuery()),
  );

  readonly closableCount = computed(() => this.tabs().filter((t) => this.isClosable(t)).length);

  // Icons
  readonly ChevronDownIcon: LucideIconData = ChevronDown;
  readonly FileTextIcon: LucideIconData = FileText;
  readonly HomeIcon: LucideIconData = Home;
  readonly PlusIcon: LucideIconData = Plus;
  readonly SearchIcon: LucideIconData = Search;
  readonly XIcon: LucideIconData = X;

  constructor() {
    // Opening a page in a folded group unfolds it.
    effect(() => {
      const active = this.tabs().find((t) => t.id === this.activeTabId());
      const moduleId = active?.moduleId;
      if (moduleId && untracked(this.foldedGroups).has(moduleId)) {
        this.foldedGroups.update((set) => {
          const next = new Set(set);
          next.delete(moduleId);
          return next;
        });
      }
    });

    // Keep the active tab visible and the edge fades right whenever the strip changes.
    effect(() => {
      const id = this.activeTabId();
      this.stripItems();
      afterNextRender(
        () => {
          const el = this.host.nativeElement.querySelector<HTMLElement>(`[id="${this.idPrefix()}tab-node-${id}"]`);
          el?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
          this.updateFades();
        },
        { injector: this.injector },
      );
    });

    // Re-measure the fades when the strip is resized.
    afterNextRender(() => {
      const el = this.tabContainer()?.nativeElement;
      if (!el || typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(() => this.updateFades());
      observer.observe(el);
      this.injector.get(DestroyRef).onDestroy(() => observer.disconnect());
    });

    this.injector.get(DestroyRef).onDestroy(() => clearTimeout(this.hoverTimer));
  }

  // ── Strip ────────────────────────────────────────
  updateFades(): void {
    const el = this.tabContainer()?.nativeElement;
    if (!el) return;
    this.canScrollLeft.set(el.scrollLeft > 2);
    this.canScrollRight.set(el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
  }

  /** A vertical mouse wheel scrolls the strip sideways. */
  onWheel(event: WheelEvent): void {
    const el = this.tabContainer()?.nativeElement;
    if (!el || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
    el.scrollLeft += event.deltaY;
    event.preventDefault();
  }

  /** ←/→ move focus between tabs and group labels. */
  onStripKey(event: KeyboardEvent): void {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    const nodes = Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>('.tablist [data-nav]'));
    const at = nodes.findIndex((n) => n === document.activeElement || n.contains(document.activeElement));
    if (at < 0) return;
    event.preventDefault();
    const next = nodes[(at + (event.key === 'ArrowRight' ? 1 : -1) + nodes.length) % nodes.length];
    next.focus();
    next.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  toggleFold(moduleId: ModuleId): void {
    this.foldedGroups.update((set) => {
      const next = new Set(set);
      if (!next.delete(moduleId)) next.add(moduleId);
      return next;
    });
  }

  closeTab(tab: Tab): void {
    if (!this.isClosable(tab)) return;
    this.onTabLeave();
    this.tabClose.emit(tab.id);
  }

  // ── Tab list ─────────────────────────────────────
  toggleList(): void {
    if (this.showDropdown()) {
      this.closeList();
      return;
    }
    this.showDropdown.set(true);
    afterNextRender(() => this.listSearch()?.nativeElement.focus(), { injector: this.injector });
  }

  closeList(returnFocus = false): void {
    this.showDropdown.set(false);
    this.searchQuery.set('');
    this.showCloseAllConfirm.set(false);
    if (returnFocus) this.listButton()?.nativeElement.focus();
  }

  pickFromList(tabId: string): void {
    this.tabChange.emit(tabId);
    this.closeList();
  }

  openFirstResult(): void {
    const first = this.listSections()[0]?.tabs[0];
    if (first) this.pickFromList(first.id);
  }

  handleCloseAllTabs(): void {
    this.showCloseAllConfirm.set(true);
  }

  confirmCloseAllTabs(): void {
    this.closeAllTabs.emit();
    this.closeList();
  }

  // ── Tab helpers ──────────────────────────────────
  getTabIcon(tab: Tab): LucideIconData {
    if (tab.title === 'Home' || tab.id === HOME_ID) return this.HomeIcon;
    if (tab.icon) return tab.icon;
    if (tab.moduleId) {
      const mod = this.registry.getModuleById(tab.moduleId);
      if (mod?.icon) return mod.icon;
    }
    return tab.breadcrumbIcons?.[0] || this.FileTextIcon;
  }

  getTabModuleName(tab: Tab): string {
    return tab.moduleId ? (this.registry.getModuleById(tab.moduleId)?.name ?? '') : '';
  }

  /** Home is pinned — it has no close button and cannot be middle-click closed. */
  isClosable(tab: Tab): boolean {
    return tab.id !== HOME_ID && tab.title !== 'Home';
  }

  onTabHover(tab: Tab, event: MouseEvent): void {
    if (tab.id === this.activeTabId()) return;
    clearTimeout(this.hoverTimer);
    const target = event.currentTarget as HTMLElement;
    this.hoverTimer = setTimeout(() => {
      const rect = target.getBoundingClientRect();
      const x = Math.min(Math.max(8, rect.left), window.innerWidth - 264);
      const y = this.isFooter() ? rect.top - 120 : rect.bottom + 6;
      this.previewPos.set({ x, y });
      this.hoveredTab.set(tab);
    }, 400);
  }

  onTabLeave(): void {
    clearTimeout(this.hoverTimer);
    this.hoveredTab.set(null);
  }

  /**
   * Middle-click to close, Chrome-style. `auxclick` only fires for non-primary
   * buttons, so the button check just excludes right-click.
   */
  onTabAuxClick(event: MouseEvent, tab: Tab): void {
    if (event.button !== 1) return;
    event.preventDefault();
    event.stopPropagation();
    this.closeTab(tab);
  }

  /**
   * Middle-click on a scrollable strip otherwise starts the browser's autoscroll.
   * Suppressing it here keeps auxclick as the single close path.
   */
  onTabMouseDown(event: MouseEvent, tab: Tab): void {
    if (event.button === 1 && this.isClosable(tab)) {
      event.preventDefault();
    }
  }

  private moduleLabel(id: ModuleId): string {
    return this.registry.getModuleById(id)?.label ?? id;
  }
}
