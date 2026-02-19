import { Component, signal, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import {
  LucideAngularModule,
  PanelLeftCloseIcon,
  PanelLeftOpenIcon,
  HomeIcon,
  UsersIcon,
  ShirtIcon,
  FlaskConicalIcon,
  FactoryIcon,
  PackageIcon,
  TruckIcon,
  ShieldCheckIcon,
  CoinsIcon,
  GaugeIcon,
  BriefcaseIcon,
  ScaleIcon,
  SettingsIcon,
  ChevronDownIcon,
} from 'lucide-angular';
import { TooltipModule } from 'primeng/tooltip';
import { RippleModule } from 'primeng/ripple';

interface NavItem {
  label: string;
  icon: any;
  route: string;
  children?: { label: string; route: string }[];
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, LucideAngularModule, TooltipModule, RippleModule],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.css',
})
export class SidebarComponent {
  readonly collapsed = signal(false);
  readonly expandedGroup = signal<string | null>(null);
  readonly sidebarToggled = output<boolean>();

  // Icons
  readonly PanelLeftCloseIcon = PanelLeftCloseIcon;
  readonly PanelLeftOpenIcon = PanelLeftOpenIcon;
  readonly ChevronDownIcon = ChevronDownIcon;

  readonly navItems: NavItem[] = [
    { label: 'Home', icon: HomeIcon, route: '/' },
    { label: 'HCM', icon: UsersIcon, route: '/hcm' },
    { label: 'Merchandising', icon: ShirtIcon, route: '/merchandising' },
    { label: 'Sample Dev', icon: FlaskConicalIcon, route: '/sample-development' },
    { label: 'Production', icon: FactoryIcon, route: '/production' },
    { label: 'Inventory', icon: PackageIcon, route: '/inventory' },
    { label: 'Supply Chain', icon: TruckIcon, route: '/supply-chain' },
    { label: 'Quality', icon: ShieldCheckIcon, route: '/quality' },
    { label: 'Finance', icon: CoinsIcon, route: '/finance' },
    { label: 'IE', icon: GaugeIcon, route: '/ie' },
    { label: 'Commercial', icon: BriefcaseIcon, route: '/commercial' },
    { label: 'Compliance', icon: ScaleIcon, route: '/compliance' },
    {
      label: 'Admin',
      icon: SettingsIcon,
      route: '/admin',
      children: [
        { label: 'Users', route: '/admin/users' },
        { label: 'Access Control', route: '/admin/access-control' },
        { label: 'System Config', route: '/admin/system-config' },
        { label: 'Audit Logs', route: '/admin/audit-logs' },
      ],
    },
  ];

  toggle() {
    this.collapsed.update((v) => !v);
    this.sidebarToggled.emit(this.collapsed());
  }

  toggleGroup(label: string) {
    this.expandedGroup.update((v) => (v === label ? null : label));
  }
}
