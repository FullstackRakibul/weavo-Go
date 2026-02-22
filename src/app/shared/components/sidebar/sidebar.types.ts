export type ModuleId =
    | 'hcm'
    | 'merchandising'
    | 'sample_dev'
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
    | 'mis';


export interface Module {
    id: ModuleId;
    name: string;
    label: string;
    description: string;
    icon: any;
}

export interface Tab {
    id: string;
    title: string;
    description?: string;
    breadcrumbs?: string[];
    breadcrumbIcons?: any[];
    moduleId: ModuleId | null;
}

export interface NavItem {
    id: string;
    label: string;
    description?: string;
    icon: any;
    children?: NavItem[];
    badge?: string;
}
