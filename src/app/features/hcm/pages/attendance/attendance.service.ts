// features/hcm/services/attendance.service.ts
import { Injectable, signal } from '@angular/core';
import { AttendanceDay, AttendanceBreak, TeamLead, TeamMember, PendingRequest, LeaveBalance, UpcomingHoliday } from '../../models/attendance.model';

// Helper to generate attendance data (same logic as React)
function generateAttendanceData(month: Date): AttendanceDay[] {
  const startDate = new Date(month.getFullYear(), month.getMonth() - 1, 27);
  const endDate = new Date(month.getFullYear(), month.getMonth(), 26);
  const days: AttendanceDay[] = [];
  const current = new Date(startDate);

  const getBreaksAndAllowances = (seed: number): { breaks: AttendanceBreak[]; allowances: string[] } => {
    const breaks: AttendanceBreak[] = [];
    const allowances: string[] = [];
    breaks.push({ type: 'Lunch', outTime: '01:02:20 PM', inTime: '02:11:22 PM', duration: '01H 07M' });
    if (seed % 3 === 0) {
      breaks.push({ type: 'Tiffin', outTime: '06:03:10 PM', inTime: '06:31:45 PM', duration: '00H 35M' });
      allowances.push('(01) TIFFIN ALLOWANCE RECODED');
    }
    if (seed % 5 === 0) {
      breaks.push({ type: 'Night', outTime: '12:03:10 AM', inTime: '01:11:22 AM', duration: '01H 07M' });
      allowances.push('(01) NIGHT ALLOWANCE RECODED');
    }
    return { breaks, allowances };
  };

  while (current <= endDate) {
    const d = new Date(current);
    const dayOfWeek = d.getDay();
    const dateNum = d.getDate();
    const monthNum = d.getMonth();

    // Holidays
    if ((monthNum === 0 && dateNum === 26) || (monthNum === 1 && dateNum === 14) || (monthNum === 1 && dateNum === 21)) {
      days.push({ date: d, status: 'Holiday' });
      current.setDate(current.getDate() + 1);
      continue;
    }
    // Weekends
    if (dayOfWeek === 0 || dayOfWeek === 6) {
      days.push({ date: d, status: 'Weekend' });
      current.setDate(current.getDate() + 1);
      continue;
    }

    const seed = d.getFullYear() * 10000 + (monthNum + 1) * 100 + dateNum;
    const rand = seed % 17;

    if (rand === 0) {
      days.push({ date: d, status: 'Absent' });
    } else if (rand === 1) {
      days.push({ date: d, status: 'Leave', leaveType: 'Sick Leave' });
    } else if (rand === 3) {
      days.push({ date: d, status: 'Leave', leaveType: 'Casual Leave' });
    } else if (rand === 4) {
      days.push({ date: d, status: 'Remote', inTime: '09:00:00 AM', outTime: '06:00:00 PM', workHrs: '09H 00M' });
    } else if (rand === 5) {
      days.push({ date: d, status: 'Tour' });
    } else if (rand === 6) {
      const { breaks, allowances } = getBreaksAndAllowances(seed);
      days.push({
        date: d, status: 'Late',
        inTime: '09:40:22 AM', outTime: '06:15:10 PM', workHrs: '08H 35M',
        overtime: '00H 20M', otApproval: '00H 00M', excessOt: '00H 20M',
        breaks, allowances
      });
    } else {
      const { breaks, allowances } = getBreaksAndAllowances(seed);
      const hasOT = seed % 2 === 0;
      days.push({
        date: d, status: 'Present',
        inTime: '08:01:40 AM',
        outTime: hasOT ? '04:10:33 AM +1' : '05:30:10 PM',
        workHrs: hasOT ? '13H 10M' : '09H 28M',
        overtime: hasOT ? '10H 05M' : undefined,
        otApproval: hasOT ? '03H 00M' : undefined,
        excessOt: hasOT ? '07H 05M' : undefined,
        isActive: dateNum === 13 && monthNum === 1,
        breaks, allowances
      });
    }
    current.setDate(current.getDate() + 1);
  }
  return days;
}

