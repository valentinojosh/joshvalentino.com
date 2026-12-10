import type { ImageMetadata } from 'astro';

const images = import.meta.glob<ImageMetadata>(
  ['/src/Assets/{github.png,im.png,rx.jpg}', '/src/media/projects/*.{jpg,png,webp}'],
  { eager: true, import: 'default' },
);
const previews = import.meta.glob<string | null>(
  ['/src/Assets/{github.png,im.png,rx.jpg}', '/src/media/projects/*.{jpg,png,webp}'],
  { import: 'default', query: '?portfolio-preview' },
);
const loadersBySource = new Map(Object.entries(images).map(([path, image]) => [image.src, previews[path]]));

export async function previewFor(image: ImageMetadata) {
  const load = loadersBySource.get(image.src);
  if (!load) throw new Error('Missing preview source for portfolio image ' + image.src);
  return load();
}
