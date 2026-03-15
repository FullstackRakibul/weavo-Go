import { Component, Input, Output, EventEmitter, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  LucideAngularModule,
  Users,
  FileText,
  AlertCircle,
  Sparkles,
  Blocks,
  X
} from 'lucide-angular';
import { MenuItemComponent } from "./menu-item.component";

export interface MenuItem {
  icon: any;
  label: string;
  description?: string;
  badge?: string;
  action: () => void;
}

@Component({
  selector: 'app-help-resources-panel',
  standalone: true,
  imports: [
    CommonModule,
    LucideAngularModule,
    MenuItemComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (isOpen) {
      <div class="
        fixed inset-0 z-[100] flex flex-col bg-background/95 backdrop-blur-sm sm:backdrop-blur-none sm:bg-background animate-in fade-in slide-in-from-bottom-10 sm:slide-in-from-bottom-0 sm:zoom-in-95 duration-200
        sm:absolute sm:inset-auto sm:top-full sm:right-0 sm:mt-2 sm:w-80 sm:max-h-[calc(100vh-100px)] sm:rounded-xl sm:border sm:border-border/60 sm:shadow-xl sm:origin-top-right
      ">
        <!-- Header -->
        <div class="flex items-center justify-between px-4 py-3 border-b border-border/40 bg-muted/20">
          <h3 class="text-sm font-semibold text-foreground">Help & Resources</h3>
          <button 
            (click)="onClose.emit()"
            class="w-6 h-6 flex items-center justify-center rounded-lg hover:bg-muted/60 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
          >
            <lucide-icon [img]="XIcon" class="w-4 h-4"></lucide-icon>
          </button>
        </div>

        <!-- Menu Items -->
        <div class="py-2 px-1.5">
          @for (item of menuItems; track item.label) {
            <app-menu-item
              [icon]="item.icon"
              [label]="item.label"
              [badge]="item.badge"
              (clicked)="item.action()"
            />
          }
        </div>
      </div>
    }
  `,
  styles: [`
    :host {
      display: contents;
    }
  `]
})
export class HelpResourcesPanelComponent {
  @Input() isOpen = false;
  @Output() onClose = new EventEmitter<void>();

  // Modal state signals (placeholders for now)
  readonly showEmployeeModal = signal(false);
  readonly showPoliciesModal = signal(false);
  readonly showReportModal = signal(false);
  readonly showComponentManager = signal(false);
  readonly showWhatsNew = signal(false);

  // Icons
  readonly XIcon = X;

  // Menu items configuration
  readonly menuItems: MenuItem[] = [
    {
      icon: Users,
      label: 'Employee Directory',
      action: () => {
        this.showEmployeeModal.set(true);
        this.onClose.emit();
      }
    },
    {
      icon: FileText,
      label: 'Company Policies',
      action: () => {
        this.showPoliciesModal.set(true);
        this.onClose.emit();
      }
    },
    {
      icon: AlertCircle,
      label: 'Report Issue',
      action: () => {
        this.showReportModal.set(true);
        this.onClose.emit();
      }
    },
    {
      icon: Blocks,
      label: 'Component Manager',
      action: () => {
        this.showComponentManager.set(true);
        this.onClose.emit();
      }
    },
    {
      icon: Sparkles,
      label: "What's New",
      badge: '3',
      action: () => {
        this.showWhatsNew.set(true);
        this.onClose.emit();
      }
    }
  ];
}