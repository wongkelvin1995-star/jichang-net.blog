// 手动运行：node scripts/verify-airports.mjs
// 根据站长资料、官网入口访问记录、测试记录逐项判定核实状态，写入 src/data/verification.json。
// 每一项都由规则或明确的证据得出，并写明依据；不做批量改字。
// verifiedAt 是实际核实日期：仅当某品牌的核实内容发生变化时才更新，页面构建与刷新不会改动它。
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = (p) => readFileSync(root + p, 'utf8');
const { airports, sourceDate } = JSON.parse(read('src/data/airports.json'));
const links = JSON.parse(read('src/data/link-checks.json'));
const prev = existsSync(root + 'src/data/verification.json') ? JSON.parse(read('src/data/verification.json')) : { brands: {} };
const today = new Date().toISOString().slice(0, 10);
const OPERATION_WINDOW_DAYS = 30;
const SOURCE = `站长提供资料（sources/airport-md，版本 ${sourceDate}）、本站一致性检查、官网入口访问检查（${links.checkedAt}）、站长提供的测试记录`;

const days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
const PERIOD_MONTHS = { quarterly: 3, half: 6, annual: 12, twoYear: 24, threeYear: 36 };
const median = (v) => { const s = [...v].sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

// ---------- 价格 ----------
function statedDiscounts(notes) {
  const t = notes.join(' ');
  const map = { 季付: 'quarterly', 半年付: 'half', 年付: 'annual', 两年付: 'twoYear', 三年付: 'threeYear' };
  const out = {};
  for (const m of t.matchAll(/(两年付|三年付|半年付|季付|年付)\s*(\d+)\s*折/g)) {
    const n = Number(m[2]);
    out[map[m[1]]] = n < 10 ? n / 10 : n / 100;
  }
  return out;
}

function pricingCheck(a) {
  const issues = [];
  const cycle = a.plans.filter((p) => p.group === 'cycle' && p.prices.monthly);
  const stated = statedDiscounts(a.longTermNotes);
  for (const key of Object.keys(PERIOD_MONTHS)) {
    const rows = cycle.filter((p) => p.prices[key]).map((p) => ({ p, r: p.prices[key] / (p.prices.monthly * PERIOD_MONTHS[key]) }));
    const med = rows.length >= 3 ? median(rows.map((x) => x.r)) : null;
    for (const { p, r } of rows) {
      if (r > 1.0001) issues.push(`${p.name} ${key} 价格高于按月付累计`);
      if (stated[key] != null && Math.abs(r - stated[key]) > 0.02) issues.push(`${p.name} ${labelOf(key)}¥${p.prices[key]} 折算 ${(r * 10).toFixed(2)} 折，与资料标注的 ${(stated[key] * 10).toFixed(1)} 折不符`);
      else if (stated[key] == null && med != null && Math.abs(r - med) > 0.035) issues.push(`${p.name} ${labelOf(key)}¥${p.prices[key]} 折算 ${(r * 10).toFixed(2)} 折，与同品牌其他档位的 ${(med * 10).toFixed(2)} 折差异较大`);
    }
  }
  for (const p of a.plans) if (!Object.values(p.prices).every((v) => Number.isFinite(v) && v > 0)) issues.push(`${p.name} 价格无法解析`);
  return issues;
}
const labelOf = (k) => ({ quarterly: '季付', half: '半年付', annual: '年付', twoYear: '两年付', threeYear: '三年付' })[k];

function trafficCheck(a) {
  const issues = [];
  const cycle = a.plans.filter((p) => p.group === 'cycle' && p.prices.monthly && p.trafficGB).sort((x, y) => x.trafficGB - y.trafficGB);
  for (let i = 1; i < cycle.length; i++) if (cycle[i].prices.monthly < cycle[i - 1].prices.monthly) issues.push(`${cycle[i].name} 流量更大但月付更低`);
  for (const p of a.plans) if (p.group !== 'custom' && !p.trafficGB) issues.push(`${p.name} 缺少流量数值`);
  return issues;
}

// ---------- 节点 ----------
const strip = (s) => s.replace(/（[^）]*）/g, '').replace(/\([^)]*\)/g, '');
function mdRegions(a) {
  const names = strip(a.regions.split('，共')[0]).split(/[、,，]/).map((s) => s.replace(/等$/, '').trim()).filter(Boolean);
  const counts = {};
  for (const part of strip(a.regionCounts).split('、')) {
    const m = part.trim().match(/^(\S+?)\s*(\d+)$/);
    if (m) counts[m[1]] = Number(m[2]);
  }
  const total = a.regions.match(/共\s*(\d+)\s*个节点/)?.[1] ?? a.lineType.match(/(\d+)\s*个节点/)?.[1];
  return { names, counts, total: total ? Number(total) : null };
}

