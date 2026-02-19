import { Component } from '@angular/core';
import {
  LucideAngularModule,
  FileTextIcon,
  ActivityIcon,
  GlobeIcon,
  ShieldCheckIcon,
  LayoutGridIcon,
  ZapIcon,
  ArrowRightIcon,
} from 'lucide-angular';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { TagModule } from 'primeng/tag';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [LucideAngularModule, ButtonModule, CardModule, TagModule],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class HomeComponent {
  readonly FileTextIcon = FileTextIcon;
  readonly ActivityIcon = ActivityIcon;
  readonly GlobeIcon = GlobeIcon;
  readonly ShieldCheckIcon = ShieldCheckIcon;
  readonly LayoutGridIcon = LayoutGridIcon;
  readonly ZapIcon = ZapIcon;
  readonly ArrowRightIcon = ArrowRightIcon;
}
