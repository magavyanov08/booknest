import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const target = env.API_PROXY_TARGET || 'http://localhost:8000';
  return {
    base: '/',
    plugins: [react()],
    server: {
      proxy: {
        '/api': { target, changeOrigin: false },
      },
    },
    preview: {
      proxy: {
        '/api': { target, changeOrigin: false },
      },
    },
  };
});
