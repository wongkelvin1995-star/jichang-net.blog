// 构建后生成站点地图：只包含实际生成、允许索引且带自指向 canonical 的页面。
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pages, DIST, SITE } from './walk.mjs';

const list = pages()
  .filter((p) => !p.noindex && p.canonical && decodeURI(p.canonical) === SITE + decodeURI(p.path))
  .sort((a, b) => a.path.localeCompare(b.path));

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${list.map((p) => `  <url><loc>${p.canonical}</loc><lastmod>${p.lastmod}</lastmod></url>`).join('\n')}
</urlset>
`;
writeFileSync(join(DIST, 'sitemap.xml'), xml);
console.log(`sitemap.xml: ${list.length} 个 URL`);
