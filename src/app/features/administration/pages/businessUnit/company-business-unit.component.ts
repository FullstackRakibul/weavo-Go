import { Component, ChangeDetectionStrategy, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { SkeletonModule } from 'primeng/skeleton';
import { LucideAngularModule, Building2, MapPin, Users, Calendar, Edit, PlusIcon } from 'lucide-angular';
import { OrganizationService } from '../../services/organization.service';
import { OrganizationUnit } from '../../../../core/models/organization-unit.model';
import { PageHeaderService } from '../../../../core/services/page-header.service';

@Component({
  selector: 'app-company-business-unit',
  standalone: true,
  imports: [CommonModule, CardModule, ButtonModule, SkeletonModule, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="p-4 space-y-4 bg-background min-h-full">
      <!-- Stats Cards --> 
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="bg-card border border-border rounded-lg p-4 shadow-sm">
          <div class="flex items-center justify-between">
            <div class="p-2 bg-primary/10 rounded-lg">
              <lucide-icon [img]="Building2Icon" class="w-5 h-5 text-primary"></lucide-icon>
            </div>
            <span class="text-2xl font-bold text-foreground">{{ stats().legalEntities }}</span>
          </div>
          <p class="text-sm font-medium text-muted-foreground mt-2">Legal Entities</p>
        </div>
        <div class="bg-card border border-border rounded-lg p-4 shadow-sm">
          <div class="flex items-center justify-between">
            <div class="p-2 bg-white rounded-lg">
              <lucide-icon [img]="MapPinIcon" class="w-5 h-5 text-primary"></lucide-icon>
            </div>
            <span class="text-2xl font-bold text-foreground">{{ stats().locations }}</span>
          </div>
          <p class="text-sm font-medium text-muted-foreground mt-2">Locations</p>
        </div>
        <div class="bg-card border border-border rounded-lg p-4 shadow-sm">
          <div class="flex items-center justify-between">
            <div class="p-2 bg-primary/10 rounded-lg">
              <lucide-icon [img]="UsersIcon" class="w-5 h-5 text-primary"></lucide-icon>
            </div>
            <span class="text-2xl font-bold text-foreground">{{ stats().totalCapacity }}</span>
          </div>
          <p class="text-sm font-medium text-muted-foreground mt-2">Total Capacity</p>
        </div>
        <div class="bg-card border border-border rounded-lg p-4 shadow-sm">
          <div class="flex items-center justify-between">
            <div class="p-2 bg-primary/10 rounded-lg">
              <lucide-icon [img]="CalendarIcon" class="w-5 h-5 text-primary"></lucide-icon>
            </div>
            <span class="text-2xl font-bold text-foreground">{{ stats().calendars }}</span>
          </div>
          <p class="text-sm font-medium text-muted-foreground mt-2">Calendars</p>
        </div>
      </div>

      <!-- Organization Units Grid -->
      @if (loading()) {
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          @for (i of [1,2,3]; track i) {
            <p-skeleton width="100%" height="240px" styleClass="rounded-lg"></p-skeleton>
          }
        </div>
      } @else {
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          @for (unit of filteredUnits(); track unit.id) {
            <p-card [style]="{ width: '100%', overflow: 'hidden' }" [styleClass]="'h-full border border-border/60 shadow-sm hover:shadow-md transition-shadow bg-white dark:bg-card'">
              <ng-template #header>
                <div class="h-1 w-full bg-primary"></div>
              </ng-template>
              <ng-template #title>
                <div class="flex items-center justify-between">
                  <span class="text-lg font-semibold text-foreground">{{ unit.name }}</span>
                  @if (unit.isActive) {
                    <span class="px-2 py-0.5 rounded-full text-[10px] font-medium bg-black text-white dark:bg-emerald-900/30 dark:text-emerald-400">
                      Active
                    </span>
                  }
                </div>
              </ng-template>
              <ng-template #subtitle>
                <div class="flex items-center gap-2 text-sm text-muted-foreground">
                  <span>{{ unit.code || unit.id }}</span>
                  <span class="w-1 h-1 rounded-full bg-border"></span>
                  <span>{{ unit.level || 'Legal Entity' }}</span>
                </div>
              </ng-template>
              <div class="space-y-2 text-sm">
                @if (unit.description) {
                  <p class="text-muted-foreground line-clamp-2">{{ unit.description }}</p>
                }
                <div class="flex items-center gap-2 text-xs">
                  <lucide-icon [img]="Building2Icon" class="w-3.5 h-3.5 text-muted-foreground"></lucide-icon>
                  <span class="text-muted-foreground">Tax ID: {{ getTaxId(unit) || '—' }}</span>
                </div>
                <div class="flex items-center gap-2 text-xs">
                  <lucide-icon [img]="MapPinIcon" class="w-3.5 h-3.5 text-muted-foreground"></lucide-icon>
                  <span class="text-muted-foreground">Location: {{ getLocation(unit) || '—' }}</span>
                </div>
                <div class="flex items-center gap-2 text-xs">
                  <lucide-icon [img]="UsersIcon" class="w-3.5 h-3.5 text-muted-foreground"></lucide-icon>
                  <span class="text-muted-foreground">Members: {{ unit.membersCount }}</span>
                </div>
              </div>
              <ng-template #footer>
                <div class="flex items-center justify-end pt-2">
                  <button class="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-primary transition-colors">
                    <lucide-icon [img]="EditIcon" class="w-3.5 h-3.5"></lucide-icon>
                    Edit
                  </button>
                </div>
              </ng-template>
            </p-card>
          }
        </div>
      }

      <!-- Empty State -->
      @if (!loading() && filteredUnits().length === 0) {
        <div class="flex flex-col items-center justify-center py-16 text-muted-foreground border-2 border-dashed border-border rounded-xl">
          <lucide-icon [img]="Building2Icon" class="w-12 h-12 opacity-30 mb-3"></lucide-icon>
          <p class="text-base font-medium">No organization units found</p>
          <p class="text-sm mt-1">Click "Add Entity" to create your first legal entity</p>
        </div>
      }
    </div>
  `,
  styles: [`
    :host {
      display: block;
      height: 100%;
    }
  `],
})
export class CompanyBusinessUnitComponent implements OnInit {
  private orgService = inject(OrganizationService);
  private readonly pageHeaderService = inject(PageHeaderService);

  // State
  readonly units = signal<OrganizationUnit[]>([]);
  readonly loading = signal(true);
  readonly stats = signal({ legalEntities: 0, locations: 0, totalCapacity: 0, calendars: 0 });

  // Icons
  readonly Building2Icon = Building2;
  readonly MapPinIcon = MapPin;
  readonly UsersIcon = Users;
  readonly CalendarIcon = Calendar;
  readonly EditIcon = Edit;
  readonly PlusIcon = PlusIcon;

  // Computed: only show active units with level like 'LegalEntity' or 'Root'
  readonly filteredUnits = computed(() => {
    return this.units().filter(u => u.isActive && (u.level === 'Root' || u.level === 'LegalEntity' || u.name !== 'Root'));
  });

  ngOnInit(): void {
    this.loadData();
    this.pageHeaderService.setHeader({
      title: 'Business Unit',
      description: 'Manage your company and its business units',
      buttons: [
        {
          label: 'Add Entity',
          icon: this.PlusIcon,
          action: () => this.addNewEntity(),
        },
      ],
    });
  }

  addNewEntity(): void {
    console.log('Add Entity button clicked');
  }


  private loadData(): void {
    this.loading.set(true);

    // Fetch organization units
    this.orgService.getOrganizationUnits().subscribe({
      next: (data) => {
        this.units.set(data);
        this.loadStats();
      },
      error: (err) => {
        console.error('Failed to load organization units', err);
        this.loading.set(false);
      },
    });
  }

  private loadStats(): void {
    // Try to fetch from real endpoint, fallback to mock
    this.orgService.getDashboardStats().subscribe({
      next: (stats) => {
        this.stats.set(stats);
        this.loading.set(false);
      },
      error: () => {
        // Fallback to mock stats
        this.stats.set(this.orgService.getMockStats());
        this.loading.set(false);
      },
    });
  }

  // Helper methods to extract mock data from unit (since API doesn't provide taxId/location)
  getTaxId(unit: OrganizationUnit): string {
    // In real app, these would come from separate fields in the API
    const mockTaxIds: Record<number, string> = {
      2: 'US-99887766',
      3: 'BD-11223344',
      4: 'EU-55667788',
    };
    return mockTaxIds[unit.id] || '';
  }

  getLocation(unit: OrganizationUnit): string {
    const mockLocations: Record<number, string> = {
      2: 'United States',
      3: 'Bangladesh',
      4: 'Germany',
    };
    return mockLocations[unit.id] || '';
  }
}
