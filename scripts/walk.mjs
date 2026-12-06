import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = fileURLToPath(new URL('../', import.meta.url));
export const DIST = join(ROOT, 'dist');
export const SITE = 'https://jichang-net.blog';

export function files(dir = DIST) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? (e.name === 'pagefind' ? [] : files(join(dir, e.name))) : [join(dir, e.name)]);
}

export const decode = (s) => s.replace(/&quot;/g, '"').replace(/&#34;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

export function pages() {
  return files().filter((f) => f.endsWith('.html')).map((file) => {
    const html = readFileSync(file, 'utf8');
    const rel = file.slice(DIST.length).replace(/\\/g, '/').replace(/^\//, '');
    const path = rel === '404.html' ? '/404.html' : '/' + rel.replace(/index\.html$/, '');
    const attr = (re) => { const m = html.match(re); return m ? decode(m[1]) : null; };
    return {
      file, path, html,
      title: attr(/<title>([^<]*)<\/title>/),
      description: attr(/<meta name="description" content="([^"]*)"/),
      canonical: attr(/<link rel="canonical" href="([^"]*)"/),
      lastmod: attr(/<meta name="lastmod" content="([^"]*)"/),
      noindex: /<meta name="robots" content="noindex/.test(html),
      h1: [...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/g)].map((m) => decode(m[1].replace(/<[^>]+>/g, '')).trim()),
    };
  });
}
