import { Injectable } from '@angular/core';
import { signal } from '@angular/core';

export interface PayrollRecord {
  id: number;
  employeeId: number;
  month: string;
  amount: number;
}

@Injectable({ providedIn: 'root' })
export class PayrollService {
  private readonly _records = signal<PayrollRecord[]>([]);
  readonly records = this._records.asReadonly();

  constructor() {
    this._records.set([
      { id: 1, employeeId: 1, month: '2024-01', amount: 3000 }
    ]);
  }
}
