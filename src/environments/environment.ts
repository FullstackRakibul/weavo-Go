export const environment = {
  production: false,
  apiUrl: 'http://localhost:5042/api',
  // apiUrl: 'https://api.hameemgroup.com:9090/api',
  apiVersion: 'v1',
  timeout: 30000,
  retryAttempts: 3,
  retryDelay: 1000,
  features: {
    mockApi: false,
    logging: true,
  },
};
