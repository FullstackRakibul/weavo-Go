import {
    Component, Input, Output, EventEmitter, HostListener,
    ChangeDetectionStrategy, OnInit
} from '@angular/core';
import {
    LucideAngularModule, X, ShieldCheck, Factory, Lock,
    AlertCircle, CheckCircle2, Globe, Briefcase, Key, Printer, Filter
} from 'lucide-angular';
import { UserProfile } from './types';

const getRoleUnitMapping = (roles: string[] = [], units: string[] = []) => {
    const mappings: any[] = [];
    if (roles.includes('Super Administrator')) {
        mappings.push({ role: 'Super Administrator', unit: 'Global / All Units', scope: 'System-Wide', type: 'global' });
    }
    if (roles.includes('HR Manager')) {
        mappings.push({ role: 'HR Manager', unit: 'Head Office', scope: 'Strategic Business Unit', type: 'unit' });
    }
    if (roles.includes('Payroll Approver')) {
        mappings.push({ role: 'Payroll Approver', unit: 'Head Office', scope: 'Finance Dept', type: 'unit' });
    }
    units.filter(u => u !== 'Head Office').forEach(u => {
        mappings.push({ role: 'Standard User', unit: u, scope: 'General Access', type: 'unit' });
    });
    return mappings;
};

@Component({
    selector: 'app-my-authorizations-modal',
    standalone: true,
    imports: [LucideAngularModule],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
    @if (isOpen) {
      <div class="fixed inset-0 z-[100] flex items-center justify-center p-6">
        <div class="absolute inset-0 bg-black/40 backdrop-blur-sm" (click)="onClose.emit()"></div>
        <div class="relative w-full max-w-4xl max-h-[85vh] bg-white border border-gray-200 rounded-xl shadow-2xl flex flex-col overflow-hidden">

          <!-- Header -->
          <div class="px-8 py-6 border-b border-gray-200 bg-white shrink-0 flex items-start justify-between gap-4">
            <div class="flex items-center gap-4">
              <div class="relative shrink-0">
                <div class="w-16 h-16 rounded-full border border-gray-200 shadow-sm bg-gray-100 flex items-center justify-center">
                  <span class="text-xl font-bold text-gray-500">{{ user.name.charAt(0) }}</span>
                </div>
                <div class="absolute -bottom-1 -right-1 bg-emerald-500 text-white rounded-full p-0.5 border-2 border-white">
                  <lucide-icon [img]="CheckCircle2Icon" class="w-3.5 h-3.5"></lucide-icon>
                </div>
              </div>
              <div class="min-w-0">
                <h2 class="text-xl font-bold text-gray-800 truncate">{{ user.name }}</h2>
                <div class="flex items-center text-sm text-gray-400 gap-3 mt-0.5">
                  <span class="truncate">{{ user.jobTitle }}</span>
                  <span class="w-1 h-1 rounded-full bg-gray-300"></span>
                  <span class="font-mono text-xs opacity-80">ID: {{ user.employeeId }}</span>
                </div>
              </div>
            </div>
            <button (click)="onClose.emit()" class="p-2 -mr-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-full transition-colors cursor-pointer">
              <lucide-icon [img]="XIcon" class="w-6 h-6"></lucide-icon>
            </button>
          </div>

          <!-- Tabs -->
          <div class="px-8 border-b border-gray-200 bg-gray-50/30 flex items-center gap-6 shrink-0">
            <button
              (click)="activeTab = 'matrix'"
              [class]="'py-3 text-sm font-medium border-b-2 transition-all cursor-pointer ' +
                (activeTab === 'matrix' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-400 hover:text-gray-700')"
            >Access Matrix</button>
            <button
              (click)="activeTab = 'permissions'"
              [class]="'py-3 text-sm font-medium border-b-2 transition-all cursor-pointer ' +
                (activeTab === 'permissions' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-400 hover:text-gray-700')"
            >Direct Permissions</button>
          </div>

          <!-- Content -->
          <div class="flex-1 overflow-y-auto bg-gray-50/30 p-8">
            @if (activeTab === 'matrix') {
              <div class="space-y-6">
                <div>
                  <h3 class="text-sm font-bold text-gray-800">Unit-Wise Role Assignments</h3>
                  <p class="text-xs text-gray-400 mt-0.5">Your authorized roles across different business units.</p>
                </div>
                <div class="border border-gray-200 rounded-lg overflow-hidden bg-white shadow-sm">
                  <table class="w-full text-sm text-left">
                    <thead class="bg-gray-50 text-xs uppercase font-semibold text-gray-400">
                      <tr>
                        <th class="px-4 py-3 w-1/3">Assigned Role</th>
                        <th class="px-4 py-3 w-1/3">Business Unit</th>
                        <th class="px-4 py-3 w-1/3">Scope</th>
                        <th class="px-4 py-3 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-gray-100">
                      @for (item of accessMatrix; track item.role) {
                        <tr class="hover:bg-gray-50/60 transition-colors group">
                          <td class="px-4 py-3.5">
                            <div class="flex items-center gap-2.5">
                              <div [class]="'p-1.5 rounded-md ' + (item.type === 'global' ? 'bg-purple-100 text-purple-600' : 'bg-blue-100 text-blue-600')">
                                <lucide-icon [img]="item.type === 'global' ? GlobeIcon : BriefcaseIcon" class="w-4 h-4"></lucide-icon>
                              </div>
                              <span class="font-medium text-gray-800">{{ item.role }}</span>
                            </div>
                          </td>
                          <td class="px-4 py-3.5">
                            <div class="flex items-center gap-2 text-gray-500 group-hover:text-gray-700">
                              <lucide-icon [img]="FactoryIcon" class="w-4 h-4 opacity-50"></lucide-icon>
                              <span>{{ item.unit }}</span>
                            </div>
                          </td>
                          <td class="px-4 py-3.5 text-gray-500">{{ item.scope }}</td>
                          <td class="px-4 py-3.5 text-right">
                            <span class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-50 text-emerald-600 border border-emerald-100">
                              <span class="w-1 h-1 rounded-full bg-emerald-500"></span>
                              Active
                            </span>
                          </td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              </div>
            } @else {
              <div class="space-y-6">
                <div>
                  <h3 class="text-sm font-bold text-gray-800">Direct System Permissions</h3>
                  <p class="text-xs text-gray-400 mt-0.5">Special overrides and sensitive access rights.</p>
                </div>
                <div class="grid grid-cols-2 gap-3">
                  @if (user.directPermissions && user.directPermissions.length > 0) {
                    @for (perm of user.directPermissions; track perm) {
                      <div class="flex items-start gap-3 p-3 bg-white border border-gray-200 rounded-lg shadow-sm">
                        <div class="mt-0.5 p-1.5 rounded-md bg-amber-50 text-amber-600 shrink-0">
                          <lucide-icon [img]="KeyIcon" class="w-4 h-4"></lucide-icon>
                        </div>
                        <div>
                          <p class="text-sm font-medium text-gray-800 leading-tight">{{ perm }}</p>
                          <div class="flex items-center gap-1.5 mt-1.5">
                            <lucide-icon [img]="LockIcon" class="w-3 h-3 text-gray-400"></lucide-icon>
                            <span class="text-[10px] text-gray-400">Security Clearance Level 2</span>
                          </div>
                        </div>
                      </div>
                    }
                  } @else {
                    <div class="col-span-full py-8 text-center text-gray-400 bg-white border border-dashed border-gray-200 rounded-lg">
                      No direct permissions assigned.
                    </div>
                  }
                </div>
              </div>
            }
          </div>

          <!-- Footer -->
          <div class="p-4 border-t border-gray-200 bg-white shrink-0 flex items-center justify-between gap-4 text-xs text-gray-400">
            <div class="flex items-center gap-1.5">
              <lucide-icon [img]="AlertCircleIcon" class="w-3.5 h-3.5 text-amber-500"></lucide-icon>
              <span>Access rights reviewed: <span class="font-medium text-gray-700">{{ currentDate }}</span></span>
            </div>
            <div class="flex items-center gap-2">
              <button class="flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-md transition-colors font-medium cursor-pointer">
                <lucide-icon [img]="PrinterIcon" class="w-3.5 h-3.5"></lucide-icon>
                Print
              </button>
              <button (click)="onClose.emit()" class="px-4 py-1.5 bg-indigo-600 text-white hover:bg-indigo-700 rounded-md transition-colors font-medium shadow-sm cursor-pointer">
                Done
              </button>
            </div>
          </div>
        </div>
      </div>
    }
  `,
    styles: [`:host { display: contents; }`]
})
export class MyAuthorizationsModalComponent implements OnInit {
    @Input() isOpen = false;
    @Input() user: UserProfile = { name: '', role: '', email: '', image: '', employeeId: '' };
    @Output() onClose = new EventEmitter<void>();

    activeTab: 'matrix' | 'permissions' = 'matrix';
    accessMatrix: any[] = [];

    readonly XIcon = X;
    readonly FactoryIcon = Factory;
    readonly LockIcon = Lock;
    readonly AlertCircleIcon = AlertCircle;
    readonly CheckCircle2Icon = CheckCircle2;
    readonly KeyIcon = Key;
    readonly PrinterIcon = Printer;
    readonly GlobeIcon = Globe;
    readonly BriefcaseIcon = Briefcase;
    readonly FilterIcon = Filter;

    get currentDate(): string {
        return new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    }

    ngOnInit() {
        this.accessMatrix = getRoleUnitMapping(this.user.roles, this.user.units);
    }

    @HostListener('window:keydown', ['$event'])
    handleKeyDown(event: KeyboardEvent) {
        if (event.key === 'Escape' && this.isOpen) this.onClose.emit();
    }
}
