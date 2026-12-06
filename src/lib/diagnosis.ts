// 问卷式排查引擎。输出只表示排查优先级，不能确认真实故障来源。
export type Cat = 'local' | 'device' | 'client' | 'isp' | 'account' | 'server';

export const CAT: Record<Cat, { name: string; href: string }> = {
  local: { name: '本地网络（宽带 / Wi-Fi / 路由器 / 移动网络）', href: '/local-network/' },
  device: { name: '设备与系统', href: '/devices/' },
  client: { name: '客户端与配置', href: '/clients/' },
  isp: { name: '运营商与网络线路', href: '/isp/' },
  account: { name: '账户与订阅状态', href: '/account/' },
  server: { name: '机场服务端', href: '/service-status/' },
};

export const SYMPTOMS = [
  ['cannot-connect', '完全无法连接'],
  ['no-internet', '显示已连接但无法上网'],
  ['all-timeout', '节点全部超时'],
  ['partial-timeout', '部分节点无法连接'],
  ['slow', '网络速度慢'],
  ['peak', '晚高峰卡顿'],
  ['disconnect', '频繁断线'],
  ['single-device', '仅单台设备异常'],
  ['single-network', '仅特定网络环境异常'],
  ['single-site', '仅特定网站或应用异常'],
  ['sub-fail', '订阅或节点列表更新失败'],
  ['client-error', '客户端出现错误提示'],
] as const;

export type Symptom = (typeof SYMPTOMS)[number][0];

export interface Question {
  id: string;
  text: string;
  options: [string, string][];
  only?: Symptom[];
  skip?: Symptom[];
}

const UNKNOWN: [string, string] = ['unknown', '还没试 / 不确定'];

export const QUESTIONS: Question[] = [
  { id: 'direct', text: '完全退出客户端后，直接访问常用的国内网站是否正常？', options: [['ok', '正常'], ['fail', '也不正常'], UNKNOWN] },
  { id: 'account', text: '在服务商账户页面看到的套餐状态是？', options: [['ok', '在有效期内且流量充足'], ['bad', '到期 / 流量用尽 / 超设备限制'], UNKNOWN] },
  { id: 'otherDevice', text: '同一账户、同一网络，换另一台设备结果如何？', options: [['ok', '另一台设备正常'], ['fail', '另一台设备同样异常'], UNKNOWN], skip: ['single-device'] },
  { id: 'otherNetwork', text: '同一设备换一个网络（例如手机热点或另一条宽带）结果如何？', options: [['ok', '换网络后正常'], ['fail', '换网络后同样异常'], UNKNOWN], skip: ['single-network'] },
  { id: 'otherNode', text: '切换到其他地区的多个节点后结果如何？', options: [['some', '部分节点正常'], ['fail', '试过的节点都异常'], UNKNOWN], skip: ['partial-timeout', 'sub-fail'] },
  { id: 'notice', text: '服务商官网或公告渠道是否有维护、故障通知？', options: [['yes', '有相关公告'], ['no', '查过，没有'], UNKNOWN] },
  { id: 'time', text: '问题出现是否有时间规律？', options: [['evening', '主要在晚间'], ['random', '随机出现'], ['always', '任何时候都一样'], UNKNOWN], only: ['slow', 'peak', 'disconnect', 'partial-timeout', 'single-network'] },
  { id: 'change', text: '问题出现前是否更新过系统 / 客户端，或安装了安全软件、其他网络工具？', options: [['yes', '是'], ['no', '没有'], UNKNOWN], only: ['cannot-connect', 'no-internet', 'client-error', 'single-device', 'disconnect', 'all-timeout'] },
  { id: 'clock', text: '设备的日期、时间与时区是否正确并开启自动同步？', options: [['ok', '正确'], ['wrong', '有偏差'], UNKNOWN], only: ['cannot-connect', 'no-internet', 'all-timeout', 'client-error', 'single-device'] },
  { id: 'error', text: '错误提示最接近哪一类？', options: [['auth', '认证失败 / 账户无效'], ['cert', '证书或握手错误'], ['port', '端口被占用 / 启动核心失败'], ['timeout', '连接超时'], UNKNOWN], only: ['client-error'] },
];

