import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { LucideAngularModule, AlertTriangle, Home, ArrowLeft } from 'lucide-angular';

@Component({
  selector: 'app-module-not-found',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  template: `
    <div class="flex flex-col items-center justify-center h-full w-full p-12 text-center">
      <div class="flex flex-col items-center gap-6 max-w-md">
        <!-- Icon -->
        <div class="w-20 h-20 rounded-2xl bg-red-50 dark:bg-red-950/20 flex items-center justify-center border border-red-200 dark:border-red-800">
          <lucide-icon [img]="AlertTriangleIcon" class="w-10 h-10 text-red-500"></lucide-icon>
        </div>

        <!-- Title & Description -->
        <div class="space-y-3">
          <h2 class="text-2xl font-bold text-foreground">Module Not Found</h2>
          <p class="text-base text-muted-foreground">
            The module "{{ moduleId }}" doesn't exist or hasn't been configured yet.
          </p>
          <p class="text-sm text-muted-foreground">
            Please check the URL or contact your administrator.
          </p>
        </div>

        <!-- Action Buttons -->
        <div class="flex gap-3 pt-4">
          <button
            (click)="goBack()"
            class="px-4 py-2 text-sm font-medium rounded-lg border border-border bg-background hover:bg-muted transition-colors flex items-center gap-2"
          >
            <lucide-icon [img]="ArrowLeftIcon" class="w-4 h-4"></lucide-icon>
            Go Back
          </button>
          <button
            (click)="goHome()"
            class="px-4 py-2 text-sm font-medium rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors flex items-center gap-2"
          >
            <lucide-icon [img]="HomeIcon" class="w-4 h-4"></lucide-icon>
            Go Home
          </button>
        </div>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ModuleNotFoundComponent {
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  readonly AlertTriangleIcon = AlertTriangle;
  readonly ArrowLeftIcon = ArrowLeft;
  readonly HomeIcon = Home;

  moduleId = this.route.snapshot.paramMap.get('moduleId') || 'unknown';

  goBack(): void {
    window.history.back();
  }

  goHome(): void {
    this.router.navigate(['/']);
  }
}
