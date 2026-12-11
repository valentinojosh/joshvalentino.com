import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir, access } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(process.env.PORTFOLIO_BUILD_DIR || 'dist');
const pages = new Map();
async function walk(dir = '') {
  for (const item of await readdir(path.join(root, dir), { withFileTypes: true })) {
    const file = path.join(dir, item.name);
    if (item.isDirectory()) await walk(file);
    else if (item.name.endsWith('.html')) pages.set('/' + file.replaceAll('\\', '/').replace(/index\.html$/, ''), await readFile(path.join(root, file), 'utf8'));
  }
}
await walk();
const routes = ['/', '/projects/', '/contact/', '/experience/', '/work/bioai-rf/', '/work/data-fy/', '/work/incident-management-system/', '/work/betterdates/', '/work/home-lab-network-security/', '/work/ai-driver/'];
const attributes = (html, name) => [...html.matchAll(new RegExp(`\\b${name}="([^"]*)"`, 'g'))].map(m => m[1].replaceAll('&amp;', '&'));

test('original routes and verified project details are real static pages', () => {
  for (const route of [...routes, '/404.html']) {
    const html = pages.get(route);
    assert.ok(html, `Missing ${route}`);
    assert.doesNotMatch(html, /http-equiv="refresh"/i, `${route} must not silently replace a real page`);
    assert.equal((html.match(/<h1\b/g) || []).length, 1, `${route}: one primary heading`);
    assert.match(html, /<meta name="description" content="[^"]+"/);
    assert.ok(attributes(html, 'href').includes(`https://joshvalentino.com${route}`), `${route}: canonical`);
  }
  assert.match(pages.get('/404.html'), /noindex, follow/);
});

