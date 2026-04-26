import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule, PanelLeftOpen, PanelRightOpen, Menu } from 'lucide-angular';

@Component({
  selector: 'app-header-brand',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- Desktop: Logo only -->
    <div class="hidden md:flex items-center h-full pl-2.5 pr-0 shrink-0 gap-2">
      <div
        class="w-6 h-6 rounded-full overflow-hidden shrink-0 border border-border/40 shadow-sm mx-2.5"
      >
        <img
          src="assets/logo/weavo-go.png"
          alt="WeavoGo"
          class="w-full h-full object-cover"
          onerror="this.src='assets/error/fallback.jpg'"
        />
      </div>
    </div>

    <!-- Mobile: Logo + Brand + Menu toggle -->
    <div class="flex md:hidden items-center h-full gap-1.5 pl-2">
      <!-- Logo -->
      <div
        class="w-6 h-6 rounded-full overflow-hidden shrink-0 border border-border/40 shadow-sm"
      >
        <img
          src="assets/logo/weavo-go.png"
          alt="WeavoGo"
          class="w-full h-full object-cover"
          onerror="this.src='assets/error/fallback.jpg'"
        />
      </div>

      <!-- Brand Name -->
      <span class="text-sm text-foreground font-semibold tracking-tight">WeavoGo</span>

      <!-- Sidebar Menu Toggle -->
      <button
        (click)="onToggle.emit()"
        class="w-7 h-7 flex items-center justify-center rounded-md bg-transparent
                     text-muted-foreground hover:text-foreground hover:bg-muted/50
                     transition-all duration-200 cursor-pointer"
        [attr.title]="collapsed ? 'Open Menu' : 'Close Menu'"
      >
        <lucide-icon [img]="MenuIcon" class="w-4.5 h-4.5" [strokeWidth]="2"></lucide-icon>
      </button>

      <!-- Separator -->
      <div class="h-full w-px bg-border shrink-0"></div>
    </div>
  `,
  styles: [
    `
      :host {
        display: contents;
      }
    `,
  ],
})
export class HeaderBrandComponent {
  @Input() collapsed = false;
  @Input() pinned = false;
  @Input() isMobile = false;
  @Output() onToggle = new EventEmitter<void>();

  readonly PanelLeftOpenIcon = PanelLeftOpen;
  readonly PanelRightOpenIcon = PanelRightOpen;
  readonly MenuIcon = Menu;
}
