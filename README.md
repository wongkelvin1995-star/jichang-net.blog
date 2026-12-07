# 机场网络 · Airport Network Journal（jichang-net.blog）

读者优先的机场网络连接诊断与稳定性研究站。Astro 静态站点 + TypeScript + Content Collections（Zod）+ Pagefind。

## 常用命令（需要 Node ≥ 22.23.4）

```powershell
npm install
```
```powershell
npm run dev
```
```powershell
npm run verify
```

`verify` 依次执行单元测试、构建（解析 MD → Astro → sitemap → Pagefind）、关键词映射、发布前审计。`npm run preview` 预览构建结果；`npm run check` 做类型检查。

## 目录

| 路径 | 内容 |
|---|---|
| sources/airport-md/ | 站长机场资料副本（唯一数据源） |
| src/data/airports.json | 自动生成，勿手改 |
| src/data/airport-notes.ts | 本站对各品牌的整理、限制与资料出入 |
| src/data/cases.ts · faq.ts · updates.ts · site.ts | 案例、FAQ、更新记录、站点配置 |
| src/content/articles/ · topics/ | 30 篇文章、14 个专题 |
| src/lib/ | 诊断、延迟分析、脱敏、记录汇总、套餐匹配（纯函数，含测试） |
| scripts/ | 解析、sitemap、关键词、审计、资料校验、IndexNow、OG 图 |
| docs/ | 交付文档 |

## 资料核实（品牌状态）

核实数据在 `src/data/verification.json`，由 `node scripts/verify-airports.mjs` 按规则生成（依据：站长资料、`src/data/link-checks.json` 官网入口访问记录、测试记录）。所有页面的状态标签都读取这一份数据。

```powershell
node scripts/check-links.mjs
```
```powershell
node scripts/verify-airports.mjs
```
```powershell
node scripts/verification-report.mjs
```

- 核实日期是运行脚本时的实际日期；某品牌核实内容没有变化时保留原日期，构建不会改动。
- 品牌 MD 文件变动后，`npm test` 会因指纹不一致而失败，提醒重新核实。
- 规则与证据等级见 `docs/verification-report.md` 和网站“关于本站 → 资料核实说明”。

## 更新资料

1. 用新版 MD 覆盖 `sources/airport-md/`（先自行备份旧版）。
2. 同步检查 `airport-notes.ts` 中的文字是否仍然成立，更新 `updates.ts` 与相关页面的核对日期。
3. 运行 `npm run verify` 与 `node scripts/md-validation.mjs`。

## 待站长补充

- 公开联系方式：填入 `src/data/site.ts` 的 `contactEmail`。
- 真实故障案例（脱敏后）、浪网 22–23 点节点图、4 家无测试品牌的资料、品牌 Logo。

订阅链接口径已于 2026-12-05 确认：保持现有写法（联系客服获取，同时提示存在暂停通知）。
