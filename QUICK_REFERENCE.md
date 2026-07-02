/**
 * Quick Reference Guide - WeavoGo API Integration
 *
 * A fast reference for common tasks and patterns
 */

// ============================================================================
// INJECT SERVICES IN COMPONENTS
// ============================================================================

import { inject } from '@angular/core';
import { HcmService } from '../../services/hcm.service';

export class MyComponent {
  // Inject any feature service
  readonly hcmService = inject(HcmService);
  readonly adminService = inject(AdministrationService);
  readonly productionService = inject(ProductionService);
}

// ============================================================================
// ACCESS SERVICE STATE (Signals)
// ============================================================================

// Read-only signals
hcmService.items$;           // Current list of items
hcmService.loading$;         // Loading state (boolean)
hcmService.error$;           // Error message (string | null)

// Computed values
hcmService.count;            // Number of items
hcmService.hasItems;         // true/false if items exist
hcmService.isLoading;        // Same as loading$

// ============================================================================
// USE IN TEMPLATES (with track)
// ============================================================================

@if (hcmService.isLoading()) {
  <app-loading-spinner />
} @else if (hcmService.error()) {
  <p class="text-destructive">{{ hcmService.error() }}</p>
} @else {
  @for (item of hcmService.items$(); track item.id) {
    <div>{{ item.name }}</div>
  }
}

// ============================================================================
// CRUD OPERATIONS
// ============================================================================

// 1. Load all items into service state
hcmService.getAll();

// 2. Fetch single item by ID
hcmService.getById(id).subscribe(response => {
  const item = response.data;
});

// 3. Create new item
hcmService.create({
  firstName: 'John',
  lastName: 'Doe'
  // ... required fields
}).subscribe({
  next: (response) => console.log('Created:', response.data),
  error: (err) => console.error('Error:', err.message)
});

// 4. Update existing item
hcmService.update(itemId, {
  firstName: 'Jane',
  email: 'jane@example.com'
}).subscribe({
  next: (response) => console.log('Updated:', response.data),
  error: (err) => console.error('Error:', err.message)
});

// 5. Delete item
hcmService.delete(itemId).subscribe({
  next: () => console.log('Deleted'),
  error: (err) => console.error('Error:', err.message)
});

// 6. Clear service state
hcmService.reset();

// ============================================================================
// HCM SERVICE - COMMON OPERATIONS
// ============================================================================

// Employees - CRUD
hcmService.getAll();
hcmService.getById(employeeId);
hcmService.create(employeeData);
hcmService.update(employeeId, updates);
hcmService.delete(employeeId);

// Attendance
hcmService.getAttendanceRecords(employeeId, 'April');
hcmService.getAttendanceByDate('2024-04-20');

// Leave Management
hcmService.submitLeaveRequest({
  employeeId: 'emp-1',
  leaveType: 'annual',
  startDate: '2024-04-25',
  endDate: '2024-04-27',
  reason: 'Vacation'
});
hcmService.getLeaveRequests(employeeId);
hcmService.updateLeaveRequest(leaveId, 'approved');

// Payroll
hcmService.getPayrollRecords('April');
hcmService.processPayroll('April');

// Performance
hcmService.getEmployeePerformance(employeeId, 2024);
hcmService.submitPerformanceReview({
  employeeId: 'emp-1',
  reviewer: 'mgr-1',
  rating: 4,
  comments: 'Great performance'
});

// ============================================================================
// ADMINISTRATION SERVICE - COMMON OPERATIONS
// ============================================================================

// Users - CRUD
adminService.getAll();
adminService.getById(userId);
adminService.create(userData);
adminService.update(userId, updates);
adminService.delete(userId);

// User Roles
adminService.getUserRoles(userId);
adminService.assignRole(userId, roleId, businessUnitId);
adminService.removeRole(userId, assignmentId);

