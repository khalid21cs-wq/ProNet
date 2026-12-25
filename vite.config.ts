import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import path from 'node:path';

// `npm run build` -> normal static build (dist/)
// `npm run build:single` -> one self-contained index.html (dist-single/) for sharing a clickable preview
export default defineConfig(({ mode, command }) => ({
  plugins: mode === 'single' ? [react(), viteSingleFile()] : [react()],
  resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
  define: {
    // Prototype tools (phone frame, prototype panel, /dev page) exist only on the dev server.
    // In every build this is the literal `false`, so their code is left out of the bundle entirely.
    __PROTOTYPE__: JSON.stringify(command === 'serve'),
  },
  // The API runs separately in development (npm run dev:api); same-origin /api like on Vercel.
  server: { proxy: { '/api': 'http://127.0.0.1:3001' } },
  build: mode === 'single' ? { outDir: 'dist-single', assetsInlineLimit: 100000000 } : { outDir: 'dist' },
}));
