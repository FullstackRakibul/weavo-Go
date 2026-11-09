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

  // RabbitIC AI Backend
  aiApiUrl: 'http://localhost:5274/api',
  aiUsername: 'weavo-secret',
  aiSecret: 'weavo-secret',
};
