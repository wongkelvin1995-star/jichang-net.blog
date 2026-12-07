// 对 dist/ 做发布前检查。任何错误使进程以非零退出。
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { pages, files, ROOT, DIST, SITE } from './walk.mjs';

const list = pages();
const errors = [], warns = [];
const err = (p, m) => errors.push(`${p}: ${m}`);
const uniq = (key) => {
  const map = new Map();
  for (const p of list) if (p[key]) map.set(p[key], [...(map.get(p[key]) ?? []), p.path]);
  for (const [v, ps] of map) if (ps.length > 1) errors.push(`重复 ${key} “${v}”: ${ps.join(', ')}`);
};
const ids = new Map(list.map((p) => [p.path, new Set([...p.html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))]));
const assets = new Set(files().map((f) => '/' + f.slice(DIST.length + 1).replace(/\\/g, '/')));
let links = 0, external = new Set();

for (const p of list) {
  if (!p.title) err(p.path, '缺少 title');
  if (!p.description) err(p.path, '缺少 description');
  if (p.h1.length !== 1) err(p.path, `H1 数量 ${p.h1.length}`);
  if (!/<html lang="zh-CN"/.test(p.html)) err(p.path, 'lang 不是 zh-CN');
  if (!p.noindex && p.canonical !== new URL(p.path, SITE).href) err(p.path, `canonical 异常 ${p.canonical}`);
  for (const m of p.html.matchAll(/<img\b[^>]*>/g)) if (!/\salt="[^"]+"/.test(m[0])) err(p.path, '图片缺少 alt');
  for (const m of p.html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try { JSON.parse(m[1]); } catch { err(p.path, 'JSON-LD 无法解析'); }
  }
  const levels = [...p.html.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').matchAll(/<h([1-6])[\s>]/g)].map((m) => +m[1]);
  for (let i = 1; i < levels.length; i++) if (levels[i] - levels[i - 1] > 1) { warns.push(`${p.path}: 标题层级从 H${levels[i - 1]} 跳到 H${levels[i]}`); break; }
  for (const m of p.html.matchAll(/<a\b[^>]*\shref="([^"]*)"[^>]*>/g)) {
    const href = m[1].replace(/&amp;/g, '&');
    if (!href || href === '#') { err(p.path, '空链接'); continue; }
    if (/^https?:/.test(href)) {
      external.add(href);
      if (/[?&#/]code=/.test(href) && !/rel="[^"]*sponsored/.test(m[0])) err(p.path, `推广链接未标记 sponsored: ${href}`);
      continue;
    }
    if (href.startsWith('mailto:')) continue;
    links++;
    const u = new URL(href, SITE + p.path);
    const path = u.pathname;
    if (assets.has(path)) continue;
    if (!ids.has(path)) { err(p.path, `内部链接失效 ${href}`); continue; }
    if (u.hash && !ids.get(path).has(decodeURIComponent(u.hash.slice(1)))) err(p.path, `锚点不存在 ${href}`);
  }
}
uniq('title'); uniq('description');

// 敏感信息扫描（面向全部文本产物）
for (const f of files().filter((f) => /\.(html|js|xml|txt|json)$/.test(f))) {
  const t = readFileSync(f, 'utf8');
  const rel = f.slice(DIST.length);
  for (const [name, re] of [
    ['节点链接', /\b(?:vless|vmess|trojan|ss|ssr|hysteria2):\/\/[A-Za-z0-9+/=_-]{16,}@/],
    ['订阅接口', /\/api\/v1\/client\/subscribe\?token=/],
    ['私人邮箱', /[A-Za-z0-9._%+-]+@(?:gmail|qq|163|outlook|hotmail)\.com/],
    ['本机路径', /C:\\\\?Users\\\\?[A-Za-z0-9_]+\\/],
  ]) if (re.test(t)) err(rel, `疑似泄漏：${name}`);
}

const sitemap = readFileSync(join(DIST, 'sitemap.xml'), 'utf8');
const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const indexable = list.filter((p) => !p.noindex);
if (locs.length !== indexable.length) errors.push(`sitemap ${locs.length} 条，可索引页面 ${indexable.length}`);
for (const l of locs) { const p = list.find((x) => x.canonical === l); if (!p || p.noindex) errors.push(`sitemap 含不可索引页面 ${l}`); }
if (!readFileSync(join(DIST, 'robots.txt'), 'utf8').includes(`Sitemap: ${SITE}/sitemap.xml`)) errors.push('robots.txt 缺少 Sitemap');
const cfg = JSON.parse(readFileSync(join(ROOT, 'indexnow.config.json'), 'utf8'));
if (!existsSync(join(DIST, `${cfg.key}.txt`))) errors.push('IndexNow 密钥文件缺失');
for (const f of ['og.png', '404.html', 'pagefind/pagefind.js', '_headers']) if (!existsSync(join(DIST, f))) errors.push(`缺少 ${f}`);

// 原始资料未被改写：与构建输入一一对应
const data = JSON.parse(readFileSync(join(ROOT, 'src/data/airports.json'), 'utf8'));
for (const a of data.airports) {
  const page = list.find((p) => p.path === `/airports/${a.slug}/`);
  if (!page) { errors.push(`缺少品牌页 ${a.name}`); continue; }
  if (!page.html.includes(a.promoUrl.replace(/&/g, '&amp;'))) err(page.path, '官网入口与资料不一致');
}

// 绝对化承诺用语（出现在“避免使用”的语境时人工复核）
for (const p of list) {
  const body = p.html.replace(/<details>[\s\S]*?<\/details>/g, '');
  for (const w of ['永久稳定', '永不断线', '全网最稳', '百分百稳定']) if (body.includes(w)) warns.push(`${p.path}: 出现“${w}”`);
}

// ---------- 资料核实一致性 ----------
const ver = JSON.parse(readFileSync(join(ROOT, 'src/data/verification.json'), 'utf8'));
const linkChecks = JSON.parse(readFileSync(join(ROOT, 'src/data/link-checks.json'), 'utf8'));
const DISCLAIMER = '核实状态代表对应资料在记录时获得确认，不代表对未来价格、网络稳定性或服务质量作出永久保证。';
const expectState = (v, kind) => ({
  overall: v.verificationStatus === 'verified' ? 'ok' : v.verificationStatus,
  website: v.officialWebsiteVerified ? 'ok' : (v.items.officialWebsite.state === 'update' || v.items.entryLink.state === 'update') ? 'update' : 'pending',
  pricing: v.pricingVerified ? 'ok' : (v.items.pricing.state === 'update' || v.items.traffic.state === 'update') ? 'update' : 'pending',
  operation: { normal: 'ok', 'needs-update': 'update', unverified: 'pending' }[v.operationalStatus],
  speed: { owner: 'ok', brand: 'info', none: 'pending' }[v.speedTestVerified],
})[kind];
const seenChips = new Map();
for (const p of list) {
  for (const m of p.html.matchAll(/data-vb="([^"=]+)=([a-z]+)"/g)) {
    const [slug, kind] = m[1].split(':');
    const prior = seenChips.get(m[1]);
    if (prior && prior.state !== m[2]) err(p.path, `核实状态不一致 ${m[1]}：${prior.state}（${prior.path}）与 ${m[2]}`);
    seenChips.set(m[1], { state: m[2], path: p.path });
    const v = ver.brands[slug];
    if (!v) { if (!slug.startsWith('legend')) err(p.path, `未知品牌标签 ${m[1]}`); continue; }
    if (['overall', 'website', 'pricing', 'operation', 'speed'].includes(kind) && expectState(v, kind) !== m[2]) err(p.path, `标签 ${m[1]}=${m[2]} 与核实数据（${expectState(v, kind)}）不符`);
  }
  if (/\/airports\/[a-z0-9]+\/$|^\/(stable-airports|compare|lab|about)\/$|^\/$/.test(p.path) && !p.html.includes(DISCLAIMER)) err(p.path, '缺少资料核实免责声明');
}
for (const a of data.airports) {
  const v = ver.brands[a.slug];
  const l = linkChecks.results[a.slug];
  if (!v || !l) { errors.push(`缺少核实或访问记录：${a.name}`); continue; }
  if (l.url !== a.promoUrl) errors.push(`${a.name} 访问记录对应的链接与资料不一致`);
  const confirmedHost = JSON.parse(readFileSync(join(ROOT, 'src/data/owner-confirmations.json'), 'utf8')).officialDomains[a.slug];
  if (v.officialWebsiteVerified && !(l.ok && (l.finalHost === new URL(a.promoUrl).host || l.finalHost === confirmedHost))) errors.push(`${a.name} 官网已核实但访问记录不支持`);
  for (const key of ['overall', 'website', 'pricing', 'operation', 'speed']) if (!seenChips.has(`${a.slug}:${key}`)) errors.push(`${a.name} 缺少 ${key} 核实标签`);
  const src = readFileSync(join(ROOT, 'sources/airport-md', a.sourceFile), 'utf8');
  const page = list.find((x) => x.path === `/airports/${a.slug}/`);
  const text = page.html.replace(/<[^>]+>/g, ' ');
  for (const plan of a.plans) for (const price of Object.values(plan.prices)) {
    const s = String(price);
    if (!src.includes(s)) errors.push(`${a.name} ${plan.name} 价格 ${s} 不在原始 MD 中`);
    if (!text.includes(`¥${s}`)) errors.push(`${a.name} ${plan.name} 价格 ${s} 未显示在品牌页`);
  }
  if (!(page.html.includes('id="verification"') && page.html.includes(`核实日期：${v.verifiedAt}`))) errors.push(`${a.name} 品牌页缺少资料核实表或核实日期`);
}
const css = readFileSync(files().find((f) => f.endsWith('.css') && /_astro/.test(f.replace(/\\/g, '/'))) ?? '', 'utf8');
if (!css.includes('"Noto Sans SC","PingFang SC","Microsoft YaHei","Hiragino Sans GB",sans-serif') && !css.includes('"Noto Sans SC", "PingFang SC", "Microsoft YaHei", "Hiragino Sans GB", sans-serif')) errors.push('字体栈与规范不一致');
const vcount = { verified: 0, update: 0, pending: 0 };
for (const v of Object.values(ver.brands)) vcount[v.verificationStatus]++;

const hanCount = (dir) => files(join(ROOT, dir)).map((f) => (readFileSync(f, 'utf8').replace(/^---[\s\S]*?\n---/, '').match(/\p{Script=Han}/gu) ?? []).length);
const art = hanCount('src/content/articles'), top = hanCount('src/content/topics');
const stats = {
  pages: list.length, indexable: indexable.length, sitemap: locs.length, internalLinks: links, externalLinks: external.size,
  articles: art.length, articleHan: [Math.min(...art), Math.max(...art)], topics: top.length, topicHan: [Math.min(...top), Math.max(...top)],
  airports: data.airports.length, verification: vcount, chips: seenChips.size, errors: errors.length, warnings: warns.length,
};
writeFileSync(join(ROOT, 'docs/audit-result.json'), JSON.stringify({ stats, errors, warns, external: [...external].sort() }, null, 2));
console.log(JSON.stringify(stats));
for (const w of warns.slice(0, 40)) console.log('WARN ', w);
for (const e of errors.slice(0, 60)) console.log('ERROR', e);
process.exit(errors.length ? 1 : 0);
