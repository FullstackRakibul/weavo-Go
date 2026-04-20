export const environment = {
  production: true,
  apiUrl: 'https://api.weavogo.com/api',
  apiVersion: 'v1',
  timeout: 30000,
  retryAttempts: 2,
  retryDelay: 1000,
  features: {
    mockApi: false,
    logging: false,
  },
};
