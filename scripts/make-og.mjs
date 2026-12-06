import sharp from 'sharp';
import { join } from 'node:path';
import { ROOT } from './walk.mjs';

const font = "'Microsoft YaHei','Noto Sans SC','PingFang SC',sans-serif";
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
<rect width="1200" height="630" fill="#173446"/><rect x="0" y="606" width="1200" height="24" fill="#287B83"/>
<text x="90" y="150" font-family="${font}" font-size="34" fill="#9FD3D8" letter-spacing="4">AIRPORT NETWORK JOURNAL</text>
<text x="86" y="300" font-family="${font}" font-size="118" font-weight="700" fill="#FFFFFF">机场网络</text>
<text x="90" y="400" font-family="${font}" font-size="44" fill="#E7F0F2">连不上、不稳定：先判断问题出在哪里</text>
<text x="90" y="520" font-family="${font}" font-size="32" fill="#9FD3D8">jichang-net.blog</text>
</svg>`;
await sharp(Buffer.from(svg)).png().toFile(join(ROOT, 'public/og.png'));
console.log('public/og.png 已生成');