// Roles - CRUD
adminService.getAllRoles();
adminService.getRoleById(roleId);
adminService.createRole(roleData);
adminService.updateRole(roleId, updates);
adminService.deleteRole(roleId);

// Permissions
adminService.getRolePermissions(roleId);
adminService.updateRolePermissions(roleId, ['perm1', 'perm2']);
adminService.getAllPermissions();

// Audit Logs
adminService.getAuditLogs({
  module: 'hcm',
  userId: 'user-1',
  fromDate: '2024-04-01',
  toDate: '2024-04-30'
});
adminService.exportAuditLogs('csv', { module: 'hcm' });

// Sessions
adminService.getActiveSessions();
adminService.getUserSessions(userId);
adminService.revokeSession(sessionId);

// System Status
adminService.getSystemStatus();

// ============================================================================
// PRODUCTION SERVICE - COMMON OPERATIONS
// ============================================================================

// Orders - CRUD
productionService.getAll();
productionService.getById(orderId);
productionService.create(orderData);
productionService.update(orderId, updates);
productionService.delete(orderId);

// Work Progress
productionService.getWorkProgress(orderId);
productionService.getRealTimeProgress(lineId);

// Production Lines
productionService.getProductionLines();
productionService.getLineById(lineId);
productionService.getLineEfficiency(lineId, '2024-04-20');
productionService.updateLineStatus(lineId, 'maintenance', 'Oil change');

// Operators
productionService.getLineOperators(lineId);
productionService.getOperatorPerformance(operatorId);
productionService.getOperatorWorkHistory(operatorId);

// Bundles
productionService.getOrderBundles(orderId);
productionService.getBundleById(bundleId);
productionService.createBundle({
  bundleNumber: 'BND-001',
  orderId: 'order-1',
  quantity: 100
});
productionService.updateBundleStatus(bundleId, 'packed', 'Warehouse A');

// Quality & Defects
productionService.getOrderDefects(orderId);
productionService.reportDefect({
  bundleId: 'bnd-1',
  defectType: 'Color Mismatch',
  severity: 'high',
  description: 'Wrong dye batch',
  reportedBy: 'user-1'
});
productionService.resolveDefect(defectId, 'Re-dyed bundle');

// Dashboard
productionService.getDashboardSummary();
productionService.getProductionMetrics('2024-04-01', '2024-04-30');

// ============================================================================
// API ENDPOINTS REFERENCE
// ============================================================================

import { API_ENDPOINTS } from '../../constants/api-endpoints.const';

// Simple endpoints
API_ENDPOINTS.HCM.EMPLOYEES                    // /hcm/employees
API_ENDPOINTS.HCM.ATTENDANCE                   // /hcm/attendance
API_ENDPOINTS.HCM.LEAVE                        // /hcm/leave
API_ENDPOINTS.HCM.PAYROLL                      // /hcm/payroll
API_ENDPOINTS.HCM.PERFORMANCE                  // /hcm/performance

API_ENDPOINTS.ADMIN.USERS                      // /admin/users
API_ENDPOINTS.ADMIN.ROLES                      // /admin/roles
API_ENDPOINTS.ADMIN.PERMISSIONS                // /admin/permissions
API_ENDPOINTS.ADMIN.AUDIT_LOGS                 // /admin/audit-logs
API_ENDPOINTS.ADMIN.SESSIONS                   // /admin/sessions
API_ENDPOINTS.ADMIN.SYSTEM_STATUS              // /admin/system-status

API_ENDPOINTS.PRODUCTION.ORDERS                // /production/orders
API_ENDPOINTS.PRODUCTION.WORK_PROGRESS         // /production/work-progress
API_ENDPOINTS.PRODUCTION.LINES                 // /production/lines
API_ENDPOINTS.PRODUCTION.BUNDLES               // /production/bundles
API_ENDPOINTS.PRODUCTION.OPERATORS             // /production/operators

