import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const json = (p: string) => JSON.parse(readFileSync(new URL(p, root), 'utf8'));
const { airports, sourceDate } = json('src/data/airports.json');
const ver = json('src/data/verification.json');
const links = json('src/data/link-checks.json');
const FIELDS = ['verificationStatus', 'officialWebsiteVerified', 'pricingVerified', 'operationalStatus', 'protocolVerified', 'clientVerified', 'speedTestVerified', 'couponVerified', 'verifiedAt', 'verificationSource'];
const day = (s: string) => Math.round(Date.parse(s) / 86400000);

test('每个品牌都有完整的核实字段，且与资料版本对应', () => {
  assert.equal(ver.dataVersion, sourceDate);
  for (const a of airports) {
    const v = ver.brands[a.slug];
    assert.ok(v, `缺少 ${a.slug}`);
    for (const f of FIELDS) assert.ok(f in v, `${a.slug} 缺少 ${f}`);
    assert.match(v.verifiedAt, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(v.verificationSource.length > 20);
  }
});

test('资料文件变动后核实数据必须重新生成（指纹一致）', () => {
  for (const a of airports) {
    const hash = createHash('sha256').update(readFileSync(new URL(`sources/airport-md/${a.sourceFile}`, root))).digest('hex').slice(0, 16);
    assert.equal(ver.brands[a.slug].fingerprint, hash, `${a.name} 的资料文件已变化，请运行 node scripts/verify-airports.mjs`);
  }
});

const owner = json('src/data/owner-confirmations.json');
const byOwner = (item: any) => item.basis.startsWith('站长确认');

test('“正常运营”必须有窗口期内的测试记录或站长确认', () => {
  for (const a of airports) {
    const v = ver.brands[a.slug];
    const dates = a.tests.blocks.map((b: any) => b.date).filter(Boolean).sort();
    if (v.operationalStatus !== 'normal') continue;
    const evidence = byOwner(v.items.operation) ? (owner.connected[a.slug] ?? owner.confirmedAt) : dates.at(-1);
    assert.ok(evidence, `${a.name} 无依据却标正常运营`);
    assert.ok(day(v.verifiedAt) - day(evidence) <= ver.operationWindowDays, `${a.name} 依据已过期`);
  }
});

test('“站长实测”只在站长提供的测试记录存在时出现，品牌方测速不冒充', () => {
  for (const a of airports) {
    const kinds = new Set(a.tests.blocks.map((b: any) => b.kind));
    const owner = [...kinds].some((k: any) => ['宽带节点实测图', '站长实测'].includes(k) && a.tests.blocks.some((b: any) => b.kind === k && !b.lines.some((l: string) => l.includes('待补充'))));
    const brand = [...kinds].some((k: any) => k.startsWith('品牌方'));
    const expect = owner ? 'owner' : brand ? 'brand' : 'none';
    assert.equal(ver.brands[a.slug].speedTestVerified, expect, a.name);
  }
});

test('官网已核实必须有成功的访问记录且无跨域跳转', () => {
  for (const a of airports) {
    const v = ver.brands[a.slug];
    const l = links.results[a.slug];
    assert.ok(l && l.url === a.promoUrl, `${a.name} 访问记录缺失或与入口不一致`);
    if (v.officialWebsiteVerified) {
      assert.ok(l.ok && (l.finalHost === new URL(a.promoUrl).host || l.finalHost === owner.officialDomains[a.slug]), a.name);
    }
  }
});

test('价格已核实的品牌没有折算异常标记，有异常的不得标已核实', () => {
  for (const a of airports) {
    const v = ver.brands[a.slug];
    assert.equal(v.pricingVerified, v.items.pricing.state === 'ok' && v.items.traffic.state === 'ok');
    if (v.items.pricing.state === 'update') assert.equal(v.pricingVerified, false);
  }
});

test('没有独立证据的项目只能以“站长确认”标为已核实，并注明依据', () => {
  for (const a of airports) {
    const v = ver.brands[a.slug];
    for (const k of ['client', 'payment', 'support', 'coupon']) {
      if (v.items[k].state === 'ok') assert.ok(byOwner(v.items[k]), `${a.name}.${k} 缺少依据`);
    }
    // 站长确认不能凭空产生测速记录
    if (!a.tests.blocks.length) assert.equal(v.speedTestVerified, 'none', a.name);
  }
  assert.ok(existsSync(new URL('src/data/link-checks.json', root)));
});
