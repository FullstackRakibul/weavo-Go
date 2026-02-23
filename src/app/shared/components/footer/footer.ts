import { Component, Input, Output, EventEmitter, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule, Copyright, Signal } from 'lucide-angular';
import { ThemeService } from '../../../core/services/theme.service';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  template: `
    <footer [class]="'h-8 border-t border-border flex items-center select-none shrink-0 z-50 transition-colors px-3 ' + (themeService.effectiveTheme() === 'dark' ? 'bg-background' : 'bg-muted/10')">
      <!-- Copyright Text and Network Status -->
      <div class="flex items-center gap-3 h-full w-full">
         <div class="flex items-center gap-1.5 text-xs truncate whitespace-nowrap w-full">
          <span class="font-bold text-foreground/80 tracking-wide">WeavoGo</span>
          <span class="text-muted-foreground/40 font-light px-0.5">|</span>
          <span class="text-muted-foreground font-light flex items-center gap-1">
            <lucide-icon [img]="CopyrightIcon" class="w-3 h-3"></lucide-icon> 2026 RAS Tech Co. All rights reserved.
          </span>
          
          <div class="flex-1"></div>

          <span class="text-muted-foreground/40 font-light px-0.5">|</span>
          
          <div class="p-0.5 rounded-full bg-transparent" title="Connected">
              <lucide-icon [img]="SignalIcon" class="w-3 h-3 text-foreground" [strokeWidth]="2.5"></lucide-icon>
          </div>
        </div>
      </div>
    </footer>
  `,
  styles: [`
    :host {
      display: block;
    }
  `]
})
export class FooterComponent {
  readonly themeService = inject(ThemeService);

  @Input() collapsed = false;
  @Output() onToggle = new EventEmitter<void>();

  readonly CopyrightIcon = Copyright;
  readonly SignalIcon = Signal;
}
