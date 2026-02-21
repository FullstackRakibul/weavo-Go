import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SidebarComponent } from '../../shared/components/sidebar/sidebar';
import { HeaderComponent } from '../../shared/components/header/header';
import { FooterComponent } from '../../shared/components/footer/footer';
import { ModuleId, Tab } from '../../shared/components/sidebar/sidebar.types';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [RouterOutlet, SidebarComponent, HeaderComponent, FooterComponent],
  templateUrl: './main-layout.html',
  styleUrl: './main-layout.css',
})
export class MainLayoutComponent {
  readonly sidebarCollapsed = signal(false);
  readonly sidebarPinned = signal(false);
  readonly activeModule = signal<ModuleId | null>(null);

  onModuleChange(moduleId: ModuleId) {
    this.activeModule.set(moduleId);
  }

  onAddTab(tab: Tab) {
    // Placeholder — tab management will be handled by AppComponent later
    console.log('Tab requested:', tab.title);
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
}
