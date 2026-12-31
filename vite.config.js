import fs from 'fs';
import path from 'path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const pkg = JSON.parse(fs.readFileSync(new URL('./package.json', import.meta.url), 'utf8'));
const appVersion =
  process.env.VITE_APP_VERSION ||
  (pkg.version && pkg.version !== '0.0.0' ? pkg.version : '1.5.0');

const rawBuildDate = process.env.VITE_APP_BUILD_DATE || process.env.APP_BUILD_DATE;
const now = new Date();
const appBuildDate =
  rawBuildDate && /^\d{4}-\d{2}-\d{2}$/.test(rawBuildDate)
    ? rawBuildDate
    : [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, '0'),
        String(now.getDate()).padStart(2, '0'),
      ].join('-');

const [buildYear, buildMonth, buildDay] = appBuildDate.split('-').map(Number);
const appBuildLabel = new Date(buildYear, buildMonth - 1, buildDay).toLocaleDateString('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

export default defineConfig({
  base: process.env.VITE_BASE_PATH || '/',
  logLevel: 'error',
  plugins: [react()],
  define: {
    __APP_VERSION__: JSON.stringify(appVersion),
    __APP_BUILD_DATE__: JSON.stringify(appBuildDate),
    __APP_BUILD_LABEL__: JSON.stringify(appBuildLabel),
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (
              id.includes('/react/') ||
              id.includes('/react-dom/') ||
              id.includes('/react-router') ||
              id.includes('/scheduler/')
            ) {
              return 'react-vendor';
            }
            if (id.includes('/@supabase/')) {
              return 'supabase-vendor';
            }
            if (id.includes('/@tanstack/')) {
              return 'query-vendor';
            }
          }
          return undefined;
        },
      },
    },
  },
});
