import { defineConfig } from 'vite';
export default defineConfig({ base: './', build: { outDir: 'docs', target: 'es2022', chunkSizeWarningLimit: 4000 }, server: { host: '127.0.0.1' } });
