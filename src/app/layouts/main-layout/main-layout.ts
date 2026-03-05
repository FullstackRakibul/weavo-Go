import { Component, signal, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SidebarComponent } from '../../shared/components/sidebar/sidebar';
import { HeaderComponent } from '../../shared/components/header/header';
import { FooterComponent } from '../../shared/components/footer/footer';
import { ModuleService } from '../../core/services/module.service';
import { TabService } from '../../core/services/tab.service';
import { ModuleId, Tab } from '../../core/models/module.model';
import { ResponsiveService } from '../../core/services/responsive.service';
import { TabContentComponent } from "../../shared/components/tab-bar/tab-content.component";

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [RouterOutlet, SidebarComponent, HeaderComponent, FooterComponent, TabContentComponent],
  templateUrl: './main-layout.html',
  styleUrl: './main-layout.css',
})
export class MainLayoutComponent {
  readonly moduleService = inject(ModuleService);
  readonly tabService = inject(TabService);
  readonly responsive = inject(ResponsiveService);
  readonly sidebarCollapsed = signal(false);
  readonly sidebarPinned = signal(false);

  onModuleChange(moduleId: ModuleId) {
    this.moduleService.setActiveModule(moduleId);
  }

  onAddTab(tab: Tab) {
    this.tabService.openTab(tab);
  }

  onPinChange(pinned: boolean) {
    this.sidebarPinned.set(pinned);
    if (pinned) {
      this.sidebarCollapsed.set(false);
    }
  }

  onSidebarClose() {
    this.sidebarCollapsed.set(true);
  }

  toggleSidebar() {
    this.sidebarCollapsed.update(v => !v);
  }

  // Mobile detection from service
  isMobile = this.responsive.isMobile;
}