// 生成 docs/airport-md-validation.md
import { writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './walk.mjs';
import { NOTES } from '../src/data/airport-notes.ts';

const { airports, sourceDate } = JSON.parse(readFileSync(join(ROOT, 'src/data/airports.json'), 'utf8'));
const total = (k) => airports.reduce((n, a) => n + k(a), 0);
let md = `# 机场 MD 读取与校验记录

资料版本：${sourceDate}。原始文件副本位于 \`sources/airport-md/\`（站长原文件未改动）。解析脚本：\`scripts/parse-airports.mjs\`。

- 品牌 ${airports.length} 家（总目录 01–20）；套餐 ${total((a) => a.plans.length)} 条；测试记录 ${total((a) => a.tests.blocks.length)} 组。
- 总目录中的 21–34 家标为“暂不推荐”，未收录。
- 校验：推广链接与总目录一致（不一致时解析失败）；分时段记录的地区加权均值与总均值、响应数一致（单元测试）。
- Logo：站长未提供，使用文字标识。

## 全站性问题

1. **订阅链接政策冲突（站长 2026-12-05 确认保持现有写法）**：00_官网客户端说明（2026-11-06，适用范围写“34 家”）称暂停提供第三方订阅链接；20 家品牌 MD 多写“联系客服可开通”。网站按品牌资料呈现“联系客服获取”，同时提示存在暂停通知、以客服答复为准。
2. 该通知中的“遭受攻击”与客户端优势描述属宣传性内容，网站未当作事实复述。
3. 部分资料含“34 家中并列第 1 / 低于 34 家中位数”等比较，比较范围无法在本批资料中复核，网站未展示该结论。
4. 协议字段按“线路与节点”部分提取；测速记录使用的协议可能与之不同（如灵动云、飞V 品牌资料为 Shadowsocks）。
5. 分时段节点图带 jichangjiedian.blog 署名；图内“适合人群 / 使用建议”是制图意见。
6. \`灵动云_四节点测速图\` 未标日期与运营商，且未写入品牌 MD。
7. \`12月2日的节点测试图/05_大佬云.md\` 与资料目录中的版本不同（旧版含韩国节点等），采用较新的版本。

## 缺失资料

| 品牌 | 缺失 |
|---|---|
`;
for (const a of airports) {
  const miss = [];
  if (!a.tests.blocks.length) miss.push('任何节点测试');
  if (a.tests.blocks.some((b) => b.lines.some((l) => l.includes('待补充')))) miss.push('22–23 点节点图');
  if (!a.coupon.lines.some((l) => l.startsWith('折扣')) && a.coupon.code) miss.push('优惠码折扣与范围');
  if (!a.support.some((l) => l.startsWith('退款'))) miss.push('退款说明');
  if (miss.length) md += `| ${a.name} | ${miss.join('、')} |\n`;
}
md += `\n## 各品牌资料出入\n\n`;
for (const a of airports) {
  const c = NOTES[a.slug].conflicts;
  if (c.length) md += `### ${a.name}（${a.sourceFile}）\n\n${c.map((x) => `- ${x}`).join('\n')}\n\n`;
}
writeFileSync(join(ROOT, 'docs/airport-md-validation.md'), md);
console.log('docs/airport-md-validation.md 已生成');