API_ENDPOINTS.INVENTORY.STOCK                  // /inventory/stock
API_ENDPOINTS.INVENTORY.MATERIAL_REQUESTS      // /inventory/material-requests
API_ENDPOINTS.QUALITY.INSPECTIONS              // /quality/inspections
API_ENDPOINTS.MERCHANDISING.BUYER_ORDERS       // /merchandising/buyer-orders

// Dynamic endpoints with parameters
API_ENDPOINTS.HCM.EMPLOYEE_BY_ID('emp-123')    // /hcm/employees/emp-123
API_ENDPOINTS.HCM.LEAVE_BY_ID('leave-456')     // /hcm/leave/leave-456
API_ENDPOINTS.ADMIN.USER_ROLES('user-1')       // /admin/users/user-1/roles
API_ENDPOINTS.ADMIN.ROLE_PERMISSIONS('role-1')  // /admin/roles/role-1/permissions
API_ENDPOINTS.PRODUCTION.OPERATOR_EFFICIENCY('op-1')  // /production/operators/op-1/efficiency

// ============================================================================
// HTTP SERVICE DIRECT USE (Low-level)
// ============================================================================

import { HttpService } from '../../../services/api/http.service';

private http = inject(HttpService);

// GET
http.get<MyType>('/endpoint', { param: 'value' }).subscribe(...);

// POST
http.post<MyType>('/endpoint', { body: 'data' }).subscribe(...);

// PUT
http.put<MyType>('/endpoint', { updated: 'data' }).subscribe(...);

// PATCH
http.patch<MyType>('/endpoint', { field: 'new-value' }).subscribe(...);

// DELETE
http.delete<MyType>('/endpoint').subscribe(...);

// Upload file
http.upload<MyType>('/upload', file, { metadata: 'data' }).subscribe(...);

// Download file
http.download('/endpoint', { param: 'value' }).subscribe(blob => {
  // Handle blob
});

// ============================================================================
// ENVIRONMENT SETTINGS
// ============================================================================

import { environment } from '../../../../environments/environment';

console.log(environment.production);              // true/false
console.log(environment.apiUrl);                 // Base API URL
console.log(environment.apiVersion);             // e.g., 'v1'
console.log(environment.timeout);                // Request timeout ms
console.log(environment.retryAttempts);          // Number of retries
console.log(environment.features.mockApi);       // Use mock data?
console.log(environment.features.logging);       // Log API calls?

// ============================================================================
// ERROR HANDLING
// ============================================================================

// Type of error object
interface ApiError {
  statusCode: number;  // e.g., 400, 401, 500
  message: string;     // User-friendly message
  error: string;       // Error code/type
  timestamp: string;   // ISO timestamp
  path: string;        // Request path
}

// Handle in component
service.getById(id).subscribe({
  next: (response) => {
    // Success - response.data contains actual data
    console.log(response.data);
  },
  error: (err: ApiError) => {
    // Error handling
    if (err.statusCode === 401) {
      // Unauthorized - handled by interceptor (redirects to login)
    } else if (err.statusCode === 403) {
      // Forbidden - user lacks permissions
      console.error('Access denied');
    } else if (err.statusCode === 404) {
      // Not found
      console.error('Resource not found');
    } else {
      // Other error
      console.error(err.message);
    }
  }
});

// ============================================================================
// RESPONSE FORMAT
// ============================================================================

// All API responses wrapped in ApiResponse<T>
interface ApiResponse<T> {
  success: boolean;      // true for success
  data: T;               // The actual data
  message?: string;      // Optional message
  timestamp: string;     // ISO date string
  statusCode: number;    // HTTP status
}

// Example response:
{
  success: true,
  data: {
    id: '1',
    firstName: 'John',
    lastName: 'Doe'
  },
  message: 'Success',
  timestamp: '2024-04-20T10:30:00Z',
  statusCode: 200
}

// ============================================================================
// COMPONENT TEMPLATE PATTERNS
// ============================================================================

