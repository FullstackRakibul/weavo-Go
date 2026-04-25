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

  // Administration Module
  ADMIN: {
    USERS: '/admin/users',
    USER_BY_ID: (id: string) => `/admin/users/${id}`,
    USER_ROLES: (userId: string) => `/admin/users/${userId}/roles`,
    ROLES: '/admin/roles',
    ROLE_BY_ID: (id: string) => `/admin/roles/${id}`,
    ROLE_PERMISSIONS: (roleId: string) => `/admin/roles/${roleId}/permissions`,
    PERMISSIONS: '/admin/permissions',
    AUDIT_LOGS: '/admin/audit-logs',
    AUDIT_LOGS_FILTERED: (params: Record<string, string | number | boolean>) =>
      `/admin/audit-logs?${new URLSearchParams(
        Object.entries(params).map(([key, value]) => [key, value.toString()])
      ).toString()}`,
    SESSIONS: '/admin/sessions',
    SESSION_REVOKE: (sessionId: string) => `/admin/sessions/${sessionId}/revoke`,
    SYSTEM_STATUS: '/admin/system-status',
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