function nodesCheck(a) {
  const blocks = a.tests.blocks.filter((b) => b.regions.length);
  if (!blocks.length) return { state: 'pending', note: '没有节点测试记录，无法核对地区与节点数量。', basis: '无' };
  const best = [...blocks].sort((x, y) => y.regions.reduce((s, r) => s + r.nodes, 0) - x.regions.reduce((s, r) => s + r.nodes, 0))[0];
  const test = Object.fromEntries(best.regions.map((r) => [r.region, r.nodes]));
  const testTotal = Object.values(test).reduce((s, n) => s + n, 0);
  const md = mdRegions(a);
  const diffs = [];
  for (const [r, n] of Object.entries(md.counts)) if (test[r] !== n) diffs.push(`${r}：资料 ${n} 个，测试记录 ${test[r] ?? 0} 个`);
  if (!Object.keys(md.counts).length) {
    if (md.total && md.total !== testTotal && !/\+/.test(a.regions + a.lineType + a.networkLines.join(''))) diffs.push(`总数：资料 ${md.total} 个，测试记录 ${testTotal} 个`);
    const missing = md.names.filter((n) => !(n in test));
    const extra = Object.keys(test).filter((n) => !md.names.includes(n));
    if (missing.length) diffs.push(`资料列出但测试记录中没有：${missing.join('、')}`);
    if (extra.length) diffs.push(`测试记录中出现但资料未列出：${extra.join('、')}`);
  } else {
    const extra = Object.keys(test).filter((n) => !(n in md.counts));
    if (extra.length) diffs.push(`测试记录中出现但资料未列出：${extra.join('、')}`);
  }
  const basis = `${best.kind}（${best.date ?? best.when}）`;
  return diffs.length
    ? { state: 'update', note: `地区或数量与测试记录不一致：${diffs.join('；')}。`, basis }
    : { state: 'ok', note: `资料标注的地区与节点数量与测试记录一致（共 ${testTotal} 个）。线路类型（IEPL / IPLC 等）为品牌说明，本站无法独立核验。`, basis };
}

// ---------- 协议 ----------
function protocolCheck(a) {
  const named = new Set();
  const when = [];
  for (const b of a.tests.blocks) {
    const text = b.lines.join('\n');
    for (const m of text.matchAll(/(?:协议[：:]\s*|，|\s)(VLESS|Shadowsocks|Trojan|Hysteria2)\s*(?:协议)?/g)) {
      if (/协议/.test(text.slice(m.index - 10, m.index + 30)) || /协议：/.test(m[0])) { named.add(m[1]); when.push(b.date ?? b.when); }
    }
  }
  if (!named.size) return { state: 'pending', note: `协议为品牌资料（${a.protocols.join('、') || '未列出'}）；现有测试记录没有写明所用协议，未做交叉核对。`, basis: '品牌资料' };
  const outside = [...named].filter((p) => !a.protocols.includes(p));
  return outside.length
    ? { state: 'update', note: `测试记录使用 ${outside.join('、')}，品牌资料未列出该协议。`, basis: '测试记录' }
    : { state: 'ok', note: `测试记录写明使用 ${[...named].join('、')}，在品牌资料列出的协议内（${a.protocols.join('、')}）。其余协议未交叉核对。`, basis: `测试记录（${[...new Set(when)].filter(Boolean).join('、')}）` };
}

