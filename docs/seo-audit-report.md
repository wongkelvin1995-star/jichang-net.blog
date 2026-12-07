# 技术 SEO 审计报告（2026-12-05，本地构建）

来源：`npm run audit`（明细 `docs/audit-result.json`）。

| 检查 | 结果 |
|---|---|
| 页面 / 可索引 / sitemap | 91 / 89 / 89 |
| 重复 Title、Description | 0 |
| 每页唯一 H1、标题层级 | 通过 |
| Canonical 自指向 | 通过 |
| lang=zh-CN、图片 Alt、JSON-LD 可解析 | 通过 |
| 内部链接与锚点（3279 处） | 无失效 |
| 推广链接 rel=sponsored | 通过 |
| robots.txt、IndexNow 密钥文件、404.html、OG 图 | 存在 |
| 敏感信息格式扫描 | 未发现 |
| 错误 / 警告 | 0 / 0 |

已实现：WebSite（首页）、BreadcrumbList、Article / TechArticle、FAQPage（仅 FAQ 页且内容可见）、Open Graph、Twitter Card、静态预渲染。

## 首页
Title、H1、Description 与总指令第 06 节一致。

## 未做 / 无法在本地验证
- 未部署：线上 HTTP 状态、HTTPS、www 跳转、响应头未验证。
- 未提交 IndexNow、未接入 Bing Webmaster Tools。
- 无搜索量、排名、竞争数据；不能保证收录或进入首页前三。
- 未运行 Lighthouse 或真实性能测量。
- 官网推广链接已于 2026-12-07 各访问一次（见 verification-report.md）；访问可能被品牌方统计为一次点击。

## 2026-12-07 资料核实升级后复查
- 未改动任何 Title、H1、Canonical、URL、文章链接与品牌页路径（git diff 逐行核对，仅品牌页等增加了 lastmod 与核实内容）。
- Sitemap 仍为 89 个 URL；受核实内容更新影响的 26 个页面 lastmod 为 2026-12-07，其余保持 2026-12-05。
- 核实状态、核实日期、价格均为页面 HTML 文本，不依赖脚本或图片；未新增任何评分、评价或认证类结构化数据。
- 审计新增：核实标签跨页一致性（429 个标签）、价格与原始 MD 及品牌页一致、官网访问记录、免责声明、字体栈。结果 0 错误、0 警告。
