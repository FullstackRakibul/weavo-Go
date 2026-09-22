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
  UserX,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
  Plus,
  FileText,
  Pencil,
  Copy,
  Trash2,
} from 'lucide-angular';
import { DataGridComponent } from '../../../../shared/components/data-table/data-grid.component';
import type { DataGridAction } from '../../../../shared/components/data-table/data-grid.model';
import { PageHeaderService } from '../../../../core/services/page-header.service';
import { EmployeeService } from '../../services/employee.service';
import type { Employee } from '../../models/employee.model';
import { EMPLOYEE_COLUMNS } from './employees.config';

interface KpiCard {
  readonly label: string;
  readonly value: string;
  readonly change: string;
  readonly trend: 'up' | 'down';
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
  private readonly employeeService = inject(EmployeeService);
  private readonly pageHeader = inject(PageHeaderService);

  readonly employees = this.employeeService.employees;
  readonly columns = EMPLOYEE_COLUMNS;
  readonly selected = signal<readonly Employee[]>([]);

  readonly kpis = computed<readonly KpiCard[]>(() => {
    const stats = this.employeeService.stats();
    return [
      {
        label: 'Total Employees',
        value: stats.total.toLocaleString(),
        change: '+12%',
        trend: 'up',
        icon: Users,
      },
      {
        label: 'Active Now',
        value: stats.active.toLocaleString(),
        change: '+8%',
        trend: 'up',
        icon: UserCheck,
      },
      {
        label: 'On Leave',
        value: stats.onLeave.toLocaleString(),
        change: '-2%',
        trend: 'down',
        icon: Clock,
      },
      {
        label: 'Inactive',
        value: stats.inactive.toLocaleString(),
        change: '+1%',
        trend: 'up',
        icon: UserX,
      },
    ];
  });

  readonly rowActions: readonly DataGridAction<Employee>[] = [
    { id: 'view', label: 'View', icon: FileText, run: (row) => this.view(row) },
    { id: 'edit', label: 'Edit', icon: Pencil, run: (row) => this.edit(row) },
    {
      id: 'duplicate',
      label: 'Duplicate',
      icon: Copy,
      run: (row) => this.employeeService.duplicate(row.id),
    },
    {
      id: 'delete',
      label: 'Delete',
      icon: Trash2,
      destructive: true,
      run: (row) => this.employeeService.remove(row.id),
    },
  ];

  readonly ArrowUpRightIcon = ArrowUpRight;
  readonly ArrowDownRightIcon = ArrowDownRight;

  onSelectionChange(rows: readonly Employee[]): void {
    this.selected.set(rows);
  }

  /** Exports the currently filtered/sorted rows as CSV. */
  onExport(rows: readonly Employee[]): void {
    const header = this.columns.map((c) => c.header);
    const body = rows.map((row) =>
      this.columns.map((column) => {
        const raw = row[column.key as keyof Employee];
        const text = column.format ? column.format(raw, row) : String(raw ?? '');
        return `"${text.replace(/"/g, '""')}"`;
      }),
    );
    const csv = [header, ...body].map((line) => line.join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'employee-directory.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  private view(row: Employee): void {
    // Detail drawer is not built yet; surfaced here as the integration point.
    console.info('View employee', row.id);
  }

  private edit(row: Employee): void {
    console.info('Edit employee', row.id);
  }

  ngOnInit(): void {
    this.pageHeader.setHeader({
      title: 'Employee Database',
      description: 'Centralized employee records and history',
      buttons: [
        {
          label: 'Add Employee',
          icon: Plus,
          variant: 'primary',
          action: () => console.info('Add employee'),
        },
      ],
    });
  }

  ngOnDestroy(): void {
    this.pageHeader.clearHeader();
  }
}
