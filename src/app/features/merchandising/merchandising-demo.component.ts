import { Component, ChangeDetectionStrategy, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule, ShoppingBag, Box, Truck, BarChart2, Tag, Layers, Search, Plus } from 'lucide-angular';
import { PageHeaderService } from '../../core/services/page-header.service';

@Component({
  selector: 'app-merchandising-demo',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  template: `
    <div class="space-y-6">
      <!-- Inventory & Order Overview -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <!-- Main Inventory Table -->
        <div class="lg:col-span-2 p-6 rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
          <div class="flex items-center justify-between mb-6">
            <div>
              <h2 class="text-lg font-bold">Product Inventory</h2>
              <p class="text-xs text-muted-foreground">Manage and track your product stock levels.</p>
            </div>
            <div class="flex items-center gap-2">
              <button class="p-2 rounded-lg border border-border hover:bg-accent transition-colors">
                <lucide-icon [img]="SearchIcon" class="w-4 h-4"></lucide-icon>
              </button>
              <button class="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-bold hover:opacity-90 transition-all">
                <lucide-icon [img]="PlusIcon" class="w-3.5 h-3.5 font-bold"></lucide-icon> New Product
              </button>
            </div>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="text-[10px] text-muted-foreground uppercase tracking-widest border-b border-border/50">
                  <th class="pb-3 font-semibold">Product</th>
                  <th class="pb-3 font-semibold">Category</th>
                  <th class="pb-3 font-semibold">Stock</th>
                  <th class="pb-3 font-semibold">Price</th>
                  <th class="pb-3 font-semibold">Performance</th>
                </tr>
              </thead>
              <tbody class="text-sm">
                @for (prod of products; track prod.id) {
                  <tr class="group hover:bg-accent/5 transition-colors">
                    <td class="py-4 font-medium flex items-center gap-3">
                      <div class="w-8 h-8 rounded-lg bg-muted flex items-center justify-center text-xs font-bold text-muted-foreground">
                        {{ prod.sku }}
                      </div>
                      {{ prod.name }}
                    </td>
                    <td class="py-4 text-xs text-muted-foreground">{{ prod.category }}</td>
                    <td class="py-4">
                      <span [class]="'px-2 py-0.5 rounded-full text-[10px] font-bold ' + prod.stockColor">
                        {{ prod.stock }} units
                      </span>
                    </td>
                    <td class="py-4 font-semibold">{{ prod.price }}</td>
                    <td class="py-4">
                      <div class="flex items-center gap-2">
                        <div class="w-16 h-1 bg-muted rounded-full overflow-hidden">
                          <div class="h-full bg-indigo-500" [style.width.%]="prod.perf"></div>
                        </div>
                        <span class="text-[10px] text-muted-foreground">{{ prod.perf }}%</span>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>

        <!-- Supply Chain Insights -->
        <div class="space-y-6">
          <div class="p-6 rounded-2xl border border-border bg-card shadow-sm">
            <h3 class="text-sm font-bold mb-4 flex items-center gap-2">
              <lucide-icon [img]="TruckIcon" class="w-4 h-4 text-primary"></lucide-icon> Active Shipments
            </h3>
            <div class="space-y-4">
              @for (ship of shipments; track ship.id) {
                <div class="relative pl-6 pb-6 border-l-2 border-border last:pb-0">
                  <div class="absolute -left-1.5 top-0 w-3 h-3 rounded-full bg-border group-hover:bg-primary transition-colors"></div>
                  <div class="flex justify-between items-start mb-1">
                    <h4 class="text-xs font-bold">{{ ship.id }}</h4>
                    <span class="text-[10px] text-primary font-bold">{{ ship.eta }}</span>
                  </div>
                  <p class="text-[11px] text-muted-foreground">{{ ship.status }}</p>
                </div>
              }
            </div>
          </div>

          <div class="p-6 rounded-2xl bg-slate-900 shadow-xl shadow-slate-900/10 text-slate-100 flex flex-col gap-4">
             <div class="flex items-center justify-between">
                <lucide-icon [img]="BarChartIcon" class="w-8 h-8 text-indigo-400"></lucide-icon>
                <span class="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-400">+22% MoM</span>
             </div>
             <div>
                <h3 class="text-lg font-bold">Revenue Target</h3>
                <p class="text-xs text-slate-400">Achieved $1.2M of $1.5M goal</p>
             </div>
             <div class="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
                <div class="h-full bg-indigo-500 rounded-full" style="width: 80%"></div>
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
export class MerchandisingDemoComponent implements OnInit {
  private headerService = inject(PageHeaderService);

  readonly SearchIcon = Search;
  readonly PlusIcon = Plus;
  readonly TruckIcon = Truck;
  readonly BarChartIcon = BarChart2;

  readonly products = [
    { id: 1, name: 'Cotton T-Shirt V1', sku: 'TS1', category: 'Apparel', stock: 420, price: '$12.50', perf: 85, stockColor: 'bg-emerald-500/10 text-emerald-500' },
    { id: 2, name: 'Denim Jacket Pro', sku: 'DJ2', category: 'Outerwear', stock: 85, price: '$45.00', perf: 62, stockColor: 'bg-orange-500/10 text-orange-500' },
    { id: 3, name: 'Slim Fit Chinos', sku: 'SC3', category: 'Trousers', stock: 12, price: '$28.00', perf: 45, stockColor: 'bg-destructive/10 text-destructive' },
    { id: 4, name: 'Summer Polo', sku: 'SP4', category: 'Apparel', stock: 215, price: '$18.00', perf: 92, stockColor: 'bg-emerald-500/10 text-emerald-500' }
  ];

  readonly shipments = [
    { id: 'SHIP-9021', eta: 'Tomorrow', status: 'Clearing Customs' },
    { id: 'SHIP-9025', eta: 'Mar 02', status: 'In Transit - Atlantic' },
    { id: 'SHIP-9028', eta: 'Mar 05', status: 'Ready for Pickup' }
  ];

  ngOnInit() {
    this.headerService.setHeader({
      title: 'Merchandising',
      description: 'Product Lifecycle & Inventory Hub',
      breadcrumbs: ['Features', 'Merchandising', 'Dashboard'],
      buttons: [
        { label: 'Bulk Edit', action: () => console.log('Bulk Edit') },
        { label: 'Stock Audit', action: () => console.log('Stock Audit') }
      ]
    });
  }
}
