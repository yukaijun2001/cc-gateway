import { BackendError } from './backend-error.js';
import type { BackendRecord } from './backend-contracts.js';

export const CONSOLE_ROLES = new Set(['user', 'admin', 'vendor', 'account_viewer']);
export const CONSOLE_PERMISSIONS = new Set(['account_pool_view']);
export const PROFILE_FIELDS = ['username', 'email', 'name', 'locale', 'timezone'] as const;
export const ADMIN_USER_FIELDS = ['username', 'email', 'name', 'permissions', 'can_view_pool_accounts', 'discount_rate', 'vendor_role', 'parent_vendor_id'] as const;
export const CREATE_USER_FIELDS = [...ADMIN_USER_FIELDS, 'password', 'role'] as const;

export function identityInput(value: unknown, allowed: readonly string[]): BackendRecord {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new BackendError(400, 'invalid_identity', '用户信息必须是 JSON 对象');
  const forbidden = Object.keys(value).filter(key => !allowed.includes(key));
  if (forbidden.length) throw new BackendError(400, 'identity_field_forbidden', '包含不允许修改的身份字段，请使用对应的管理操作', { fields: forbidden });
  return value as BackendRecord;
}

export function normalizeIdentity(input: BackendRecord): BackendRecord {
  const result = { ...input };
  for (const key of ['username', 'email', 'name', 'locale', 'timezone']) if (Object.hasOwn(result, key)) {
    const value = result[key];
    if (typeof value !== 'string' || value.length > (key === 'email' ? 254 : 128) || /[\u0000-\u001f\u007f]/.test(value)) throw new BackendError(400, 'invalid_identity', `${key} 格式不正确`);
    result[key] = key === 'email' ? value.trim().toLowerCase() : value.trim();
    if ((key === 'email' || key === 'username') && !result[key]) throw new BackendError(400, 'invalid_identity', `${key} 不能为空`);
  }
  if (typeof result.email === 'string' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(result.email)) throw new BackendError(400, 'invalid_email', '邮箱格式不正确');
  if (Object.hasOwn(result, 'permissions')) {
    if (!Array.isArray(result.permissions) || result.permissions.some(value => typeof value !== 'string' || !CONSOLE_PERMISSIONS.has(value))) throw new BackendError(400, 'invalid_permissions', '不支持的用户权限');
    result.permissions = [...new Set(result.permissions)];
  }
  if (Object.hasOwn(result, 'can_view_pool_accounts') && typeof result.can_view_pool_accounts !== 'boolean') throw new BackendError(400, 'invalid_identity', '账号池可见性必须是布尔值');
  if (Object.hasOwn(result, 'discount_rate')) {
    const rate = Number(result.discount_rate);
    if (!Number.isFinite(rate) || rate < 0.1 || rate > 10) throw new BackendError(400, 'invalid_multiplier', '倍率必须在 0.1 到 10 之间');
    result.discount_rate = String(rate);
  }
  if (Object.hasOwn(result, 'role') && (typeof result.role !== 'string' || !CONSOLE_ROLES.has(result.role))) throw new BackendError(400, 'invalid_role', '不支持的用户角色');
  if (Object.hasOwn(result, 'vendor_role') && result.vendor_role !== null && (typeof result.vendor_role !== 'string' || !['agent', 'admin', 'standard'].includes(result.vendor_role))) throw new BackendError(400, 'invalid_role', '不支持的供应商角色');
  if (Object.hasOwn(result, 'parent_vendor_id') && result.parent_vendor_id !== null && (typeof result.parent_vendor_id !== 'string' || result.parent_vendor_id.length > 128)) throw new BackendError(400, 'invalid_identity', '上级账户标识格式不正确');
  return result;
}
