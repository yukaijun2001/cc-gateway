/** Existing console permission predicates, independent of server authorization. */
export interface ConsoleAccessSubject {
  role?: string;
  vendor_role?: string;
  can_view_pool_accounts?: boolean;
  can_view_account_policy?: boolean;
  can_edit_account_policy?: boolean;
  permissions?: readonly string[] | string | null;
}
export type AccessSubject = ConsoleAccessSubject | null | undefined;

export function isVendor(user: AccessSubject) { return user?.role === 'vendor'; }
export function isVendorAdministrator(user: AccessSubject) { return isVendor(user) && user?.vendor_role === 'admin'; }
export function isVendorAgent(user: AccessSubject) { return isVendor(user) && user?.vendor_role === 'agent'; }
export function canManageVendors(user: AccessSubject) { return user?.role === 'admin' || isVendorAdministrator(user) || isVendorAgent(user); }
export function canViewPoolAccounts(user: AccessSubject) { return !isVendor(user) || user?.can_view_pool_accounts === true; }
export function canViewAccountPolicy(user: AccessSubject) { return !isVendor(user) || user?.can_view_account_policy !== false; }
export function canEditAccountPolicy(user: AccessSubject) { return !isVendor(user) || user?.can_edit_account_policy === true; }
export function isAccountPolicyHiddenError(error: { code?: unknown } | null | undefined) { return error?.code === 'account_policy_hidden'; }
export function isAccountPolicyReadOnlyError(error: { code?: unknown } | null | undefined) { return error?.code === 'account_policy_read_only'; }
export function isAccountPolicyHidden(account: { account_policy_visible?: unknown } | null | undefined) { return account?.account_policy_visible === false; }
export function canViewAccountPool(user: AccessSubject) { return user?.role === 'admin' || user?.role === 'account_viewer' || isVendor(user) || !!user?.permissions?.includes('account_pool_view'); }
export function canAccessAdminConsole(user: AccessSubject) { return user?.role === 'admin' || isVendor(user); }
export function isPlatformAdministrator(user: AccessSubject) { return user?.role === 'admin'; }
export function isSignedIn(user: AccessSubject) { return !!user; }
