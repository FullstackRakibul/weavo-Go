import { Component, Input, ChangeDetectionStrategy, inject } from '@angular/core';
import {
  LucideAngularModule,
  FileText,
  Construction,
  ChevronDown,
  LucideIconData,
  ChevronLeft,
  ChevronRight,
} from 'lucide-angular';
import { Tab } from '../../../core/models/module.model';
import { ModuleService } from '../../../core/services/module.service';

@Component({
  selector: 'app-tab-content',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (tab) {
      <div class="flex flex-col h-full w-full p-2 text-center animate-in fade-in duration-300 shadow-sm">
        <!-- Module breadcrumb -->
        @if (tab.moduleId) {
          <div class="flex items-center justify-start gap-1">
            <div class="flex items-center gap-2 justify-between">
              <img src="assets/logo/weavo-go.png" alt="" class="w-4 h-4" />
              <h3 class="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Weavo Go
              </h3>
              <lucide-icon
                [img]="ChevronRightIcon"
                class="w-4 h-4 text-muted-foreground"
              ></lucide-icon>
            </div>

            <div class="flex items-center gap-2">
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
          </div>
        }

        <div class="flex flex-row justify-start items-center gap-4 ">
            <!-- Title -->
            <h2 class="text-lg font-semibold text-foreground ">{{ tab.title }}</h2>

            <!-- Description -->
            @if (tab.description) {
              <p class="text-sm text-muted-foreground max-w-md leading-relaxed">
                {{ tab.description }}
              </p>
            }

            <!-- Status Badge -->
            <div
              class="inline-flex bg-red-300 items-center gap-2 rounded-full bg-muted/50 border border-border px-4 py-2 text-xs text-muted-foreground"
            >
              <lucide-icon [img]="ConstructionIcon" class="w-3.5 h-3.5"></lucide-icon>
              Under Development
            </div>

        </div>
      </div>
    }
  `,
  styles: [
    `
      :host {
        display: flex;
        flex: 1;
      }
    `,
  ],
})
export class TabContentComponent {
  @Input() tab?: Tab;

  private readonly moduleService = inject(ModuleService);

  readonly FileTextIcon = FileText;
  readonly ConstructionIcon = Construction;
  readonly ChevronRightIcon = ChevronRight;

  get moduleName(): string {
    if (!this.tab?.moduleId) return '';
    return this.moduleService.getModuleById(this.tab.moduleId)?.label ?? '';
  }

  get moduleIcon(): any {
    if (!this.tab?.moduleId) return null;
    return this.moduleService.getModuleById(this.tab.moduleId)?.icon ?? null;
  }
}
