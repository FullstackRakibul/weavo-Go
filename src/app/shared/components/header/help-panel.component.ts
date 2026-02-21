import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import { LucideAngularModule, CircleHelp, Users, BookOpen, MessageCircle, Monitor, ArrowRight, X } from 'lucide-angular';
import { Tab } from './types';

@Component({
    selector: 'app-help-panel',
    standalone: true,
    imports: [LucideAngularModule],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
    @if (isOpen) {
      <div class="absolute top-full right-0 mt-2 w-80 rounded-xl border border-gray-200
                  bg-white shadow-xl z-50 overflow-hidden origin-top-right">

        <!-- Header -->
        <div class="px-4 py-3 border-b border-gray-100 bg-gray-50/60 flex items-center justify-between shrink-0">
          <div class="flex items-center gap-2">
            <lucide-icon [img]="CircleHelpIcon" class="w-4 h-4 text-sky-500"></lucide-icon>
            <h3 class="text-sm font-semibold text-gray-800 tracking-tight">Help & Support</h3>
          </div>
        </div>

        <!-- Content -->
        <div class="overflow-y-auto max-h-[320px] py-1">
          <button
            (click)="openEmployeeDirectory()"
            class="w-full flex items-center gap-3 px-4 py-2.5 text-xs font-medium text-gray-700
                   hover:bg-gray-50 transition-colors text-left group cursor-pointer"
          >
            <div class="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center
                        shrink-0 group-hover:bg-blue-500 group-hover:text-white transition-colors">
              <lucide-icon [img]="UsersIcon" class="w-4 h-4"></lucide-icon>
            </div>
            <span>Employee Directory</span>
          </button>

          <button
            (click)="openPolicies()"
            class="w-full flex items-center gap-3 px-4 py-2.5 text-xs font-medium text-gray-700
                   hover:bg-gray-50 transition-colors text-left group cursor-pointer"
          >
            <div class="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center
                        shrink-0 group-hover:bg-amber-500 group-hover:text-white transition-colors">
              <lucide-icon [img]="BookOpenIcon" class="w-4 h-4"></lucide-icon>
            </div>
            <span>Company Policies</span>
          </button>

          <button
            (click)="openSupport()"
            class="w-full flex items-center gap-3 px-4 py-2.5 text-xs font-medium text-gray-700
                   hover:bg-gray-50 transition-colors text-left group cursor-pointer"
          >
            <div class="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center
                        shrink-0 group-hover:bg-emerald-500 group-hover:text-white transition-colors">
              <lucide-icon [img]="MessageCircleIcon" class="w-4 h-4"></lucide-icon>
            </div>
            <span>Support Ticket System</span>
          </button>

          <div class="h-px bg-gray-100 my-1 mx-4"></div>

          <a href="#" class="flex items-center gap-3 px-4 py-2.5 text-xs font-medium text-gray-700
                            hover:bg-gray-50 transition-colors group no-underline">
            <div class="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center
                        shrink-0 group-hover:bg-purple-500 group-hover:text-white transition-colors">
              <lucide-icon [img]="MonitorIcon" class="w-4 h-4"></lucide-icon>
            </div>
            <span>Keyboard Shortcuts</span>
          </a>
        </div>

        <!-- Footer -->
        <div class="p-2 border-t border-gray-100 bg-gray-50/40">
          <button
            (click)="openDocumentation()"
            class="w-full flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-medium
                   text-gray-400 hover:text-gray-700 hover:bg-white border border-transparent
                   hover:border-gray-200 transition-all cursor-pointer"
          >
            <span>Documentation Center</span>
            <lucide-icon [img]="ArrowRightIcon" class="w-3 h-3"></lucide-icon>
          </button>
        </div>
      </div>
    }
  `,
    styles: [`:host { display: contents; }`]
})
export class HelpPanelComponent {
    @Input() isOpen = false;
    @Output() onClose = new EventEmitter<void>();
    @Output() onAddTab = new EventEmitter<Tab>();

    readonly CircleHelpIcon = CircleHelp;
    readonly UsersIcon = Users;
    readonly BookOpenIcon = BookOpen;
    readonly MessageCircleIcon = MessageCircle;
    readonly MonitorIcon = Monitor;
    readonly ArrowRightIcon = ArrowRight;
    readonly XIcon = X;

    openEmployeeDirectory() {
        this.onAddTab.emit({ id: 'tab-employee-dir', title: 'Employee Directory', breadcrumbs: ['Help'], moduleId: 'hcm' });
        this.onClose.emit();
    }

    openPolicies() {
        this.onAddTab.emit({ id: 'tab-policies', title: 'Company Policies', breadcrumbs: ['Help'], moduleId: 'hcm' });
        this.onClose.emit();
    }

    openSupport() {
        this.onAddTab.emit({ id: 'tab-support', title: 'Support Tickets', breadcrumbs: ['Help'], moduleId: 'hcm' });
        this.onClose.emit();
    }

    openDocumentation() {
        this.onClose.emit();
    }
}