test('slash navigation exposes native destinations, current states, and a skip link', () => {
  for (const route of [...routes, '/404.html']) {
    const html = pages.get(route);
    const nav = html.match(/<nav\b[^>]*aria-label="Primary navigation"[^>]*>[\s\S]*?<\/nav>/)?.[0];
    assert.ok(nav, route);
    assert.deepEqual(attributes(nav, 'href'), ['/', '/projects', '/experience', '/contact']);
    const active = [...nav.matchAll(/<a\b[^>]*>/g)].map(m => m[0]).filter(tag => tag.includes('aria-current="page"'));
    const destination = route.startsWith('/work/') ? '/projects'
      : route === '/404.html' ? undefined : route.replace(/\/$/, '') || '/';
    assert.deepEqual(active.map(tag => attributes(tag, 'href')[0]), destination ? [destination] : [], route);
    assert.match(html, /href="#main-content"[^>]*>Skip to content/);
    assert.match(html, /<main id="main-content" tabindex="-1"/);
    assert.doesNotMatch(html, /<astro-island\b|<footer\b/);
    assert.doesNotMatch(html, /href="(?:https:\/\/joshvalentino\.com)?\/about(?:[/"?#])/);
  }
});

test('pages paint a dark root immediately and keep native links without a page entrance animation', async () => {
  const styles = new Set();
  for (const route of [...routes, '/404.html']) {
    const html = pages.get(route);
    assert.doesNotMatch(html, /\bpage-fade\b/);
    assert.match(html, /<style>\s*:root\s*\{\s*background:\s*#2a2b2e[;\s]*\}\s*<\/style>/);
    const preloads = [...html.matchAll(/<link\b[^>]*rel="preload"[^>]*>/g)].map(match => match[0]);
    const fonts = preloads.filter(link => attributes(link, 'as').includes('font'));
    assert.equal(fonts.length, 1, route);
    assert.deepEqual(attributes(fonts[0], 'href'), ['/fonts/varela-round-latin.woff2']);
    assert.deepEqual(attributes(fonts[0], 'type'), ['font/woff2']);
    assert.match(fonts[0], /\bcrossorigin(?:="anonymous")?(?:\s|>)/);
    for (const href of attributes(html, 'href').filter(url => url.startsWith('/_astro/') && url.endsWith('.css'))) styles.add(href);
  }
  assert.ok(styles.size);
  const css = (await Promise.all([...styles].map(href => readFile(path.join(root, href), 'utf8')))).join('\n');
  assert.match(css, /scrollbar-gutter:\s*stable\b/);
  assert.doesNotMatch(css, /page-fade|@keyframes\s+fade-in/);
});

test('legacy About resolves to the homepage through the static fallback and exact Netlify redirects', async () => {
  const fallback = pages.get('/about/');
  assert.ok(fallback);
  assert.match(fallback, /<meta http-equiv="refresh" content="0;url=\/">/i);
  assert.match(fallback, /<meta name="robots" content="noindex">/);
  assert.match(fallback, /<link rel="canonical" href="https:\/\/joshvalentino\.com\/">/);
  assert.deepEqual(attributes(fallback, 'href'), ['https://joshvalentino.com/', '/']);
  assert.doesNotMatch(fallback, /<h1\b|<script\b|I spent several years at RxSense|Python data pipelines/);
  const netlify = await readFile('netlify.toml', 'utf8');
  const redirects = netlify.matchAll(/\[\[redirects\]\]\s+from = "([^"]+)"\s+to = "\/"\s+status = 301\s+force = true/g);
  assert.deepEqual([...redirects].map(rule => rule[1]), ['/about', '/about/index.html']);
  assert.equal((netlify.match(/\[\[redirects\]\]/g) || []).length, 2);
});

test('every local page, image, script, stylesheet, and video link resolves', async () => {
  for (const [route, html] of pages) {
    for (const href of [...attributes(html, 'href'), ...attributes(html, 'src')]) {
      if (/^(https?:|mailto:|data:|#)/.test(href)) continue;
      const url = new URL(href, `https://joshvalentino.com${route}`);
      const pathname = decodeURIComponent(url.pathname);
      const file = pathname.endsWith('/') || !path.extname(pathname) ? `${pathname.replace(/\/$/, '')}/index.html` : pathname;
      await assert.doesNotReject(access(path.join(root, file)), `${route}: missing ${href}`);
      if (url.hash && !path.extname(pathname)) {
        const target = pages.get(pathname.endsWith('/') ? pathname : pathname + '/');
        assert.ok(target?.includes(`id="${url.hash.slice(1)}"`), `${route}: missing anchor ${href}`);
      }
    }
    for (const tag of html.match(/<a\b[^>]*>/g) || []) {
      if (attributes(tag, 'href')[0]?.startsWith('https://')) {
        assert.match(tag, /target="_blank"/); assert.match(tag, /rel="noopener noreferrer"/);
      }
    }
  }
});

test('the GitHub profile snapshot links to the full-size local PNG and preserves its bytes', async () => {
  const projectHtml = pages.get('/projects/');
  const card = projectHtml.match(/<article\b[^>]*\bid="github"[^>]*>[\s\S]*?<\/article>/)?.[0];
  assert.ok(card);
  const image = card.match(/<img\b[^>]*>/)?.[0];
  assert.ok(image);
  const [src] = attributes(image, 'src');
  assert.match(src, /^\/_astro\/github\.[^.]+\.png$/);
  const png = await readFile('src/Assets/github.png');
  assert.deepEqual(await readFile(path.join(root, src)), png);
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.deepEqual(attributes(image, 'width'), [String(png.readUInt32BE(16))]);
  assert.deepEqual(attributes(image, 'height'), [String(png.readUInt32BE(20))]);
  assert.match(attributes(image, 'alt')[0], /^GitHub profile of Josh Valentino, showing pinned repositories and the contribution calendar\. Static snapshot captured [A-Z][a-z]+ \d{1,2}, \d{4}\.$/);
  const fullSize = card.match(/<a\b[^>]*aria-label="Open the full-size static GitHub profile snapshot"[^>]*>/)?.[0];
  assert.ok(fullSize);
  assert.deepEqual(attributes(fullSize, 'href'), [src]);
  assert.deepEqual(attributes(fullSize, 'target'), ['_blank']);
  assert.deepEqual(attributes(fullSize, 'rel'), ['noopener noreferrer']);
  assert.doesNotMatch(card, /Historical full-year snapshot, preserved from the original portfolio/);
  assert.match(card, /href="https:\/\/github\.com\/valentinojosh"/);
});

test('project cards expose intrinsic sizes for image reservation and retain native loading', () => {
  for (const [route, expected] of [['/projects/', 7], ['/experience/', 1]]) {
    const slots = [...pages.get(route).matchAll(/<div class="project-image" style="([^"]+)">([\s\S]*?)<\/div>/g)];
    assert.equal(slots.length, expected, route);
    for (const [, style, content] of slots) {
      const image = content.match(/<img\b[^>]*>/)?.[0];
      assert.ok(image, route);
      const [width] = attributes(image, 'width');
      const [height] = attributes(image, 'height');
      assert.match(width, /^[1-9]\d*$/);
      assert.match(height, /^[1-9]\d*$/);
      const sizes = style.split(';').map(value => value.replace(/\s+/g, ''));
      assert.ok(sizes.includes('--project-image-width:' + width + 'px'));
      assert.ok(sizes.includes('--project-image-ratio:' + width + '/' + height));
      assert.match(attributes(image, 'loading')[0], /^(eager|lazy)$/);
      const [source] = attributes(image, 'src');
      assert.deepEqual(attributes(image, 'decoding'), [source.startsWith('/_astro/rx.') ? 'auto' : 'async']);
      assert.ok(attributes(image, 'alt')[0]);
    }
  }
});

test('visible portfolio images carry small metadata-free previews and retain their original sources', () => {
  const previews = new Map();
  const occurrences = new Map();
  for (const [route, html] of pages) {
    let count = 0;
    for (const [,frame,tag] of html.matchAll(/(<span class="image-preview-frame[^"]*"[^>]*>)\s*(<img\b[^>]*>)\s*<\/span>/g)) {
      const [source] = attributes(tag, 'src');
      const [style] = attributes(frame, 'style');
      const preview = style?.match(/--image-preview:url\(data:image\/webp;base64,([A-Za-z0-9+/=]+)\)/)?.[1];
      assert.match(source, /^\/_astro\/.+\.(?:jpg|png|webp)$/);
      assert.ok(preview && preview.length <= 2048, source);
      assert.ok(attributes(tag, 'alt')[0], source);
      assert.match(attributes(tag, 'width')[0], /^[1-9]\d*$/);
      assert.match(attributes(tag, 'height')[0], /^[1-9]\d*$/);
      const bytes = Buffer.from(preview, 'base64');
      assert.equal(bytes.subarray(0, 4).toString('ascii'), 'RIFF');
      assert.equal(bytes.subarray(8, 12).toString('ascii'), 'WEBP');
      for (let offset = 12; offset < bytes.length;) {
        const type = bytes.toString('ascii', offset, offset + 4);
        assert.doesNotMatch(type, /^(?:EXIF|XMP |ICCP)$/);
        const size = bytes.readUInt32LE(offset + 4);
        offset += 8 + size + size % 2;
        assert.ok(offset <= bytes.length);
      }
      if (previews.has(source)) assert.equal(previews.get(source), preview);
      previews.set(source, preview);
      count++;
    }
    assert.equal(count, [...html.matchAll(/<img\b[^>]*>/g)].length, route);
    occurrences.set(route, count);
  }
  assert.equal(previews.size, 13);
  assert.equal(occurrences.get('/projects/'), 7);
  assert.equal(occurrences.get('/experience/'), 1);
  assert.equal(occurrences.get('/work/data-fy/'), 5);
  assert.equal(occurrences.get('/work/bioai-rf/'), 3);
  assert.equal(occurrences.get('/'), 0);
  assert.equal(occurrences.get('/contact/'), 0);
});

test('the public social preview is an opaque 1200 × 630 PNG and only the PNG is published', async () => {
  const image = 'social/portfolio-default.png';
  const png = await readFile(path.join(root, image));
  assert.deepEqual(png, await readFile(path.join('public', image)));
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630]);
  assert.equal(png[25], 2, 'PNG color type 2 is RGB without an alpha channel');
  assert.ok(png.length < 5_000_000);
  await assert.rejects(access(path.join(root, 'social/portfolio-default.svg')), { code: 'ENOENT' });
});

test('static social tags use the default image and preserve page-specific descriptions', () => {
  const title = 'Josh Valentino | Portfolio';
  const description = "Explore Josh Valentino's work in software engineering, data systems, applied AI, and independent computational research.";
  const socialDescription = 'Engineering, technology and independent computational research.';
  const origin = 'https://joshvalentino.com';
  const image = origin + '/social/portfolio-default.png';
  const imageAlt = 'Josh Valentino — Software, Data Systems, Applied AI, Engineering and Computational Research.';

  for (const route of [...routes, '/404.html']) {
    const head = pages.get(route).split('</head>', 1)[0];
    const metaTags = head.match(/<meta\b[^>]*>/g) || [];
    const meta = (attribute, key) => metaTags
      .filter(tag => attributes(tag, attribute)[0] === key)
      .flatMap(tag => attributes(tag, 'content').map(value => value.replace(/&(?:apos|#0*39|#x0*27);/gi, "'")));
    for (const [key, value] of Object.entries({
      'og:site_name': 'Josh Valentino',
      'og:type': route.startsWith('/work/') ? 'article' : 'website',
      'og:url': origin + route,
      'og:image': image,
      'og:image:type': 'image/png',
      'og:image:width': '1200',
      'og:image:height': '630',
      'og:image:alt': imageAlt,
    })) {
      assert.deepEqual(meta('property', key), [value], route + ' ' + key);
    }
    for (const [key, value] of Object.entries({
      'twitter:card': 'summary_large_image',
      'twitter:image': image,
      'twitter:image:alt': imageAlt,
    })) {
      assert.deepEqual(meta('name', key), [value], route + ' ' + key);
    }
    const pageTitles = [...head.matchAll(/<title>([^<]*)<\/title>/g)].map(match => match[1]);
    const search = meta('name', 'description');
    assert.equal(pageTitles.length, 1, route);
    assert.equal(search.length, 1, route);
    assert.deepEqual(meta('property', 'og:title'), pageTitles, route);
    assert.deepEqual(meta('name', 'twitter:title'), pageTitles, route);
    assert.deepEqual(meta('property', 'og:description'), route === '/' ? [socialDescription] : search, route);
    assert.deepEqual(meta('name', 'twitter:description'), route === '/' ? [socialDescription] : search, route);
    if (route === '/') {
      assert.deepEqual(pageTitles, [title]);
      assert.deepEqual(search, [description]);
      assert.deepEqual(meta('name', 'robots'), []);
    }
  }
});

test('the retired Data-fy demo and recordings are absent from the distribution', async () => {
  const legacy = /datafydemo|(?:base|mobile|error)demo(?:\.[\w-]+)?\.mp4/i;
  for (const file of await readdir(root, { recursive: true })) {
    assert.doesNotMatch(file, legacy);
  }
  for (const html of pages.values()) {
    for (const url of [...attributes(html, 'href'), ...attributes(html, 'src')]) {
      assert.doesNotMatch(decodeURIComponent(url), legacy);
    }
  }
  const sitemap = await readFile(path.join(root, 'sitemap.xml'), 'utf8');
  assert.doesNotMatch(sitemap, legacy);
  const projects = pages.get('/projects/');
  assert.match(projects, /aria-label="Data-fy: code"/);
  assert.match(projects, /aria-label="Data-fy: about"/);
  assert.match(pages.get('/work/data-fy/'), /href="https:\/\/github\.com\/valentinojosh\/data-fy"[^>]*>View on GitHub/);
});

test('content distinguishes professional scope, historical deployments, and planned AI work', () => {
  const experience = pages.get('/experience/');
  assert.match(experience, /Aug 2022 – Jan 2026/);
  assert.match(experience, /DBA-controlled production execution/);
  assert.match(experience, /September 2026/);
  assert.match(experience, /Technical work in planning/);
  assert.match(pages.get('/work/data-fy/'), /original deployment is now retired/);
  assert.match(pages.get('/work/incident-management-system/'), /four-person college/);
  const betterdates = pages.get('/work/betterdates/');
  assert.match(betterdates, /Self-hosted AI models/); assert.match(betterdates, /integration remains planned/);
  assert.doesNotMatch(betterdates, /href="https:\/\/github.com\/valentinojosh\/better-dates-ai/);
  for (const html of pages.values()) {
    assert.doesNotMatch(html, /400 million|eliminating form loss|TrainWise|ApplyPilot|resume\.pdf|C:\\Users\\|RxSense_Master_Dossier/);
    for (const src of attributes(html, 'src')) assert.ok(src.startsWith('/') || src.startsWith('data:'), `Unexpected remote resource ${src}`);
  }
});

test('BioAI-RF exposes research figures and direct document links on its detail page', () => {
  const projects = pages.get('/projects/');
  const card = projects.match(/<article\b[^>]*\bid="bioai-rf"[^>]*>[\s\S]*?<\/article>/)?.[0];
  assert.ok(card);
  assert.deepEqual([...card.matchAll(/aria-label="BioAI Reliability Framework: ([^"]+)"/g)].map(match => match[1]), ['code', 'about']);
  assert.match(card, /bioai-rf-robustness\.[^"]+\.png/);
  assert.match(card, /59,904 prediction records/);

  const detail = pages.get('/work/bioai-rf/');
  const figures = attributes(detail, 'src').filter(src => src.includes('/bioai-rf-'))
    .map(src => path.basename(src).split('.')[0]);
  assert.deepEqual(figures, ['bioai-rf-robustness', 'bioai-rf-experiment-lifecycle', 'bioai-rf-ranking-and-decisions']);
  assert.equal((detail.match(/<figcaption\b/g) || []).length, 3);
  assert.match(detail, /Research materials and reproducibility/);
  for (const path of ['results/phase_i/manuscript.pdf', 'docs/technical-report.pdf', 'results/phase_i/supplement.pdf', 'docs/reproduction.md']) {
    assert.ok(attributes(detail, 'href').some(url => url.startsWith('https://github.com/valentinojosh/BioAI-RF/blob/') && url.endsWith('/' + path)), path);
  }
});

test('reviewed content refinements preserve project order, useful links, and accurate experience', () => {
  const projects = pages.get('/projects/');
  assert.deepEqual([...projects.matchAll(/<h2\b[^>]*>([^<]+)<\/h2>/g)].map(match => match[1]), [
    'rxsense', 'BioAI Reliability Framework', 'AI Driver', 'Systems Lab', 'Data-fy', 'Incident Management System', 'BetterDates.ai', 'github',
  ]);
  assert.match(projects, /Several years of professional work/);
  assert.doesNotMatch(projects, /3\.5 years/);
  for (const html of [projects, ...['ai-driver', 'home-lab-network-security', 'data-fy', 'incident-management-system'].map(slug => pages.get(`/work/${slug}/`))]) {
    assert.doesNotMatch(html, /Experiment complete|Ongoing independent work|Retired deployment|Retired team project/);
  }
  assert.match(projects, /In development · Local prototype/);
  for (const html of [projects, pages.get('/work/incident-management-system/')]) {
    assert.doesNotMatch(html, /valentinojosh\.github\.io\/ims-documentation|Original project documentation/);
    assert.match(html, /href="https:\/\/github\.com\/valentinojosh\/ims"/);
  }
  assert.match(projects, /aria-label="Systems Lab: docs"/);
  assert.match(projects, /aria-label="AI Driver: code"/);
  assert.match(pages.get('/work/home-lab-network-security/'), /Read documentation on GitHub/);
  for (const html of [projects, pages.get('/work/data-fy/')]) {
    assert.match(html, /Google Cloud/);
    assert.match(html, /over two years without experiencing downtime or operational issues/);
  }
  const experience = pages.get('/experience/');
  assert.match(experience, /Food Safety in Relation to Religious Dietary Laws Working Group/);
  for (const name of ['Prof. Joe M. Regenstein', 'Prof. Quamrul Hasan', 'Prof. Dr. Jawad Alzeer']) assert.ok(experience.includes(name));
  assert.match(experience, /Volunteer technical contributor/);
  assert.match(experience, /accessible desktop- and mobile-friendly web forms/);
  assert.match(experience, /future academic data comparison, search, and analysis/);
  assert.doesNotMatch(experience, /<p>\s*I(?:\s|['’])/);
  assert.match(experience, /aria-label="Global Harmonization Initiative: site"/);
  assert.match(experience, /aria-label="Valentino Technology Solutions: site"/);
  assert.match(experience, /href="https:\/\/www\.globalharmonization\.net\/wg-religious-dietary-laws\/" target="_blank" rel="noopener noreferrer"/);
  assert.doesNotMatch(experience, /October 2026|Oct 2026/);
  assert.match(experience, /Founder · March 2025 – present/);
  assert.match(experience, /DeKalb, Illinois/);
  assert.match(experience, /href="https:\/\/valentinotechsolutions\.com\/" target="_blank" rel="noopener noreferrer"/);
  for (const heading of ['Internal data-transformation software', 'SQL workflows &amp; C# automation', 'Cross-layer application investigation']) assert.ok(experience.includes(heading));
});

test('the homepage preserves the approved introduction and uses three native navigation cards', () => {
  const home = pages.get('/');
  assert.match(home, /<h1\b[^>]*>Josh Valentino<\/h1>/);
  const subtitle = home.match(/<p class="homepage-subtitle"[^>]*>([\s\S]*?)<\/p>/)?.[1];
  assert.equal(subtitle?.replace(/<[^>]+>/g, ''), 'Software · Data Systems · Applied AI');
  const introduction = home.match(/<div class="homepage-intro"[^>]*>([\s\S]*?)<\/div>/)?.[1];
  assert.ok(introduction);
  assert.deepEqual([...introduction.matchAll(/<p\b[^>]*>([^<]+)<\/p>/g)].map(match => match[1]), [
    'I build software and computational systems with a focus on data engineering, automation, application reliability, and applied artificial intelligence.',
    'My professional experience at RxSense includes engineering Python data pipelines, C#/.NET applications, and SQL-based data solutions within an enterprise healthcare environment, alongside backend development and production systems troubleshooting.',
    'Beyond my professional experience, I build full-stack applications, design and maintain IT infrastructure, and provide technology consulting. I also conduct independent computational research, including investigations into the robustness and predictive reliability of deep learning models.',
  ]);
  const cards = home.match(/<nav\b[^>]*aria-label="Explore the portfolio"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
  assert.ok(cards);
  assert.deepEqual(attributes(cards, 'href'), ['/projects', '/experience', '/contact']);
  assert.deepEqual([...cards.matchAll(/<span\b[^>]*>(Projects|Experience|Contact)<\/span>/g)].map(match => match[1]), [
    'Projects', 'Experience', 'Contact',
  ]);
  assert.doesNotMatch(home, /mailto:|class="email-copy"|<script\b|I spent several years at RxSense/);
});

test('Astro remains static with the existing minimal dependency set', async () => {
  const pkg = JSON.parse(await readFile('package.json', 'utf8'));
  assert.deepEqual(Object.keys(pkg.dependencies), ['astro']);
  assert.deepEqual(Object.keys(pkg.devDependencies), ['@astrojs/check', 'sharp', 'typescript']);
  const lock = JSON.parse(await readFile('package-lock.json', 'utf8'));
  assert.equal(lock.packages[''].devDependencies.sharp, pkg.devDependencies.sharp);
  assert.equal(lock.packages['node_modules/sharp'].version, pkg.devDependencies.sharp);
  const config = await readFile('astro.config.mjs', 'utf8');
  assert.match(config, /output: 'static'/);
  const sitemap = await readFile(path.join(root, 'sitemap.xml'), 'utf8');
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]).sort();
  assert.deepEqual(urls, routes.map(route => `https://joshvalentino.com${route}`).sort());
});
