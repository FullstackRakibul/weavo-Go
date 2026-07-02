import { Component, ChangeDetectionStrategy, input, output } from '@angular/core';
import { LucideAngularModule, ChevronRight } from 'lucide-angular';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-menu-item',
  standalone: true,
  imports: [LucideAngularModule, CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      (click)="clicked.emit()"
      class="w-full flex items-center justify-between px-2.5 py-2 rounded-md text-[13px] text-foreground/80 hover:text-foreground hover:bg-muted/50 transition-colors text-left group min-h-[44px] sm:min-h-[36px] cursor-pointer"
    >
      <div class="flex items-center gap-2.5 min-w-0">
        <lucide-icon
          [img]="icon()"
          class="w-4 h-4 text-muted-foreground group-hover:text-foreground transition-colors shrink-0"
        ></lucide-icon>
        <span class="truncate leading-[1.4]">{{ label() }}</span>
      </div>
      <div class="flex items-center gap-1.5 shrink-0">
        @if (badge()) {
          <span
            class="text-[10px] text-foreground bg-muted border border-border/50 px-1.5 py-0.5 rounded-full leading-[1.4]"
            style="font-weight: 500"
          >
            {{ badge() }}
          </span>
        }
        @if (hasArrow()) {
          <lucide-icon
            [img]="ChevronRightIcon"
            class="w-3.5 h-3.5 text-muted-foreground/50 group-hover:text-muted-foreground transition-colors"
          ></lucide-icon>
        }
      </div>
    </button>
  `,
  styles: [`
    :host {
      display: block;
    }
  `]
})
export class MenuItemComponent {
  icon = input.required<any>();
  label = input.required<string>();
  description = input<string>(); // Keep for backward compatibility
  badge = input<string>();
  hasArrow = input<boolean>(false);
  clicked = output<void>();

  readonly ChevronRightIcon = ChevronRight;
}