export const questionsFor = (s: Symptom) =>
  QUESTIONS.filter((q) => (!q.only || q.only.includes(s)) && !q.skip?.includes(s));

export interface Finding { cat: Cat; level: '优先排查' | '可能原因'; reasons: string[] }
export interface Result {
  findings: Finding[];
  excluded: string[];
  unverified: string[];
  steps: string[];
  evidence: string[];
  support: string[];
  caveat: string;
}

export function diagnose(symptom: Symptom, answers: Record<string, string>): Result {
  const score: Record<Cat, number> = { local: 0, device: 0, client: 0, isp: 0, account: 0, server: 0 };
  const why: Record<Cat, string[]> = { local: [], device: [], client: [], isp: [], account: [], server: [] };
  const excluded: string[] = [];
  const steps: string[] = [];
  const add = (c: Cat, n: number, r: string) => { score[c] += n; why[c].push(r); };
  const a = (id: string) => answers[id] ?? 'unknown';

  const base: Record<Symptom, () => void> = {
    'cannot-connect': () => { add('client', 1, '完全无法连接时，客户端配置与系统代理是常见检查点'); add('account', 1, '账户状态异常也会表现为无法连接'); },
    'no-internet': () => { add('client', 2, '“已连接”只表示客户端状态，代理模式、系统代理或 DNS 仍可能异常'); add('device', 1, '系统网络设置可能未生效'); },
    'all-timeout': () => { add('local', 1, '全部超时可能是本地网络无法到达任何入口'); add('client', 1, '过期配置或错误的测试方式会让所有节点显示超时'); add('account', 1, '账户异常可能导致节点配置失效'); },
    'partial-timeout': () => { add('isp', 1, '不同节点经过的网络路径不同'); add('server', 1, '部分节点超时可能是个别节点维护，但单一读数不足以认定'); },
    slow: () => { add('isp', 1, '跨网路径与拥堵影响吞吐'); add('local', 1, 'Wi-Fi 信号与本地带宽占用会直接限制速度'); },
    peak: () => { add('isp', 2, '晚间公共链路与跨境出口负载上升'); add('server', 1, '节点负载也可能随晚间用户增多而上升'); add('local', 1, '家庭内晚间多设备占用同一带宽'); },
    disconnect: () => { add('local', 1, 'Wi-Fi 漫游、路由器重启或移动网络切换会打断连接'); add('device', 1, '系统省电与休眠策略会挂起后台连接'); add('client', 1, '客户端版本与自动切换设置可能导致重连'); },
    'single-device': () => { add('device', 3, '只有一台设备异常，差异集中在该设备'); add('client', 2, '该设备上的客户端版本或配置可能不同'); excluded.push('同账户其他设备可用时，账户整体失效与服务整体中断的可能性较低（仍需确认设备限制）'); },
    'single-network': () => { add('local', 3, '只在特定网络异常，该网络环境是主要差异'); add('isp', 2, '该网络所属运营商或出口策略可能不同'); excluded.push('换网络可用时，账户整体失效与服务整体中断的可能性较低'); },
    'single-site': () => { add('client', 2, '分流规则可能让该网站走了不合适的路径'); add('server', 1, '目标网站可能限制某些出口地址'); add('local', 1, 'DNS 缓存或本地过滤可能只影响部分域名'); excluded.push('其他网站可用时，基础网络与账户整体失效的可能性较低'); },
    'sub-fail': () => { add('account', 3, '更新失败应先核对套餐状态与订阅信息是否仍有效'); add('client', 1, '客户端版本与订阅格式可能不匹配'); add('local', 1, '更新地址本身可能在当前网络下无法访问'); },
    'client-error': () => { add('client', 3, '错误提示直接来自客户端，需要先读懂具体文字'); },
  };
  base[symptom]();

  if (a('direct') === 'fail') { add('local', 5, '不经客户端也无法正常访问，应先解决基础网络'); add('isp', 2, '宽带或移动网络本身可能异常'); steps.push('先在退出客户端的状态下恢复基础上网：重启光猫与路由器，必要时联系宽带运营商。基础网络恢复前，无法判断机场侧状态。'); }
  if (a('direct') === 'ok') excluded.push('退出客户端后国内网站正常：宽带基本连通性暂未发现问题（不代表跨境路径正常）');

  if (a('account') === 'bad') { add('account', 6, '账户页面显示到期、流量用尽或超限'); steps.push('按账户页面提示续费、等待流量重置或移除多余设备后，重新更新节点配置再测试。'); }
  if (a('account') === 'ok') { excluded.push('账户页面显示有效且流量充足：到期与流量用尽暂时排除'); score.account = Math.max(0, score.account - 2); }

  if (a('otherDevice') === 'ok') { add('device', 3, '同网络下另一台设备正常'); add('client', 2, '两台设备的客户端版本或设置存在差异'); score.server = Math.max(0, score.server - 2); excluded.push('另一台设备正常：服务整体中断的可能性较低'); }
  if (a('otherDevice') === 'fail') { add('local', 1, '同一网络下多台设备异常'); add('server', 1, '换设备后异常依旧，单台设备的差异不足以解释'); }
  if (a('otherNetwork') === 'ok') { add('local', 3, '换网络后恢复'); add('isp', 3, '原网络的运营商路径或策略可能是差异来源'); score.server = Math.max(0, score.server - 2); excluded.push('换网络后可用：账户整体失效与服务整体中断的可能性较低'); }
  if (a('otherNetwork') === 'fail') { score.local = Math.max(0, score.local - 1); add('client', 1, '换网络仍异常，需检查设备、客户端与账户'); add('server', 1, '跨网络都异常时需要把服务端纳入排查'); }

  if (a('otherNode') === 'some') { add('server', 1, '部分节点可用，异常节点可能在维护'); add('isp', 1, '异常节点的网络路径可能不佳'); excluded.push('部分节点正常：客户端完全无法工作与账户整体失效的可能性较低'); score.account = Math.max(0, score.account - 2); }
  if (a('otherNode') === 'fail') { add('client', 1, '所有节点异常常见于配置过期或代理未生效'); }

  const broad = a('otherDevice') === 'fail' && a('otherNetwork') === 'fail' && a('otherNode') !== 'some' && a('account') === 'ok' && a('direct') === 'ok';
  if (broad) { add('server', 4, '账户正常、基础网络正常，但换设备、换网络后仍异常'); steps.push('向服务商确认是否存在入口异常或维护，并附上换设备、换网络的对照结果。'); }
  if (a('notice') === 'yes') add('server', 4, '服务商已发布维护或故障公告');

  if (a('time') === 'evening') { add('isp', 2, '集中在晚间，与链路拥堵时段重合'); add('server', 1, '也可能与节点晚间负载有关'); steps.push('在同一节点分别记录白天与 20:00–23:00 的下载速度与延迟，连续至少三天。'); }
  if (a('time') === 'always') add('client', 1, '与时段无关的问题更应检查固定配置');
  if (a('change') === 'yes') { add('client', 2, '问题出现在软件变更之后'); add('device', 2, '系统更新或安全软件可能改变了网络设置'); steps.push('暂时停用新装的网络类软件，或回退到之前可用的客户端版本做对照。'); }
  if (a('clock') === 'wrong') { add('device', 4, '系统时间偏差可能导致证书校验与握手失败'); steps.push('开启自动校时并确认时区后重启客户端。'); }
  if (a('error') === 'auth') add('account', 4, '认证类错误指向账户、订阅信息或设备限制');
  if (a('error') === 'cert') { add('device', 2, '证书错误常与系统时间或安全软件有关'); add('local', 1, '公共网络的认证页或过滤设备也可能插入证书'); }
  if (a('error') === 'port') { add('client', 3, '端口占用通常是本机另一个程序或残留进程'); steps.push('退出其他网络工具并重启设备后再启动客户端。'); }
  if (a('error') === 'timeout') { add('local', 1, '超时说明请求没有得到回应，位置尚不明确'); add('isp', 1, '中间链路也可能造成超时'); }

  const generic: Partial<Record<Symptom, string>> = {
    'no-internet': '检查代理模式与系统代理开关；退出客户端后确认系统代理已还原；刷新 DNS 缓存后重试。',
    'sub-fail': '在服务商账户页面核对订阅或节点信息是否被重置；是否提供订阅链接以官网当前公告与客服答复为准。',
    'single-site': '用同一节点访问其他网站，再换一个地区节点访问该网站，记录两组结果。',
    slow: '依次记录：退出客户端的本地测速、同一节点三个不同时间的下载速度。',
    disconnect: '记录每次断开的时间点，对照路由器日志、设备休眠与网络切换记录。',
    'client-error': '复制完整错误文字与日志片段（先打码账号、IP、链接），不要只截提示框标题。',
  };
  if (generic[symptom]) steps.push(generic[symptom]!);
  if (a('direct') === 'unknown') steps.push('先退出客户端测试基础网络，这是区分本地问题的第一步。');
  if (a('account') === 'unknown') steps.push('登录服务商账户页面核对套餐有效期、剩余流量与设备数量。');
  if (answers.otherNetwork === 'unknown') steps.push('用手机热点做一次换网络对照。');
  if (answers.otherDevice === 'unknown') steps.push('在另一台设备上用同一账户做一次对照。');

  const unverified = questionsFor(symptom).filter((q) => a(q.id) === 'unknown').map((q) => q.text);
  if (a('direct') === 'fail') unverified.push('机场服务端状态：基础网络异常时无法判断');
  if (!answers.targetChecked) unverified.push('问卷无法读取你的设备、路由器、运营商链路或服务器状态，这些均未被直接检测');

  const findings = (Object.keys(score) as Cat[])
    .filter((c) => score[c] > 0)
    .sort((x, y) => score[y] - score[x])
    .map<Finding>((c) => ({ cat: c, level: score[c] >= 4 ? '优先排查' : '可能原因', reasons: why[c] }));

  const evidence = [
    '问题开始时间与时区，是否持续',
    '设备系统版本、客户端名称与版本',
    '网络类型与运营商',
    '节点地区与名称、完整错误提示（打码后）',
    '换设备、换网络、换节点三项对照的结果',
  ];
  if (symptom === 'slow' || symptom === 'peak') evidence.push('不同时段、同一节点、同一测试方法的多次速度记录');
  if (symptom === 'disconnect') evidence.push('每次断线的时间点与恢复方式');

  const top = findings[0]?.cat;
  const support = top === 'local' || top === 'isp'
    ? ['宽带或移动网络运营商客服（提供不经客户端时的异常现象）', '若换网络后恢复，同时告知机场客服所用运营商']
    : top === 'device' || top === 'client'
      ? ['客户端官方支持渠道或服务商提供的使用指导', '系统与安全软件的官方支持']
      : ['服务商官网公布的工单或客服渠道；只通过官网进入，避免向私聊账号提供账户信息'];

  const answered = questionsFor(symptom).filter((q) => a(q.id) !== 'unknown').length;
  return {
    findings,
    excluded,
    unverified,
    steps: [...new Set(steps)],
    evidence,
    support,
    caveat: answered < 3
      ? '证据不足：已回答的对照项少于 3 个，以下仅是起步方向。'
      : '以上是按你提供的现象排出的排查顺序，问卷本身无法确认真实故障来源。',
  };
}