// Pattern 1: List view
<div class="space-y-4">
  @if (service.isLoading()) {
    <p>Loading...</p>
  } @else if (service.error()) {
    <p class="text-red-500">{{ service.error() }}</p>
  } @else {
    @for (item of service.items$(); track item.id) {
      <div class="p-4 border">{{ item.name }}</div>
    }
  }
</div>

// Pattern 2: Detail view with form
<form [formGroup]="form" (ngSubmit)="onSubmit()">
  <input formControlName="firstName" />
  <input formControlName="email" />
  <button type="submit" [disabled]="isLoading()">
    {{ isLoading() ? 'Saving...' : 'Save' }}
  </button>
</form>

// Pattern 3: Action with loading state
<button (click)="onCreate()" [disabled]="service.isLoading()">
  {{ service.isLoading() ? 'Creating...' : 'Create' }}
</button>

// ============================================================================
// DEVELOPMENT WORKFLOW
// ============================================================================

// 1. Enable mock mode in development
export const environment = {
  features: {
    mockApi: true,      // ← Services return mock data
    logging: true       // ← Log API calls to console
  }
};

// 2. Component fetches data
ngOnInit() {
  this.service.getAll();  // Loads mock data into state
}

// 3. Template displays from signals
@for (item of service.items$(); track item.id) {
  <div>{{ item.name }}</div>
}

// 4. Switch to real backend
export const environment = {
  apiUrl: 'http://localhost:3000/api',  // ← Backend URL
  features: {
    mockApi: false,     // ← Use real API
    logging: false      // ← Disable logs
  }
};

// ============================================================================
// COMMON MISTAKES TO AVOID
// ============================================================================

// ❌ BAD: Hardcoded endpoint
this.http.get('/hcm/employees');

// ✅ GOOD: Use API_ENDPOINTS constant
this.http.get(API_ENDPOINTS.HCM.EMPLOYEES);

// ❌ BAD: No track in @for
@for (item of items) { ... }

// ✅ GOOD: Use track with unique ID
@for (item of items; track item.id) { ... }

// ❌ BAD: Ignore loading/error states
@if (items()) { ... }

// ✅ GOOD: Handle all states
@if (loading()) { Loading }
@else if (error()) { Error: {{ error() }} }
@else { Display data }

// ❌ BAD: No error handling
service.create(data).subscribe(response => { ... });

// ✅ GOOD: Handle both success and error
service.create(data).subscribe({
  next: (response) => { ... },
  error: (err) => { console.error(err); }
});

// ❌ BAD: Default change detection
@Component({ template: '...' })

// ✅ GOOD: Use OnPush strategy
@Component({
  template: '...',
  changeDetection: ChangeDetectionStrategy.OnPush
})

// ============================================================================
// USEFUL IMPORTS
// ============================================================================

import { Component, inject, signal, computed } from '@angular/core';
import { ChangeDetectionStrategy } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { HttpParams } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { HcmService } from '../../services/hcm.service';
import { AdministrationService } from '../../services/administration.service';
import { ProductionService } from '../../services/production.service';

import { HttpService } from '../../../services/api/http.service';
import { API_ENDPOINTS } from '../../../constants/api-endpoints.const';
import { environment } from '../../../../../environments/environment';

// ============================================================================
// QUICK CHECKLIST
// ============================================================================

// When creating a new component:
// ☐ Use standalone: true
// ☐ Use changeDetection: ChangeDetectionStrategy.OnPush
// ☐ Inject service with: readonly service = inject(ServiceClass)
// ☐ Call service.getAll() in ngOnInit()
// ☐ Access state with service.items$(), service.isLoading(), etc.
// ☐ Use @for...track for lists
// ☐ Handle loading and error states
// ☐ Use API_ENDPOINTS constants, not hardcoded strings
// ☐ Implement error handling in subscribe()
// ☐ Unsubscribe with takeUntilDestroyed() for long-running streams

export {};
