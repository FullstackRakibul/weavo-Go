import { Component, Input, ChangeDetectionStrategy, inject, computed, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { LucideAngularModule, Construction, Home, ChevronRight } from 'lucide-angular';
import { Tab } from '../../../core/models/module.model';
import { ModuleService } from '../../../core/services/module.service';
import { TabService } from '../../../core/services/tab.service';
import { RouterOutlet, Router } from '@angular/router';

@Component({
  selector: 'app-tab-content',
  standalone: true,
  imports: [CommonModule, RouterModule, LucideAngularModule, RouterOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (activeTab()) {
      <div class="flex flex-col h-full w-full fixed ">
        <!-- Page Header Section -->
        <div class="px-3 py-2 bg-background shrink-0 ">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-4">
              <!-- Title -->
              <h1 class="text-xl font-semibold tracking-tight text-foreground">
                {{ activeTab()?.title }}
              </h1>

              <!-- Description -->
              @if (activeTab()?.description) {
                <span class="text-sm text-muted-foreground/60 font-medium">—</span>
                <p class="text-sm text-muted-foreground max-w-md">{{ activeTab()?.description }}</p>
              }

              <!-- Status Badge (if under development) -->
              @if (!isRoutedTab()) {
                <div
                  class="inline-flex items-center gap-2 rounded-full bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 px-3 py-1"
                >
                  <span class="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                  <span
                    class="text-[10px] font-medium text-amber-700 dark:text-amber-400 uppercase tracking-wider"
                  >
                    Under Development
                  </span>
                </div>
              }
            </div>

            <!-- Page Actions -->
            @if (activeTab() && getButtonsForTab(activeTab()!).length) {
              <div class="flex items-center gap-2">
                @for (btn of getButtonsForTab(activeTab()!); track btn.label) {
                  <button
                    (click)="btn.action()"
                    class="px-4 py-1.5 text-xs font-medium bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors shadow-sm"
                  >
                    {{ btn.label }}
                  </button>
                }
              </div>
            }
          </div>
        </div>

        <!-- Breadcrumbs Section - Inside tab content -->
        <div class=" px-3 py-1 border-b border-muted bg-background/50 shrink-0">
          <div class="flex items-center gap-1.5 text-xs ">
            <!-- WeavoGo Root -->
            <div
              class="flex items-center  gap-1.5 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
              <img src="assets/logo/weavo-go.png" alt="WeavoGo" class="w-4 h-4 object-contain" />
              <!-- <span class="font-medium">WEAVO GO</span> -->
            </div>

            <lucide-icon
              [img]="ChevronRightIcon"
              class="w-3 h-3 text-muted-foreground/40"
            ></lucide-icon>

            <!-- Module -->
            @if (moduleName()) {
              <div
                class="flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                @if (moduleIcon()) {
                  <lucide-icon [img]="moduleIcon()" class="w-3.5 h-3.5"></lucide-icon>
                }
                <span class="tracking-wider">{{ moduleName() }}</span>
              </div>

              <lucide-icon
                [img]="ChevronRightIcon"
                class="w-3 h-3 text-muted-foreground/40"
              ></lucide-icon>
            }

            <!-- Breadcrumbs -->
            @if (activeTab()?.breadcrumbs && activeTab()?.breadcrumbs?.length) {
              @for (crumb of activeTab()?.breadcrumbs; track crumb; let last = $last) {
                <div class="flex items-center gap-1.5">
                  <span
                    class="text-muted-foreground tracking-wider hover:text-foreground transition-colors cursor-pointer font-medium"
                  >
                    {{ crumb }}
                  </span>
                </div>
                @if (!last) {
                  <lucide-icon
                    [img]="ChevronRightIcon"
                    class="w-3 h-3 text-muted-foreground/40"
                  ></lucide-icon>
                }
              }
            }

            <!-- Current Page (always last, non-clickable) -->
            <span class="text-foreground font-semibold">{{ activeTab()?.title }}</span>
          </div>
        </div>

        <!-- Page Content -->
        <div class="flex-1 overflow-auto bg-background">
          @if (isRoutedTab()) {
            <router-outlet />
          } @else {
            <!-- Under Development Placeholder -->
            <div class="flex flex-col items-center justify-center h-full w-full p-12 text-center">
              <div class="flex flex-col items-center gap-6 max-w-sm">
                <div
                  class="w-20 h-20 rounded-2xl bg-accent/5 flex items-center justify-center border border-border/50"
                >
                  <lucide-icon
                    [img]="ConstructionIcon"
                    class="w-10 h-10 text-muted-foreground/30"
                  ></lucide-icon>
                </div>

                <div class="space-y-2">
                  <h3 class="text-lg font-semibold text-foreground">Coming Soon</h3>
                  <p class="text-sm text-muted-foreground">
                    The
                    <span class="font-medium text-foreground">{{ activeTab()?.title }}</span>
                    feature is currently under development. We'll notify you when it's ready.
                  </p>
                </div>
              </div>
            </div>
          }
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
  private readonly moduleService = inject(ModuleService);
  readonly tabService = inject(TabService);
  readonly router = inject(Router);
  readonly activeTab = this.tabService.activeTab;

  readonly HomeIcon = Home;
  readonly ConstructionIcon = Construction;
  readonly ChevronRightIcon = ChevronRight;

  // Determine if this tab should show routed content
  readonly isRoutedTab = computed(() => {
    const tab = this.activeTab();
    if (!tab) return false;

    // Home tab behaves differently, it's the default route in the shell
    if (tab.id === 'tab-home') return true;

    // Tabs with moduleId that have implemented routes
    const implementedModules = ['hcm', 'merchandising', 'production', 'inventory'];
    return tab.moduleId ? implementedModules.includes(tab.moduleId) : false;
  });

  readonly moduleName = computed(() => {
    const tab = this.activeTab();
    if (!tab?.moduleId) return '';
    return this.moduleService.getModuleById(tab.moduleId)?.label ?? '';
  });

  readonly moduleIcon = computed(() => {
    const tab = this.activeTab();
    if (!tab?.moduleId) return null;
    return this.moduleService.getModuleById(tab.moduleId)?.icon ?? null;
  });

  constructor() {
    effect(() => {
      const tab = this.activeTab();
      // Navigation is now handled by the tab service or link,
      // but we can sync the actual URL here if needed.
    });
  }

  private navigateToTab(tab: Tab): void {
    if (tab.id === 'tab-home') {
      this.router.navigate(['/']);
    } else if (tab.moduleId) {
      this.router.navigate([`/${tab.moduleId}`]);
    }
  }

  getButtonsForTab(tab: Tab): Array<{ label: string; action: () => void }> {
    // Define tab-specific actions
    const buttons: Array<{ label: string; action: () => void }> = [];

    if (tab.moduleId === 'hcm' && tab.title === 'Employee Database') {
      buttons.push({
        label: 'Add Employee',
        action: () => console.log('Add employee clicked'),
      });
    }

    if (tab.moduleId === 'hcm' && tab.title === 'Onboarding') {
      buttons.push({
        label: 'New Onboarding',
        action: () => console.log('New onboarding clicked'),
      });
    }

    return buttons;
  }

  onAddTab(tab: Tab) {
    this.tabService.openTab(tab);
  }
}
