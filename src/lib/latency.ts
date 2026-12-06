export interface LatencyStats {
  sent: number; received: number; lost: number; lossPct: number;
  min: number | null; max: number | null; mean: number | null; median: number | null;
  p95: number | null; stdev: number | null; jitter: number | null;
  mode: 'ping' | 'list';
}

const TIME = /(?:time|时间)\s*([=<])\s*([\d.]+)\s*ms/i;
const FAIL = /请求超时|Request timed out|Request timeout|无法访问目标主机|无法访问目标网|Destination (?:host|net) unreachable|General failure|一般故障/i;

/** 返回按顺序排列的样本；null 表示该次无回应 */
export function parseSamples(input: string): { samples: (number | null)[]; mode: 'ping' | 'list' } {
  const lines = input.split(/\r?\n/);
  if (lines.some((l) => TIME.test(l) || FAIL.test(l))) {
    const samples: (number | null)[] = [];
    for (const l of lines) {
      const m = l.match(TIME);
      if (m) samples.push(Number(m[2]));
      else if (FAIL.test(l)) samples.push(null);
    }
    return { samples, mode: 'ping' };
  }
  const samples: (number | null)[] = [];
  for (const tok of input.split(/[\s,，;；、]+/).filter(Boolean)) {
    if (/^(timeout|超时|x|-|lost|丢失)$/i.test(tok)) samples.push(null);
    else {
      const m = tok.match(/^(\d+(?:\.\d+)?)(ms)?$/i);
      if (m) samples.push(Number(m[1]));
    }
  }
  return { samples, mode: 'list' };
}

export const median = (v: number[]) => {
  if (!v.length) return null;
  const s = [...v].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
};

const r = (n: number | null) => (n == null ? null : Math.round(n * 100) / 100);

export function analyze(input: string): LatencyStats {
  const { samples, mode } = parseSamples(input);
  const ok = samples.filter((x): x is number => x != null);
  const mean = ok.length ? ok.reduce((a, b) => a + b, 0) / ok.length : null;
  const sorted = [...ok].sort((a, b) => a - b);
  // 抖动：相邻两次且都有回应的延迟差绝对值的平均数
  const diffs: number[] = [];
  for (let i = 1; i < samples.length; i++) {
    const a = samples[i - 1], b = samples[i];
    if (a != null && b != null) diffs.push(Math.abs(b - a));
  }
  return {
    sent: samples.length,
    received: ok.length,
    lost: samples.length - ok.length,
    lossPct: samples.length ? r(((samples.length - ok.length) / samples.length) * 100)! : 0,
    min: sorted[0] ?? null,
    max: sorted.at(-1) ?? null,
    mean: r(mean),
    median: r(median(ok)),
    p95: ok.length ? sorted[Math.ceil(ok.length * 0.95) - 1]! : null,
    stdev: ok.length > 1 ? r(Math.sqrt(ok.reduce((s, x) => s + (x - mean!) ** 2, 0) / (ok.length - 1))) : null,
    jitter: diffs.length ? r(diffs.reduce((a, b) => a + b, 0) / diffs.length) : null,
    mode,
  };
}
