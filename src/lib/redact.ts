const RULES: [string, RegExp, string | ((...m: string[]) => string)][] = [
  ['节点链接', /\b(?:ss|ssr|vmess|vless|trojan|hysteria2?|hy2|tuic):\/\/\S+/gi, '[节点链接已遮盖]'],
  ['网址', /\b(?:https?|clash|shadowrocket|sing-box):\/\/[^\s，。；、）)]+/gi, '[链接已遮盖]'],
  ['密钥字段', /(password|passwd|token|secret|api[_-]?key|uuid|密码|口令|令牌|订阅码)(\s*[:=：]\s*)\S+/gi, (_m, k, s) => `${k}${s}[已遮盖]`],
  ['邮箱', /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[邮箱已遮盖]'],
  ['UUID', /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, '[UUID已遮盖]'],
  ['MAC 地址', /\b(?:[0-9a-f]{2}[:-]){5}[0-9a-f]{2}\b/gi, '[MAC已遮盖]'],
  ['IPv6', /(?<![\w:])(?:(?:[0-9a-f]{1,4}:){7}[0-9a-f]{1,4}|(?:[0-9a-f]{1,4}:){1,6}:(?:[0-9a-f]{1,4}(?::[0-9a-f]{1,4}){0,5})?|::(?:[0-9a-f]{1,4}:){0,5}[0-9a-f]{1,4})(?:%\w+)?(?![\w:])/gi, '[IPv6已遮盖]'],
  ['IPv4', /(?<![\d.])(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)(?![\d]|\.\d)/g, '[IP已遮盖]'],
  ['手机号', /(?<!\d)(?:\+?86[- ]?)?1[3-9]\d{9}(?!\d)/g, '[手机号已遮盖]'],
  ['长数字', /(?<!\d)(?:\d[ -]?){12,18}\d(?!\d)/g, '[长数字已遮盖]'],
  ['长令牌', /\b(?=[A-Za-z0-9_\-+/=]*\d)(?=[A-Za-z0-9_\-+/=]*[A-Za-z])[A-Za-z0-9_\-+/=]{24,}/g, '[令牌已遮盖]'],
  ['用户目录', /([A-Z]:\\Users\\|\/Users\/|\/home\/)[^\\/\s]+/g, (_m, p) => `${p}[用户名]`],
];

export function redact(text: string): { text: string; hits: Record<string, number> } {
  const hits: Record<string, number> = {};
  for (const [name, re, rep] of RULES) {
    text = text.replace(re, (...args) => {
      hits[name] = (hits[name] ?? 0) + 1;
      return typeof rep === 'string' ? rep : rep(...(args as string[]));
    });
  }
  return { text, hits };
}
