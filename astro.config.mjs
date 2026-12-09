import { defineConfig } from 'astro/config';
export default defineConfig({
  site: 'https://joshvalentino.com',
  output: 'static',
  redirects: { '/about': '/' },
  build: { format: 'directory' },
  compressHTML: true,
});
