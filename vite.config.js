import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/besin-takip/',
  plugins: [react()],
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
