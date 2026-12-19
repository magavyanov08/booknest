import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { booknestApi } from './mock/booknest-api.ts';

export default defineConfig({
  base: '/',
  plugins: [react(), booknestApi()],
});
