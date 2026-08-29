export const environment = {
  production: false,
  apiUrl: 'https://api.hameemgroup.com:9090/api',
  // apiUrl: 'http://localhost:5042/api',
  apiVersion: 'v1',
  timeout: 30000,
  retryAttempts: 3,
  retryDelay: 1000,
  features: {
    mockApi: false,
    logging: true,
  },

  // RabbitIC AI Backend
  aiApiUrl: 'http://localhost:5274/api',
  aiUsername: 'weavo-secret',
  aiSecret: 'weavo-secret',
};
