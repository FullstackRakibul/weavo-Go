export type EmployeeStatus = 'Active' | 'Inactive' | 'On Leave';
export type EmployeeShift = 'Morning' | 'Evening' | 'Night';

export interface Employee {
  /** Index signature so rows satisfy the generic grid's `DataGridRow`. */
  [key: string]: unknown;
  id: string;
  name: string;
  designation: string;
  department: string;
  email: string;
  phone: string;
  shift: EmployeeShift;
  joiningDate: Date;
  location: string;
  manager: string;
  status: EmployeeStatus;
  avatar?: string;
}

/** Counts backing the KPI cards above the directory grid. */
export interface EmployeeStats {
  total: number;
  active: number;
  onLeave: number;
  inactive: number;
}
