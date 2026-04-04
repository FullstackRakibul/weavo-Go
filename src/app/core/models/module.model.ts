export type ModuleId =
  | 'hcm'
  | 'merchandising'
  | 'sample_development'
  | 'production'
  | 'inventory'
  | 'supply_chain'
  | 'quality'
  | 'finance'
  | 'ie'
  | 'sales'
  | 'compliance'
  | 'administration'
  | 'projects'
  | 'mis'
  | 'office_docs';

export interface Module {
  id: ModuleId;
  name: string;
  label: string;
  description: string;
  icon: any;
}

export interface NavItem {
  id: string;
  label: string;
  description?: string;
  icon: any;
  children?: NavItem[];
  badge?: string;
  color?: string;
}

export interface Tab {
  id: string;
  title: string;
  description?: string;
  icon?: any;
  breadcrumbs?: string[];
  breadcrumbIcons?: any[];
  moduleId: ModuleId | null;
  path?: string; 
}
