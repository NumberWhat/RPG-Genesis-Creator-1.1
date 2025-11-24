import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'dist',
  },
  define: {
    // Polyfill process.env for browser compatibility
    // This prevents "ReferenceError: process is not defined"
    'process.env': {}
  }
});