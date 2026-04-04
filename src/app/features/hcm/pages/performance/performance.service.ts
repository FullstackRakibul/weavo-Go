import { Injectable } from '@angular/core';
import { signal } from '@angular/core';

export interface PerformanceReview {
  id: number;
  employeeId: number;
  period: string;
  rating: number;
  comments: string;
}

@Injectable({ providedIn: 'root' })
export class PerformanceService {
  private readonly _reviews = signal<PerformanceReview[]>([]);
  readonly reviews = this._reviews.asReadonly();

  constructor() {
    this._reviews.set([
      { id: 1, employeeId: 1, period: '2023', rating: 4, comments: 'Excellent' }
    ]);
  }
}
