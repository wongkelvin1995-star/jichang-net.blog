import data from '../data/verification.json';

export type State = 'ok' | 'update' | 'pending' | 'info';
export interface Item { state: State; note: string; basis: string; level?: string }
export interface Verification {
  slug: string;
  verifiedAt: string;
  verificationStatus: 'verified' | 'update' | 'pending';
  officialWebsiteVerified: boolean;
  pricingVerified: boolean;
  operationalStatus: 'normal' | 'needs-update' | 'unverified';
  protocolVerified: boolean;
  clientVerified: boolean;
  speedTestVerified: 'owner' | 'brand' | 'none';
  couponVerified: boolean;
  verificationSource: string;
  fingerprint: string;
  items: Record<string, Item>;
}

const brands = data.brands as unknown as Record<string, Verification>;
export const verification = (slug: string): Verification => {
  const v = brands[slug];
  if (!v) throw new Error(`缺少核实数据：${slug}`);
  return v;
};
export const OPERATION_WINDOW_DAYS = data.operationWindowDays;
export const LATEST_VERIFIED_AT = Object.values(brands).map((v) => v.verifiedAt).sort().at(-1)!;

export const ITEM_LABEL: [string, string][] = [
  ['brand', '品牌资料'], ['officialWebsite', '官方网站'], ['entryLink', '官网入口链接'], ['pricing', '套餐价格'], ['traffic', '套餐流量'],
  ['operation', '上线及运营状态'], ['nodes', '节点线路（地区与数量）'], ['protocol', '网络协议'], ['client', '客户端支持'],
  ['subscription', '第三方订阅兼容性'], ['coupon', '优惠码'], ['payment', '支付方式'], ['support', '客服渠道'], ['speedTest', '节点测速资料'],
];

export type Icon = 'check' | 'shield' | 'dot' | 'gauge' | 'warn' | 'minus';
export interface Chip { key: string; state: State; icon: Icon; text: string }

const TEXT: Record<string, Record<State, [Icon, string]>> = {
  overall: { ok: ['check', '资料已核实'], update: ['warn', '待更新'], pending: ['minus', '待核实'], info: ['minus', '待核实'] },
  website: { ok: ['shield', '官网已核实'], update: ['warn', '官网待更新'], pending: ['minus', '官网待核实'], info: ['minus', '官网待核实'] },
  pricing: { ok: ['check', '价格已核实'], update: ['warn', '价格待更新'], pending: ['minus', '价格待核实'], info: ['minus', '价格待核实'] },
  operation: { ok: ['dot', '正常运营'], update: ['warn', '运营状态待更新'], pending: ['minus', '运营状态待核实'], info: ['minus', '运营状态待核实'] },
  speed: { ok: ['gauge', '站长实测 · 已记录'], info: ['gauge', '品牌方测速 · 已记录'], update: ['warn', '测速待更新'], pending: ['minus', '测速待核实'] },
};

export function chip(slug: string, kind: keyof typeof TEXT): Chip {
  const v = verification(slug);
  const state: State =
    kind === 'overall' ? (v.verificationStatus === 'verified' ? 'ok' : v.verificationStatus)
    : kind === 'website' ? (v.officialWebsiteVerified ? 'ok' : v.items.officialWebsite!.state === 'update' || v.items.entryLink!.state === 'update' ? 'update' : 'pending')
    : kind === 'pricing' ? (v.pricingVerified ? 'ok' : v.items.pricing!.state === 'update' || v.items.traffic!.state === 'update' ? 'update' : 'pending')
    : kind === 'operation' ? ({ normal: 'ok', 'needs-update': 'update', unverified: 'pending' } as const)[v.operationalStatus]
    : ({ owner: 'ok', brand: 'info', none: 'pending' } as const)[v.speedTestVerified];
  const [icon, text] = TEXT[kind]![state];
  return { key: `${slug}:${kind}`, state, icon, text };
}

export const cardChips = (slug: string) => (['website', 'pricing', 'operation', 'speed'] as const).map((k) => chip(slug, k));

export const itemChip = (slug: string, id: string): Chip => {
  const it = verification(slug).items[id]!;
  const map: Record<State, [Icon, string]> = {
    ok: ['check', id === 'speedTest' ? '站长实测 · 已记录' : '已核实'],
    update: ['warn', '待更新'],
    pending: ['minus', '待核实'],
    info: ['gauge', '品牌方测速 · 已记录'],
  };
  const [icon, text] = map[it.state];
  return { key: `${slug}:item-${id}`, state: it.state, icon, text };
};

export const DISCLAIMER =
  '本站依据品牌公开资料、官方网站信息、套餐资料及站长实际测试记录，对各项机场资料进行整理与核实。核实状态代表对应资料在记录时获得确认，不代表对未来价格、网络稳定性或服务质量作出永久保证。';
