// 由关键词清单与已构建页面生成 docs/seo-keyword-map.md。不含任何搜索量或排名数据。
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pages, ROOT } from './walk.mjs';

const byPath = new Map(pages().map((p) => [p.path, p]));
const rows = [];
let group = '';
for (const line of readFileSync(join(ROOT, 'scripts/keywords.txt'), 'utf8').split(/\r?\n/)) {
  if (line.startsWith('## ')) { group = line.slice(3); continue; }
  if (!line.trim() || line.startsWith('#')) continue;
  const [kw, intent, prio, url] = line.split('|');
  rows.push({ group, kw, intent, prio, url });
}
const problems = [];
if (rows.length !== 200) problems.push(`关键词数量 ${rows.length}，应为 200`);
const seen = new Set();
let n = 0;
for (const r of rows) {
  r.no = String(++n).padStart(3, '0');
  if (n > 1 && rows[n - 2].group !== r.group || n === 1) {
    const start = Number(r.group.slice(0, 3));
    if (start !== n) problems.push(`分组 ${r.group} 实际从 ${n} 开始`);
  }
  if (seen.has(r.kw)) problems.push(`重复关键词 ${r.kw}`);
  seen.add(r.kw);
  const p = byPath.get(r.url);
  if (!p) { problems.push(`目标页不存在 ${r.url}（${r.kw}）`); continue; }
  r.title = p.title; r.h1 = p.h1[0];
  r.status = p.noindex ? '已发布（noindex）' : '已发布';
  const sibling = /clash|ssr|shadowsocksr|v2ray|分时段节点|节点数据/i.test(r.kw);
  r.conflict = sibling ? '与同站长其他域名主题重叠，需人工复核' : '站内唯一目标页；与兄弟站主题未见字面重叠';
}
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }

const esc = (s) => s.replace(/\|/g, '\\|');
let md = `# SEO 候选关键词映射（200 个）

生成方式：\`npm run keywords\`（清单在 scripts/keywords.txt，Title 与 H1 取自构建结果）。

- 200 个关键词是研究目标，不等于 200 个页面；本表指向 ${new Set(rows.map((r) => r.url)).size} 个页面，相同意图聚合。
- **没有任何 Bing 搜索量、排名或难度数据**。优先级为编辑判断：P0 核心、P1 重要、P2 长尾。
- “竞争页面”一列全部为未调研，上线后应在 Bing 实际检索后填写。
- 冲突检查是字面规则加编辑约定（见 content-inventory.md 的跨站分工），不能替代对兄弟站内容的实际比对。
`;
let g = '';
for (const r of rows) {
  if (r.group !== g) {
    g = r.group;
    md += `\n## ${g}\n\n| 编号 | 关键词 | 意图 | 优先级 | 目标 URL | Title | H1 | 状态 | 竞争页面 | 冲突检查 |\n|---|---|---|---|---|---|---|---|---|---|\n`;
  }
  md += `| ${r.no} | ${r.kw} | ${r.intent} | ${r.prio} | ${r.url} | ${esc(r.title)} | ${esc(r.h1)} | ${r.status} | 未调研 | ${r.conflict} |\n`;
}
writeFileSync(join(ROOT, 'docs/seo-keyword-map.md'), md);
console.log(`docs/seo-keyword-map.md: ${rows.length} 个关键词 → ${new Set(rows.map((r) => r.url)).size} 个页面`);
