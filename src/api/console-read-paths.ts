export function canonicalConsolePath(path: string): string {
  const url = new URL(path, 'http://console.local');
  url.searchParams.sort();
  return url.pathname + (url.searchParams.size ? `?${url.searchParams}` : '');
}

export function consolePrincipalScope(actor: Record<string, unknown> | null | undefined): string {
  return JSON.stringify(['id','role','vendor_role','status','deleted_at','parent_vendor_id','agent_id','permissions',
    'can_view_pool_accounts','effective_account_policy_access','account_policy_access','can_view_account_policy',
    'can_edit_account_policy','can_delegate_account_policy','group_ids','cc_template_ids','policy_template_ids',
    'account_policy_delegate'].map(key => actor?.[key]));
}

const displayPaths = new Set([
  '/me/dashboard', '/me/usage', '/me/logs', '/me/billing', '/clients', '/groups', '/plans', '/subscription', '/subscription/pending',
  '/admin/overview', '/admin/groups', '/admin/users', '/admin/vendors', '/admin/archived-accounts', '/admin/archived-accounts/owners',
  '/admin/account-policy-templates', '/admin/cc-disguise-templates', '/admin/cc-disguise-templates/system/default', '/admin/tls-profiles',
  '/admin/claude-openai-model-mappings',
  '/admin/plans', '/admin/plans/subscriptions', '/admin/invoices/model-pricing', '/admin/invoices/billing-evaluation-failures', '/admin/campaigns',
  '/admin/outbound-proxies',
  '/admin/metrics', '/admin/usage/keys', '/admin/audit', '/admin/moderation-logs', '/admin/request-logs', '/admin/account-lifecycle',
  '/admin/alerts/rules', '/admin/alerts/channels', '/admin/alerts/summary', '/admin/alerts/deliveries',
  '/admin/system/info', '/admin/system/components', '/admin/system/gateway', '/admin/system/gateway/workers',
  '/admin/host-metrics', '/admin/network-quality', '/admin/system-monitor/cache', '/admin/system-monitor/network',
  '/admin/sk-onboarding/tasks', '/admin/sk-onboarding/runs', '/admin/sk-onboarding/queue-events', '/admin/sk-onboarding/queue',
]);

export function cacheableConsoleRead(path: string): boolean {
  try { return displayPaths.has(new URL(path, 'http://console.local').pathname); }
  catch { return false; }
}

export const consoleRouteReads: Record<string, readonly string[]> = {
  '/': ['/me/dashboard?window=24h', '/me/dashboard?window=7d', '/me/dashboard?window=30d'],
  '/usage': ['/me/usage?granularity=hour&preset=today', '/me/logs?limit=50&preset=today', '/clients?include_deleted=1'],
  '/logs': ['/me/logs?limit=50', '/clients'],
  '/clients': ['/clients?page_mode=1&page=1&limit=100', '/clients', '/groups'],
  '/plans': ['/plans', '/subscription', '/subscription/pending', '/me/dashboard?window=7d'],
  '/billing': ['/me/billing'],
  '/settings': [],
  '/admin': ['/admin/overview?slice=time&granularity=day', '/admin/overview?slice=time&granularity=hour'],
  '/admin/accounts': [],
  '/admin/archived-accounts': ['/admin/archived-accounts?page=1&page_size=20&query=&owner=&created_from=&created_to='],
  '/admin/policy-templates': ['/admin/account-policy-templates', '/admin/groups'],
  '/admin/cc-disguise': ['/admin/cc-disguise-templates', '/admin/cc-disguise-templates/system/default'],
  '/admin/tls-profiles': ['/admin/tls-profiles'],
  '/admin/groups': ['/admin/groups'],
  '/admin/users': ['/admin/users?expand=clients&page=1&limit=50', '/admin/groups'],
  '/admin/vendors': ['/admin/vendors', '/admin/vendors?include_usage=true'],
  '/admin/plans': ['/admin/plans', '/admin/plans/subscriptions', '/admin/invoices/model-pricing', '/admin/invoices/billing-evaluation-failures'],
  '/admin/campaigns': ['/admin/campaigns'],
  '/admin/logs': ['/admin/request-logs?mode=cursor&limit=50&range=24h', '/admin/groups'],
  '/admin/log-export': [],
  '/admin/moderation-logs': ['/admin/moderation-logs?limit=50'],
  '/admin/key-usage': ['/admin/usage/keys?range=today&page=1&limit=50&sort=cost&direction=desc'],
  '/admin/metrics': ['/admin/metrics?window=24h', '/admin/metrics?window=1h', '/admin/metrics?window=7d'],
  '/admin/account-lifecycle': ['/admin/account-lifecycle?range=7d', '/admin/account-lifecycle?range=30d'],
  '/admin/alerts': ['/admin/alerts/summary', '/admin/alerts/rules', '/admin/alerts/channels', '/admin/alerts/deliveries?limit=100', '/admin/groups'],
  '/admin/audit': ['/admin/audit?limit=50&offset=0'],
  '/admin/proxies': ['/admin/outbound-proxies?page=1&limit=50'],
  '/admin/system': ['/admin/system/info', '/admin/system/components', '/admin/system/gateway', '/admin/system/gateway/workers'],
  '/admin/host-monitor': ['/admin/host-metrics?intervalMs=3000', '/admin/network-quality'],
  '/admin/system-monitor': ['/admin/system-monitor/cache?hours=3', '/admin/system-monitor/cache?hours=24', '/admin/system-monitor/network?windowMinutes=60'],
  '/admin/onboarding': ['/admin/sk-onboarding/queue?status=pending,running,imported,failed,duplicate,proxy_failed,quota_blocked,sk_invalid,reauth_required,paused&page=1&page_size=100', '/admin/sk-onboarding/tasks', '/admin/sk-onboarding/runs?limit=200', '/admin/sk-onboarding/queue-events?limit=200'],
  '/admin/claude-openai-model-mappings': ['/admin/claude-openai-model-mappings'],
  '/admin/vendor-usage': [],
  '/admin/kibana': [],
};
