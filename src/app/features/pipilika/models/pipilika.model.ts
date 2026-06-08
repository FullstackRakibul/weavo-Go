/**
 * ══════════════════════════════════════════════════════════════════
 * PIPILIKA — ATTENDANCE & LEAVE MANAGEMENT MODELS
 *
 * Single source of truth for every type consumed by the pipilika
 * feature (components, services, API layer). No `any` — every payload,
 * filter, and entity is explicitly typed.
 * ══════════════════════════════════════════════════════════════════
 */

// ── Enumerations ─────────────────────────────────────────────────
export type AttendanceStatus = 'present' | 'late' | 'absent' | 'half-day' | 'on-leave';
export type LeaveType = 'casual' | 'sick' | 'annual' | 'unpaid';
export type LeaveStatus = 'pending' | 'approved' | 'rejected';

// ── Core Entities ────────────────────────────────────────────────
export interface AttendanceRecord {
  id: number;
  employeeId: number;
  employeeName: string;
  date: string; // YYYY-MM-DD
  checkInTime: string; // ISO String or HH:MM:SS
  checkOutTime: string | null;
  workHours: number | null;
  status: AttendanceStatus;
  notes: string | null;
  location: string | null;
  createdAt: string;
  updatedAt: string;
  isDeleted: boolean;
}

export interface LeaveRequest {
  id: number;
  employeeId: number;
  employeeName: string;
  leaveType: LeaveType;
  startDate: string;
  endDate: string;
  reason: string;
  status: LeaveStatus;
  approvedBy: string | null;
  createdAt: string;
  updatedAt: string;
}

// ── Reporting / Aggregates ───────────────────────────────────────
export interface AttendanceSummary {
  date: string;
  totalEmployees: number;
  present: number;
  late: number;
  absent: number;
  onLeave: number;
}

export interface DashboardStats {
  today: AttendanceSummary;
  week: AttendanceSummary[];
  month: AttendanceSummary[];
}

// ── Request Payloads ─────────────────────────────────────────────
export interface ClockInRequest {
  employeeId: number;
  notes?: string;
  location?: string;
}

export interface ClockOutRequest {
  attendanceId: number;
  notes?: string;
}

export interface CreateLeaveRequest {
  employeeId: number;
  leaveType: LeaveType;
  startDate: string;
  endDate: string;
  reason: string;
}

export interface AttendanceUpdateRequest {
  checkInTime?: string;
  checkOutTime?: string | null;
  status?: AttendanceStatus;
  notes?: string | null;
  location?: string | null;
}

// ── Query Filters ────────────────────────────────────────────────
export interface AttendanceQueryParams {
  fromDate?: string;
  toDate?: string;
  employeeId?: number;
  status?: string;
  page?: number;
  limit?: number;
}

export interface LeaveQueryParams {
  employeeId?: number;
  status?: LeaveStatus;
  leaveType?: LeaveType;
  page?: number;
  limit?: number;
}
