import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { Payroll } from '../models/payroll.model';

@Injectable({
  providedIn: 'root'
})
export class PayrollService {
  getPayrollByEmployee(employeeId: string): Observable<Payroll[]> {
    return of([]);
  }
}
