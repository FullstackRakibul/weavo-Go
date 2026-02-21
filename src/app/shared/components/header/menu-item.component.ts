import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { LucideAngularModule, ChevronRight } from 'lucide-angular';

@Component({
    selector: 'app-menu-item',
    standalone: true,
    imports: [LucideAngularModule],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
    <button class="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-[13px]
                    text-gray-600 hover:text-gray-900 hover:bg-gray-100
                    transition-colors text-left group min-h-[36px] cursor-pointer">
      <div class="flex items-center gap-2.5 min-w-0">
        <lucide-icon [img]="icon" class="w-4 h-4 text-gray-400 group-hover:text-gray-700 transition-colors shrink-0"></lucide-icon>
        <span class="truncate leading-snug">{{ label }}</span>
      </div>
      <div class="flex items-center gap-1.5 shrink-0">
        @if (badge) {
          <span class="text-[10px] font-medium text-gray-700 bg-gray-100 border border-gray-200 px-1.5 py-0.5 rounded-full leading-snug">
            {{ badge }}
          </span>
        }
        @if (hasArrow) {
          <lucide-icon [img]="ChevronRightIcon" class="w-3.5 h-3.5 text-gray-300 group-hover:text-gray-500 transition-colors"></lucide-icon>
        }
      </div>
    </button>
  `,
    styles: [`:host { display: block; }`]
})
export class MenuItemComponent {
    @Input() icon!: any;
    @Input() label!: string;
    @Input() hasArrow = false;
    @Input() badge?: string;

    readonly ChevronRightIcon = ChevronRight;
}
