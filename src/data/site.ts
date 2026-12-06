export const SITE = {
  name: '机场网络',
  nameEn: 'Airport Network Journal',
  url: 'https://jichang-net.blog',
  contentYear: 2026,
  updated: '2026-12-05',
  // 站长尚未提供联系方式；填写后纠错与案例投稿入口会自动显示。
  contactEmail: '',
};

export const NAV = [
  { label: '首页', href: '/' },
  { label: '网络诊断', href: '/diagnostics/' },
  { label: '连接问题', href: '/connection/' },
  { label: '故障案例', href: '/cases/' },
  { label: '网络研究', href: '/articles/' },
  { label: '稳定机场', href: '/stable-airports/' },
  { label: '工具箱', href: '/tools/' },
  { label: '关于本站', href: '/about/' },
];

export const TOOLS = [
  { href: '/diagnostics/', name: '机场网络交互式诊断', desc: '按现象和对照结果分支分析可能原因。' },
  { href: '/tools/checklist/', name: '网络故障对照检查表', desc: '换网络、换设备、换节点，记录每一次对照的结果。' },
  { href: '/tools/latency-analyzer/', name: '延迟与丢包数据分析', desc: '粘贴 ping 输出或延迟读数，计算丢失率、中位数与抖动。' },
  { href: '/tools/stability-log/', name: '稳定性测试记录比较', desc: '积累多时段记录，按时段、网络或节点对比。' },
  { href: '/tools/plan-matcher/', name: '套餐与网络需求匹配', desc: '按预算、流量和地区从站长资料中筛选套餐。' },
  { href: '/tools/report/', name: '客服故障报告生成器', desc: '整理排查信息并自动遮盖敏感内容，由你自行复制提交。' },
];

export const CATEGORY_LABEL = {
  connection: '机场连接问题',
  stability: '网络稳定性研究',
  device: '设备与本地网络',
  isp: '运营商与网络线路',
  choose: '稳定机场选择',
} as const;
