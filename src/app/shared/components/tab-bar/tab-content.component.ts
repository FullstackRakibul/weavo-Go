// tab-content.component.ts
import { Component, ChangeDetectionStrategy, inject, computed, effect, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router, NavigationEnd, ActivatedRoute } from '@angular/router';
import { filter, Subscription } from 'rxjs';
import { LucideAngularModule, Construction, Home, ChevronRight } from 'lucide-angular';
import { Tab } from '../../../core/models/module.model';
import { ModuleService } from '../../../core/services/module.service';
import { TabService } from '../../../core/services/tab.service';

@Component({
  selector: 'app-tab-content',
  standalone: true,
  imports: [CommonModule, RouterModule, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (activeTab()) {
      <div class="flex-1 min-h-0 overflow-y-auto bg-background">
        <!-- Page Header Section -->
        <div class="px-2 py-1 border-b border-border bg-background/95 shrink-0">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-4">
              <h1 class="text-lg font-semibold tracking-tight text-foreground">
                {{ activeTab()?.title }}
              </h1>

              @if (activeTab()?.description) {
                <span class="text-sm text-muted-foreground/60 font-medium">—</span>
                <p class="text-xs text-muted-foreground max-w-md">{{ activeTab()?.description }}</p>
              }

              @if (!isRoutedTab()) {
                <div class="inline-flex items-center gap-2 rounded-full bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 px-3 py-1">
                  <span class="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                  <span class="text-[10px] font-medium text-amber-700 dark:text-amber-400 uppercase tracking-wider">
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

        <!-- Breadcrumbs Section -->
        <div class="px-2 py-1 bg-background/50 shrink-0">
          <div class="flex items-center gap-1.5 text-xs flex-wrap">
            <!-- WeavoGo Root -->
            <div class="flex items-center gap-1.5 text-muted-foreground">
              <img src="assets/logo/weavo-go.png" alt="WeavoGo" class="w-4 h-4 object-contain" />
            </div>

            <lucide-icon [img]="ChevronRightIcon" class="w-3 h-3 text-muted-foreground/40"></lucide-icon>

            <!-- Module -->
            @if (moduleName()) {
              <div class="flex items-center gap-1.5 text-muted-foreground">
                @if (moduleIcon()) {
                  <lucide-icon [img]="moduleIcon()" class="w-3.5 h-3.5"></lucide-icon>
                }
                <span class="tracking-wider">{{ moduleName() }}</span>
              </div>
              <lucide-icon [img]="ChevronRightIcon" class="w-3 h-3 text-muted-foreground/40"></lucide-icon>
            }

            <!-- Breadcrumbs -->
            @if (activeTab()?.breadcrumbs && activeTab()?.breadcrumbs?.length) {
              @for (crumb of activeTab()?.breadcrumbs; track crumb; let last = $last) {
                <span class="text-muted-foreground tracking-wider">{{ crumb }}</span>
                @if (!last) {
                  <lucide-icon [img]="ChevronRightIcon" class="w-3 h-3 text-muted-foreground/40"></lucide-icon>
                }
              }
            }

            <!-- Current Page -->
            <span class="text-foreground font-semibold">{{ activeTab()?.title }}</span>
          </div>
        </div>

        <!-- Page Content - Single Router Outlet -->
        <div class="flex-1 overflow-auto bg-background">
          <!-- Single router outlet for all routed content -->
          <router-outlet />
        </div>
      </div>
    }
  `,
  styles: [`
    :host {
      display: flex;
      flex: 1;
      min-height: 0;
    }
  `],
})
export class TabContentComponent implements OnInit, OnDestroy {
  private readonly moduleService = inject(ModuleService);
  readonly tabService = inject(TabService);
  readonly router = inject(Router);
  private routeSubscription?: Subscription;

  readonly activeTab = this.tabService.activeTab;

  readonly HomeIcon = Home;
  readonly ConstructionIcon = Construction;
  readonly ChevronRightIcon = ChevronRight;

  // Determine if this tab should show routed content
  readonly isRoutedTab = computed(() => {
    const tab = this.activeTab();
    if (!tab) return false;
    if (tab.id === 'tab-home') return true;
    const implementedModules = ['hcm', 'administration', 'merchandising', 'production', 'inventory'];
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

  ngOnInit() {
    // Sync URL changes to tab activation
    this.routeSubscription = this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe((event: NavigationEnd) => {
      this.syncActiveTabFromUrl(event.urlAfterRedirects);
    });
  }

  ngOnDestroy() {
    this.routeSubscription?.unsubscribe();
  }

  private syncActiveTabFromUrl(url: string): void {
    // Find which tab matches the current URL
    const matchingTab = this.tabService.tabs().find(tab => {
      if (!tab.path) return false;
      return url.includes(tab.path);
    });

    if (matchingTab && matchingTab.id !== this.tabService.activeTabId()) {
      this.tabService.setActiveTab(matchingTab.id);
    }
  }

  getButtonsForTab(tab: Tab): Array<{ label: string; action: () => void }> {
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
}