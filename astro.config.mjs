import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://matheus-henrique-santos.github.io',
  trailingSlash: 'ignore',
  vite: { plugins: [tailwindcss()] },
});
