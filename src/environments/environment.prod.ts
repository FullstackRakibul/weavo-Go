export const environment = {
  production: true,
  apiUrl: 'https://api.hameemgroup.com:9090/api',
  apiVersion: 'v1',
  timeout: 30000,
  retryAttempts: 2,
  retryDelay: 1000,
  features: {
    mockApi: false,
    logging: false,
  },

  // RabbitIC AI Backend
  aiApiUrl: 'http://localhost:5274/api',
  aiUsername: 'weavo-secret',
  aiSecret: 'weavo-secret',
};
