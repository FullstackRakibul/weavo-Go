// features/administration/pages/company-business-unit/company-business-unit.component.ts
import { Component, ChangeDetectionStrategy, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { SkeletonModule } from 'primeng/skeleton';
import { LucideAngularModule, Building2, MapPin, Users, Calendar, Edit, Trash2, PlusIcon } from 'lucide-angular';
import { OrganizationService } from '../../services/organization.service';
import { OrganizationUnit } from '../../../../core/models/organization-unit.model';
import { PageHeaderService } from '../../../../core/services/page-header.service';

@Component({
  selector: 'app-company-business-unit',
  standalone: true,
  imports: [CommonModule, CardModule, ButtonModule, SkeletonModule, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="px-4 py-3 space-y-5 bg-background min-h-full">
      <!-- Stats Cards (Compact) -->
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div class="bg-card border border-border rounded-lg p-3 shadow-sm">
          <div class="flex items-center justify-between">
            <div class="p-1.5 bg-primary/10 rounded-md">
              <lucide-icon [img]="Building2Icon" class="w-4 h-4 text-primary"></lucide-icon>
            </div>
            <span class="text-2xl font-semibold text-foreground">{{ stats().legalEntities }}</span>
          </div>
          <p class="text-xs font-medium text-muted-foreground mt-1.5">Legal Entities</p>
        </div>
        <div class="bg-card border border-border rounded-lg p-3 shadow-sm">
          <div class="flex items-center justify-between">
            <div class="p-1.5 bg-primary/10 rounded-md">
              <lucide-icon [img]="MapPinIcon" class="w-4 h-4 text-primary"></lucide-icon>
            </div>
            <span class="text-2xl font-semibold text-foreground">{{ stats().locations }}</span>
          </div>
          <p class="text-xs font-medium text-muted-foreground mt-1.5">Locations</p>
        </div>
        <div class="bg-card border border-border rounded-lg p-3 shadow-sm">
          <div class="flex items-center justify-between">
            <div class="p-1.5 bg-primary/10 rounded-md">
              <lucide-icon [img]="UsersIcon" class="w-4 h-4 text-primary"></lucide-icon>
            </div>
            <span class="text-2xl font-semibold text-foreground">{{ stats().totalCapacity }}</span>
          </div>
          <p class="text-xs font-medium text-muted-foreground mt-1.5">Total Capacity</p> 
        </div>
        <div class="bg-card border border-border rounded-lg p-3 shadow-sm">
          <div class="flex items-center justify-between">
            <div class="p-1.5 bg-primary/10 rounded-md">
              <lucide-icon [img]="CalendarIcon" class="w-4 h-4 text-primary"></lucide-icon>
            </div>
            <span class="text-2xl font-semibold text-foreground">{{ stats().calendars }}</span>
          </div>
          <p class="text-xs font-medium text-muted-foreground mt-1.5">Calendars</p>
        </div>
      </div>

      <!-- Organization Units Grid (Compact Cards) -->
      @if (loading()) {
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          @for (i of [1,2,3,4]; track i) {
            <p-skeleton width="100%" height="180px" styleClass="rounded-lg"></p-skeleton>
          }
        </div>
      } @else {
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          @for (unit of filteredUnits(); track unit.id) {
            <div class="bg-card border border-border rounded-lg overflow-hidden shadow-sm hover:shadow-md transition-all">
              <!-- Accent bar -->
              <div class="h-0.5 w-full bg-primary"></div>

              <!-- Content -->
              <div class="p-3 space-y-2.5">
                <!-- Title & Status -->
                <div class="flex items-center justify-between gap-1">
                  <h3 class="text-sm font-semibold text-foreground truncate">{{ unit.name }}</h3>
                  @if (unit.isActive) {
                    <span class="px-1.5 py-0.5 rounded-full text-[9px] font-medium bg-black text-white dark:bg-emerald-900 dark:text-white">
                      Active
                    </span>
                  }
                </div>

                <!-- Metadata (row) -->
                <div class="flex items-center gap-2 text-[11px] text-muted-foreground">
                  <span class="font-mono">{{ unit.code || unit.id }}</span>
                  <span class="w-1 h-1 rounded-full bg-border"></span>
                  <span>{{ unit.level || 'Legal Entity' }}</span>
                </div>

                <!-- Description (optional) -->
                @if (unit.description) {
                  <p class="text-[11px] text-muted-foreground line-clamp-2 leading-relaxed">
                    {{ unit.description }}
                  </p>
                }

                <!-- Details grid -->
                <div class="space-y-1.5 text-[11px]">
                  <div class="flex items-center gap-2">
                    <lucide-icon [img]="Building2Icon" class="w-3 h-3 text-muted-foreground shrink-0"></lucide-icon>
                    <span class="text-muted-foreground">Tax ID: {{ getTaxId(unit) || '—' }}</span>
                  </div>
                  <div class="flex items-center gap-2">
                    <lucide-icon [img]="MapPinIcon" class="w-3 h-3 text-muted-foreground shrink-0"></lucide-icon>
                    <span class="text-muted-foreground">Location: {{ getLocation(unit) || '—' }}</span>
                  </div>
                  <div class="flex items-center gap-2">
                    <lucide-icon [img]="UsersIcon" class="w-3 h-3 text-muted-foreground shrink-0"></lucide-icon>
                    <span class="text-muted-foreground">Members: {{ unit.membersCount }}</span>
                  </div>
                </div>

                <!-- Action Buttons (Compact) -->
                <div class="flex items-center justify-end gap-2 pt-1.5 border-t border-border/40 mt-1">
                  <button
                    (click)="editEntity(unit)"
                    class="flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
                  >
                    <lucide-icon [img]="EditIcon" class="w-3 h-3"></lucide-icon>
                    Edit
                  </button>
                  <button
                    (click)="deleteEntity(unit)"
                    class="flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium text-destructive hover:text-destructive/80 hover:bg-destructive/10 dark:hover:bg-destructive/20 transition-colors"
                  >
                    <lucide-icon [img]="Trash2Icon" class="w-3 h-3"></lucide-icon>
                    Delete
                  </button>
                </div>
              </div>
            </div>
          }
        </div>
      }

      <!-- Empty State -->
      @if (!loading() && filteredUnits().length === 0) {
        <div class="flex flex-col items-center justify-center py-12 text-muted-foreground border border-dashed border-border rounded-lg">
          <lucide-icon [img]="Building2Icon" class="w-10 h-10 opacity-30 mb-2"></lucide-icon>
          <p class="text-sm font-medium">No organization units found</p>
          <p class="text-xs mt-0.5">Click "Add Entity" to create your first legal entity</p>
        </div>
      }
    </div>
  `,
  styles: [`
    :host {
      display: block;
      height: 100%;
    }
  `]
})
export class CompanyBusinessUnitComponent implements OnInit {
  private orgService = inject(OrganizationService);
  private pageHeaderService = inject(PageHeaderService);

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
  readonly Trash2Icon = Trash2;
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
        }
      ],
    });
  }

  addNewEntity(): void {
    console.log('Add Entity clicked');
    // TODO: open modal / navigate to form
  }

  editEntity(unit: OrganizationUnit): void {
    console.log('Edit entity:', unit);
    // TODO: open edit modal / navigate
  }

  deleteEntity(unit: OrganizationUnit): void {
    if (confirm(`Delete "${unit.name}"?`)) {
      console.log('Delete entity:', unit);
      // TODO: call API to delete
    }
  }

  private loadData(): void {
    this.loading.set(true);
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

  // Helper: mock tax ID (replace with real data)
  getTaxId(unit: OrganizationUnit): string {
    const mockTaxIds: Record<number, string> = {
      2: 'US-99887766',
      3: 'BD-11223344',
      4: 'EU-55667788',
    };
    return mockTaxIds[unit.id] || '';
  }

  // Helper: mock location
  getLocation(unit: OrganizationUnit): string {
    const mockLocations: Record<number, string> = {
      2: 'United States',
      3: 'Bangladesh',
      4: 'Germany',
    };
    return mockLocations[unit.id] || '';
  }
}
