# 部署指南（Cloudflare Pages）

## 构建设置
| 项 | 值 |
|---|---|
| 构建命令 | `npm run build` |
| 输出目录 | `dist` |
| 环境变量 | `NODE_VERSION` = `22.23.4` |

Astro 7.4 要求 Node ≥ 22.23.4。`NODE_VERSION` 会覆盖仓库里的 `.node-version`，两者应保持一致。仓库已推送到 GitHub，可直接连接 Pages；也可本地构建后上传：

```powershell
npm run verify
```
```powershell
npx wrangler pages deploy dist
```

## 域名
1. 绑定 `jichang-net.blog`。
2. 开启 Always Use HTTPS。
3. 用 Redirect Rules 将 `www.jichang-net.blog/*` 301 到根域（`_redirects` 不能做跨域名跳转）。
4. 将 `*.pages.dev` 预览域名跳转到正式域名或加访问限制，避免重复收录。

## 上线后
1. 抽查首页、品牌页、不存在的地址（应返回 404）、`/sitemap.xml`、`/robots.txt`。
2. 打开 `/<密钥>.txt`（密钥见 `indexnow.config.json`）。
3. Bing Webmaster Tools 验证站点并提交 sitemap。
4. 演练后再提交 IndexNow：

```powershell
node scripts/indexnow.mjs
```
```powershell
node scripts/indexnow.mjs --submit
```

提交成功不代表收录，更不代表排名。

## 上线前建议
补充联系方式；确认各品牌资料出入；通读文章；确认测试图中的兄弟站署名可以在本站展示。
