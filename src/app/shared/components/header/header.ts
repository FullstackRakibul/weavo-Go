import { Component } from '@angular/core';
import {
  LucideAngularModule,
  SearchIcon,
  BellIcon,
  CircleHelpIcon,
  StarIcon,
  MaximizeIcon,
  UserIcon,
} from 'lucide-angular';
import { ButtonModule } from 'primeng/button';
import { BadgeModule } from 'primeng/badge';
import { AvatarModule } from 'primeng/avatar';
import { TooltipModule } from 'primeng/tooltip';
import { InputTextModule } from 'primeng/inputtext';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [
    LucideAngularModule,
    ButtonModule,
    BadgeModule,
    AvatarModule,
    TooltipModule,
    InputTextModule,
  ],
  templateUrl: './header.html',
  styleUrl: './header.css',
})
export class HeaderComponent {
  readonly SearchIcon = SearchIcon;
  readonly BellIcon = BellIcon;
  readonly CircleHelpIcon = CircleHelpIcon;
  readonly StarIcon = StarIcon;
  readonly MaximizeIcon = MaximizeIcon;
  readonly UserIcon = UserIcon;

  notificationCount = 3;
  isFullscreen = false;

  toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
      this.isFullscreen = true;
    } else {
      document.exitFullscreen();
      this.isFullscreen = false;
    }
  }
}
