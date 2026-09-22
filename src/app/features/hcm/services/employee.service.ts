import { Injectable, computed, signal } from '@angular/core';
import { Observable, of } from 'rxjs';
import type {
  Employee,
  EmployeeShift,
  EmployeeStats,
  EmployeeStatus,
} from '../models/employee.model';

const FIRST_NAMES = [
  'Sarah Jenkins',
  'Mike Ross',
  'David Kim',
  'Emily Chen',
  'Tom Wilson',
  'John Doe',
  'Alice Smith',
  'Robert Brown',
  'Lisa Wang',
  'James Johnson',
  'Nadia Rahman',
  'Farhan Ahmed',
  'Priya Patel',
  'Omar Haque',
  'Grace Lee',
  'Daniel Park',
];
const DESIGNATIONS = ['Operator', 'Senior Executive', 'Manager', 'Assistant', 'Director', 'Intern'];
const DEPARTMENTS = ['Production', 'Merchandising', 'HR', 'Finance', 'Quality', 'Supply Chain'];
const SHIFTS: readonly EmployeeShift[] = ['Morning', 'Evening', 'Night'];
const LOCATIONS = ['Building A', 'Building B', 'Warehouse', 'Head Office'];
const MANAGERS = ['Arif Hossain', 'Tanvir Islam', 'Shirin Akter', 'Kamal Uddin', 'Rina Chowdhury'];

/**
 * Deterministic mock directory — 100 records that mirror the production data
 * shape so the grid's filtering, sorting and pagination are exercised.
 */
function buildMockEmployees(count: number): Employee[] {
  return Array.from({ length: count }, (_, i) => {
    const name = FIRST_NAMES[i % FIRST_NAMES.length];
    // Cycle statuses so every badge tone appears, weighted towards Active.
    const statusCycle: EmployeeStatus[] = [
      'Active',
      'On Leave',
      'Active',
      'Active',
      'Active',
      'Active',
      'Active',
      'Inactive',
      'Inactive',
      'Inactive',
    ];
    const month = i % 12;
    return {
      id: `EMP-${1000 + i}`,
      // Suffix repeats so names stay unique past the first cycle.
      name: i < FIRST_NAMES.length ? name : `${name} ${Math.floor(i / FIRST_NAMES.length) + 1}`,
      designation: DESIGNATIONS[i % DESIGNATIONS.length],
      department: DEPARTMENTS[i % DEPARTMENTS.length],
      email: `employee${i + 1}@weavogo.com`,
      phone: `+1 (555) 000-${String(1000 + i).slice(-4)}`,
      shift: SHIFTS[i % SHIFTS.length],
      joiningDate: new Date(2023, month, ((i * 7) % 28) + 1),
      location: LOCATIONS[i % LOCATIONS.length],
      manager: MANAGERS[i % MANAGERS.length],
      status: statusCycle[i % statusCycle.length],
    } satisfies Employee;
  });
}

@Injectable({ providedIn: 'root' })
export class EmployeeService {
  private readonly _employees = signal<readonly Employee[]>(buildMockEmployees(100));

  /** Signal-based directory used by the Employee Directory grid. */
  readonly employees = this._employees.asReadonly();

  readonly stats = computed<EmployeeStats>(() => {
    const all = this._employees();
    return {
      total: all.length,
      active: all.filter((e) => e.status === 'Active').length,
      onLeave: all.filter((e) => e.status === 'On Leave').length,
      inactive: all.filter((e) => e.status === 'Inactive').length,
    };
  });

  /** Kept for existing Observable-based callers. */
  getEmployees(): Observable<readonly Employee[]> {
    return of(this._employees());
  }

  getEmployeeById(id: string): Observable<Employee | undefined> {
    return of(this._employees().find((e) => e.id === id));
  }

  remove(id: string): void {
    this._employees.update((list) => list.filter((e) => e.id !== id));
  }

  duplicate(id: string): void {
    this._employees.update((list) => {
      const index = list.findIndex((e) => e.id === id);
      if (index === -1) return list;
      const source = list[index];
      const copy: Employee = {
        ...source,
        id: `EMP-${1000 + list.length}`,
        name: `${source.name} (Copy)`,
      };
      return [...list.slice(0, index + 1), copy, ...list.slice(index + 1)];
    });
  }
}
