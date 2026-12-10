import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { isAbsolute, relative } from 'node:path';
import sharp from 'sharp';

const longestSide = 48;
const quality = 68;
const imageLocation = /^src\/(?:Assets\/(?:github\.png|im\.png|rx\.jpg)|media\/projects\/[^/]+\.(?:jpg|png|webp))$/;

async function encodePreview(source) {
  const image = sharp(source);
  const { hasAlpha } = await image.metadata();
  // A CSS background would show through a translucent original after it loads.
  if (hasAlpha && (await image.stats()).channels.at(-1).min !== 255) return null;

  const bytes = await image
    .autoOrient()
    .resize(longestSide, longestSide, { fit: 'inside', withoutEnlargement: true })
    .toColourspace('srgb')
    .removeAlpha()
    .webp({ quality })
    .toBuffer();
  return 'data:image/webp;base64,' + bytes.toString('base64');
}

export function imagePreviews() {
  let root;
  const derivatives = new Map();

  return {
    name: 'portfolio-image-previews',
    enforce: 'pre',
    configResolved(config) {
      root = config.root;
    },
    async load(id) {
      const queryAt = id.indexOf('?');
      if (queryAt === -1 || !new URLSearchParams(id.slice(queryAt + 1)).has('portfolio-preview')) return;
      const file = id.slice(0, queryAt);
      const local = relative(root, file);
      if (isAbsolute(local) || !imageLocation.test(local.replaceAll('\\', '/'))) {
        throw new Error('Image preview imports must refer to active local portfolio images.');
      }

      this.addWatchFile(file);
      const source = await readFile(file);
      const key = createHash('sha256').update(source).update('webp:' + longestSide + ':' + quality).digest('hex');
      if (!derivatives.has(key)) derivatives.set(key, encodePreview(source));
      return 'export default ' + JSON.stringify(await derivatives.get(key)) + ';';
    },
  };
}
