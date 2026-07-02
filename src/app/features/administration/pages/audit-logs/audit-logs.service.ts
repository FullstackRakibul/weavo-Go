import { Injectable, signal } from '@angular/core';
import { AuditLog } from '../../models/administration.model';

const MOCK_AUDIT_LOGS: AuditLog[] = [
  {
    id: 'log1', timestamp: '2025-04-07T09:15:00Z',
    user: { name: 'Alice Johnson', email: 'alice@weavo.com', role: 'Super Administrator' },
    action: 'Updated', module: 'Administration', resource: 'User Roles',
    details: 'Changed role for Bob Smith from Viewer to HR Manager in Denim Unit 1',
    status: 'success', ipAddress: '192.168.1.100', location: 'Dhaka, BD'
  },
  {
    id: 'log2', timestamp: '2025-04-07T08:45:00Z',
    user: { name: 'Bob Smith', email: 'bob@weavo.com', role: 'HR Manager' },
    action: 'Created', module: 'HCM', resource: 'Employee Record',
    details: 'Created new employee profile for Rahim Khan (EMP-2025-0456)',
    status: 'success', ipAddress: '192.168.1.105', location: 'Gazipur, BD'
  },
  {
    id: 'log3', timestamp: '2025-04-07T08:30:00Z',
    user: { name: 'Charlie Brown', email: 'charlie@weavo.com', role: 'Production Manager' },
    action: 'Deleted', module: 'Production', resource: 'Work Order',
    details: 'Deleted draft work order WO-2025-0089',
    status: 'warning', ipAddress: '192.168.2.50', location: 'Tongi, BD'
  },
  {
    id: 'log4', timestamp: '2025-04-06T17:20:00Z',
    user: { name: 'Diana Prince', email: 'diana@weavo.com', role: 'Pending' },
    action: 'Login Failed', module: 'Authentication', resource: 'Login',
    details: 'Failed login attempt — invalid credentials (3rd attempt)',
    status: 'failure', ipAddress: '10.0.0.45', location: 'Dhaka, BD'
  },
  {
    id: 'log5', timestamp: '2025-04-06T16:00:00Z',
    user: { name: 'Alice Johnson', email: 'alice@weavo.com', role: 'Super Administrator' },
    action: 'Updated', module: 'Administration', resource: 'System Settings',
    details: 'Enabled two-factor authentication for all admin accounts',
    status: 'success', ipAddress: '192.168.1.100', location: 'Dhaka, BD'
  },
  {
    id: 'log6', timestamp: '2025-04-06T14:10:00Z',
    user: { name: 'Bob Smith', email: 'bob@weavo.com', role: 'HR Manager' },
    action: 'Exported', module: 'HCM', resource: 'Payroll Report',
    details: 'Exported March 2025 payroll report for Denim Unit 1 (145 employees)',
    status: 'success', ipAddress: '192.168.1.105', location: 'Gazipur, BD'
  },
  {
    id: 'log7', timestamp: '2025-04-06T11:30:00Z',
    user: { name: 'Charlie Brown', email: 'charlie@weavo.com', role: 'Production Manager' },
    action: 'Created', module: 'Production', resource: 'Production Plan',
    details: 'Created Q2 2025 production plan for Knitting Unit',
    status: 'success', ipAddress: '192.168.2.50', location: 'Tongi, BD'
  },
  {
    id: 'log8', timestamp: '2025-04-05T09:00:00Z',
    user: { name: 'Alice Johnson', email: 'alice@weavo.com', role: 'Super Administrator' },
    action: 'Created', module: 'Administration', resource: 'User Account',
    details: 'Created new user account for Diana Prince (pending activation)',
    status: 'success', ipAddress: '192.168.1.100', location: 'Dhaka, BD'
  },
];

@Injectable({ providedIn: 'root' })
export class AuditLogsService {
  private logsSignal = signal<AuditLog[]>(MOCK_AUDIT_LOGS);
  readonly logs = this.logsSignal.asReadonly();

  readonly modules = ['All', 'Administration', 'HCM', 'Production', 'Authentication', 'Merchandising'];
  readonly statuses = ['All', 'success', 'failure', 'warning'];
}
