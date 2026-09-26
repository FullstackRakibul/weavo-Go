import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import {
  LucideAngularModule,
  Users,
  UserCheck,
  Building2,
  MapPin,
  RefreshCw,
  TriangleAlert,
  FileText,
  Copy,
} from 'lucide-angular';
import { DataGridComponent } from '../../../../shared/components/data-table/data-grid.component';
import type { DataGridAction } from '../../../../shared/components/data-table/data-grid.model';
import { PageHeaderService } from '../../../../core/services/page-header.service';
import { EmployeeDirectoryService } from '../../services/employee-directory.service';
import type { DirectoryEmployee } from '../../models/employee-directory.model';
import { EMPLOYEE_COLUMNS } from './employees.config';

interface KpiCard {
  readonly label: string;
  readonly value: string;
  readonly hint: string;
  readonly icon: typeof Users;
}

@Component({
  selector: 'app-employees',
  standalone: true,
  imports: [LucideAngularModule, DataGridComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './employees.component.html',
  host: { class: 'block h-full' },
})
export class EmployeesComponent implements OnInit, OnDestroy {
  private readonly directory = inject(EmployeeDirectoryService);
  private readonly pageHeader = inject(PageHeaderService);

  readonly columns = EMPLOYEE_COLUMNS;
  readonly rows = this.directory.rows;
  readonly loading = this.directory.loading;
  readonly error = this.directory.error;
  readonly totalCount = this.directory.totalCount;
  readonly page = this.directory.page;
  readonly pageSize = this.directory.pageSize;
  readonly searchNote = this.directory.searchNote;

  /**
   * Server-side searches narrow the result set itself, so the grid must not
   * also filter locally. Only a name search stays client-side.
   */
  readonly gridSearchIsLocal = computed(() => this.directory.localFilter() !== '');

  readonly selected = signal<readonly DirectoryEmployee[]>([]);

  /**
   * KPI cards describe the page currently loaded plus the directory total.
   * Status/department breakdowns cover the loaded page only — the API returns
   * no aggregate counts, so anything else would be a guess.
   */
  readonly kpis = computed<readonly KpiCard[]>(() => {
    const rows = this.rows();
    const active = rows.filter((r) => r.status.toLowerCase() === 'active').length;
    const departments = new Set(rows.map((r) => r.department).filter(Boolean)).size;
    const locations = new Set(rows.map((r) => r.location).filter(Boolean)).size;
    return [
      {
        label: 'Total Employees',
        value: this.totalCount().toLocaleString(),
        hint: 'across the directory',
        icon: Users,
      },
      {
        label: 'Active (this page)',
        value: active.toLocaleString(),
        hint: `of ${rows.length} loaded`,
        icon: UserCheck,
      },
      {
        label: 'Departments',
        value: departments.toLocaleString(),
        hint: 'on this page',
        icon: Building2,
      },
      {
        label: 'Locations',
        value: locations.toLocaleString(),
        hint: 'on this page',
        icon: MapPin,
      },
    ];
  });

  readonly rowActions: readonly DataGridAction<DirectoryEmployee>[] = [
    { id: 'view', label: 'View', icon: FileText, run: (row) => this.view(row) },
    {
      id: 'copy-code',
      label: 'Copy ID',
      icon: Copy,
      run: (row) => void navigator.clipboard?.writeText(row.empCode).catch(() => undefined),
    },
  ];

  readonly RefreshIcon = RefreshCw;
  readonly AlertIcon = TriangleAlert;

  onPageChange(page: number): void {
    this.directory.goToPage(page);
  }

  /** Routes the grid's search box to the API, or to local name filtering. */
  onSearchChange(term: string): void {
    this.directory.search(term);
  }

  onSelectionChange(rows: readonly DirectoryEmployee[]): void {
    this.selected.set(rows);
  }

  retry(): void {
    this.directory.reload();
  }

  /** Exports the rows currently loaded (one server page) as CSV. */
  onExport(rows: readonly DirectoryEmployee[]): void {
    const header = this.columns.map((c) => c.header);
    const body = rows.map((row) =>
      this.columns.map((column) => {
        const raw = row[column.key];
        const text = column.format ? column.format(raw, row) : String(raw ?? '');
        return `"${text.replace(/"/g, '""')}"`;
      }),
    );
    const csv = [header, ...body].map((line) => line.join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `employee-directory-page-${this.page()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  private view(row: DirectoryEmployee): void {
    // Detail drawer is not built yet; this is the integration point.
    console.info('View employee', row.empCode);
  }

  ngOnInit(): void {
    this.pageHeader.setHeader({
      title: 'Employee Database',
      description: 'Centralized employee records and history',
      buttons: [
        {
          label: 'Refresh',
          icon: this.RefreshIcon,
          variant: 'secondary',
          action: () => this.retry(),
        },
      ],
    });
    this.directory.load();
  }

  ngOnDestroy(): void {
    this.pageHeader.clearHeader();
  }
}
