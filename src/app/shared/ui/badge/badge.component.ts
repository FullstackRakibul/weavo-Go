import { Component, Input, ChangeDetectionStrategy } from '@angular/core';

export type BadgeVariant = 'default' | 'secondary' | 'outline' | 'destructive';

@Component({
  selector: 'ui-badge',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span [class]="computedClass">
      <ng-content></ng-content>
    </span>
  `,
  styles: [`:host { display: inline-flex; }`]
})
export class BadgeComponent {
  @Input() variant: BadgeVariant = 'default';
  @Input() class = '';

  get computedClass(): string {
    const base = 'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2';

    const variants: Record<BadgeVariant, string> = {
      default: 'border-transparent bg-primary text-primary-foreground',
      secondary: 'border-transparent bg-secondary text-secondary-foreground',
      outline: 'text-foreground border-border',
      destructive: 'border-transparent bg-destructive text-destructive-foreground',
    };

    return `${base} ${variants[this.variant]} ${this.class}`.trim();
  }
}
