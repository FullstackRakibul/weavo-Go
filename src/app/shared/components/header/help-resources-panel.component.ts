import { Component, Input, Output, EventEmitter, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  LucideAngularModule,
  Users,
  FileText,
  AlertCircle,
  Sparkles,
  Blocks,
  ChevronRight,
  X
} from 'lucide-angular';

// Import modal components (you'll need to create these)
// import { EmployeeDirectoryModalComponent } from './employee-directory-modal.component';
// import { CompanyPoliciesModalComponent } from './company-policies-modal.component';
// import { ReportIssueModalComponent } from './report-issue-modal.component';
// import { ComponentManagerModalComponent } from './component-manager-modal.component';
// import { WhatsNewModalComponent } from './whats-new-modal.component';
import { MenuItemComponent } from "./menu-item.component";

export interface MenuItem {
  icon: any;
  label: string;
  description: string;
  badge?: string;
  action: () => void;
}

@Component({
  selector: 'app-help-resources-panel',
  standalone: true,
  imports: [
    CommonModule,
    LucideAngularModule,
    // EmployeeDirectoryModalComponent,
    // CompanyPoliciesModalComponent,
    // ReportIssueModalComponent,
    // ComponentManagerModalComponent,
    // WhatsNewModalComponent,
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
              [description]="item.description"
              [badge]="item.badge"
              (onClick)="item.action()"
            />
          }
        </div>
      </div>
    }

    <!-- Modals -->
    <!-- <app-employee-directory-modal 
      [isOpen]="showEmployeeModal()"
      (onClose)="showEmployeeModal.set(false)"
    />

    <app-company-policies-modal
      [isOpen]="showPoliciesModal()"
      (onClose)="showPoliciesModal.set(false)"
    />

    <app-report-issue-modal
      [isOpen]="showReportModal()"
      (onClose)="showReportModal.set(false)"
    />

    <app-component-manager-modal
      [isOpen]="showComponentManager()"
      (onClose)="showComponentManager.set(false)"
    />

    <app-whats-new-modal
      [isOpen]="showWhatsNew()"
      (onClose)="showWhatsNew.set(false)"
    /> -->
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

  // Modal state signals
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
      description: 'Search and view employee contacts',
      action: () => {
        this.showEmployeeModal.set(true);
        this.onClose.emit();
      }
    },
    {
      icon: FileText,
      label: 'Company Policies',
      description: 'Access organizational policies',
      action: () => {
        this.showPoliciesModal.set(true);
        this.onClose.emit();
      }
    },
    {
      icon: AlertCircle,
      label: 'Report Issue',
      description: 'Submit technical or workplace issues',
      action: () => {
        this.showReportModal.set(true);
        this.onClose.emit();
      }
    },
    {
      icon: Blocks,
      label: 'Component Manager',
      description: 'Manage UI components and modules',
      action: () => {
        this.showComponentManager.set(true);
        this.onClose.emit();
      }
    },
    {
      icon: Sparkles,
      label: "What's New",
      description: 'View latest features and updates',
      badge: '3',
      action: () => {
        this.showWhatsNew.set(true);
        this.onClose.emit();
      }
    }
  ];
}