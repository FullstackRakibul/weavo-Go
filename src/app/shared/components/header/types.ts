import { ModuleId } from '../sidebar/sidebar.types';

export interface Tab {
    id: string;
    title: string;
    description?: string;
    breadcrumbs?: string[];
    breadcrumbIcons?: any[];
    moduleId: ModuleId;
}

export interface Comment {
    id: number;
    author: string;
    role: 'user' | 'system';
    content: string;
    timestamp: string;
}

export interface IssueTopic {
    id: number;
    orderId: string;
    title: string;
    priority: 'high' | 'medium' | 'low';
    status: 'active' | 'resolved';
    department: string;
    lastUpdate: string;
    unread: boolean;
    comments: Comment[];
}

export interface AppNotification {
    id: number;
    title: string;
    description: string;
    time: string;
    timestamp: number;
    read: boolean;
    pinned: boolean;
    archived: boolean;
    type: 'info' | 'warning' | 'error' | 'success' | 'approval';
    category: 'order' | 'quality' | 'hr' | 'inventory' | 'system' | 'finance' | 'shipping';
    actionable?: boolean;
    actionTaken?: 'approved' | 'rejected' | null;
    source?: string;
}

export interface Announcement {
    id: number;
    title: string;
    content: string;
    date: string;
    author: string;
    type: 'order' | 'event' | 'general' | 'alert';
    priority: 'normal' | 'high';
}


export interface FavoritePage {
    title: string;
    module: ModuleId;
    link: string;
}

export interface Module {
    id: ModuleId;
    label: string;
    description?: string;
    icon?: any;
}

export interface UserProfile {
    name: string;
    role: string;
    roles?: string[];
    units?: string[];
    directPermissions?: string[];
    jobTitle?: string;
    email: string;
    image: string;
    employeeId: string;
}

export type TicketStatus = 'open' | 'answered' | 'closed';
export type TicketCategory = 'knowledge' | 'issue' | 'how-to' | 'policy' | 'technical';

export interface AIMessage {
    id: number;
    role: 'user' | 'ai';
    content: string;
    timestamp: string;
}

export interface AITicket {
    id: string;
    title: string;
    category: TicketCategory;
    status: TicketStatus;
    messages: AIMessage[];
    createdAt: string;
    updatedAt: string;
    pinned?: boolean;
    archived?: boolean;
}