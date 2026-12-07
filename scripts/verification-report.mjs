// 生成 docs/verification-report.md（由 src/data/verification.json 与 link-checks.json 派生）
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './walk.mjs';

const ver = JSON.parse(readFileSync(join(ROOT, 'src/data/verification.json'), 'utf8'));
const links = JSON.parse(readFileSync(join(ROOT, 'src/data/link-checks.json'), 'utf8'));
const { airports } = JSON.parse(readFileSync(join(ROOT, 'src/data/airports.json'), 'utf8'));

const LABEL = { brand: '品牌资料', officialWebsite: '官方网站', entryLink: '入口链接', pricing: '价格', traffic: '流量', operation: '运营', nodes: '节点', protocol: '协议', client: '客户端', subscription: '订阅', coupon: '优惠码', payment: '支付', support: '客服', speedTest: '测速' };
const MARK = { ok: '✅', info: 'ℹ️', update: '🟧', pending: '⬜' };
const keys = Object.keys(LABEL);
const tally = Object.fromEntries(keys.map((k) => [k, { ok: 0, info: 0, update: 0, pending: 0 }]));
for (const v of Object.values(ver.brands)) for (const k of keys) tally[k][v.items[k].state]++;

let md = `# 品牌资料核实报告

核实依据：站长提供资料（版本 ${ver.dataVersion}）、本站一致性检查、官网入口访问检查（${links.checkedAt}）、站长提供的测试记录。数据源：\`src/data/verification.json\`（由 \`node scripts/verify-airports.mjs\` 生成，核实日期为实际运行日期，构建不会改变）。

> 核实标识由本站自行判定，不是第三方机构认证。✅ 已核实　🟧 待更新（发现出入或记录过旧）　⬜ 待核实（证据不足）　ℹ️ 品牌方提供（非站长实测）

## 总览

| 项目 | ✅ 已核实 | ℹ️ 品牌方 | 🟧 待更新 | ⬜ 待核实 |
|---|---:|---:|---:|---:|
${keys.map((k) => `| ${LABEL[k]} | ${tally[k].ok} | ${tally[k].info} | ${tally[k].update} | ${tally[k].pending} |`).join('\n')}

整体状态：已核实 ${Object.values(ver.brands).filter((v) => v.verificationStatus === 'verified').length} 家，待更新 ${Object.values(ver.brands).filter((v) => v.verificationStatus === 'update').length} 家。整体“资料已核实”只要求品牌资料、官网、入口链接、价格与流量五项通过，不代表运营状态或网络表现。

## 逐家状态

| 品牌 | ${keys.map((k) => LABEL[k]).join(' | ')} | 核实日期 |
|---|${keys.map(() => ':-:').join('|')}|---|
`;
for (const a of airports) {
  const v = ver.brands[a.slug];
  md += `| ${a.name} | ${keys.map((k) => MARK[v.items[k].state]).join(' | ')} | ${v.verifiedAt} |\n`;
}

md += `\n## 官网入口访问检查（${links.checkedAt}）\n\n| 品牌 | HTTP | 落地域名 | 页面标题 | 结论 |\n|---|---:|---|---|---|\n`;
for (const a of airports) {
  const l = links.results[a.slug];
  md += `| ${a.name} | ${l.status || '失败'} | ${l.finalHost ?? l.error} | ${l.title || '—'} | ${ver.brands[a.slug].items.entryLink.state === 'ok' ? '通过' : '需站长确认'} |\n`;
}

md += `\n## 需要站长确认或补充的事项\n\n`;
for (const a of airports) {
  const v = ver.brands[a.slug];
  const rows = keys.filter((k) => v.items[k].state === 'update' && k !== 'subscription').map((k) => `- **${LABEL[k]}**：${v.items[k].note}`);
  if (rows.length) md += `### ${a.name}\n\n${rows.join('\n')}\n\n`;
}
md += `## 依据为“站长确认”的项目\n\n这些项目是站长声明已核对，本站没有独立验证。若有结算页截图、连接记录或客服答复，建议留存。\n\n| 品牌 | 项目 |\n|---|---|\n`;
for (const a of airports) {
  const own = keys.filter((k) => ver.brands[a.slug].items[k].basis.startsWith('站长确认')).map((k) => LABEL[k]);
  if (own.length) md += `| ${a.name} | ${own.join('、')} |\n`;
}
md += `\n运营状态的站长确认有效期为 ${ver.operationWindowDays} 天，过期后重新运行脚本会变回待更新。\n\n## 尚无任何测试资料的品牌\n\n${airports.filter((a) => !a.tests.blocks.length).map((a) => a.name).join('、')}。测速状态为待核实。\n`;
writeFileSync(join(ROOT, 'docs/verification-report.md'), md);
console.log('docs/verification-report.md 已生成');