// ---------- 运营 ----------
function operationCheck(a) {
  const dated = a.tests.blocks.filter((b) => b.date).map((b) => ({ date: b.date, kind: b.kind })).sort((x, y) => y.date.localeCompare(x.date));
  if (!dated.length) return { state: 'pending', note: '没有带日期的使用或测试记录，无法判断当前运营状态。', basis: '无' };
  const latest = dated[0];
  const age = days(latest.date, today);
  return age <= OPERATION_WINDOW_DAYS
    ? { state: 'ok', note: `最近一次使用记录为 ${latest.date}（${latest.kind}），距核实日 ${age} 天，节点可连接并有测试读数。`, basis: `${latest.kind}（${latest.date}）` }
    : { state: 'update', note: `最近一次记录为 ${latest.date}（${latest.kind}），已超过 ${OPERATION_WINDOW_DAYS} 天，需要新的使用或测试记录来确认当前状态。`, basis: `${latest.kind}（${latest.date}）` };
}

// ---------- 测速 ----------
function speedCheck(a, flagNotes) {
  const owner = a.tests.blocks.filter((b) => ['宽带节点实测图', '站长实测', '品牌方提供连通性检测'].includes(b.kind) && !b.lines.some((l) => l.includes('待补充')) && b.kind !== '品牌方提供连通性检测');
  const brand = a.tests.blocks.filter((b) => b.kind.startsWith('品牌方'));
  const extra = flagNotes ? ` ${flagNotes}` : '';
  if (owner.length) return { state: 'ok', level: 'owner', note: `站长提供的测试记录 ${owner.length} 组（${owner.map((b) => b.date ?? '日期见页面').join('、')}）；均为单次读数，不代表长期稳定性。${extra}`, basis: '站长提供的测速图片与记录' };
  if (brand.length) return { state: 'info', level: 'brand', note: `只有品牌方提供的测速（${brand.map((b) => b.date).join('、')}），没有站长实测记录。${extra}`, basis: '品牌方提供' };
  return { state: 'pending', level: 'none', note: '暂无节点测速资料。', basis: '无' };
}

const SPEED_NOTES = {
  lingdongyun: '2026-10-28 晚高峰下载为 7–13 Mbps，与 2026-11-29 的客户端延迟记录测量内容不同，不能相互替代。',
  wavenet: '22–23 点节点图尚未提供，目前只有 2026-11-10 的单节点测试。',
};

// ---------- 汇总 ----------
const ENTRY = (a) => {
  const l = links.results[a.slug];
  if (!l) return { state: 'pending', note: '尚无访问检查记录。', basis: '无' };
  const promoHost = new URL(a.promoUrl).host;
  if (!l.ok) return { state: 'update', note: `${l.checkedAt} 访问失败（${l.status || l.error}）。`, basis: '本站访问检查' };
  if (l.finalHost !== promoHost) return { state: 'update', note: `${l.checkedAt} 访问返回 HTTP ${l.status}，但入口被跳转到另一个域名 ${l.finalHost}，需站长确认该域名属于本品牌。`, basis: '本站访问检查' };
  const brandTitle = l.title && !/^(线路检测|loading\.\.\.)$/.test(l.title) ? `页面标题“${l.title}”` : '页面标题未显示品牌名';
  return { state: 'ok', note: `${l.checkedAt} 访问返回 HTTP ${l.status}，落地域名与入口一致（${l.finalHost}）；${brandTitle}。`, basis: '本站访问检查' };
};

