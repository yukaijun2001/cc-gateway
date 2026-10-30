export const walletWindows: Record<string, string> = { '5h': '5 小时', '1d': '24 小时', '7d': '7 天', '30d': '30 天' };
const windowDurations: Record<string, number> = { '5h': 5 * 3600 * 1e3, '1d': 24 * 3600 * 1e3, '7d': 168 * 3600 * 1e3, '30d': 720 * 3600 * 1e3 };
export function walletMoney(value: number, precision = 2) { return `$${value.toFixed(precision)}`; }
export function expiryDays(value: string | null | undefined) {
  if (!value) return null;
  const duration = new Date(value).getTime() - Date.now();
  return Math.floor(duration / (24 * 3600 * 1e3));
}
export function walletDate(value: string | null | undefined) { return value ? new Date(value).toLocaleDateString('zh-CN') : '—'; }
export function windowResetLabel(value: string | null | undefined, kind: string) {
  if (!value) return '尚未启用';
  const timestamp = new Date(value).getTime();
  if (!Number.isFinite(timestamp)) return '尚未启用';
  const remaining = timestamp + windowDurations[kind]! - Date.now();
  if (remaining <= 0) return '即将重置';
  const hours = remaining / 36e5;
  if (hours < 1) return `${Math.max(1, Math.round(remaining / 6e4))} 分钟后重置`;
  if (hours < 24) return `${Math.round(hours)} 小时后重置`;
  const days = Math.floor(hours / 24), extra = Math.round(hours - days * 24);
  return extra > 0 ? `${days} 天 ${extra} 小时后重置` : `${days} 天后重置`;
}
