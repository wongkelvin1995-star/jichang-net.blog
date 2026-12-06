import data from '../data/airports.json';
import { NOTES } from '../data/airport-notes.ts';

type Raw = (typeof data.airports)[number];
export type Plan = Raw['plans'][number];
export interface TestBlock {
  kind: string; when: string; lines: string[]; date: string | null; regions: any[];
  summary?: { total: number | null; responded: number | null; avgMs: number; minMs: number; maxMs: number };
}
export type Airport = Omit<Raw, 'tests'> & { tests: { blocks: TestBlock[]; note: string } };

export const airports = ([...data.airports] as unknown as Airport[]).sort((a, b) => a.order - b.order);
export const note = (slug: string) => NOTES[slug]!;

export const GROUP_LABEL: Record<string, string> = {
  cycle: '周期套餐',
  annualSmall: '年付小包',
  nonExpiring: '不限时流量包',
  custom: '独享 / 定制',
};

export const PERIOD_LABEL: Record<string, string> = {
  monthly: '月付', quarterly: '季付', half: '半年付', annual: '年付', twoYear: '两年付', threeYear: '三年付', once: '一次性',
};

export const priceText = (p: Plan) =>
  Object.entries(p.prices as Record<string, number>).map(([k, v]) => `${PERIOD_LABEL[k]} ¥${v}`).join(' ｜ ');

export const entryMonthly = (a: Airport) => {
  const list = a.plans.filter((p) => p.group === 'cycle').map((p) => (p.prices as Record<string, number>).monthly).filter((v): v is number => !!v);
  return list.length ? Math.min(...list) : null;
};

/** 扁平化套餐，供比较表与匹配工具使用 */
export const flatPlans = () =>
  airports.flatMap((a) =>
    a.plans.map((p) => ({
      slug: a.slug,
      brand: a.name,
      group: p.group,
      name: p.name,
      gb: p.trafficGB,
      prices: p.prices as Record<string, number>,
      protocols: a.protocols,
      regions: a.regions,
      line: a.lineType || a.networkLines.join(' '),
      note: p.note,
    })),
  );

export const testStatus = (a: Airport) => {
  const kinds = new Set(a.tests.blocks.filter((b) => b.regions.length || b.lines.some((l) => !l.includes('待补充'))).map((b) => b.kind));
  return {
    broadband: a.tests.blocks.some((b) => b.kind === '宽带节点实测图' && b.regions.length > 0),
    owner: kinds.has('站长实测'),
    brand: [...kinds].some((k) => k.startsWith('品牌方')),
  };
};

export const CHARTS: Record<string, { file: string; alt: string }[]> = {
  lingdongyun: [
    { file: 'lingdong-2000.png', alt: '灵动云 2026-11-29 北京时间 20:00–21:00 全部 60 个节点客户端延迟记录图' },
    { file: 'lingdong-brand-1130.png', alt: '灵动云 2026-11-30 10:40 新加坡出口测速与连通性检测图（品牌方提供）' },
    { file: 'lingdong-4nodes-undated.png', alt: '灵动云四个地区节点 Cloudflare 测速汇总图，图中只标注时刻 01:08–01:15，未标注日期' },
  ],
  twilight: [{ file: 'twilight-0100.png', alt: '暮光加速北京时间 01:00–02:00 的 60 节点延迟记录图' }],
  invisible: [{ file: 'invisible-0700.png', alt: '隐形人北京时间 07:00–08:00 的 60 节点延迟记录图，3 个节点超时' }],
  flycat: [{ file: 'flycat-1100.png', alt: '飞猫云北京时间 11:00–12:00 的 19 节点延迟记录图，1 个节点超时' }],
  laddercloud: [{ file: 'laddercloud-1400.png', alt: '梯子云北京时间 14:00–15:00 的 49 节点延迟记录图，日本 01 超时' }],
  flyv: [{ file: 'flyv-1700.png', alt: '飞V 北京时间 17:00–18:00 的 60 节点延迟记录图，美国 04 超时' }],
};
