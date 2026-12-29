import { defineConfig } from 'vite';

export default defineConfig({
  envDir: '..',
  server: {
    proxy: {
      '/api': 'http://localhost:4000',
    },
  },
});
