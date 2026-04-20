/**
 * HCM Module Models
 * Defines interfaces for HCM-related entities
 */

export interface Employee {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  department: string;
  position: string;
  status: 'active' | 'inactive' | 'on-leave' | 'terminated';
  joinDate: string;
  phone?: string;
  salary?: number;
  manager?: string;
}

export interface AttendanceRecord {
  id: string;
  employeeId: string;
  date: string;
  checkIn: string;
  checkOut?: string;
  status: 'present' | 'absent' | 'late' | 'half-day';
  remarks?: string;
}

export interface LeaveRequest {
  id?: string;
  employeeId: string;
  leaveType: 'annual' | 'sick' | 'emergency' | 'unpaid';
  startDate: string;
  endDate: string;
  reason: string;
  status?: 'pending' | 'approved' | 'rejected';
  approvedBy?: string;
}

export interface PayrollRecord {
  id: string;
  employeeId: string;
  month: string;
  basicSalary: number;
  allowances: number;
  deductions: number;
  netSalary: number;
  status: 'draft' | 'approved' | 'paid';
  processedDate: string;
}

export interface PerformanceReview {
  id: string;
  employeeId: string;
  reviewer: string;
  rating: number; // 1-5
  comments: string;
  year: number;
  quarter: number;
  createdDate: string;
}

export interface Department {
  id: string;
  name: string;
  code: string;
  description?: string;
  manager?: string;
  activeEmployees: number;
}
