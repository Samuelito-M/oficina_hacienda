import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = fileURLToPath(new URL('.', import.meta.url));

function version() {
  const v = (readFileSync(resolve(RAIZ, 'src/version.js'), 'utf8').match(/VERSION\s*=\s*'([^']+)'/) || [])[1] || '0';
  return {
    name: 'version-oficina',
    closeBundle() {
      const dist = resolve(RAIZ, 'dist');
      writeFileSync(resolve(dist, 'version.json'), JSON.stringify({ version: v }) + '\n');
      const sw = resolve(dist, 'sw.js');
      if (existsSync(sw)) writeFileSync(sw, readFileSync(sw, 'utf8').replace(/oficina-hacienda-v[0-9.]+/, `oficina-hacienda-v${v}`));
    }
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), viteSingleFile(), version()],
  build: {
    target: ['es2020', 'safari14', 'chrome90', 'firefox90'],
    assetsInlineLimit: 100000000,
    chunkSizeWarningLimit: 10000,
    cssCodeSplit: false
  }
});
