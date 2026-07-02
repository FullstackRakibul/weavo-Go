import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { Employee } from '../models/employee.model';

@Injectable({
  providedIn: 'root'
})
export class EmployeeService {
  private mockEmployees: Employee[] = [
    {
      id: 'EMP001',
      name: 'John Doe',
      designation: 'Senior Software Engineer',
      department: 'Technology',
      email: 'john.doe@weavo.com',
      phone: '+880 1234 567890',
      joiningDate: new Date('2022-01-15'),
      status: 'Active'
    },
    {
      id: 'EMP002',
      name: 'Jane Smith',
      designation: 'Product Manager',
      department: 'Management',
      email: 'jane.smith@weavo.com',
      phone: '+880 0987 654321',
      joiningDate: new Date('2021-06-20'),
      status: 'Active'
    }
  ];

  getEmployees(): Observable<Employee[]> {
    return of(this.mockEmployees);
  }

  getEmployeeById(id: string): Observable<Employee | undefined> {
    return of(this.mockEmployees.find(e => e.id === id));
  }
}
