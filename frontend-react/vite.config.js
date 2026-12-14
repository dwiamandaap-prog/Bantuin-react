import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  preview: {
    allowedHosts: [
      'bantuin-react-production-e53325e7.up.railway.app',
      '.up.railway.app',
    ],
  },
});