// @ts-check
import { defineConfig } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';
import { catalog } from './src/data/catalog.ts';
import { validateCatalog } from './src/data/validate-catalog.ts';

export default defineConfig({
  output: 'static',
  integrations: [{
    name: 'catalog-validation',
    hooks: {
      'astro:build:start': () => validateCatalog(catalog)
    }
  }],
  vite: {
    plugins: [tailwindcss()]
  }
});
