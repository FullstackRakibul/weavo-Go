import { Component } from '@angular/core';
import {
  LucideAngularModule,
  SearchIcon,
  BellIcon,
  CircleHelpIcon,
  UserIcon,
} from 'lucide-angular';
import { ButtonModule } from 'primeng/button';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [LucideAngularModule ,ButtonModule],
  templateUrl: './header.html',
  styleUrl: './header.css',
})
export class HeaderComponent {
  readonly SearchIcon = SearchIcon;
  readonly BellIcon = BellIcon;
  readonly CircleHelpIcon = CircleHelpIcon;
  readonly UserIcon = UserIcon;

  notificationCount = 3;
}
