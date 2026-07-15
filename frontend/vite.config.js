import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    proxy: {
      // Lets the React dev server forward /api and slug redirects to Express
      // without dealing with CORS during local development.
      '/api': 'http://localhost:5000',
    },
  },
});
