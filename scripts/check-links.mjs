// 手动运行：node scripts/check-links.mjs
// 逐个访问站长提供的官网入口，记录 HTTP 状态与实际落地域名，结果写入 src/data/link-checks.json。
// 只做一次普通 GET，不登录、不提交表单。结果带实际检查日期，构建时不会重新生成。
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const { airports } = JSON.parse(readFileSync(root + 'src/data/airports.json', 'utf8'));
const checkedAt = new Date().toISOString().slice(0, 10);

async function probe(url) {
  const started = Date.now();
  try {
    const res = await fetch(url, {
      redirect: 'follow',
      signal: AbortSignal.timeout(25000),
      headers: { 'user-agent': 'Mozilla/5.0 (compatible; link-check)', accept: 'text/html,*/*' },
    });
    const body = (await res.text()).slice(0, 4000);
    const title = body.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1]?.trim() ?? '';
    return { ok: res.status >= 200 && res.status < 400, status: res.status, finalHost: new URL(res.url).host, redirected: res.redirected, title, ms: Date.now() - started };
  } catch (e) {
    return { ok: false, status: 0, error: String(e.cause?.code ?? e.name), ms: Date.now() - started };
  }
}

const result = {};
for (const a of airports) {
  const r = await probe(a.promoUrl);
  result[a.slug] = { url: a.promoUrl, checkedAt, ...r };
  console.log(a.slug.padEnd(12), r.ok ? 'OK ' : 'ERR', r.status, r.finalHost ?? r.error, r.title ? `| ${r.title}` : '');
}
if (airports.some((a) => a.officialSite)) {
  for (const a of airports.filter((x) => x.officialSite)) {
    result[a.slug].officialSite = { url: a.officialSite, checkedAt, ...(await probe(a.officialSite)) };
    console.log(a.slug, 'officialSite', result[a.slug].officialSite.status);
  }
}
writeFileSync(root + 'src/data/link-checks.json', JSON.stringify({ checkedAt, results: result }, null, 2) + '\n');
