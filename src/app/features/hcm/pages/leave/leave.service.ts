import { Injectable } from '@angular/core';
import { signal } from '@angular/core';

export interface LeaveRequest {
  id: number;
  employeeId: number;
  startDate: string;
  endDate: string;
  type: string;
  status: 'Pending' | 'Approved' | 'Rejected';
}

@Injectable({ providedIn: 'root' })
export class LeaveService {
  private readonly _requests = signal<LeaveRequest[]>([]);
  readonly requests = this._requests.asReadonly();

  constructor() {
    this._requests.set([
      { id: 1, employeeId: 1, startDate: '2024-02-10', endDate: '2024-02-12', type: 'Annual', status: 'Approved' }
    ]);
  }
}
