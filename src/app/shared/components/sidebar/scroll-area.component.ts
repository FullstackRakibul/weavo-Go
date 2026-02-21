import { Component, Input, ViewEncapsulation } from '@angular/core';

@Component({
    selector: 'app-scroll-area',
    standalone: true,
    template: `
    <div [class]="'custom-scrollbar [scrollbar-gutter:stable] ' + overflowClass + ' ' + className">
      <ng-content></ng-content>
    </div>
  `,
    styles: [`
    :host {
      display: block;
      overflow: hidden;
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
