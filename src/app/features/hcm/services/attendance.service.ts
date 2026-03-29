import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { Attendance } from '../models/attendance.model';

@Injectable({
  providedIn: 'root'
})
export class AttendanceService {
  getAttendanceByEmployee(employeeId: string): Observable<Attendance[]> {
    return of([]);
  }
}
