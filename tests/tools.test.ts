import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { analyze } from '../src/lib/latency.ts';
import { redact } from '../src/lib/redact.ts';
import { diagnose, questionsFor, SYMPTOMS } from '../src/lib/diagnosis.ts';
import { summarize, toCSV, type Rec } from '../src/lib/stability.ts';
import { match, type FlatPlan } from '../src/lib/matcher.ts';

test('Windows 中文 ping 输出：统计行不计入样本', () => {
  const s = analyze(`正在 Ping example.com 具有 32 字节的数据:
来自 192.0.2.1 的回复: 字节=32 时间=40ms TTL=51
请求超时。
来自 192.0.2.1 的回复: 字节=32 时间=50ms TTL=51
来自 192.0.2.1 的回复: 字节=32 时间<1ms TTL=51
    数据包: 已发送 = 4，已接收 = 3，丢失 = 1 (25% 丢失)，
    最短 = 0ms，最长 = 50ms，平均 = 30ms`);
  assert.equal(s.sent, 4);
  assert.equal(s.lost, 1);
  assert.equal(s.lossPct, 25);
  assert.equal(s.max, 50);
  assert.equal(s.jitter, 49); // 超时两侧不配对，仅 50→1
});

test('数值列表模式', () => {
  const s = analyze('10, 20 超时 30ms');
  assert.deepEqual([s.sent, s.received, s.mean, s.median, s.jitter, s.mode], [4, 3, 20, 20, 10, 'list']);
  assert.equal(analyze('').sent, 0);
});

test('脱敏覆盖订阅链接、IP、邮箱、令牌，保留时间', () => {
  const { text } = redact('21:30:15 订阅 https://a.example/api/v1/sub?token=abc 邮箱 a.b@example.com IP 203.0.113.9 v6 2001:db8::1 vless://uuid@host:443 密码: hunter2 手机 13800138000 C:\\Users\\alice\\log');
  for (const leaked of ['token=abc', 'a.b@example.com', '203.0.113.9', '2001:db8::1', 'uuid@host', 'hunter2', '13800138000', 'alice']) {
    assert.ok(!text.includes(leaked), leaked);
  }
  assert.ok(text.includes('21:30:15'));
});

test('所有现象在全部未知时不认定服务端优先', () => {
  for (const [s] of SYMPTOMS) {
    const r = diagnose(s, {});
    assert.ok(r.findings.length > 0, s);
    assert.ok(!r.findings.some((f) => f.cat === 'server' && f.level === '优先排查'), s);
    assert.match(r.caveat, /证据不足/);
    assert.ok(questionsFor(s).length >= 3);
  }
});

test('单节点超时不认定服务端；跨设备跨网络且账户正常才提升优先级', () => {
  const one = diagnose('partial-timeout', { account: 'ok', direct: 'ok' });
  assert.notEqual(one.findings.find((f) => f.cat === 'server')?.level, '优先排查');
  const broad = diagnose('all-timeout', { direct: 'ok', account: 'ok', otherDevice: 'fail', otherNetwork: 'fail', otherNode: 'fail' });
  assert.equal(broad.findings.find((f) => f.cat === 'server')?.level, '优先排查');
});

test('基础网络异常时优先本地网络', () => {
  const r = diagnose('cannot-connect', { direct: 'fail' });
  assert.equal(r.findings[0]!.cat, 'local');
  assert.ok(r.unverified.some((u) => u.includes('服务端')));
});

test('稳定性记录按测试方法分组', () => {
  const base: Rec = { date: '2026-12-01', time: '21:00', network: '宽带', node: 'A', method: 'icmp', latency: 50, loss: 0, down: null, disconnects: 0 };
  const g = summarize([base, { ...base, method: 'client', latency: 80 }], 'period');
  assert.equal(g.length, 2);
  assert.ok(g.every((x) => !x.enough));
  assert.ok(toCSV([{ ...base, node: '=cmd' }]).includes(`"'=cmd"`));
});

test('套餐匹配遵守预算与流量', () => {
  const data = JSON.parse(readFileSync(new URL('../src/data/airports.json', import.meta.url), 'utf8'));
  const plans: FlatPlan[] = data.airports.flatMap((a: any) => a.plans.map((p: any) => ({ slug: a.slug, brand: a.name, group: p.group, name: p.name, gb: p.trafficGB, prices: p.prices, protocols: a.protocols, regions: a.regions, line: '', note: '' })));
  const r = match(plans, { billing: 'monthly', budget: 20, gb: 100, region: '', protocol: '' });
  assert.ok(r.length > 0);
  assert.ok(r.every((p) => p.cost <= 20 && p.gb! >= 100));
  assert.ok(match(plans, { billing: 'once', budget: 100, gb: 100, region: '', protocol: '' }).every((p) => p.group === 'nonExpiring'));
});

test('资料库：20 家、图表区域加权平均与总平均一致', () => {
  const data = JSON.parse(readFileSync(new URL('../src/data/airports.json', import.meta.url), 'utf8'));
  assert.equal(data.airports.length, 20);
  for (const a of data.airports) for (const b of a.tests.blocks) {
    if (!b.summary) continue;
    const r = b.regions.filter((x: any) => x.avgMs != null);
    const n = r.reduce((s: number, x: any) => s + x.responded, 0);
    assert.equal(n, b.summary.responded, a.name);
    assert.ok(Math.abs(r.reduce((s: number, x: any) => s + x.avgMs * x.responded, 0) / n - b.summary.avgMs) < 0.15, a.name);
  }
});
