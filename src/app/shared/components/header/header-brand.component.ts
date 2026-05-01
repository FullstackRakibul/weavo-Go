import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule, PanelLeftOpen, PanelRightOpen, Menu } from 'lucide-angular';

@Component({
  selector: 'app-header-brand',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- Desktop: Logo with hover text effect -->
    <!-- Added ml-5 to clear the overlapping sidebar toggle button -->
    <div class="hidden md:flex items-center h-full shrink-0 ml-5 relative group cursor-pointer w-18.75">

      <!-- Image (Visible by default, fades out and shrinks on hover) -->
      <div class="absolute transition-all duration-300 ease-in-out group-hover:opacity-0 group-hover:scale-75 w-6 h-6 rounded-full overflow-hidden shrink-0 border border-border/40 shadow-sm">
        <img
          src="assets/logo/weavo-go.png"
          alt="WeavoGo"
          class="w-full h-full object-cover"
          onerror="this.src='assets/error/fallback.jpg'"
        />
      </div>

      <!-- Brand Text (Hidden by default, fades in and slides left on hover) -->
      <span class="absolute border border-border rounded-2xl shadow-md px-2  opacity-0 transition-all duration-300 ease-in-out translate-x-4 group-hover:opacity-100 group-hover:translate-x-0 text-[15px] font-bold tracking-tight text-foreground whitespace-nowrap">
        WeavoGo
      </span>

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
      <div class="h-full w-px bg-border shrink-0 ml-1"></div>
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








// import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
// import { CommonModule } from '@angular/common';
// import { LucideAngularModule, PanelLeftOpen, PanelRightOpen, Menu } from 'lucide-angular';

// @Component({
//   selector: 'app-header-brand',
//   standalone: true,
//   imports: [CommonModule, LucideAngularModule],
//   changeDetection: ChangeDetectionStrategy.OnPush,
//   template: `
//     <!-- Desktop: Logo only -->
//     <div class="hidden md:flex items-center h-full shrink-0 gap-2">
//       <div
//         class="w-6 h-6 rounded-full overflow-hidden shrink-0 border border-border/40 shadow-sm"
//       >
//         <img
//           src="assets/logo/weavo-go.png"
//           alt="WeavoGo"
//           class="w-full h-full object-cover"
//           onerror="this.src='assets/error/fallback.jpg'"
//         />
//       </div>
//     </div>

//     <!-- Mobile: Logo + Brand + Menu toggle -->
//     <div class="flex md:hidden items-center h-full gap-1.5 pl-2">
//       <!-- Logo -->
//       <div
//         class="w-6 h-6 rounded-full overflow-hidden shrink-0 border border-border/40 shadow-sm"
//       >
//         <img
//           src="assets/logo/weavo-go.png"
//           alt="WeavoGo"
//           class="w-full h-full object-cover"
//           onerror="this.src='assets/error/fallback.jpg'"
//         />
//       </div>

//       <!-- Brand Name -->
//       <span class="text-sm text-foreground font-semibold tracking-tight">WeavoGo</span>

//       <!-- Sidebar Menu Toggle -->
//       <button
//         (click)="onToggle.emit()"
//         class="w-7 h-7 flex items-center justify-center rounded-md bg-transparent
//                      text-muted-foreground hover:text-foreground hover:bg-muted/50
//                      transition-all duration-200 cursor-pointer"
//         [attr.title]="collapsed ? 'Open Menu' : 'Close Menu'"
//       >
//         <lucide-icon [img]="MenuIcon" class="w-4.5 h-4.5" [strokeWidth]="2"></lucide-icon>
//       </button>

//       <!-- Separator -->
//       <div class="h-full w-px bg-border shrink-0"></div>
//     </div>
//   `,
//   styles: [
//     `
//       :host {
//         display: contents;
//       }
//     `,
//   ],
// })
// export class HeaderBrandComponent {
//   @Input() collapsed = false;
//   @Input() pinned = false;
//   @Input() isMobile = false;
//   @Output() onToggle = new EventEmitter<void>();

//   readonly PanelLeftOpenIcon = PanelLeftOpen;
//   readonly PanelRightOpenIcon = PanelRightOpen;
//   readonly MenuIcon = Menu;
// }
