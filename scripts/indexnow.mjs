// 默认只演练。仅在正式部署后执行：node scripts/indexnow.mjs --submit
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, DIST, SITE } from './walk.mjs';

const { host, key } = JSON.parse(readFileSync(join(ROOT, 'indexnow.config.json'), 'utf8'));
const urlList = [...readFileSync(join(DIST, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const keyLocation = `${SITE}/${key}.txt`;

if (!process.argv.includes('--submit')) {
  console.log(`演练模式：将提交 ${urlList.length} 个 URL（host=${host}，keyLocation=${keyLocation}）。加 --submit 才会真正发送。`);
  process.exit(0);
}
const check = await fetch(keyLocation);
if (!check.ok || (await check.text()).trim() !== key) {
  console.error(`密钥验证失败：${keyLocation}（HTTP ${check.status}）。请先完成部署。`);
  process.exit(1);
}
const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'content-type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host, key, keyLocation, urlList }),
});
console.log(`IndexNow 返回 HTTP ${res.status}。这只表示请求已接收或被拒绝，不代表收录或排名。`);
process.exit(res.ok ? 0 : 1);
