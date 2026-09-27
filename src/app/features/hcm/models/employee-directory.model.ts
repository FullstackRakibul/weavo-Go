/**
 * Employee Directory — contract for GET /api/v1/employees/view-directory.
 * Mirrors the backend's EmployeeViewDirectoryDto; every string is nullable.
 */
export interface EmployeeDirectoryDto {
  empCode: string | null;
  empID: number;
  name: string | null;
  designationName: string | null;
  departmentName: string | null;
  jobLocationName: string | null;
  /** Pre-formatted by the API as DD-MMM-YYYY, e.g. "01-Jan-1985". */
  joiningDate: string | null;
  empStatusName: string | null;
  emailOffice: string | null;
  email: string | null;
  phone: string | null;
  mobile: string | null;
  pabx: string | null;
}

/** The API's paging envelope (inside the standard ApiResponse `data`). */
export interface PaginatedResponse<T> {
  items: T[] | null;
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

/** Query parameters accepted by the directory endpoint. */
export interface EmployeeDirectoryQuery {
  empCode?: string;
  /** Contains-match on the employee name. */
  name?: string;
  phone?: string;
  pabx?: string;
  email?: string;
  page?: number;
  pageSize?: number;
}

/** A directory row shaped for the data grid. */
export interface DirectoryEmployee {
  /** Index signature so rows satisfy the generic grid's `DataGridRow`. */
  [key: string]: unknown;
  empId: number;
  empCode: string;
  name: string;
  designation: string;
  department: string;
  location: string;
  joiningDate: string;
  status: string;
  email: string;
  phone: string;
  mobile: string;
  pabx: string;
}

/** One page of directory rows plus the server's paging metadata. */
export interface DirectoryPage {
  rows: readonly DirectoryEmployee[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
