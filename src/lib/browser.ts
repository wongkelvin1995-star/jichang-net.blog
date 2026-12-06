const PREFIX = 'jcnet:';

export function load<T>(key: string, fallback: T): T {
  try { return JSON.parse(localStorage.getItem(PREFIX + key) ?? '') as T; }
  catch { return fallback; }
}

export function save(key: string, value: unknown) {
  try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); }
  catch { /* 隐私模式下无法保存，不影响当次使用 */ }
}

export async function copyText(text: string, button: HTMLButtonElement) {
  const old = button.textContent;
  try { await navigator.clipboard.writeText(text); button.textContent = '已复制'; }
  catch { button.textContent = '复制失败，请手动选择'; }
  setTimeout(() => (button.textContent = old), 2000);
}
