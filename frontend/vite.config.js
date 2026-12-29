import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  envDir: '..',
  build: {
    rollupOptions: {
      input: {
        index: resolve(process.cwd(), 'frontend/index.html'),
        home: resolve(process.cwd(), 'frontend/home.html'),
        events: resolve(process.cwd(), 'frontend/events.html'),
        artists: resolve(process.cwd(), 'frontend/artists.html'),
        genres: resolve(process.cwd(), 'frontend/genres.html'),
        howItWorks: resolve(process.cwd(), 'frontend/how-it-works.html'),
        login: resolve(process.cwd(), 'frontend/login.html'),
        signup: resolve(process.cwd(), 'frontend/signup.html'),
        payment: resolve(process.cwd(), 'frontend/payment.html'),
      },
    },
  },
  server: {
    proxy: {
      '/api': 'http://localhost:4000',
    },
  },
});