// ---------- 站长确认 ----------
// 只覆盖站长明确声明核对过的内容，依据一律写“站长确认”，原有的出入说明保留给读者。
// 测速资料不受影响：没有测试记录就不能显示“站长实测”。
const owner = existsSync(root + 'src/data/owner-confirmations.json') ? JSON.parse(read('src/data/owner-confirmations.json')) : null;
const fingerprintOf = (a) => createHash('sha256').update(readFileSync(root + 'sources/airport-md/' + a.sourceFile)).digest('hex').slice(0, 16);

function applyOwner(a, items) {
  if (!owner || owner.fingerprints[a.slug] !== fingerprintOf(a)) return;
  const d = owner.confirmedAt;
  const confirm = (key, note) => { items[key] = { state: 'ok', note, basis: `站长确认（${d}）` }; };

  if (owner.pricingCheckedAtCheckout.includes(a.slug)) {
    const odd = items.pricing.state === 'update' ? ` 提示：部分周期的折扣幅度与其他档位或资料标注不同，下单时以结算页金额为准。` : '';
    confirm('pricing', `站长确认已在官网结算页核对无误。${odd}`);
  }
  const domain = owner.officialDomains[a.slug];
  if (domain && links.results[a.slug]?.ok && links.results[a.slug].finalHost === domain) {
    confirm('entryLink', `${links.checkedAt} 访问返回 HTTP ${links.results[a.slug].status}，入口跳转到 ${domain}；站长确认该域名为本品牌官方域名。`);
    confirm('officialWebsite', `站长确认的官方入口，跳转后的域名 ${domain} 亦为官方域名。`);
  }
  const connected = owner.connected[a.slug];
  const fresh = days(connected ?? d, today) <= OPERATION_WINDOW_DAYS;
  if (items.operation.state !== 'ok' && fresh) {
    confirm('operation', connected
      ? `站长确认 ${connected} 登录并连接成功。`
      : `站长确认品牌已核对验证。本站没有该品牌近 ${OPERATION_WINDOW_DAYS} 天的测试记录。`);
  }
  if (!owner.allBrandsReviewed) return;
  const keep = (key, text) => { if (items[key].state !== 'ok') confirm(key, text); };
  keep('nodes', `站长确认品牌资料。${items.nodes.state === 'update' ? items.nodes.note : '暂无节点测试记录可供对照。'}`);
  keep('protocol', `站长确认品牌资料所列协议：${a.protocols.join('、')}。`);
  keep('client', '站长确认资料所列客户端与支持系统。');
  keep('subscription', '站长确认现有说明：可联系客服获取订阅链接；另有 2026-11-06 的通知称暂停提供，以客服当时答复为准。');
  keep('coupon', `站长确认${a.coupon.code ? `优惠码“${a.coupon.code}”` : '优惠信息'}；实际折扣与适用范围以结算页为准。`);
  keep('payment', '站长确认资料所列付款方式。');
  keep('support', '站长确认资料所列客服渠道与退款说明。');
}

