import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import {
  LucideAngularModule,
  FileTextIcon,
  ActivityIcon,
  GlobeIcon,
  ShieldCheckIcon,
  LayoutGridIcon
} from 'lucide-angular';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, LucideAngularModule],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  title = 'WeavoGo';

  // Lucide icons
  readonly FileTextIcon = FileTextIcon;
  readonly ActivityIcon = ActivityIcon;
  readonly GlobeIcon = GlobeIcon;
  readonly ShieldCheckIcon = ShieldCheckIcon;
  readonly LayoutGridIcon = LayoutGridIcon;
}
