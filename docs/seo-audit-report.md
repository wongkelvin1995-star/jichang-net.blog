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
- 官网推广链接未做访问测试（避免产生推广点击），只核对与资料一致。
