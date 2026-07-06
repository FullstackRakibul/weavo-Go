/**
 * Static mock data — modules offered as one-click switch buttons
 * inside the profile panel. Ids must match the ModuleId union so the
 * buttons can call ModuleRegistryService.setActiveModule().
 */
import { Shirt, Users, Settings } from 'lucide-angular';
import { LucideIconType, ModuleId } from '../../core/models/module.model';

export interface MockModule {
  id: ModuleId;
  label: string;
  icon: LucideIconType;
  description: string;
}

export const MOCK_MODULES: MockModule[] = [
  {
    id: 'merchandising',
    label: 'Merchandising',
    icon: Shirt,
    description: 'Orders, costing & T&A',
  },
  {
    id: 'hcm',
    label: 'HCM',
    icon: Users,
    description: 'People & payroll',
  },
  {
    id: 'administration',
    label: 'Admin',
    icon: Settings,
    description: 'System & access control',
  },
];
