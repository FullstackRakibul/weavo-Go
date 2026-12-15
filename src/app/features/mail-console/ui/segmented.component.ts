import { ChangeDetectionStrategy, Component, ElementRef, inject, input, model } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import type { LucideIconType } from '../../../core/models/module.model';

export interface SegmentOption {
  id: string;
  label: string;
  icon?: LucideIconType;
  disabled?: boolean;
}

/** Segmented switch: radio group with arrow-key movement. */
@Component({
  selector: 'mc-segmented',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-flex max-w-full' },
  template: `
    <div
      role="radiogroup"
      [attr.aria-label]="label()"
      class="inline-flex max-w-full items-center gap-0.5 overflow-x-auto rounded-lg bg-muted p-0.5"
      (keydown)="onKey($event)"
    >
      @for (o of options(); track o.id) {
        <button
          type="button"
          role="radio"
          [attr.aria-checked]="value() === o.id"
          [tabindex]="value() === o.id ? 0 : -1"
          [disabled]="o.disabled ?? false"
          (click)="value.set(o.id)"
          [class]="
            'inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/70 ' +
            (value() === o.id
              ? 'bg-background text-foreground shadow-[0_0_0_1px_hsl(var(--border)),0_1px_2px_rgba(0,0,0,0.06)]'
              : 'text-muted-foreground hover:text-foreground')
          "
        >
          @if (o.icon) {
            <lucide-icon [img]="o.icon" class="h-3.5 w-3.5" aria-hidden="true" />
          }
          {{ o.label }}
        </button>
      }
    </div>
  `,
})
export class SegmentedComponent {
  private readonly host = inject(ElementRef<HTMLElement>);
  readonly options = input.required<readonly SegmentOption[]>();
  readonly label = input.required<string>();
  readonly value = model.required<string>();

  protected onKey(e: KeyboardEvent): void {
    if (!['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].includes(e.key)) return;
    e.preventDefault();
    const opts = this.options().filter((o) => !o.disabled);
    const i = opts.findIndex((o) => o.id === this.value());
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1;
    const next = opts[(i + step + opts.length) % opts.length];
    if (!next) return;
    this.value.set(next.id);
    queueMicrotask(() =>
      (this.host.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('[aria-checked="true"]')?.focus(),
    );
  }
}
