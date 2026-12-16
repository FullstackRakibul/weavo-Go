export const environment = {
  production: true,
  // apiUrl: 'http://localhost:5042/api',
  apiUrl: 'https://api.hameemgroup.com:9090/api',
  // apiUrl: 'http://192.168.61.41:5042/api',
  apiVersion: 'v1',
  timeout: 30000,
  retryAttempts: 3,
  retryDelay: 1000,
  features: {
    mockApi: false,
    logging: true,
  },

  // FTP Clients — file server (images / PDFs / videos)
  ftpApiBaseUrl: 'https://api.hameemgroup.com:9012',
  /** Files above this size get a warning in the upload dialog (bytes). */
  ftpUploadWarnBytes: 200 * 1024 * 1024,

  // Mail Console: issue mail clients, edit templates, send through Database Mail
  mailConsole: {
    /**
     * Calcifer's mail API (Features/MailConsole): client routes /mail/... and
     * admin routes /mail/admin/... on the same base.
     * Production: 'https://api.hameemgroup.com:9090/api/v1'.
     */
    apiBaseUrl: 'http://localhost:5042/api/v1',
    /**
     * Serve both APIs from an in-memory stand-in inside the browser.
     * Turn off once the mail API in Calcifer is ready.
     */
    mockApi: true,
    /** Login roles that may open Mail Console (case-insensitive). */
    allowedRoles: ['SUPERADMIN'],
  },

  // RabbitIC AI Backend
  aiApiUrl: 'http://localhost:5274/api',
  aiUsername: 'weavo-secret',
  aiSecret: 'weavo-secret',
};
