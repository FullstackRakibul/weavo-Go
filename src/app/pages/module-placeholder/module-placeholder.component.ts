import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { LucideAngularModule, Construction, AlertCircle } from 'lucide-angular';

@Component({
  selector: 'app-module-placeholder',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  template: `
    <div class="flex flex-col items-center justify-center h-full w-full p-12 text-center">
      <div class="flex flex-col items-center gap-6 max-w-md">
        <!-- Icon -->
        <div class="w-20 h-20 rounded-2xl bg-amber-50 dark:bg-amber-950/20 flex items-center justify-center border border-amber-200 dark:border-amber-800">
          <lucide-icon [img]="ConstructionIcon" class="w-10 h-10 text-amber-500"></lucide-icon>
        </div>

        <!-- Title & Description -->
        <div class="space-y-3">
          <h2 class="text-2xl font-bold text-foreground">{{ moduleLabel }} Module</h2>
          <p class="text-base text-muted-foreground">
            This module is currently under development.
          </p>
          <div class="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800">
            <lucide-icon [img]="AlertCircleIcon" class="w-3.5 h-3.5 text-amber-500"></lucide-icon>
            <span class="text-xs font-medium text-amber-700 dark:text-amber-400">Coming Soon</span>
          </div>
        </div>

        <!-- Action Buttons -->
        <div class="flex gap-3 pt-4">
          <button
            (click)="goBack()"
            class="px-4 py-2 text-sm font-medium rounded-lg border border-border bg-background hover:bg-muted transition-colors"
          >
            Go Back
          </button>
          <button
            (click)="goHome()"
            class="px-4 py-2 text-sm font-medium rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            Go to Dashboard
          </button>
        </div>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ModulePlaceholderComponent {
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  readonly ConstructionIcon = Construction;
  readonly AlertCircleIcon = AlertCircle;

  moduleId = this.route.snapshot.data['moduleId'] || 'unknown';
  moduleLabel = this.route.snapshot.data['title'] || this.capitalize(this.moduleId);

  private capitalize(str: string): string {
    return str.split('_').map(word =>
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
  }

  goBack(): void {
    window.history.back();
  }

  goHome(): void {
    this.router.navigate(['/']);
  }
}
