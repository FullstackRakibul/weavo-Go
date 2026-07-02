import { Injectable, signal } from '@angular/core';
import { ActiveSession } from '../../models/administration.model';

const MOCK_SESSIONS: ActiveSession[] = [
  {
    id: 's1', userId: 'u1',
    user: { name: 'Alice Johnson', email: 'alice@weavo.com', role: 'Super Administrator' },
    deviceType: 'desktop', deviceModel: 'Windows 11 Pro', browser: 'Chrome 124',
    ipAddress: '192.168.1.100', location: 'Dhaka, BD',
    loginTime: '2025-04-07T08:00:00Z', lastActive: '2025-04-07T09:45:00Z',
    status: 'active', isCurrent: true
  },
  {
    id: 's2', userId: 'u2',
    user: { name: 'Bob Smith', email: 'bob@weavo.com', role: 'HR Manager' },
    deviceType: 'desktop', deviceModel: 'macOS Sonoma', browser: 'Safari 17',
    ipAddress: '192.168.1.105', location: 'Gazipur, BD',
    loginTime: '2025-04-07T07:30:00Z', lastActive: '2025-04-07T09:40:00Z',
    status: 'active', isCurrent: false
  },
  {
    id: 's3', userId: 'u3',
    user: { name: 'Charlie Brown', email: 'charlie@weavo.com', role: 'Production Manager' },
    deviceType: 'mobile', deviceModel: 'iPhone 15 Pro', browser: 'Safari Mobile',
    ipAddress: '192.168.2.50', location: 'Tongi, BD',
    loginTime: '2025-04-07T06:15:00Z', lastActive: '2025-04-07T08:20:00Z',
    status: 'idle', isCurrent: false
  },
  {
    id: 's4', userId: 'u2',
    user: { name: 'Bob Smith', email: 'bob@weavo.com', role: 'HR Manager' },
    deviceType: 'tablet', deviceModel: 'iPad Air M2', browser: 'Safari 17',
    ipAddress: '10.0.0.88', location: 'Gazipur, BD',
    loginTime: '2025-04-06T14:00:00Z', lastActive: '2025-04-06T16:30:00Z',
    status: 'inactive', isCurrent: false
  },
  {
    id: 's5', userId: 'u1',
    user: { name: 'Alice Johnson', email: 'alice@weavo.com', role: 'Super Administrator' },
    deviceType: 'mobile', deviceModel: 'Samsung Galaxy S24', browser: 'Chrome Mobile',
    ipAddress: '10.0.0.12', location: 'Dhaka, BD',
    loginTime: '2025-04-07T07:00:00Z', lastActive: '2025-04-07T09:30:00Z',
    status: 'active', isCurrent: false
  },
];

@Injectable({ providedIn: 'root' })
export class ActiveSessionsService {
  private sessionsSignal = signal<ActiveSession[]>(MOCK_SESSIONS);
  readonly sessions = this.sessionsSignal.asReadonly();

  revokeSession(sessionId: string): void {
    this.sessionsSignal.update(sessions =>
      sessions.map(s => s.id === sessionId ? { ...s, status: 'inactive' as const } : s)
    );
  }

  revokeAllExceptCurrent(): void {
    this.sessionsSignal.update(sessions =>
      sessions.filter(s => s.isCurrent)
    );
  }
}
