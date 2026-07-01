export const environment = {
  production: false,
  apiUrl: 'https://api.hameemgroup.com:9090/api',
  apiVersion: 'v1',
  timeout: 30000,
  retryAttempts: 3,
  retryDelay: 1000,
  features: {
    mockApi: false,
    logging: true,
  },

  // RabbitIC AI Backend
  aiApiUrl: 'http://162.168.61.41:5274/api',
  aiUsername: 'weavo-user',
  aiSecret: 'weavo-secret',
};
