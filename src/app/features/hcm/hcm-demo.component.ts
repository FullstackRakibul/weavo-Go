import { Component, ChangeDetectionStrategy, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule, Users, DollarSign, Calendar, TrendingUp, UserPlus, FileText, Settings } from 'lucide-angular';
import { PageHeaderService } from '../../core/services/page-header.service';

@Component({
  selector: 'app-hcm-demo',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  template: `
    <div class="space-y-6">
      <!-- Stats Row -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        @for (stat of stats; track stat.label) {
          <div class="p-4 rounded-xl border border-border bg-card hover:shadow-md transition-all group cursor-pointer">
            <div class="flex items-center justify-between mb-2">
              <div [class]="'p-2 rounded-lg ' + stat.colorClass">
                <lucide-icon [img]="stat.icon" class="w-5 h-5"></lucide-icon>
              </div>
              <span class="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">{{ stat.trend }}</span>
            </div>
            <h3 class="text-2xl font-bold tracking-tight">{{ stat.value }}</h3>
            <p class="text-xs text-muted-foreground">{{ stat.label }}</p>
          </div>
        }
      </div>

      <!-- Main Content Area -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <!-- Employee List Card -->
        <div class="lg:col-span-2 p-6 rounded-2xl border border-border bg-card shadow-sm">
          <div class="flex items-center justify-between mb-6">
            <h2 class="text-lg font-bold">Recent Hires</h2>
            <button class="flex items-center gap-2 text-xs font-medium text-primary hover:underline">
              View All <lucide-icon [img]="ArrowRight" class="w-3 h-3"></lucide-icon>
            </button>
          </div>
          <div class="space-y-4">
            @for (emp of employees; track emp.id) {
              <div class="flex items-center gap-4 p-3 rounded-xl hover:bg-accent/5 transition-colors border border-transparent hover:border-border">
                <img [src]="emp.avatar" class="w-10 h-10 rounded-full border-2 border-background shadow-sm" />
                <div class="flex-1 min-w-0">
                  <h4 class="text-sm font-semibold truncate">{{ emp.name }}</h4>
                  <p class="text-[11px] text-muted-foreground">{{ emp.role }}</p>
                </div>
                <div class="text-right shrink-0">
                  <span class="text-[10px] px-2 py-0.5 rounded-full bg-primary/10 text-primary font-bold uppercase tracking-tighter">{{ emp.status }}</span>
                  <p class="text-[10px] text-muted-foreground mt-1">{{ emp.joined }}</p>
                </div>
              </div>
            }
          </div>
        </div>

        <!-- Quick Actions & Insights -->
        <div class="space-y-6">
          <div class="p-6 rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/20 relative overflow-hidden group">
            <div class="absolute top-0 right-0 -mr-4 -mt-4 opacity-10 group-hover:scale-110 transition-transform">
              <lucide-icon [img]="UserPlusIcon" class="w-32 h-32"></lucide-icon>
            </div>
            <h3 class="text-xl font-bold mb-2">Grow Your Team</h3>
            <p class="text-sm opacity-90 mb-6">Automate your onboarding process and find the best talent faster.</p>
            <button class="w-full py-2.5 rounded-xl bg-white text-primary font-bold text-sm shadow-sm hover:scale-[1.02] active:scale-[0.98] transition-all">
              Start Recruiting
            </button>
          </div>

          <div class="p-6 rounded-2xl border border-border bg-card flex flex-col gap-4">
            <h3 class="text-sm font-bold">Department Distribution</h3>
            <div class="space-y-3">
              @for (dept of departments; track dept.name) {
                <div class="space-y-1">
                  <div class="flex justify-between text-[11px]">
                    <span class="font-medium">{{ dept.name }}</span>
                    <span class="text-muted-foreground">{{ dept.count }}%</span>
                  </div>
                  <div class="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                    <div class="h-full bg-primary transition-all duration-1000" [style.width.%]="dept.count"></div>
                  </div>
                </div>
              }
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class HcmDemoComponent implements OnInit {
  private headerService = inject(PageHeaderService);

  readonly UsersIcon = Users;
  readonly UserPlusIcon = UserPlus;
  readonly ArrowRight = TrendingUp; // Placeholder icon

  readonly stats = [
    { label: 'Total Employees', value: '1,248', trend: '+12%', icon: Users, colorClass: 'bg-blue-500/10 text-blue-500' },
    { label: 'Monthly Payroll', value: '$842.5k', trend: '+4.5%', icon: DollarSign, colorClass: 'bg-emerald-500/10 text-emerald-500' },
    { label: 'Active Openings', value: '24', trend: '8 New', icon: FileText, colorClass: 'bg-orange-500/10 text-orange-500' },
    { label: 'Avg Attendance', value: '94%', trend: '+1.2%', icon: Calendar, colorClass: 'bg-indigo-500/10 text-indigo-500' }
  ];

  readonly employees = [
    { id: 1, name: 'Sarah Jenkins', role: 'Production Manager', status: 'Active', joined: '2 days ago', avatar: 'https://i.pravatar.cc/150?u=sarah' },
    { id: 2, name: 'Michael Chen', role: 'Quality Analyst', status: 'Onboarding', joined: '1 week ago', avatar: 'https://i.pravatar.cc/150?u=michael' },
    { id: 3, name: 'Amara Okafor', role: 'HR Specialist', status: 'Active', joined: '2 weeks ago', avatar: 'https://i.pravatar.cc/150?u=amara' },
    { id: 4, name: 'David Wilson', role: 'Supply Chain Lead', status: 'Away', joined: '1 month ago', avatar: 'https://i.pravatar.cc/150?u=david' }
  ];

  readonly departments = [
    { name: 'Production', count: 45 },
    { name: 'Administrative', count: 20 },
    { name: 'Quality Control', count: 15 },
    { name: 'Logistics', count: 10 },
    { name: 'Technology', count: 10 }
  ];

  ngOnInit() {
    this.headerService.setHeader({
      buttons: [
        { label: 'Add Employee', action: () => console.log('Add Employee') },
        { label: 'Export Report', action: () => console.log('Export Report') }
      ]
    });
  }
}
