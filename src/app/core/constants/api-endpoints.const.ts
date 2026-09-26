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
    /** Employee Directory (paged) — Calcifer `Employee View Directory`. */
    EMPLOYEE_DIRECTORY: '/employees/view-directory',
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
  // Blueprint: /api/v1/rbac/administration/* (HttpService prepends baseUrl/version)
  ADMINISTRATION: {
    // Overview
    OVERVIEW_STATS: '/rbac/administration/overview/stats',

    // Permissions catalog
    PERMISSIONS: '/rbac/administration/permissions',
    PERMISSION_BY_ID: (id: number) => `/rbac/administration/permissions/${id}`,

    // Roles
    ROLES: '/rbac/administration/roles',
    ROLE_BY_ID: (id: string) => `/rbac/administration/roles/${id}`,

    // Role → Permissions
    ROLE_PERMISSIONS: (roleId: string) => `/rbac/administration/roles/${roleId}/permissions`,
    ASSIGN_ROLE_PERMISSION: (roleId: string) => `/rbac/administration/roles/${roleId}/permissions`,
    REMOVE_ROLE_PERMISSION: (roleId: string, permissionId: number) =>
      `/rbac/administration/roles/${roleId}/permissions/${permissionId}`,

    // Users
    USERS: '/rbac/administration/users',
    USER_BY_ID: (id: string) => `/rbac/administration/users/${id}`,

    // User → Unit Roles
    USER_UNIT_ROLES: (userId: string) => `/rbac/administration/users/${userId}/unit-roles`,
    ASSIGN_UNIT_ROLE: (userId: string) => `/rbac/administration/users/${userId}/unit-roles`,
    REVOKE_UNIT_ROLE: (userId: string) => `/rbac/administration/users/${userId}/unit-roles/revoke`,

    // User → Direct Permissions
    USER_DIRECT_PERMISSIONS: (userId: string) =>
      `/rbac/administration/users/${userId}/direct-permissions`,
    SET_DIRECT_PERMISSION: (userId: string) =>
      `/rbac/administration/users/${userId}/direct-permissions`,
    REMOVE_DIRECT_PERMISSION: (userId: string, permissionId: number) =>
      `/rbac/administration/users/${userId}/direct-permissions/${permissionId}`,

    // User → Effective Permissions (combined roles + direct)
    USER_PERMISSIONS_SUMMARY: (userId: string) =>
      `/rbac/administration/users/${userId}/permissions`,

    // Org Units
    ORG_UNITS: '/rbac/administration/org-units',
    ORG_UNITS_TREE: '/rbac/administration/org-units/tree',
    ORG_UNIT_BY_ID: (id: number) => `/rbac/administration/org-units/${id}`,

    // Audit Logs
    AUDIT_LOGS: '/rbac/administration/audit-logs',
    AUDIT_LOG_EXPORT: '/rbac/administration/audit-logs/export',

    // Active Sessions
    SESSIONS: '/rbac/administration/sessions',
    SESSION_REVOKE: (sessionId: string) => `/rbac/administration/sessions/${sessionId}/revoke`,
    SESSION_REVOKE_ALL: '/rbac/administration/sessions/revoke-all',

    // System Status
    SYSTEM_STATUS: '/rbac/administration/system-status',

    // Legacy aliases (backward compat)
    USER_ROLES: (userId: string) => `/rbac/administration/users/${userId}/unit-roles`,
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
    MATERIAL_REQUEST_BY_ID: (id: string) => `/inventory/material-requests/${id}`,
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

  // AI Module (RabbitIC backend — uses separate base URL)
  AI: {
    AUTH_LOGIN: '/auth/login',
    MODELS: '/models',
    CONVERSATIONS: '/conversations',
    CONVERSATION_BY_ID: (id: number) => `/conversations/${id}`,
    CHAT: '/chat',
  },
};
