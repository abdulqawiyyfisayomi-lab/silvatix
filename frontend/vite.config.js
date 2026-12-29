import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  base: './',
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
        account: resolve(process.cwd(), 'frontend/account.html'),
        admin: resolve(process.cwd(), 'frontend/admin.html'),
        forgotPassword: resolve(process.cwd(), 'frontend/forgot-password.html'),
        resetPassword: resolve(process.cwd(), 'frontend/reset-password.html'),
        event: resolve(process.cwd(), 'frontend/event.html'),
      },
    },
  },
  server: {
    proxy: {
      '/api': 'http://localhost:4000',
    },
  },
});
