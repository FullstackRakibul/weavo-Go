import { Component, Input, ChangeDetectionStrategy, inject } from '@angular/core';
import { LucideAngularModule, FileText, Construction } from 'lucide-angular';
import { Tab } from '../../../core/models/module.model';
import { ModuleService } from '../../../core/services/module.service';

@Component({
  selector: 'app-tab-content',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (tab) {
      <div class="flex flex-col items-center justify-center h-full p-8 text-center animate-in fade-in duration-300">
        <!-- Module breadcrumb -->
        @if (tab.moduleId) {
          <div class="flex items-center gap-2 mb-6">
            @if (moduleIcon) {
              <lucide-icon [img]="moduleIcon" class="w-4 h-4 text-muted-foreground"></lucide-icon>
            }
            <span class="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              {{ moduleName }}
            </span>
            @if (tab.breadcrumbs && tab.breadcrumbs.length) {
              @for (crumb of tab.breadcrumbs; track crumb) {
                <span class="text-muted-foreground/40">›</span>
                <span class="text-xs text-muted-foreground">{{ crumb }}</span>
              }
            }
          </div>
        }

        <!-- Icon -->
        <div class="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mb-5">
          @if (tab.icon) {
            <lucide-icon [img]="tab.icon" class="w-8 h-8 text-muted-foreground/50"></lucide-icon>
          } @else {
            <lucide-icon [img]="ConstructionIcon" class="w-8 h-8 text-muted-foreground/50"></lucide-icon>
          }
        </div>

        <!-- Title -->
        <h2 class="text-lg font-semibold text-foreground mb-2">{{ tab.title }}</h2>

        <!-- Description -->
        @if (tab.description) {
          <p class="text-sm text-muted-foreground max-w-md leading-relaxed">{{ tab.description }}</p>
        }

        <!-- Status Badge -->
        <div class="mt-6 inline-flex items-center gap-2 rounded-full bg-muted/50 border border-border px-4 py-2 text-xs text-muted-foreground">
          <lucide-icon [img]="ConstructionIcon" class="w-3.5 h-3.5"></lucide-icon>
          Under Development
        </div>
      </div>
    }
  `,
  styles: [`:host { display: flex; flex: 1; }`]
})
export class TabContentComponent {
  @Input() tab?: Tab;

  private readonly moduleService = inject(ModuleService);

  readonly FileTextIcon = FileText;
  readonly ConstructionIcon = Construction;

  get moduleName(): string {
    if (!this.tab?.moduleId) return '';
    return this.moduleService.getModuleById(this.tab.moduleId)?.label ?? '';
  }

  get moduleIcon(): any {
    if (!this.tab?.moduleId) return null;
    return this.moduleService.getModuleById(this.tab.moduleId)?.icon ?? null;
  }
}
