# 年度更新政策

- 首页与专题 Title 保持常青，不带年份。
- 字段：contentYear、datePublished、dateModified、lastVerifiedAt、updateHistory（文章与专题 frontmatter，构建时强制）。
- 只有完成真实资料更新与核对后才改日期；禁止批量替换年份。
- 新年度：新建 `/stable-airports/2027/`，保留 2026 页面存档；在 `updates.ts` 追加记录。
- 非内容集合页面的日期在 `src/data/site.ts` 的 updated；修改它会改变这些页面的 sitemap lastmod，只在确有更新时修改。
- 每次更新后运行 `npm run verify`，部署后再执行 IndexNow。
