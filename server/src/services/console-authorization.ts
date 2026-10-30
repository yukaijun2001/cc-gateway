export interface ConsolePrincipal {
  role?: string;
  vendor_role?: string | null;
  permissions?: string[];
}
export function isAdmin(user: ConsolePrincipal | null | undefined): boolean { return user?.role === "admin"; }
export function isVendor(user: ConsolePrincipal | null | undefined): boolean { return user?.role === "vendor"; }
export function isAccountViewer(user: ConsolePrincipal | null | undefined): boolean {
  return !isAdmin(user) && !isVendor(user)
    && (user?.role === "account_viewer" || user?.permissions?.includes("account_pool_view") === true);
}
export function canAccessConsole(user: ConsolePrincipal | null | undefined): boolean {
  return isAdmin(user) || isVendor(user) || isAccountViewer(user);
}
export function canManageVendors(user: ConsolePrincipal | null | undefined): boolean {
  return isAdmin(user) || (isVendor(user) && user?.vendor_role === "admin");
}
const supplierSegments = new Set([
  "oauth-accounts", "archived-accounts", "outbound-proxies", "vendor-usage", "vendors",
  "groups", "account-policy-templates", "cc-disguise-templates",
]);
const catalogPaths = new Set([
  "/admin/groups", "/admin/account-policy-templates", "/admin/cc-disguise-templates", "/admin/cc-disguise-templates/system/default",
]);
const platformOnly = /^\/admin\/(?:settings|system|system-monitor|users|plans|subscriptions|campaigns|alerts|invoices|license|log-export|network-quality|sk-onboarding|clients|docker-console|tls-profiles|claude-openai-model-mappings|proxy-error-events|metrics|key-usage|host-metrics|host-monitor|kibana|policy-templates|onboarding|moderation-logs|cc-disguise|account-lifecycle|request-logs|proxy-errors|account|accounts|openai-accounts|model-mappings|features|audit|audit-logs|logs|requests|usage|usage-stats|overview|wallets|proxies)(?:\/|$)/;

/** Resource-specific ownership checks remain in the domain service. This
 * coarse boundary never grants access solely because a menu was visible. */
export function authorizeAdminRoute(user: ConsolePrincipal | null | undefined, pathname: string, method: string): boolean | string {
  if (isAdmin(user)) return true;
  if (isAccountViewer(user)) {
    return /^(GET|HEAD)$/i.test(method) && (/^\/admin\/oauth-accounts(?:\/|$)/.test(pathname) || pathname === "/admin/groups");
  }
  if (!isVendor(user) || platformOnly.test(pathname)) return "Admin access required";
  const segment = pathname.slice("/admin/".length).split("/")[0] ?? "";
  if (!supplierSegments.has(segment)) return "Admin access required";
  if (["oauth-accounts", "archived-accounts", "outbound-proxies", "vendor-usage"].includes(segment)) return true;
  if (segment === "vendors") return ["admin", "agent"].includes(user?.vendor_role ?? "");
  return /^(GET|HEAD)$/i.test(method) && catalogPaths.has(pathname) ? true : "Not available for vendor accounts";
}
