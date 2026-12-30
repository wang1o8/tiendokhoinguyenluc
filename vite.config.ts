import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: process.env.VITE_BASE ?? '/',
  plugins: [{
    name: 'story-catalog',
    enforce: 'pre',
    resolveId(source) {
      const match = source.match(/\/public\/story\/((?:catalog|text)\/[\w-]+\.json)$/);
      if (match) return '\0story:' + match[1] + '.js';
    },
    load(id) {
      if (!id.startsWith('\0story:')) return;
      const file = resolve('public/story', id.slice(7,-3));
      this.addWatchFile(file);
      return 'export default ' + JSON.stringify(JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, '')));
    },
  }, react()],
  build: {rollupOptions:{output:{manualChunks(id){
    if(id.startsWith('\0story:')) return 'story-catalog';
  }}}},
  server: {
    host: '127.0.0.1',
    port: 4173,
    strictPort: true,
  },
  preview: {
    host: '127.0.0.1',
    port: 4173,
    strictPort: true,
  },
});
