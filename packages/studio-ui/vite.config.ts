import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 4321,
    host: '127.0.0.1',
    proxy: {
      '/api': 'http://127.0.0.1:4322',
      '/projects': 'http://127.0.0.1:4322',
      '/assets': 'http://127.0.0.1:4322',
      '/ws': {
        target: 'ws://127.0.0.1:4322',
        ws: true,
      },
    },
  },
});
