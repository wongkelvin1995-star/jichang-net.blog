// 读取 sources/airport-md/ 中站长提供的原始资料，生成统一数据库 src/data/airports.json。
// 只读原始 MD，不改写。解析失败时直接退出，避免静默丢数据。
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const dir = fileURLToPath(new URL('../sources/airport-md/', import.meta.url));
const out = fileURLToPath(new URL('../src/data/airports.json', import.meta.url));

export const SLUGS = {
  '01': 'lingdongyun', '02': 'twilight', '03': 'breezenet', '04': 'flycat', '05': 'dalaoyun',
  '06': 'invisible', '07': 'laddercloud', '08': 'flyv', '09': 'wavenet', '10': 'worryfree',
  '11': 'firefly', '12': 'onlyrabbit', '13': 'lingmao', '14': 'quanqiuyun', '15': 'kuajie',
  '16': 'flashleap', '17': 'sogo', '18': 'stardream', '19': 'lightspeed', '20': 'u1s1',
};

const read = (f) => readFileSync(dir + f, 'utf8').replace(/^﻿/, '').replace(/\r\n/g, '\n');

function sections(text) {
  const map = {};
  let key = '_intro';
  for (const line of text.split('\n')) {
    const m = line.match(/^[一二三四五六七八九十]+、(.+)$/);
    if (m) { key = m[1].trim(); map[key] = []; continue; }
    if (/^[-=]{6,}$/.test(line)) continue;
    (map[key] ??= []).push(line);
  }
  return map;
}

const clean = (lines = []) => lines.map((l) => l.trimEnd()).filter((l) => l.trim() !== '');

function fields(lines) {
  const f = {};
  for (const l of clean(lines)) {
    const m = l.match(/^([^：:]{2,12})[：:]\s*(.+)$/);
    if (m) f[m[1].trim()] = m[2].trim();
  }
  return f;
}

const PERIODS = { 月付: 'monthly', 季付: 'quarterly', 半年付: 'half', 年付: 'annual', 两年付: 'twoYear', 三年付: 'threeYear' };

function parsePlan(raw, group) {
  const i = raw.indexOf('：');
  const name = raw.slice(0, i).trim();
  const body = raw.slice(i + 1).trim();
  const note = body.match(/（([^）]*)）\s*$/)?.[1] ?? '';
  const main = note ? body.replace(/（[^）]*）\s*$/, '') : body;
  const t = main.match(/([\d.]+)\s*(GB|TB)(\/月)?/);
  const trafficGB = t ? Math.round(Number(t[1]) * (t[2] === 'TB' ? 1000 : 1)) : null;
  const prices = {};
  for (const m of main.matchAll(/(两年付|三年付|半年付|月付|季付|年付)\s*¥([\d.]+)/g)) prices[PERIODS[m[1]]] = Number(m[2]);
  if (Object.keys(prices).length === 0) {
    const s = main.match(/¥([\d.]+)(\/月|\/年)?/);
    if (!s) throw new Error(`无法解析价格: ${raw}`);
    const key = s[2] === '/月' ? 'monthly' : s[2] === '/年' ? 'annual' : 'once';
    prices[key] = Number(s[1]);
  }
  return { group, name, trafficGB, perMonth: group !== 'nonExpiring', prices, note, raw };
}

function parsePlans(lines) {
  const plans = [];
  const notes = [];
  let group = null;
  for (const l of clean(lines)) {
    if (!/^\s/.test(l)) {
      if (l.startsWith('周期套餐')) group = 'cycle';
      else if (l.startsWith('长周期')) group = 'longterm';
      else if (l.startsWith('年付')) group = 'annualSmall';
      else if (l.startsWith('不限时')) group = 'nonExpiring';
      else if (l.startsWith('独享')) group = 'custom';
      else throw new Error(`未知套餐分组: ${l}`);
      continue;
    }
    if (group === 'longterm') notes.push(l.trim());
    else plans.push(parsePlan(l.trim(), group));
  }
  return { plans, longTermNotes: notes };
}

