import { Injectable, signal } from '@angular/core';
import { ServiceStatus } from '../../models/administration.model';

const MOCK_SERVICES: ServiceStatus[] = [
  { id: 'api', name: 'API Gateway', status: 'operational', latency: '24ms', uptime: '99.99%', iconType: 'globe' },
  { id: 'db', name: 'Primary Database', status: 'operational', latency: '12ms', uptime: '99.99%', iconType: 'database' },
  { id: 'auth', name: 'Authentication Services', status: 'operational', latency: '45ms', uptime: '99.95%', iconType: 'shield' },
  { id: 'storage', name: 'Object Storage', status: 'operational', latency: '89ms', uptime: '99.99%', iconType: 'server' },
  { id: 'workers', name: 'Background Workers', status: 'degraded', latency: '150ms', uptime: '98.50%', iconType: 'activity' },
];

@Injectable({ providedIn: 'root' })
export class SystemStatusService {
  private servicesSignal = signal<ServiceStatus[]>(MOCK_SERVICES);
  readonly services = this.servicesSignal.asReadonly();

  getOperationalCount(): number {
    return this.servicesSignal().filter(s => s.status === 'operational').length;
  }

  getTotalCount(): number {
    return this.servicesSignal().length;
  }
}
