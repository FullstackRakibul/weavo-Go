import { Component } from '@angular/core';
import {
  LucideAngularModule,
  FileTextIcon,
  ActivityIcon,
  GlobeIcon,
  ShieldCheckIcon,
  LayoutGridIcon
} from 'lucide-angular';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [LucideAngularModule],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class HomeComponent {
  readonly FileTextIcon = FileTextIcon;
  readonly ActivityIcon = ActivityIcon;
  readonly GlobeIcon = GlobeIcon;
  readonly ShieldCheckIcon = ShieldCheckIcon;
  readonly LayoutGridIcon = LayoutGridIcon;
}
