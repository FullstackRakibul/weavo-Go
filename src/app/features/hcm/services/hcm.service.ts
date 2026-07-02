import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { HttpService } from '../../../core/services/api/http.service';
import { API_ENDPOINTS } from '../../../core/constants/api-endpoints.const';
import {
  Employee,
  AttendanceRecord,
  LeaveRequest,
  PayrollRecord,
  PerformanceReview,
} from '../models/hcm.models';
import { BaseApiService } from '../../../core/services/api/base-api.service';

@Injectable({ providedIn: 'root' })
export class HcmService extends BaseApiService<Employee> {
  private http = inject(HttpService);

  protected getBaseEndpoint(): string {
    return API_ENDPOINTS.HCM.EMPLOYEES;
  }

  protected getMockData(): Employee[] {
    return [
      {
        id: '1',
        firstName: 'John',
        lastName: 'Doe',
        email: 'john@weavo.com',
        department: 'Production',
        position: 'Line Manager',
        status: 'active',
        joinDate: '2023-01-15',
        phone: '+880-1234-567890',
        salary: 45000,
        manager: 'Alice Johnson',
      },
      {
        id: '2',
        firstName: 'Jane',
        lastName: 'Smith',
        email: 'jane@weavo.com',
        department: 'Quality',
        position: 'QC Inspector',
        status: 'active',
        joinDate: '2023-02-20',
        phone: '+880-1234-567891',
        salary: 38000,
        manager: 'Bob Wilson',
      },
      {
        id: '3',
        firstName: 'Michael',
        lastName: 'Brown',
        email: 'michael@weavo.com',
        department: 'HCM',
        position: 'HR Specialist',
        status: 'active',
        joinDate: '2023-03-10',
        phone: '+880-1234-567892',
        salary: 35000,
        manager: 'Carol Davis',
      },
    ];
  }

  // Additional HCM-specific methods

  /**
   * Get attendance records for an employee
   */
  getAttendanceRecords(
    employeeId: string,
    month?: string
  ): Observable<AttendanceRecord[]> {
    return this.http.get<AttendanceRecord[]>(
      `${API_ENDPOINTS.HCM.ATTENDANCE}/${employeeId}`,
      month ? { month } : undefined
    );
  }

  /**
   * Get attendance by date
   */
  getAttendanceByDate(date: string): Observable<AttendanceRecord[]> {
    return this.http.get<AttendanceRecord[]>(
      API_ENDPOINTS.HCM.ATTENDANCE_BY_DATE(date)
    );
  }

  /**
   * Submit leave request
   */
  submitLeaveRequest(
    request: LeaveRequest
  ): Observable<{ message: string; requestId: string }> {
    return this.http.post(API_ENDPOINTS.HCM.LEAVE, request);
  }

  /**
   * Get leave requests for employee
   */
  getLeaveRequests(employeeId: string): Observable<LeaveRequest[]> {
    return this.http.get<LeaveRequest[]>(
      `${API_ENDPOINTS.HCM.LEAVE}/${employeeId}`
    );
  }

  /**
   * Approve/Reject leave request
   */
  updateLeaveRequest(
    leaveId: string,
    status: 'approved' | 'rejected',
    remarks?: string
  ): Observable<{ message: string }> {
    return this.http.patch(
      API_ENDPOINTS.HCM.LEAVE_BY_ID(leaveId),
      { status, remarks }
    );
  }

  /**
   * Get payroll records
   */
  getPayrollRecords(month: string): Observable<PayrollRecord[]> {
    return this.http.get<PayrollRecord[]>(API_ENDPOINTS.HCM.PAYROLL, {
      month,
    });
  }

  /**
   * Process payroll for a month
   */
  processPayroll(month: string): Observable<PayrollRecord[]> {
    return this.http.post<PayrollRecord[]>(
      API_ENDPOINTS.HCM.PAYROLL_PROCESS,
      { month }
    );
  }

  /**
   * Get employee performance review
   */
  getEmployeePerformance(
    employeeId: string,
    year?: number
  ): Observable<PerformanceReview[]> {
    return this.http.get<PerformanceReview[]>(
      API_ENDPOINTS.HCM.PERFORMANCE_REVIEW(employeeId),
      year ? { year } : undefined
    );
  }

  /**
   * Submit performance review
   */
  submitPerformanceReview(
    review: PerformanceReview
  ): Observable<{ message: string; reviewId: string }> {
    return this.http.post(API_ENDPOINTS.HCM.PERFORMANCE, review);
  }
}