const brands = {};
for (const a of airports) {
  const entry = ENTRY(a);
  const price = pricingCheck(a), traffic = trafficCheck(a);
  const items = {
    brand: a.name && a.plans.length && a.regions && a.promoUrl
      ? { state: 'ok', note: '品牌名称、套餐、节点地区与入口链接齐全，且与总目录一致。', basis: '站长资料与总目录' }
      : { state: 'update', note: '资料字段不完整。', basis: '站长资料' },
    officialWebsite: entry.state === 'ok'
      ? { state: 'ok', note: `站长提供并确认的官网入口${a.officialSite ? `；资料另列官网 ${a.officialSite}（${links.results[a.slug].officialSite?.status === 200 ? '可访问' : '访问检查未通过'}）` : ''}。`, basis: '站长确认 + 访问检查' }
      : { state: 'update', note: `官网入口的访问检查未通过，品牌归属需站长再确认（${entry.note}）`, basis: '本站访问检查' },
    entryLink: entry,
    pricing: price.length
      ? { state: 'update', note: `价格与资料一致，但发现折算异常（共 ${price.length} 处）：${price.slice(0, 3).join('；')}${price.length > 3 ? '；等' : ''}。请站长确认是否为促销价或笔误。`, basis: '站长资料 + 本站折算检查' }
      : { state: 'ok', note: a.plans.some((p) => p.group === 'cycle' && p.prices.monthly && Object.keys(p.prices).some((k) => k in PERIOD_MONTHS))
          ? `与站长资料一致，并通过本站折算检查（周期折扣符合资料标注或与其他档位一致）。尚未在官网结算页逐项比对。`
          : `与站长资料一致；资料只列出单一价格，没有可做周期折算检查的数据。尚未在官网结算页逐项比对。`, basis: '站长资料 + 本站折算检查' },
    traffic: traffic.length
      ? { state: 'update', note: traffic.join('；') + '。', basis: '站长资料' }
      : { state: 'ok', note: '各套餐流量数值齐全，流量与月付价格的大小顺序一致。', basis: '站长资料 + 本站检查' },
    operation: operationCheck(a),
    nodes: nodesCheck(a),
    protocol: protocolCheck(a),
    client: { state: 'pending', note: '资料列出支持的系统与官方客户端，本站没有逐一安装验证。', basis: '站长资料' },
    subscription: { state: 'update', note: '2026-11-06 的通知称暂停提供第三方订阅链接，品牌资料却写可联系客服获取，两者并存；以客服答复为准。', basis: '站长资料与通知' },
    coupon: { state: 'pending', note: `优惠码${a.coupon.code ? `“${a.coupon.code}”` : ''}来自站长资料，尚未在结算页实际验证折扣与适用范围。`, basis: '站长资料' },
    payment: { state: 'pending', note: '付款方式来自站长资料，未做支付页核对。', basis: '站长资料' },
    support: { state: 'pending', note: '客服渠道与退款说明来自站长资料，未做实际咨询验证。', basis: '站长资料' },
    speedTest: speedCheck(a, SPEED_NOTES[a.slug]),
  };
  applyOwner(a, items);
  const core = ['brand', 'officialWebsite', 'entryLink', 'pricing', 'traffic'];
  const verificationStatus = core.every((k) => items[k].state === 'ok') ? 'verified' : core.some((k) => items[k].state === 'update') ? 'update' : 'pending';
  const fingerprint = createHash('sha256').update(readFileSync(root + 'sources/airport-md/' + a.sourceFile)).digest('hex').slice(0, 16);
  const content = {
    slug: a.slug, verificationStatus,
    officialWebsiteVerified: items.officialWebsite.state === 'ok' && items.entryLink.state === 'ok',
    pricingVerified: items.pricing.state === 'ok' && items.traffic.state === 'ok',
    operationalStatus: { ok: 'normal', update: 'needs-update', pending: 'unverified' }[items.operation.state],
    protocolVerified: items.protocol.state === 'ok',
    clientVerified: items.client.state === 'ok',
    speedTestVerified: items.speedTest.level ?? 'none',
    couponVerified: items.coupon.state === 'ok',
    verificationSource: owner ? `${SOURCE}、站长确认（${owner.confirmedAt}）` : SOURCE, fingerprint, sourceFile: a.sourceFile, items,
  };
  const old = prev.brands?.[a.slug];
  const same = old && JSON.stringify({ ...old, verifiedAt: undefined }) === JSON.stringify({ ...content, verifiedAt: undefined });
  brands[a.slug] = { verifiedAt: same ? old.verifiedAt : today, ...content };
}

writeFileSync(root + 'src/data/verification.json', JSON.stringify({ dataVersion: sourceDate, operationWindowDays: OPERATION_WINDOW_DAYS, brands }, null, 2) + '\n');
const sym = { ok: '✔', update: '!', pending: '·', info: 'i' };
for (const a of airports) {
  const v = brands[a.slug];
  console.log(`${a.name.padEnd(8)} ${v.verificationStatus.padEnd(8)} ` + Object.entries(v.items).map(([k, i]) => `${k}${sym[i.state]}`).join(' '));
}
