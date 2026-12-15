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

  // Mail Console: issue mail clients, edit templates, configure the mailing API
  mailConsole: {
    /** mail-api, called directly by the API console (no WeavoGo auth). */
    apiBaseUrl: 'http://localhost:5290',
    /** Proxy to mail-api for the admin screens (WeavoGo login token). */
    adminBaseUrl: '/api/oddity/mail',
    /**
     * Serve both APIs from an in-memory stand-in inside the browser.
     * Turn off once mail-api and the admin proxy are running.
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
