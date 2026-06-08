/**
 * ══════════════════════════════════════════════════════════════════
 * PIPILIKA API SERVICE
 *
 * Thin, fully-typed wrapper around the core HttpService for the
 * Attendance & Leave (pipilika) backend.
 *
 * All requests target `environment.pipilikaApiUrl` (a host distinct
 * from the main ERP API) but still flow through HttpService so they
 * inherit centralized timeout buffers, retry logic, response
 * unwrapping, and error interception. Absolute URLs are passed through
 * verbatim by HttpService.resolveUrl().
 * ══════════════════════════════════════════════════════════════════
 */
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { HttpService } from '../../../core/services/api/http.service';
import { environment } from '../../../../environments/environment';
import {
  AttendanceRecord,
  AttendanceSummary,
  AttendanceUpdateRequest,
  AttendanceQueryParams,
  ClockInRequest,
  ClockOutRequest,
  CreateLeaveRequest,
  LeaveRequest,
  LeaveQueryParams,
} from '../models/pipilika.model';

@Injectable({ providedIn: 'root' })
export class PipilikaApiService {
  private readonly http = inject(HttpService);
  private readonly base = environment.pipilikaApiUrl;

  // ── Attendance: shift lifecycle ────────────────────────────────

  /** POST /attendance/checkin — clock an employee in for the day. */
  checkIn(data: ClockInRequest): Observable<AttendanceRecord> {
    return this.http.post<AttendanceRecord>(`${this.base}/attendance/checkin`, data);
  }

  /** PUT /attendance/checkout/{id} — close out an active shift row. */
  checkOut(attendanceId: number, data: ClockOutRequest): Observable<AttendanceRecord> {
    return this.http.put<AttendanceRecord>(`${this.base}/attendance/checkout/${attendanceId}`, data);
  }

  /** GET /attendance/today?employeeId={id} — current day's active tracking row. */
  getTodayAttendance(employeeId: number): Observable<AttendanceRecord | null> {
    return this.http.get<AttendanceRecord | null>(`${this.base}/attendance/today`, { employeeId });
  }

  // ── Attendance: history & administration ───────────────────────

  /** GET /attendance — paginated, filtered historical transaction rows. */
  getAttendanceList(params: AttendanceQueryParams = {}): Observable<AttendanceRecord[]> {
    return this.http.get<AttendanceRecord[]>(`${this.base}/attendance`, { ...params });
  }

  /** PUT /attendance/{id} — administrative manual override correction. */
  updateAttendance(id: number, data: AttendanceUpdateRequest): Observable<AttendanceRecord> {
    return this.http.put<AttendanceRecord>(`${this.base}/attendance/${id}`, data);
  }

  /** DELETE /attendance/{id} — soft-delete flag change. */
  deleteAttendance(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/attendance/${id}`);
  }

  /** GET /attendance/summary — statistical data card points. */
  getSummary(date?: string): Observable<AttendanceSummary> {
    return this.http.get<AttendanceSummary>(`${this.base}/attendance/summary`, date ? { date } : undefined);
  }

  /** GET /attendance/export — streamed spreadsheet binary. */
  exportAttendance(params: AttendanceQueryParams = {}): Observable<Blob> {
    return this.http.download(`${this.base}/attendance/export`, { ...params });
  }

  // ── Leave workflow ─────────────────────────────────────────────

  /** POST /leave — create a pending absence application. */
  createLeave(data: CreateLeaveRequest): Observable<LeaveRequest> {
    return this.http.post<LeaveRequest>(`${this.base}/leave`, data);
  }

  /** GET /leave — absence balance / transaction log. */
  getLeaveList(params: LeaveQueryParams = {}): Observable<LeaveRequest[]> {
    return this.http.get<LeaveRequest[]>(`${this.base}/leave`, { ...params });
  }

  /** PUT /leave/{id}/approve — administrative approval. */
  approveLeave(id: number, approvedBy?: string): Observable<LeaveRequest> {
    return this.http.put<LeaveRequest>(`${this.base}/leave/${id}/approve`, { approvedBy });
  }

  /** PUT /leave/{id}/reject — administrative rejection. */
  rejectLeave(id: number, reason?: string): Observable<LeaveRequest> {
    return this.http.put<LeaveRequest>(`${this.base}/leave/${id}/reject`, { reason });
  }
}
