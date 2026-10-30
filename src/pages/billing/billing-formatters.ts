export function currencyPrefix(currency: string | null | undefined) {
  switch ((currency ?? '').toUpperCase()) {
    case 'USD': return '$ ';
    case 'EUR': return '€ ';
    case 'GBP': return '£ ';
    case 'JPY': return '¥ ';
    case 'CNY': case 'RMB': case '': return '¥ ';
    default: return `${currency} `;
  }
}
export function billingMoney(value: unknown, currency: string | null | undefined) { return `${currencyPrefix(currency)}${Number(value ?? 0).toFixed(2)}`; }
export function billingDate(value: string | null | undefined) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' });
}
export function billingTimestamp(value: string | null | undefined) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
}
export function planTypeLabel(type: string) { return type === 'quota' ? '额度' : type === 'pool' ? '订阅' : type; }
export function isQuotaPlan(type: unknown) { return type === 'quota'; }
export function paymentTone(status: unknown) { return status === 'paid' ? 'ok' : status === 'pending' ? 'warn' : status === 'failed' ? 'err' : 'mute'; }
export function paymentStatusLabel(status: string | null | undefined) { return status === 'paid' ? '已支付' : status === 'pending' ? '待支付' : status === 'failed' ? '失败' : status || '-'; }
export function subscriptionStatusLabel(status: string) { return status === 'active' ? '进行中' : status === 'pending' ? '待支付' : status === 'cancelled' ? '已取消' : status === 'merged' ? '已合并' : status; }
export function subscriptionTone(status: unknown) { return status === 'active' ? 'ok' : status === 'pending' ? 'warn' : status === 'merged' ? 'info' : 'mute'; }
