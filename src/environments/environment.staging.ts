export const environment = {
  production: false,
  apiUrl: 'https://staging-api.weavogo.com/api',
  apiVersion: 'v1',
  timeout: 30000,
  retryAttempts: 3,
  retryDelay: 1000,
  features: {
    mockApi: false,
    logging: true,
  },
};
