export interface Attendance {
  id: string;
  employeeId: string;
  date: Date;
  clockIn: string;
  clockOut: string;
  status: 'Present' | 'Absent' | 'Late';
}
