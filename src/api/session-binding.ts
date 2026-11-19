const bindingKey = 'cc.console.session-binding.v1';
/** A partition checksum only; never used to authenticate a request. */
function checksum(value: string): string {
  let a = 0x811c9dc5, b = 0x9e3779b9, c = 0x85ebca6b, d = 0xc2b2ae35;
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    a = Math.imul(a ^ code, 0x01000193); b = Math.imul(b ^ code, 0x85ebca6b);
    c = Math.imul(c ^ code, 0xc2b2ae35); d = Math.imul(d ^ code, 0x27d4eb2f);
  }
  return [a, b, c, d].map(part => (part >>> 0).toString(16).padStart(8, '0')).join('');
}
function nonce(): string {
  if (typeof globalThis.crypto?.getRandomValues === 'function') return Array.from(globalThis.crypto.getRandomValues(new Uint32Array(4)), part => part.toString(16).padStart(8, '0')).join('');
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}
export function createSessionBinding(token: string | null | undefined) {
  let binding = nonce();
  const storage = () => { try { return globalThis.sessionStorage ?? null; } catch { return null; } };
  try {
    const saved: unknown = JSON.parse(storage()?.getItem(bindingKey) ?? 'null');
    if (token && saved && typeof saved === 'object' && 'checksum' in saved && saved.checksum === checksum(token) && 'binding' in saved && typeof saved.binding === 'string' && saved.binding.length <= 100) binding = saved.binding;
  } catch { /* Storage may be disabled or contain data from an older version. */ }
  const persist = (value: string | null | undefined) => {
    try {
      if (value) storage()?.setItem(bindingKey, JSON.stringify({ checksum: checksum(value), binding }));
      else storage()?.removeItem(bindingKey);
    } catch { /* An in-memory binding still isolates this document. */ }
  };
  persist(token);
  return {
    current: () => token ? binding : null,
    replace(value: string | null | undefined) { token = value; binding = nonce(); persist(value); },
    refresh(value: string) { token = value; persist(value); },
  };
}
