export interface FlatPlan {
  slug: string; brand: string; group: string; name: string; gb: number | null;
  prices: Record<string, number>; protocols: string[]; regions: string; line: string; note: string;
}

export interface Need {
  billing: 'monthly' | 'annual' | 'once';
  budget: number; // monthly/annual：折合每月预算；once：一次性总预算
  gb: number; // monthly/annual：每月流量；once：总流量
  region: string;
  protocol: string;
}

export function match(plans: FlatPlan[], n: Need) {
  return plans.flatMap((p) => {
    if (p.gb == null || p.gb < n.gb) return [];
    if (n.region && !p.regions.includes(n.region)) return [];
    if (n.protocol && !p.protocols.includes(n.protocol)) return [];
    let cost: number | undefined;
    let pay = 0;
    if (n.billing === 'once') {
      if (p.group !== 'nonExpiring') return [];
      pay = cost = p.prices.once ?? p.prices.annual;
    } else if (n.billing === 'monthly') {
      if (p.group !== 'cycle' && p.group !== 'custom') return [];
      pay = cost = p.prices.monthly;
    } else {
      if (p.group === 'nonExpiring') return [];
      pay = p.prices.annual ?? NaN;
      cost = pay / 12;
    }
    if (cost == null || !Number.isFinite(cost) || cost > n.budget) return [];
    return [{ ...p, cost: Math.round(cost * 100) / 100, pay, unit: Math.round((cost / p.gb) * 1000) / 1000 }];
  }).sort((a, b) => a.cost - b.cost || b.gb! - a.gb!);
}
