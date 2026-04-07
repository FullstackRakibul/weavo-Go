import { Injectable, signal } from '@angular/core';
import { ServiceStatus } from '../../models/administration.model';

export interface SystemMetric {
  label: string;
  value: string;
  change: string;
  trend: 'up' | 'down' | 'stable';
}

const MOCK_SERVICES: ServiceStatus[] = [
  { id: 'srv1', name: 'API Gateway', status: 'operational', latency: '45ms', uptime: '99.98%', icon: null },
  { id: 'srv2', name: 'Authentication Service', status: 'operational', latency: '32ms', uptime: '99.99%', icon: null },
  { id: 'srv3', name: 'Database Cluster', status: 'operational', latency: '12ms', uptime: '99.95%', icon: null },
  { id: 'srv4', name: 'File Storage', status: 'degraded', latency: '230ms', uptime: '98.50%', icon: null },
  { id: 'srv5', name: 'Email Service', status: 'operational', latency: '85ms', uptime: '99.90%', icon: null },
  { id: 'srv6', name: 'Background Workers', status: 'maintenance', latency: 'N/A', uptime: '95.00%', icon: null },
  { id: 'srv7', name: 'Search Engine', status: 'operational', latency: '28ms', uptime: '99.97%', icon: null },
  { id: 'srv8', name: 'CDN / Static Assets', status: 'operational', latency: '8ms', uptime: '99.99%', icon: null },
];

const MOCK_METRICS: SystemMetric[] = [
  { label: 'System Uptime', value: '99.94%', change: '+0.02%', trend: 'up' },
  { label: 'Avg Response Time', value: '48ms', change: '-5ms', trend: 'up' },
  { label: 'Active Users (24h)', value: '342', change: '+28', trend: 'up' },
  { label: 'Error Rate', value: '0.03%', change: '+0.01%', trend: 'down' },
];

@Injectable({ providedIn: 'root' })
export class SystemStatusService {
  private servicesSignal = signal<ServiceStatus[]>(MOCK_SERVICES);
  readonly services = this.servicesSignal.asReadonly();
  readonly metrics: SystemMetric[] = MOCK_METRICS;

  getOperationalCount(): number {
    return this.servicesSignal().filter(s => s.status === 'operational').length;
  }

  getTotalCount(): number {
    return this.servicesSignal().length;
  }
}
