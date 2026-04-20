/**
 * Production Module Models
 * Defines interfaces for production-related entities
 */

export interface ProductionOrder {
  id: string;
  orderNumber: string;
  buyer: string;
  style: string;
  quantity: number;
  completedQuantity: number;
  status: 'pending' | 'in-progress' | 'completed' | 'on-hold' | 'cancelled';
  startDate: string;
  dueDate: string;
  completedDate?: string;
  priority?: 'low' | 'medium' | 'high' | 'urgent';
}

export interface WorkProgress {
  id: string;
  orderId: string;
  lineId: string;
  operatorId: string;
  startTime: string;
  endTime?: string;
  quantity: number;
  defects: number;
  status: 'in-progress' | 'completed' | 'paused';
  efficiency: number; // percentage
}

export interface ProductionLine {
  id: string;
  name: string;
  lineNumber: string;
  capacity: number;
  status: 'active' | 'inactive' | 'maintenance';
  supervisor?: string;
  operatorsCount: number;
  currentOrder?: string;
  efficiency: number;
}

export interface Bundle {
  id: string;
  bundleNumber: string;
  orderId: string;
  quantity: number;
  status: 'created' | 'quality-checked' | 'packed' | 'shipped';
  location: string;
  createdDate: string;
  lastUpdated: string;
}

export interface Operator {
  id: string;
  employeeId: string;
  name: string;
  lineId: string;
  department: string;
  skill_level: 'beginner' | 'intermediate' | 'expert';
  efficiency: number; // percentage
  totalProduction: number;
  defectRate: number;
  status: 'active' | 'on-leave' | 'sick' | 'inactive';
}

export interface ProductionDefect {
  id: string;
  bundleId: string;
  orderId: string;
  defectType: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  reportedBy: string;
  reportedDate: string;
  resolvedDate?: string;
  status: 'open' | 'in-progress' | 'resolved' | 'closed';
}

export interface LineEfficiency {
  lineId: string;
  date: string;
  plannedProduction: number;
  actualProduction: number;
  efficiency: number;
  downtime: number; // in minutes
  downreason?: string;
}
