import { median } from './latency.ts';

export const METHODS: Record<string, string> = {
  client: '客户端节点延迟',
  icmp: 'ICMP ping',
  app: '网站 / 应用访问耗时',
  speed: '下载测速',
};

export interface Rec {
  date: string; time: string; network: string; node: string; method: string;
  latency: number | null; loss: number | null; down: number | null; disconnects: number | null;
}

export const period = (time: string) => {
  const h = Number(time.slice(0, 2));
  if (!/^\d\d:\d\d/.test(time)) return '未记录';
  if (h < 6) return '凌晨 00–06';
  if (h < 12) return '上午 06–12';
  if (h < 19) return '下午 12–19';
  return '晚间 19–24';
};

const avg = (v: number[]) => (v.length ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 100) / 100 : null);
const nums = (v: (number | null)[]) => v.filter((x): x is number => x != null && Number.isFinite(x));

/** 只在同一种测试方法内部分组汇总，不跨方法混合 */
export function summarize(records: Rec[], by: 'period' | 'network' | 'node') {
  const groups = new Map<string, Rec[]>();
  for (const x of records) {
    const key = `${x.method}\u0000${by === 'period' ? period(x.time) : x[by] || '未记录'}`;
    (groups.get(key) ?? groups.set(key, []).get(key)!).push(x);
  }
  return [...groups].map(([key, list]) => {
    const [method, label] = key.split('\u0000') as [string, string];
    const days = new Set(list.map((x) => x.date)).size;
    return {
      method, label, count: list.length, days,
      latencyMedian: median(nums(list.map((x) => x.latency))),
      lossMean: avg(nums(list.map((x) => x.loss))),
      downMedian: median(nums(list.map((x) => x.down))),
      disconnects: nums(list.map((x) => x.disconnects)).reduce((a, b) => a + b, 0),
      enough: list.length >= 9 && days >= 3,
    };
  }).sort((a, b) => a.method.localeCompare(b.method) || a.label.localeCompare(b.label, 'zh'));
}

const HEAD = ['date', 'time', 'network', 'node', 'method', 'latency', 'loss', 'down', 'disconnects'] as const;

export const toCSV = (r: Rec[]) =>
  [HEAD.join(','), ...r.map((x) => HEAD.map((k) => {
    const v = String(x[k] ?? '');
    // 防止表格软件把单元格当公式执行
    const safe = /^[=+\-@]/.test(v) ? `'${v}` : v;
    return `"${safe.replace(/"/g, '""')}"`;
  }).join(','))].join('\r\n');
