export const API_ENDPOINTS = {
  // Auth Module
  AUTH: {
    LOGIN: '/auth/login',
    LOGOUT: '/auth/logout',
    REFRESH_TOKEN: '/auth/refresh',
    CHANGE_PASSWORD: '/auth/change-password',
    FORGOT_PASSWORD: '/auth/forgot-password',
    RESET_PASSWORD: '/auth/reset-password',
  },

  // HCM Module
  HCM: {
    EMPLOYEES: '/hcm/employees',
    EMPLOYEE_BY_ID: (id: string) => `/hcm/employees/${id}`,
    ATTENDANCE: '/hcm/attendance',
    ATTENDANCE_BY_DATE: (date: string) => `/hcm/attendance/${date}`,
    LEAVE: '/hcm/leave',
    LEAVE_BY_ID: (id: string) => `/hcm/leave/${id}`,
    PAYROLL: '/hcm/payroll',
    PAYROLL_PROCESS: '/hcm/payroll/process',
    PERFORMANCE: '/hcm/performance',
    PERFORMANCE_REVIEW: (id: string) => `/hcm/performance/${id}`,
  },

  // Administration Module — RBAC Engine
  ADMIN: {
    // Overview
    OVERVIEW_STATS: '/rbac/overview/stats',

    // Users
    USERS: '/rbac/admin/users',
    USER_BY_ID: (id: string) => `/rbac/admin/users/${id}`,

    // User → Unit Roles
    USER_UNIT_ROLES: (userId: string) => `/rbac/admin/users/${userId}/unit-roles`,
    ASSIGN_UNIT_ROLE: (userId: string) => `/rbac/admin/users/${userId}/unit-roles`,
    REVOKE_UNIT_ROLE: (userId: string) => `/rbac/users/${userId}/unit-roles/revoke`,

    // User → Direct Permissions
    USER_DIRECT_PERMISSIONS: (userId: string) => `/rbac/users/${userId}/direct-permissions`,
    SET_DIRECT_PERMISSION: (userId: string) => `/rbac/users/${userId}/direct-permissions`,
    REMOVE_DIRECT_PERMISSION: (userId: string, permissionId: number) =>
      `/rbac/users/${userId}/direct-permissions/${permissionId}`,

    // User → Effective Permissions (cached summary)
    USER_PERMISSIONS_SUMMARY: (userId: string) => `/rbac/users/${userId}/permissions`,

    // Roles
    ROLES: '/rbac/roles',
    ROLE_BY_ID: (id: string) => `/rbac/roles/${id}`,

    // Role → Permissions
    ROLE_PERMISSIONS: (roleId: string) => `/rbac/roles/${roleId}/permissions`,
    ASSIGN_ROLE_PERMISSION: (roleId: string) => `/rbac/roles/${roleId}/permissions`,
    REMOVE_ROLE_PERMISSION: (roleId: string, permissionId: number) =>
      `/rbac/roles/${roleId}/permissions/${permissionId}`,

    // Permissions catalog
    PERMISSIONS: '/rbac/permissions',
    PERMISSION_BY_ID: (id: number) => `/rbac/permissions/${id}`,

    // Org Units
    ORG_UNITS: '/rbac/org-units',
    ORG_UNIT_BY_ID: (id: number) => `/rbac/org-units/${id}`,
    ORG_UNITS_TREE: '/rbac/org-units/tree',

    // Audit Logs
    AUDIT_LOGS: '/rbac/audit-logs',
    AUDIT_LOG_EXPORT: '/rbac/audit-logs/export',

    // Active Sessions
    SESSIONS: '/rbac/sessions',
    SESSION_REVOKE: (sessionId: string) => `/rbac/sessions/${sessionId}/revoke`,
    SESSION_REVOKE_ALL: '/rbac/sessions/revoke-all',

    // System Status
    SYSTEM_STATUS: '/rbac/system-status',

    // Legacy aliases (backward compat)
    USER_ROLES: (userId: string) => `/rbac/users/${userId}/unit-roles`,
  },

  // Production Module
  PRODUCTION: {
    ORDERS: '/production/orders',
    ORDER_BY_ID: (id: string) => `/production/orders/${id}`,
    WORK_PROGRESS: '/production/work-progress',
    LINES: '/production/lines',
    LINE_BY_ID: (id: string) => `/production/lines/${id}`,
    BUNDLES: '/production/bundles',
    OPERATORS: '/production/operators',
    OPERATOR_EFFICIENCY: (id: string) => `/production/operators/${id}/efficiency`,
  },

  // Inventory Module
  INVENTORY: {
    STOCK: '/inventory/stock',
    STOCK_BY_ID: (id: string) => `/inventory/stock/${id}`,
    MATERIAL_REQUESTS: '/inventory/material-requests',
    MATERIAL_REQUEST_BY_ID: (id: string) =>
      `/inventory/material-requests/${id}`,
    RECEIVING: '/inventory/receiving',
    TRANSFERS: '/inventory/transfers',
    ADJUSTMENTS: '/inventory/adjustments',
  },

  // Quality Module
  QUALITY: {
    INSPECTIONS: '/quality/inspections',
    INSPECTION_BY_ID: (id: string) => `/quality/inspections/${id}`,
    DEFECTS: '/quality/defects',
    AUDIT_REPORTS: '/quality/audit-reports',
    CORRECTIVE_ACTIONS: '/quality/corrective-actions',
  },

  // Merchandising Module
  MERCHANDISING: {
    BUYER_ORDERS: '/merchandising/buyer-orders',
    ORDER_BY_ID: (id: string) => `/merchandising/buyer-orders/${id}`,
    COSTING: '/merchandising/costing',
    TNA: '/merchandising/tna',
    BOM: '/merchandising/bom',
  },

  // Reports Module
  REPORTS: {
    GENERATE: '/reports/generate',
    EXPORT: '/reports/export',
    SCHEDULED: '/reports/scheduled',
    CUSTOM: '/reports/custom',
  },
};
