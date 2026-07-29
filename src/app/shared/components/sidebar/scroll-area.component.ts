import { Component, Input, ViewEncapsulation } from '@angular/core';

@Component({
  selector: 'app-scroll-area',
  standalone: true,
  template: `
    <div [class]="'weavo-scroll-area h-full [scrollbar-gutter:stable] ' + overflowClass + ' ' + className">
      <ng-content></ng-content>
    </div>
  `,
  styles: [`
    app-scroll-area {
      display: block;
      overflow: hidden;
      min-height: 0;
    }

    /* Slim, token-based scrollbar — thumb fades in on hover */
    .weavo-scroll-area {
      scrollbar-width: thin;
      scrollbar-color: hsl(var(--border)) transparent;
    }

    .weavo-scroll-area::-webkit-scrollbar {
      width: 5px;
      height: 5px;
    }

    .weavo-scroll-area::-webkit-scrollbar-track {
      background: transparent;
    }

    .weavo-scroll-area::-webkit-scrollbar-thumb {
      background: hsl(var(--border));
      border-radius: 9999px;
    }

    .weavo-scroll-area:hover::-webkit-scrollbar-thumb {
      background: hsl(var(--muted-foreground) / 0.35);
    }
  `],
  encapsulation: ViewEncapsulation.None
})
export class ScrollAreaComponent {
  @Input() className = '';
  @Input() orientation: 'vertical' | 'horizontal' | 'both' = 'vertical';

  get overflowClass(): string {
    const map: Record<string, string> = {
      vertical: 'overflow-y-auto overflow-x-hidden',
      horizontal: 'overflow-x-auto overflow-y-hidden',
      both: 'overflow-auto'
    };
    return map[this.orientation];
  }
}