// Mock team leads data
const initialTeamLeads: TeamLead[] = [
  {
    id: '1', name: 'Robert Fox', role: 'Head of Design', status: 'Present', location: 'Cabin 101', inTime: '08:55 AM',
    avatar: 'assets/avatars/robert-fox.png',
    members: [
      { id: '1-1', name: 'Esther Howard', role: 'Senior Designer', status: 'Present', inTime: '09:00 AM', outTime: '06:00 PM', currentTask: 'Q1 Roadmap Planning', progress: 75, efficiency: 94, location: 'Office 4B', lastActive: 'Just now' },
      { id: '1-2', name: 'Jenny Wilson', role: 'Designer', status: 'Meeting', inTime: '09:30 AM', outTime: '06:30 PM', currentTask: 'Design System Audit', progress: 55, efficiency: 88, location: 'Conf Room A', lastActive: '15m ago' },
      { id: '1-3', name: 'Guy Hawkins', role: 'UX Researcher', status: 'Remote', inTime: '09:00 AM', outTime: '06:00 PM', currentTask: 'User Testing Analysis', progress: 88, efficiency: 92, location: 'Home (NYC)', lastActive: '2m ago' },
      { id: '1-4', name: 'Ralph Edwards', role: 'Illustrator', status: 'Offline', inTime: '--:--', outTime: '--:--', currentTask: '-', progress: 0, efficiency: 0, location: '-', lastActive: 'Yesterday' },
    ]
  },
  {
    id: '2', name: 'Cody Fisher', role: 'Head of Engineering', status: 'Meeting', location: 'Board Room', inTime: '09:15 AM',
    avatar: 'assets/avatars/cody-fisher.png',
    members: [
      { id: '2-1', name: 'Devon Lane', role: 'Senior Developer', status: 'Present', inTime: '09:00 AM', outTime: '06:00 PM', currentTask: 'Refactoring Auth Flow', progress: 80, efficiency: 96, location: 'Office 2A', lastActive: 'Just now' },
      { id: '2-2', name: 'Courtney Henry', role: 'Developer', status: 'Late', inTime: '10:15 AM', outTime: '07:15 PM', currentTask: 'Bug Fixes #402', progress: 40, efficiency: 85, location: 'Office 2A', lastActive: '5m ago' },
      { id: '2-3', name: 'Cameron Williamson', role: 'Developer', status: 'Remote', inTime: '08:55 AM', outTime: '05:55 PM', currentTask: 'API Integration', progress: 92, efficiency: 91, location: 'Home (LDN)', lastActive: '1m ago' },
    ]
  },
  {
    id: '3', name: 'Jerome Bell', role: 'QA Manager', status: 'Remote', location: 'Home', inTime: '08:30 AM',
    avatar: 'assets/avatars/jerome-bell.png',
    members: [
      { id: '3-1', name: 'Kristin Watson', role: 'QA Lead', status: 'Present', inTime: '09:05 AM', outTime: '06:05 PM', currentTask: 'Release Testing', progress: 70, efficiency: 98, location: 'Office 3C', lastActive: '10m ago' },
      { id: '3-2', name: 'Jacob Jones', role: 'QA Analyst', status: 'Offline', inTime: '--:--', outTime: '--:--', currentTask: '-', progress: 0, efficiency: 0, location: '-', lastActive: '2d ago' },
    ]
  },
];

@Injectable({ providedIn: 'root' })
export class AttendanceService {
  private _currentMonth = signal<Date>(new Date(2026, 1, 1));
  private _attendanceData = signal<AttendanceDay[]>([]);
  private _leadsData = signal<TeamLead[]>(initialTeamLeads);
  private _pendingRequests = signal<PendingRequest[]>([
    { id: 1, type: 'Sick Leave (1 Day)', pending: 'Sarah Jenkins', time: '1 day', color: 'text-orange-500 bg-orange-500/10' },
    { id: 2, type: 'Missed Punch', pending: 'Mike Ross', time: '2 days', color: 'text-rose-500 bg-rose-500/10' },
  ]);
  private _leaveBalance = signal<LeaveBalance[]>([
    { type: 'Casual Leave', used: 8, total: 12, color: 'bg-blue-500' },
    { type: 'Sick Leave', used: 8, total: 10, color: 'bg-rose-400' },
    { type: 'Privilege Leave', used: 18, total: 18, color: 'bg-emerald-400' },
  ]);
  private _upcomingHolidays = signal<UpcomingHoliday[]>([
    { month: 'JAN', day: '26', name: 'Republic Day', weekday: 'Monday' },
    { month: 'FEB', day: '14', name: "Valentine's Day", weekday: 'Saturday' },
    { month: 'FEB', day: '21', name: 'Intl. Mother Language Day', weekday: 'Saturday' },
    { month: 'MAR', day: '20', name: 'Eid-ul-Fitr', weekday: 'Friday' },
  ]);

  constructor() {
    this.generateDataForCurrentMonth();
  }

  private generateDataForCurrentMonth(): void {
    this._attendanceData.set(generateAttendanceData(this._currentMonth()));
  }

  get currentMonth() {
    return this._currentMonth.asReadonly();
  }

  get attendanceData() {
    return this._attendanceData.asReadonly();
  }

  get leadsData() {
    return this._leadsData.asReadonly();
  }

  get pendingRequests() {
    return this._pendingRequests.asReadonly();
  }

  get leaveBalance() {
    return this._leaveBalance.asReadonly();
  }

  get upcomingHolidays() {
    return this._upcomingHolidays.asReadonly();
  }

  setCurrentMonth(date: Date): void {
    this._currentMonth.set(date);
    this.generateDataForCurrentMonth();
  }

  // Real-time status update simulation
  startLiveUpdates(): void {
    setInterval(() => {
      const leads = this._leadsData();
      const statuses: Array<TeamMember['status']> = ['Present', 'Meeting', 'Remote', 'Offline', 'Late'];
      const updated = leads.map(lead => ({
        ...lead,
        members: lead.members.map((member: any) => {
          if (Math.random() > 0.9) {
            const newStatus = statuses[Math.floor(Math.random() * statuses.length)];
            return { ...member, status: newStatus };
          }
          return member;
        })
      }));
      this._leadsData.set(updated);
    }, 5000);
  }
}