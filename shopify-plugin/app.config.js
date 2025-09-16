import { defineConfig } from '@shopify/app-bridge/utilities';

export default defineConfig({
  app: {
    apiKey: process.env.SHOPIFY_API_KEY,
    host: process.env.SHOPIFY_APP_URL,
    forceRedirect: true,
  },
  theme: {
    colorScheme: 'light',
  },
  ui: {
    primaryColor: '#3B82F6',
    errorColor: '#EF4444',
    successColor: '#10B981',
  },
  features: {
    embedded: true,
    adminApi: true,
    storefrontApi: false,
  },
});