import { defineConfig } from 'astro/config';
import { imagePreviews } from './build/image-previews.mjs';
export default defineConfig({
  site: 'https://joshvalentino.com',
  output: 'static',
  redirects: { '/about': '/' },
  build: { format: 'directory' },
  compressHTML: true,
  vite: { plugins: [imagePreviews()] },
});
