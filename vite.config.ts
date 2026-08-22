import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // This app runs Vite in middleware mode behind Express. Disable HMR so
      // the preview does not open a separate WebSocket port that can collide
      // with another dev-server instance after a restart.
      hmr: false,
      watch: null,
    },
  };
});
