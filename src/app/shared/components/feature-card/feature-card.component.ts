import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';

/**
 * FeatureCardComponent
 * Represents a high-level feature of the platform with an icon and description.
 */
@Component({
  selector: 'app-feature-card',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="group relative rounded-2xl border border-border-subtle bg-white p-6 transition-all duration-300 hover:bg-card hover:shadow-card hover:-translate-y-1 overflow-hidden">
      <!-- Glow Effect -->
      <div class="absolute -right-8 -top-8 w-24 h-24 bg-primary/5 rounded-full blur-3xl group-hover:bg-primary/10 transition-colors"></div>
      
      <!-- Icon Container -->
      <div class="mb-5 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-slate-50 border border-slate-100 text-muted-foreground group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300 group-hover:scale-110 group-hover:rotate-3 shadow-sm">
        <lucide-icon [img]="icon" class="h-6 w-6" [strokeWidth]="1.5"></lucide-icon>
      </div>
      
      <!-- Content -->
      <h3 class="text-base font-bold text-foreground mb-2.5 tracking-tight group-hover:text-primary transition-colors">{{ title }}</h3>
      <p class="text-sm text-muted-foreground/80 leading-relaxed font-medium transition-colors">
        {{ description }}
      </p>

      <!-- Bottom Accent -->
      <div class="absolute bottom-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-primary/20 to-transparent scale-x-0 group-hover:scale-x-100 transition-transform duration-500"></div>
    </div>
  `
})
export class FeatureCardComponent {
  /** Lucide icon to display */
  @Input({ required: true }) icon!: any;
  /** Primary title of the card */
  @Input({ required: true }) title!: string;
  /** Brief description of the feature */
  @Input({ required: true }) description!: string;
}