function parseRegions(lines) {
  const regions = [];
  for (const l of lines) {
    let m = l.match(/^\s+(\S+?)（(\d+) 个节点）：平均速度中位数 ([\d.]+) MB\/s（约 ([\d,]+) Mbps），TLS 延迟中位数 (\d+) ms/);
    if (m) {
      regions.push({ region: m[1], nodes: +m[2], speedMBs: +m[3], speedMbps: +m[4].replace(/,/g, ''), tlsMs: +m[5] });
      continue;
    }
    m = l.match(/^\s+(\S+?)（(\d+) 个(?:，(\d+) 个响应)?）：(?:平均 )?([\d.]+) ms(?:（(\d+)–(\d+) ms）)?/);
    if (m) {
      regions.push({ region: m[1], nodes: +m[2], responded: m[3] ? +m[3] : +m[2], avgMs: +m[4], minMs: m[5] ? +m[5] : +m[4], maxMs: m[6] ? +m[6] : +m[4] });
      continue;
    }
    m = l.match(/^\s+(\S+?)（(\d+) 个，0 个响应）：超时/);
    if (m) regions.push({ region: m[1], nodes: +m[2], responded: 0, avgMs: null, minMs: null, maxMs: null });
  }
  return regions;
}

function parseTests(lines) {
  const blocks = [];
  let cur = null;
  for (const l of clean(lines)) {
    const m = l.match(/^【(.+?)】\s*(.*)$/);
    if (m) { cur = { kind: m[1], when: m[2], lines: [] }; blocks.push(cur); continue; }
    if (cur) cur.lines.push(l);
  }
  for (const b of blocks) {
    b.date = b.when.match(/\d{4}-\d{2}-\d{2}/)?.[0] ?? null;
    b.regions = parseRegions(b.lines);
    const s = b.lines.join('\n');
    const lat = s.match(/平均延迟 ([\d.]+) ms｜最低 (\d+) ms｜最高 (\d+) ms/);
    const resp = s.match(/响应 (\d+) 个/);
    const total = s.match(/节点：[^\d\n]*(\d+) 个/);
    if (lat) {
      b.summary = {
        total: total ? +total[1] : null,
        responded: resp ? +resp[1] : total ? +total[1] : null,
        avgMs: +lat[1], minMs: +lat[2], maxMs: +lat[3],
      };
    }
  }
  return { blocks, note: blocks.length ? '' : clean(lines).join(' ') };
}

function parseIndex() {
  const rows = [...read('00_总目录.md').matchAll(/^\| (\d{2}) \| (.+?) \| (.+?) \| (https:\/\/\S+) \| (\S+\.md) \|$/gm)];
  return rows.map((r) => ({ id: r[1], name: r[2], promoUrl: r[4], file: r[5] }));
}

const index = parseIndex();
if (index.length !== 20) throw new Error(`总目录应为 20 家，实际 ${index.length}`);
const files = new Set(readdirSync(dir));

const airports = index.map((row) => {
  if (!files.has(row.file)) throw new Error(`缺少资料文件 ${row.file}`);
  const s = sections(read(row.file));
  const basic = fields(s['基本信息']);
  const net = fields(s['线路与节点']);
  const { plans, longTermNotes } = parsePlans(s['套餐与价格']);
  const coupon = fields(s['优惠码']);
  if (basic['推广链接'] !== row.promoUrl) throw new Error(`${row.file} 推广链接与总目录不一致`);
  return {
    id: row.id,
    order: Number(row.id),
    slug: SLUGS[row.id],
    sourceFile: row.file,
    name: basic['中文名'],
    nameEn: basic['英文名'] ?? basic['英文品牌'] ?? '',
    alias: basic['别名'] ?? '',
    founded: basic['成立时间'] ?? '',
    promoUrl: basic['推广链接'],
    officialSite: basic['官网']?.match(/https:\/\/\S+/)?.[0] ?? '',
    positioning: basic['品牌定位'] ?? '',
    advantage: basic['最大优势']?.includes('34 家') ? '' : basic['最大优势'] ?? '',
    audience: basic['适合人群'] ?? '',
    regions: net['节点地区'] ?? '',
    regionCounts: net['各地区节点数'] ?? '',
    lineType: net['线路类型'] ?? '',
    protocols: ['Shadowsocks', 'VLESS', 'Trojan', 'Hysteria2'].filter((p) => (net['协议'] ?? '').includes(p)),
    protocolText: net['协议'] ?? '',
    networkLines: clean(s['线路与节点']),
    plans,
    longTermNotes,
    trafficRules: clean(s['流量规则']),
    clients: clean(s['设备与客户端']),
    media: clean(s['流媒体与 AI']),
    coupon: { code: coupon['优惠码'] ?? '', lines: clean(s['优惠码']) },
    support: clean(s['客服与防骗']),
    tests: parseTests(s['节点测速与实测']),
  };
});

writeFileSync(out, JSON.stringify({ sourceDate: '2026-12-05', airports }, null, 2) + '\n');
console.log(`airports.json: ${airports.length} 家，套餐 ${airports.reduce((n, a) => n + a.plans.length, 0)} 条，测试记录 ${airports.reduce((n, a) => n + a.tests.blocks.length, 0)} 组`);
