/**
 * View-model types for the pipilika rich attendance page.
 * These are presentation shapes derived from `AttendanceRecord` /
 * `LeaveRequest` (the wire models) by PipilikaAttendanceService.
 */

export type DayStatus =
  | 'Present'
  | 'Late'
  | 'Absent'
  | 'Leave'
  | 'Remote'
  | 'Holiday'
  | 'Weekend'
  | 'Tour'
  | 'Half Day';

export interface AttendanceBreak {
  type: 'Lunch' | 'Tiffin' | 'Night';
  outTime: string;
  inTime: string;
  duration: string;
}

export interface AttendanceDay {
  date: Date;
  status: DayStatus;
  leaveType?: string;
  inTime?: string;
  outTime?: string;
  workHrs?: string;
  overtime?: string;
  otApproval?: string;
  excessOt?: string;
  isActive?: boolean;
  breaks?: AttendanceBreak[];
  allowances?: string[];
}

export type MemberStatus = 'Present' | 'Late' | 'Remote' | 'Meeting' | 'Offline';

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  status: MemberStatus;
  inTime?: string;
  outTime?: string;
  currentTask?: string;
  progress: number;
  avatar?: string;
  efficiency: number;
  location: string;
  lastActive: string;
}

export interface TeamLead {
  id: string;
  name: string;
  role: string;
  status: MemberStatus;
  avatar?: string;
  location: string;
  inTime?: string;
  members: TeamMember[];
}

export interface PendingRequest {
  id: number;
  type: string;
  pending: string;
  time: string;
  color: string;
}

export interface LeaveBalance {
  type: string;
  used: number;
  total: number;
  color: string;
}

export interface UpcomingHoliday {
  month: string;
  day: string;
  name: string;
  weekday: string;
}
