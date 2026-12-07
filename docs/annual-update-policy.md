# 年度更新政策

- 首页与专题 Title 保持常青，不带年份。
- 字段：contentYear、datePublished、dateModified、lastVerifiedAt、updateHistory（文章与专题 frontmatter，构建时强制）。
- 只有完成真实资料更新与核对后才改日期；禁止批量替换年份。
- 新年度：新建 `/stable-airports/2027/`，保留 2026 页面存档；在 `updates.ts` 追加记录。
- 非内容集合页面的日期在 `src/data/site.ts` 的 updated；修改它会改变这些页面的 sitemap lastmod，只在确有更新时修改。
- 每次更新后运行 `npm run verify`，部署后再执行 IndexNow。

## 品牌核实状态的更新
- 重新核实：`node scripts/check-links.mjs` → `node scripts/verify-airports.mjs` → `node scripts/verification-report.mjs`。
- 某品牌核实内容变化才会更新它的 verifiedAt；内容不变保留原日期。
- 品牌 MD 变动后指纹不一致，`npm test` 失败，直到重新核实。
- 运营状态的有效期窗口为 30 天：窗口外自动显示“待更新”，需要新的使用或测试记录。
