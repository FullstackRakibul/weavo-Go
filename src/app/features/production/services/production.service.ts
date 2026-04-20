import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseApiService } from '../../../core/services/api/base-api.service';
import { HttpService } from '../../../core/services/api/http.service';
import { API_ENDPOINTS } from '../../../core/constants/api-endpoints.const';
import {
  ProductionOrder,
  WorkProgress,
  ProductionLine,
  Bundle,
  Operator,
  ProductionDefect,
  LineEfficiency,
} from '../models/production.models';

@Injectable({ providedIn: 'root' })
export class ProductionService extends BaseApiService<ProductionOrder> {
  private http = inject(HttpService);

  protected getBaseEndpoint(): string {
    return API_ENDPOINTS.PRODUCTION.ORDERS;
  }

  protected getMockData(): ProductionOrder[] {
    return [
      {
        id: 'PO-001',
        orderNumber: 'PO-2024-001',
        buyer: 'H&M',
        style: 'ST-001',
        quantity: 5000,
        completedQuantity: 2500,
        status: 'in-progress',
        startDate: '2024-01-15',
        dueDate: '2024-02-15',
        priority: 'high',
      },
      {
        id: 'PO-002',
        orderNumber: 'PO-2024-002',
        buyer: 'Zara',
        style: 'ST-002',
        quantity: 3000,
        completedQuantity: 1500,
        status: 'in-progress',
        startDate: '2024-01-20',
        dueDate: '2024-02-20',
        priority: 'medium',
      },
      {
        id: 'PO-003',
        orderNumber: 'PO-2024-003',
        buyer: 'Next',
        style: 'ST-003',
        quantity: 4000,
        completedQuantity: 0,
        status: 'pending',
        startDate: '2024-02-01',
        dueDate: '2024-03-01',
        priority: 'low',
      },
    ];
  }

  // Work Progress

  /**
   * Get work progress for orders
   */
  getWorkProgress(orderId?: string): Observable<WorkProgress[]> {
    return this.http.get<WorkProgress[]>(API_ENDPOINTS.PRODUCTION.WORK_PROGRESS, {
      orderId,
    });
  }

  /**
   * Get real-time work progress
   */
  getRealTimeProgress(lineId: string): Observable<WorkProgress[]> {
    return this.http.get<WorkProgress[]>(
      `${API_ENDPOINTS.PRODUCTION.WORK_PROGRESS}?lineId=${lineId}`
    );
  }

  // Production Lines

  /**
   * Get all production lines
   */
  getProductionLines(): Observable<ProductionLine[]> {
    return this.http.get<ProductionLine[]>(API_ENDPOINTS.PRODUCTION.LINES);
  }

  /**
   * Get line details by ID
   */
  getLineById(lineId: string): Observable<ProductionLine> {
    return this.http.get<ProductionLine>(
      API_ENDPOINTS.PRODUCTION.LINE_BY_ID(lineId)
    );
  }

  /**
   * Get line efficiency for a date range
   */
  getLineEfficiency(
    lineId: string,
    date?: string
  ): Observable<LineEfficiency[]> {
    return this.http.get<LineEfficiency[]>(
      `${API_ENDPOINTS.PRODUCTION.LINE_BY_ID(lineId)}/efficiency`,
      { date }
    );
  }

  /**
   * Update line status
   */
  updateLineStatus(
    lineId: string,
    status: 'active' | 'inactive' | 'maintenance',
    reason?: string
  ): Observable<{ message: string }> {
    return this.http.patch(
      API_ENDPOINTS.PRODUCTION.LINE_BY_ID(lineId),
      { status, reason }
    );
  }

  // Operators

  /**
   * Get operators for a line
   */
  getLineOperators(lineId: string): Observable<Operator[]> {
    return this.http.get<Operator[]>(
      `${API_ENDPOINTS.PRODUCTION.LINES}/${lineId}/operators`
    );
  }

  /**
   * Get operator performance
   */
  getOperatorPerformance(operatorId: string): Observable<Operator> {
    return this.http.get<Operator>(
      API_ENDPOINTS.PRODUCTION.OPERATOR_EFFICIENCY(operatorId)
    );
  }

  /**
   * Get operator's work history
   */
  getOperatorWorkHistory(operatorId: string): Observable<WorkProgress[]> {
    return this.http.get<WorkProgress[]>(
      `${API_ENDPOINTS.PRODUCTION.OPERATORS}/${operatorId}/work-history`
    );
  }

  // Bundles

  /**
   * Get bundles for an order
   */
  getOrderBundles(orderId: string): Observable<Bundle[]> {
    return this.http.get<Bundle[]>(
      `${API_ENDPOINTS.PRODUCTION.BUNDLES}?orderId=${orderId}`
    );
  }

  /**
   * Get bundle details
   */
  getBundleById(bundleId: string): Observable<Bundle> {
    return this.http.get<Bundle>(
      `${API_ENDPOINTS.PRODUCTION.BUNDLES}/${bundleId}`
    );
  }

  /**
   * Create bundle
   */
  createBundle(bundle: Omit<Bundle, 'id' | 'createdDate' | 'lastUpdated'>): Observable<Bundle> {
    return this.http.post<Bundle>(API_ENDPOINTS.PRODUCTION.BUNDLES, bundle);
  }

  /**
   * Update bundle status and location
   */
  updateBundleStatus(
    bundleId: string,
    status: string,
    location?: string
  ): Observable<{ message: string }> {
    return this.http.patch(
      `${API_ENDPOINTS.PRODUCTION.BUNDLES}/${bundleId}`,
      { status, location }
    );
  }

  // Quality & Defects

  /**
   * Get defects for an order
   */
  getOrderDefects(orderId: string): Observable<ProductionDefect[]> {
    return this.http.get<ProductionDefect[]>(
      `${API_ENDPOINTS.PRODUCTION.BUNDLES}/${orderId}/defects`
    );
  }

  /**
   * Report defect
   */
  reportDefect(defect: Omit<ProductionDefect, 'id' | 'reportedDate'>): Observable<ProductionDefect> {
    return this.http.post<ProductionDefect>(
      `${API_ENDPOINTS.PRODUCTION.BUNDLES}/report-defect`,
      defect
    );
  }

  /**
   * Resolve defect
   */
  resolveDefect(
    defectId: string,
    resolution: string
  ): Observable<{ message: string }> {
    return this.http.patch(
      `${API_ENDPOINTS.PRODUCTION.BUNDLES}/defects/${defectId}`,
      { status: 'resolved', resolution }
    );
  }

  // Dashboard & Analytics

  /**
   * Get production dashboard summary
   */
  getDashboardSummary(): Observable<{
    totalOrders: number;
    completedOrders: number;
    inProgressOrders: number;
    totalProduction: number;
    efficiency: number;
    defectRate: number;
  }> {
    return this.http.get(`${this.getBaseEndpoint()}/dashboard-summary`);
  }

  /**
   * Get production metrics for date range
   */
  getProductionMetrics(
    startDate: string,
    endDate: string
  ): Observable<Record<string, unknown>> {
    return this.http.get(
      `${this.getBaseEndpoint()}/metrics`,
      { startDate, endDate }
    );
  }
}
