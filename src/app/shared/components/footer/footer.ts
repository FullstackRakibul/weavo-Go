import { Component, Input, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule, Copyright } from 'lucide-angular';
import { ThemeService } from '../../../core/services/theme.service';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  styleUrl: './footer.css',
  template: `
    <!-- Desktop Footer - Copyright only (shown when sidebar is not collapsed) -->
    @if (!isMobile && !sidebarCollapsed) {
      <div class="fixed bottom-0 left-0 z-[55] flex h-[24px]">
        <div class="w-64 flex-shrink-0 h-full flex items-center justify-center border-t border-border/50 bg-gray-100 dark:bg-muted px-2 gap-1.5">
          <lucide-icon [img]="CopyrightIcon" class="w-3 h-3 text-primary/60 shrink-0"></lucide-icon>
          <span class="text-[10px] text-foreground/50 tracking-widest uppercase truncate select-none" style="font-weight: 600; letter-spacing: 0.12em;">
            2024 RAS Tech Co.
          </span>
        </div>
      </div>
    }
  `,
  styles: [`
    :host {
      display: block;
    }
  `]
})
export class FooterComponent {
  readonly themeService = inject(ThemeService);

  @Input() isMobile = false;
  @Input() sidebarCollapsed = false;

  readonly CopyrightIcon = Copyright;
}