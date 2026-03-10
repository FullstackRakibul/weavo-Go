import { Component, ChangeDetectionStrategy, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { X, Home, FileText, LucideAngularModule, LucideIconData } from 'lucide-angular';
import { Tab } from '../../../core/models/module.model';
import { MODULES } from '../sidebar/sidebar.constants';

@Component({
  selector: 'app-tab-item',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (isActive()) {
      <!-- ACTIVE TAB (with top border) -->
      <div
        [id]="idPrefix() + 'tab-node-' + tab().id"
        class="group flex items-center cursor-pointer flex-shrink-0 select-none relative"
        [style.borderTop]="'2px solid var(--foreground)'"
        [style.backgroundColor]="'var(--background)'"
        [style.height]="'100%'"
        [style.padding]="'0 12px'"
        [style.gap]="'8px'"
        [style.minWidth]="isFixedHome() ? '40px' : '80px'"
        [style.maxWidth]="'240px'"
        (click)="tabClick.emit(tab().id)"
      >
        <lucide-icon
          [img]="getTabIcon()"
          [size]="14"
          class="flex-shrink-0 text-foreground"
        ></lucide-icon>

        <span
          class="text-xs truncate text-foreground font-medium"
          [style.lineHeight]="'1.4'"
        >
          {{ tab().title }}
        </span>

        @if (tab().title !== 'Home' && tab().id !== 'tab-home') {
          <button
            (click)="handleClose($event)"
            class="p-[3px] rounded-full transition-all hover:bg-muted text-muted-foreground hover:text-foreground flex-shrink-0"
          >
            <lucide-icon [img]="iconX" [size]="12"></lucide-icon>
          </button>
        }
      </div>
    } @else {
      <!-- INACTIVE TAB -->
      <div
        [id]="idPrefix() + 'tab-node-' + tab().id"
        class="group flex items-center cursor-pointer flex-shrink-0 select-none relative"
        [style.height]="'100%'"
        [style.padding]="'0 12px'"
        [style.gap]="'8px'"
        [style.minWidth]="isFixedHome() ? '40px' : '60px'"
        [style.maxWidth]="'200px'"
        (click)="tabClick.emit(tab().id)"
        (mouseenter)="onMouseEnter($event)"
        (mouseleave)="onMouseLeave($event)"
      >
        <!-- Separator between inactive tabs -->
        @if (showSeparator()) {
          <div
            class="absolute left-0 top-1/2 -translate-y-1/2 w-px"
            [style.height]="'55%'"
            [style.backgroundColor]="'var(--border)'"
          ></div>
        }

        <lucide-icon
          [img]="getTabIcon()"
          [size]="14"
          class="flex-shrink-0 text-muted-foreground group-hover:text-foreground transition-colors"
        ></lucide-icon>

        <span
          class="text-xs truncate text-muted-foreground group-hover:text-foreground transition-colors"
          [style.lineHeight]="'1.4'"
        >
          {{ tab().title }}
        </span>

        @if (tab().title !== 'Home' && tab().id !== 'tab-home') {
          <button
            (click)="handleClose($event)"
            class="p-[3px] rounded-full transition-all opacity-0 group-hover:opacity-100 hover:bg-muted text-muted-foreground hover:text-foreground flex-shrink-0"
          >
            <lucide-icon [img]="iconX" [size]="12"></lucide-icon>
          </button>
        }
      </div>
    }
  `,
  styles: []
})
export class TabItemComponent {
  // Inputs
  tab = input.required<Tab>();
  isActive = input.required<boolean>();
  isFixedHome = input(false);
  globalIndex = input.required<number>();
  activeIndex = input.required<number>();
  idPrefix = input('');

  // Outputs
  tabClick = output<string>();
  tabClose = output<string>();

  // Icons
  readonly iconX: LucideIconData = X;
  readonly iconHome: LucideIconData = Home;
  readonly iconFileText: LucideIconData = FileText;

  showSeparator(): boolean {
    const index = this.globalIndex();
    const activeIdx = this.activeIndex();
    const isAdjacentToActive = index === activeIdx - 1 || index === activeIdx || index === activeIdx + 1;
    return index > 0 && !this.isActive() && !isAdjacentToActive;
  }

  getTabIcon(): LucideIconData {
    const tab = this.tab();

    if (tab.title === 'Home') {
      return this.iconHome;
    }

    if (tab.moduleId) {
      const moduleInfo = MODULES.find(m => m.id === tab.moduleId);
      if (moduleInfo?.icon) {
        return moduleInfo.icon;
      }
    }

    return tab.breadcrumbIcons?.[0] || tab.icon || this.iconFileText;
  }

  handleClose(event: Event): void {
    event.stopPropagation();
    this.tabClose.emit(this.tab().id);
  }

  onMouseEnter(event: Event): void {
    const target = event.currentTarget as HTMLElement;
    target.style.backgroundColor = 'var(--muted)';
  }

  onMouseLeave(event: Event): void {
    const target = event.currentTarget as HTMLElement;
    target.style.backgroundColor = 'transparent';
  }
}
