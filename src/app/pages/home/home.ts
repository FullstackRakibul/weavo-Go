import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  LucideAngularModule,
  FileText, Activity, Layers, LayoutGrid, ShieldCheck, Box, ArrowRight
} from 'lucide-angular';
import { SystemStatusModalComponent } from '../../shared/components/system-status-modal/system-status-modal.component';
import { FeatureCardComponent } from '../../shared/components/feature-card/feature-card.component';
import { ModuleCardComponent } from '../../shared/components/module-card/module-card.component';

export interface Module {
  id: string;
  label: string;
  description: string;
  icon?: any; // Lucide icon type
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    CommonModule,
    LucideAngularModule,
    SystemStatusModalComponent,
    FeatureCardComponent,
    ModuleCardComponent
  ],
  templateUrl: './home.html',
  styleUrls: ['./home.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class HomeComponent {
  @Input() modules: Module[] = [];
  @Input() effectiveTheme: 'light' | 'dark' = 'light';
  @Output() onModuleSelect = new EventEmitter<string>();
  @Output() onOpenDocumentation = new EventEmitter<void>();

  readonly isSystemStatusOpen = signal(false);

  // Icons used in the template
  readonly FileTextIcon = FileText;
  readonly ActivityIcon = Activity;
  readonly LayersIcon = Layers;
  readonly LayoutGridIcon = LayoutGrid;
  readonly ShieldCheckIcon = ShieldCheck;
  readonly BoxIcon = Box;
  readonly ArrowRightIcon = ArrowRight;

  openSystemStatus() {
    this.isSystemStatusOpen.set(true);
  }

  closeSystemStatus() {
    this.isSystemStatusOpen.set(false);
  }
}