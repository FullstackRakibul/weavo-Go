import { Component, Input, ChangeDetectionStrategy, Output, EventEmitter } from '@angular/core';
import { LucideAngularModule, ChevronRight } from 'lucide-angular';
import { CommonModule } from '@angular/common';



@Component({
  selector: 'app-menu-item',
  standalone: true,
  imports: [LucideAngularModule, CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button 
      (click)="onClick.emit()"
      class="w-full flex items-start gap-3 px-2.5 py-2.5 rounded-lg text-left hover:bg-muted/60 transition-colors group cursor-pointer"
    >
      <div class="shrink-0 w-9 h-9 flex items-center justify-center rounded-lg bg-muted/60 border border-border/40 group-hover:border-primary/30 group-hover:bg-primary/5 transition-colors">
        <lucide-icon [img]="icon" class="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors"></lucide-icon>
      </div>
      
      <div class="flex-1 min-w-0 pt-0.5">
        <div class="flex items-center gap-2 mb-0.5">
          <span class="text-[13px] font-medium text-foreground leading-tight">{{ label }}</span>
          @if (badge) {
            <span class="text-[10px] font-medium text-foreground bg-primary/10 border border-primary/20 px-1.5 py-0.5 rounded-full leading-tight">
              {{ badge }}
            </span>
          }
        </div>
        <p class="text-[11px] text-muted-foreground leading-snug">{{ description }}</p>
      </div>
      
      <lucide-icon 
        [img]="ChevronRightIcon" 
        class="w-4 h-4 text-muted-foreground/40 group-hover:text-muted-foreground transition-colors shrink-0 mt-2"
      ></lucide-icon>
    </button>
  `,
  styles: [`
    :host {
      display: block;
    }
  `]
})
export class MenuItemComponent {
  @Input() icon!: any;
  @Input() label!: string;
  @Input() description!: string;
  @Input() badge?: string;
  @Input() hasArrow: boolean = true;
  @Output() onClick = new EventEmitter<void>();
  readonly ChevronRightIcon = ChevronRight;
}
