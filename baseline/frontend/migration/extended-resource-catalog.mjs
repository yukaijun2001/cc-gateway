// Explicit endpoint inventory used only by the preservation seam.
// Runtime requests are implemented in the strict TypeScript resource modules.
export const extendedResourceCatalog = [
  {
    "shape": "/admin/settings/console-identifier",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "settings",
    "operation": "listConsoleIdentifier",
    "params": []
  },
  {
    "shape": "/auth/admin-login",
    "method": "POST",
    "body": "json",
    "signal": false,
    "resource": "profile",
    "operation": "adminLogin",
    "params": []
  },
  {
    "shape": "/admin/vendors",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "vendors",
    "operation": "list",
    "params": []
  },
  {
    "shape": "/me/usage?{}",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "personal",
    "operation": "usage",
    "params": [
      "query"
    ]
  },
  {
    "shape": "/me/logs?{}",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "personal",
    "operation": "logs",
    "params": [
      "query"
    ]
  },
  {
    "shape": "/me/dashboard?window={}",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "personal",
    "operation": "dashboard",
    "params": [
      "query"
    ]
  },
  {
    "shape": "/groups",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "personal",
    "operation": "groups",
    "params": []
  },
  {
    "shape": "/me/billing",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "personal",
    "operation": "listBilling",
    "params": []
  },
  {
    "shape": "/subscription/pending",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "subscriptions",
    "operation": "pending",
    "params": []
  },
  {
    "shape": "/plans",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "subscriptions",
    "operation": "plans",
    "params": []
  },
  {
    "shape": "/subscription",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "subscriptions",
    "operation": "current",
    "params": []
  },
  {
    "shape": "/me/dashboard?window=7d",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "personal",
    "operation": "dashboardWeek",
    "params": []
  },
  {
    "shape": "/subscription/preview",
    "method": "POST",
    "body": "json",
    "signal": false,
    "resource": "subscriptions",
    "operation": "preview",
    "params": []
  },
  {
    "shape": "/subscription/subscribe",
    "method": "POST",
    "body": "json",
    "signal": false,
    "resource": "subscriptions",
    "operation": "subscribe",
    "params": []
  },
  {
    "shape": "/subscription/activate",
    "method": "POST",
    "body": "json",
    "signal": false,
    "resource": "subscriptions",
    "operation": "activate",
    "params": []
  },
  {
    "shape": "/subscription/order/{}",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "subscriptions",
    "operation": "order",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/auth/me",
    "method": "PATCH",
    "body": "json",
    "signal": false,
    "resource": "profile",
    "operation": "updateMe",
    "params": []
  },
  {
    "shape": "/admin/overview?{}",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "monitoring",
    "operation": "overview",
    "params": [
      "query"
    ]
  },
  {
    "shape": "/admin/oauth-accounts/model-usage?{}",
    "method": "GET",
    "body": "none",
    "signal": true,
    "resource": "oauthAccounts",
    "operation": "listModelUsageValue",
    "params": [
      "query"
    ]
  },
  {
    "shape": "/admin/oauth-accounts/{}/reauthorize",
    "method": "POST",
    "body": "json",
    "signal": false,
    "resource": "oauthAccounts",
    "operation": "reauthorize",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/oauth-accounts/{}/reauthorize/{}",
    "method": "POST",
    "body": "json",
    "signal": false,
    "resource": "oauthAccounts",
    "operation": "completeReauthorization",
    "params": [
      "id1",
      "id2"
    ]
  },
  {
    "shape": "/admin/oauth-accounts/{}",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "oauthAccounts",
    "operation": "get",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/oauth-accounts/{}/session-slots",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "oauthAccounts",
    "operation": "listByIdSessionSlots",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/oauth-accounts/{}/disguise-status",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "oauthAccounts",
    "operation": "listByIdDisguiseStatus",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/cc-disguise-templates",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "disguiseTemplates",
    "operation": "list",
    "params": []
  },
  {
    "shape": "/admin/oauth-accounts/{}",
    "method": "PATCH",
    "body": "json",
    "signal": false,
    "resource": "oauthAccounts",
    "operation": "update",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/oauth-accounts/{}/refresh",
    "method": "POST",
    "body": "json",
    "signal": false,
    "resource": "oauthAccounts",
    "operation": "refresh",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/oauth-accounts/{}/pull-identity",
    "method": "POST",
    "body": "none",
    "signal": false,
    "resource": "oauthAccounts",
    "operation": "pullIdentity",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/oauth-accounts/{}/refresh-usage",
    "method": "POST",
    "body": "none",
    "signal": false,
    "resource": "oauthAccounts",
    "operation": "refreshUsage",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/oauth-accounts/{}/clear-error",
    "method": "POST",
    "body": "none",
    "signal": false,
    "resource": "oauthAccounts",
    "operation": "clearError",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/oauth-accounts/{}/purge",
    "method": "POST",
    "body": "none",
    "signal": false,
    "resource": "oauthAccounts",
    "operation": "purge",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/oauth-accounts/{}/inference-backend",
    "method": "POST",
    "body": "json",
    "signal": false,
    "resource": "oauthAccounts",
    "operation": "setInferenceBackend",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/oauth-accounts/{}/disguise-template",
    "method": "DELETE",
    "body": "none",
    "signal": false,
    "resource": "oauthAccounts",
    "operation": "removeDisguiseTemplate",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/oauth-accounts/{}/cc-template",
    "method": "PUT",
    "body": "json",
    "signal": false,
    "resource": "oauthAccounts",
    "operation": "setTemplate",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/account-policy-templates",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "policyTemplates",
    "operation": "list",
    "params": []
  },
  {
    "shape": "/admin/oauth-accounts/import-by-session-key/proxy-preview",
    "method": "POST",
    "body": "json",
    "signal": false,
    "resource": "oauthAccounts",
    "operation": "createImportBySessionKeyProxyPreview",
    "params": []
  },
  {
    "shape": "/admin/oauth-accounts/auth-url",
    "method": "POST",
    "body": "json",
    "signal": false,
    "resource": "oauthAccounts",
    "operation": "authorize",
    "params": []
  },
  {
    "shape": "/admin/oauth-accounts/exchange",
    "method": "POST",
    "body": "json",
    "signal": false,
    "resource": "oauthAccounts",
    "operation": "exchange",
    "params": []
  },
  {
    "shape": "/admin/oauth-accounts/import-rt",
    "method": "POST",
    "body": "json",
    "signal": false,
    "resource": "oauthAccounts",
    "operation": "importRefreshToken",
    "params": []
  },
  {
    "shape": "/admin/oauth-accounts/api-key",
    "method": "POST",
    "body": "json",
    "signal": false,
    "resource": "oauthAccounts",
    "operation": "importApiKey",
    "params": []
  },
  {
    "shape": "/admin/oauth-accounts/import-by-session-key/batch",
    "method": "POST",
    "body": "json",
    "signal": false,
    "resource": "oauthAccounts",
    "operation": "importSessionKeys",
    "params": []
  },
  {
    "shape": "/admin/outbound-proxies/{}/test",
    "method": "POST",
    "body": "json",
    "signal": false,
    "resource": "outboundProxies",
    "operation": "createByIdTest",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/oauth-accounts/usage-windows?ids={}",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "oauthAccounts",
    "operation": "listUsageWindowsIdsValue",
    "params": [
      "query"
    ]
  },
  {
    "shape": "/admin/oauth-accounts/usage-windows/all",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "oauthAccounts",
    "operation": "listUsageWindowsAll",
    "params": []
  },
  {
    "shape": "/admin/oauth-accounts/today-summary",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "oauthAccounts",
    "operation": "listTodaySummary",
    "params": []
  },
  {
    "shape": "/admin/oauth-accounts/pool-summary",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "oauthAccounts",
    "operation": "listPoolSummary",
    "params": []
  },
  {
    "shape": "/admin/oauth-accounts/effective-capacity",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "oauthAccounts",
    "operation": "listEffectiveCapacity",
    "params": []
  },
  {
    "shape": "/admin/oauth-accounts/bulk-refresh/{}",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "oauthAccounts",
    "operation": "getBulkRefreshById",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/oauth-accounts/bulk-inference-backend/{}",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "oauthAccounts",
    "operation": "getBulkInferenceBackendById",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/oauth-accounts/bulk-system-rewrite",
    "method": "POST",
    "body": "json",
    "signal": false,
    "resource": "oauthAccounts",
    "operation": "createBulkSystemRewrite",
    "params": []
  },
  {
    "shape": "/admin/oauth-accounts/bulk-update",
    "method": "POST",
    "body": "json",
    "signal": false,
    "resource": "oauthAccounts",
    "operation": "createBulkUpdate",
    "params": []
  },
  {
    "shape": "/admin/oauth-accounts/bulk-assign-owner",
    "method": "POST",
    "body": "json",
    "signal": false,
    "resource": "oauthAccounts",
    "operation": "createBulkAssignOwner",
    "params": []
  },
  {
    "shape": "/admin/oauth-accounts/bulk-refresh",
    "method": "POST",
    "body": "json",
    "signal": false,
    "resource": "oauthAccounts",
    "operation": "createBulkRefresh",
    "params": []
  },
  {
    "shape": "/admin/oauth-accounts/bulk-inference-backend",
    "method": "POST",
    "body": "json",
    "signal": false,
    "resource": "oauthAccounts",
    "operation": "createBulkInferenceBackend",
    "params": []
  },
  {
    "shape": "/admin/archived-accounts/owners",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "archivedAccounts",
    "operation": "listOwners",
    "params": []
  },
  {
    "shape": "/admin/archived-accounts?{}",
    "method": "GET",
    "body": "none",
    "signal": true,
    "resource": "archivedAccounts",
    "operation": "listValue",
    "params": [
      "query"
    ]
  },
  {
    "shape": "/admin/archived-accounts/{}",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "archivedAccounts",
    "operation": "getById",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/outbound-proxies?{}",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "outboundProxies",
    "operation": "listValue",
    "params": [
      "query"
    ]
  },
  {
    "shape": "/admin/settings",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "settings",
    "operation": "list",
    "params": []
  },
  {
    "shape": "/admin/outbound-proxies/{}",
    "method": "PATCH",
    "body": "json",
    "signal": false,
    "resource": "outboundProxies",
    "operation": "updateById",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/outbound-proxies/{}/vendor-grants",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "outboundProxies",
    "operation": "listByIdVendorGrants",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/outbound-proxies/{}/vendor-grants",
    "method": "PUT",
    "body": "json",
    "signal": false,
    "resource": "outboundProxies",
    "operation": "setByIdVendorGrants",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/outbound-proxies/delete-batch",
    "method": "POST",
    "body": "json",
    "signal": false,
    "resource": "outboundProxies",
    "operation": "createDeleteBatch",
    "params": []
  },
  {
    "shape": "/admin/outbound-proxies/import",
    "method": "POST",
    "body": "json",
    "signal": false,
    "resource": "outboundProxies",
    "operation": "createImport",
    "params": []
  },
  {
    "shape": "/admin/settings/{}",
    "method": "PUT",
    "body": "json",
    "signal": false,
    "resource": "settings",
    "operation": "setValue",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/proxy-error-events/settings",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "proxyErrors",
    "operation": "listSettings",
    "params": []
  },
  {
    "shape": "/admin/proxy-error-events/summary?{}",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "proxyErrors",
    "operation": "listSummaryValue",
    "params": [
      "query"
    ]
  },
  {
    "shape": "/admin/proxy-error-events/settings",
    "method": "PUT",
    "body": "json",
    "signal": false,
    "resource": "proxyErrors",
    "operation": "setSettings",
    "params": []
  },
  {
    "shape": "/admin/proxy-error-events?{}",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "proxyErrors",
    "operation": "listValue",
    "params": [
      "query"
    ]
  },
  {
    "shape": "/admin/account-policy-templates/{}",
    "method": "DELETE",
    "body": "none",
    "signal": false,
    "resource": "policyTemplates",
    "operation": "removeById",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/account-policy-templates/{}/set-default",
    "method": "POST",
    "body": "none",
    "signal": false,
    "resource": "policyTemplates",
    "operation": "createByIdSetDefault",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/sk-onboarding/queue?status={}&page={}&page_size=100{}",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "onboarding",
    "operation": "listQueueStatusValuePageValuePageSize100Value",
    "params": [
      "query1",
      "query2",
      "query3"
    ]
  },
  {
    "shape": "/admin/sk-onboarding/tasks",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "onboarding",
    "operation": "listTasks",
    "params": []
  },
  {
    "shape": "/admin/sk-onboarding/runs?limit=200",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "onboarding",
    "operation": "listRunsLimit200",
    "params": []
  },
  {
    "shape": "/admin/sk-onboarding/queue-events?limit=200",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "onboarding",
    "operation": "listQueueEventsLimit200",
    "params": []
  },
  {
    "shape": "/admin/outbound-proxies?limit=1000&available_for_binding=1",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "outboundProxies",
    "operation": "listLimit1000AvailableForBinding1",
    "params": []
  },
  {
    "shape": "/admin/sk-onboarding/queue",
    "method": "POST",
    "body": "json",
    "signal": false,
    "resource": "onboarding",
    "operation": "createQueue",
    "params": []
  },
  {
    "shape": "/admin/sk-onboarding/queue/{}/prebind",
    "method": "POST",
    "body": "none",
    "signal": false,
    "resource": "onboarding",
    "operation": "createQueueByIdPrebind",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/sk-onboarding/queue/retry",
    "method": "POST",
    "body": "json",
    "signal": false,
    "resource": "onboarding",
    "operation": "createQueueRetry",
    "params": []
  },
  {
    "shape": "/admin/sk-onboarding/queue/delete",
    "method": "POST",
    "body": "json",
    "signal": false,
    "resource": "onboarding",
    "operation": "createQueueDelete",
    "params": []
  },
  {
    "shape": "/admin/sk-onboarding/queue/{}",
    "method": "DELETE",
    "body": "none",
    "signal": false,
    "resource": "onboarding",
    "operation": "removeQueueById",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/sk-onboarding/queue/{}/config",
    "method": "PATCH",
    "body": "json",
    "signal": false,
    "resource": "onboarding",
    "operation": "updateQueueByIdConfig",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/sk-onboarding/tasks/{}",
    "method": "DELETE",
    "body": "none",
    "signal": false,
    "resource": "onboarding",
    "operation": "removeTasksById",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/tls-profiles",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "tlsProfiles",
    "operation": "list",
    "params": []
  },
  {
    "shape": "/admin/cc-disguise-templates/system/default",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "disguiseTemplates",
    "operation": "listSystemDefault",
    "params": []
  },
  {
    "shape": "/admin/cc-disguise-templates/{}",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "disguiseTemplates",
    "operation": "getById",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/cc-disguise-templates/{}",
    "method": "PATCH",
    "body": "json",
    "signal": false,
    "resource": "disguiseTemplates",
    "operation": "updateById",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/cc-disguise-templates",
    "method": "POST",
    "body": "json",
    "signal": false,
    "resource": "disguiseTemplates",
    "operation": "create",
    "params": []
  },
  {
    "shape": "/admin/cc-disguise-templates/{}/clone",
    "method": "POST",
    "body": "json",
    "signal": false,
    "resource": "disguiseTemplates",
    "operation": "createByIdClone",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/cc-disguise-templates/{}/set-default",
    "method": "POST",
    "body": "none",
    "signal": false,
    "resource": "disguiseTemplates",
    "operation": "createByIdSetDefault",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/cc-disguise-templates/{}",
    "method": "DELETE",
    "body": "none",
    "signal": false,
    "resource": "disguiseTemplates",
    "operation": "removeById",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/tls-profiles",
    "method": "POST",
    "body": "json",
    "signal": false,
    "resource": "tlsProfiles",
    "operation": "create",
    "params": []
  },
  {
    "shape": "/admin/tls-profiles/{}",
    "method": "PATCH",
    "body": "json",
    "signal": false,
    "resource": "tlsProfiles",
    "operation": "updateById",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/tls-profiles/{}",
    "method": "DELETE",
    "body": "none",
    "signal": false,
    "resource": "tlsProfiles",
    "operation": "removeById",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/claude-openai-model-mappings",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "modelMappings",
    "operation": "list",
    "params": []
  },
  {
    "shape": "/admin/claude-openai-model-mappings/{}",
    "method": "PATCH",
    "body": "serialized",
    "signal": false,
    "resource": "modelMappings",
    "operation": "updateByIdSerialized",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/claude-openai-model-mappings",
    "method": "POST",
    "body": "serialized",
    "signal": false,
    "resource": "modelMappings",
    "operation": "createSerialized",
    "params": []
  },
  {
    "shape": "/admin/claude-openai-model-mappings/{}",
    "method": "DELETE",
    "body": "none",
    "signal": false,
    "resource": "modelMappings",
    "operation": "removeById",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/plans",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "plans",
    "operation": "list",
    "params": []
  },
  {
    "shape": "/admin/plans/subscriptions/{}",
    "method": "PATCH",
    "body": "json",
    "signal": false,
    "resource": "plans",
    "operation": "updateSubscriptionsById",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/plans/subscriptions/{}",
    "method": "DELETE",
    "body": "none",
    "signal": false,
    "resource": "plans",
    "operation": "removeSubscriptionsById",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/plans/{}",
    "method": "PATCH",
    "body": "json",
    "signal": false,
    "resource": "plans",
    "operation": "updateById",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/plans",
    "method": "POST",
    "body": "json",
    "signal": false,
    "resource": "plans",
    "operation": "create",
    "params": []
  },
  {
    "shape": "/admin/plans/{}",
    "method": "DELETE",
    "body": "none",
    "signal": false,
    "resource": "plans",
    "operation": "removeById",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/invoices/model-pricing",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "invoices",
    "operation": "listModelPricing",
    "params": []
  },
  {
    "shape": "/admin/invoices/model-pricing/{}",
    "method": "PATCH",
    "body": "json",
    "signal": false,
    "resource": "invoices",
    "operation": "updateModelPricingById",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/invoices/model-pricing",
    "method": "POST",
    "body": "json",
    "signal": false,
    "resource": "invoices",
    "operation": "createModelPricing",
    "params": []
  },
  {
    "shape": "/admin/invoices/model-pricing/{}",
    "method": "DELETE",
    "body": "none",
    "signal": false,
    "resource": "invoices",
    "operation": "removeModelPricingById",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/invoices/billing-evaluation-failures",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "invoices",
    "operation": "listBillingEvaluationFailures",
    "params": []
  },
  {
    "shape": "/admin/invoices/model-pricing/preview",
    "method": "POST",
    "body": "json",
    "signal": false,
    "resource": "invoices",
    "operation": "createModelPricingPreview",
    "params": []
  },
  {
    "shape": "/admin/plans/subscriptions",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "plans",
    "operation": "listSubscriptions",
    "params": []
  },
  {
    "shape": "/admin/plans/subscriptions/grant",
    "method": "POST",
    "body": "json",
    "signal": false,
    "resource": "plans",
    "operation": "createSubscriptionsGrant",
    "params": []
  },
  {
    "shape": "/admin/campaigns",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "campaigns",
    "operation": "list",
    "params": []
  },
  {
    "shape": "/admin/campaigns/{}/stats",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "campaigns",
    "operation": "listByIdStats",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/campaigns/{}",
    "method": "PATCH",
    "body": "json",
    "signal": false,
    "resource": "campaigns",
    "operation": "updateById",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/campaigns",
    "method": "POST",
    "body": "json",
    "signal": false,
    "resource": "campaigns",
    "operation": "create",
    "params": []
  },
  {
    "shape": "/admin/campaigns/{}",
    "method": "DELETE",
    "body": "none",
    "signal": false,
    "resource": "campaigns",
    "operation": "removeById",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/request-logs?{}",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "monitoring",
    "operation": "requestLogs",
    "params": [
      "query"
    ]
  },
  {
    "shape": "/admin/request-logs/{}?created_at={}",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "monitoring",
    "operation": "getRequestLogsByIdCreatedAtValue",
    "params": [
      "id1",
      "query2"
    ]
  },
  {
    "shape": "/admin/request-logs",
    "method": "DELETE",
    "body": "none",
    "signal": false,
    "resource": "monitoring",
    "operation": "clearRequestLogs",
    "params": []
  },
  {
    "shape": "/admin/log-export/kafka",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "logExport",
    "operation": "listKafka",
    "params": []
  },
  {
    "shape": "/admin/log-export/kafka/status",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "logExport",
    "operation": "listKafkaStatus",
    "params": []
  },
  {
    "shape": "/admin/log-export/kafka",
    "method": "PUT",
    "body": "json",
    "signal": false,
    "resource": "logExport",
    "operation": "setKafka",
    "params": []
  },
  {
    "shape": "/admin/log-export/kafka/test",
    "method": "POST",
    "body": "json",
    "signal": false,
    "resource": "logExport",
    "operation": "createKafkaTest",
    "params": []
  },
  {
    "shape": "/admin/moderation-logs?{}",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "monitoring",
    "operation": "moderationLogs",
    "params": [
      "query"
    ]
  },
  {
    "shape": "/admin/usage/keys?{}",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "monitoring",
    "operation": "keyUsage",
    "params": [
      "query"
    ]
  },
  {
    "shape": "/admin/metrics?window={}",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "monitoring",
    "operation": "metrics",
    "params": [
      "query"
    ]
  },
  {
    "shape": "/admin/alerts/rules",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "alerts",
    "operation": "listRules",
    "params": []
  },
  {
    "shape": "/admin/alerts/channels",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "alerts",
    "operation": "listChannels",
    "params": []
  },
  {
    "shape": "/admin/alerts/summary",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "alerts",
    "operation": "listSummary",
    "params": []
  },
  {
    "shape": "/admin/alerts/deliveries?limit=100",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "alerts",
    "operation": "listDeliveriesLimit100",
    "params": []
  },
  {
    "shape": "/admin/alerts/rules/{}",
    "method": "PUT",
    "body": "serialized",
    "signal": false,
    "resource": "alerts",
    "operation": "setRulesByIdSerialized",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/alerts/rules",
    "method": "POST",
    "body": "serialized",
    "signal": false,
    "resource": "alerts",
    "operation": "createRulesSerialized",
    "params": []
  },
  {
    "shape": "/admin/alerts/rules/{}",
    "method": "DELETE",
    "body": "none",
    "signal": false,
    "resource": "alerts",
    "operation": "removeRulesById",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/alerts/channels/{}",
    "method": "PUT",
    "body": "json",
    "signal": false,
    "resource": "alerts",
    "operation": "setChannelsById",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/alerts/channels",
    "method": "POST",
    "body": "json",
    "signal": false,
    "resource": "alerts",
    "operation": "createChannels",
    "params": []
  },
  {
    "shape": "/admin/alerts/channels/{}",
    "method": "PUT",
    "body": "serialized",
    "signal": false,
    "resource": "alerts",
    "operation": "setChannelsByIdSerialized",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/alerts/channels",
    "method": "POST",
    "body": "serialized",
    "signal": false,
    "resource": "alerts",
    "operation": "createChannelsSerialized",
    "params": []
  },
  {
    "shape": "/admin/alerts/channels/{}/test",
    "method": "POST",
    "body": "none",
    "signal": false,
    "resource": "alerts",
    "operation": "createChannelsByIdTest",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/alerts/channels/{}",
    "method": "DELETE",
    "body": "none",
    "signal": false,
    "resource": "alerts",
    "operation": "removeChannelsById",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/alerts/rules/{}/ack",
    "method": "POST",
    "body": "none",
    "signal": false,
    "resource": "alerts",
    "operation": "createRulesByIdAck",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/alerts/deliveries/{}/retry",
    "method": "POST",
    "body": "none",
    "signal": false,
    "resource": "alerts",
    "operation": "createDeliveriesByIdRetry",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/audit?{}",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "monitoring",
    "operation": "audit",
    "params": [
      "query"
    ]
  },
  {
    "shape": "/admin/settings/smtp",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "settings",
    "operation": "listSmtp",
    "params": []
  },
  {
    "shape": "/admin/settings/smtp",
    "method": "PUT",
    "body": "json",
    "signal": false,
    "resource": "settings",
    "operation": "setSmtp",
    "params": []
  },
  {
    "shape": "/admin/settings/smtp/test",
    "method": "POST",
    "body": "json",
    "signal": false,
    "resource": "settings",
    "operation": "createSmtpTest",
    "params": []
  },
  {
    "shape": "/admin/settings/inbound-moderation",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "settings",
    "operation": "listInboundModeration",
    "params": []
  },
  {
    "shape": "/admin/settings/inbound-moderation",
    "method": "PUT",
    "body": "json",
    "signal": false,
    "resource": "settings",
    "operation": "setInboundModeration",
    "params": []
  },
  {
    "shape": "/admin/settings/request-log-categories",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "settings",
    "operation": "listRequestLogCategories",
    "params": []
  },
  {
    "shape": "/admin/settings/request-log-categories",
    "method": "PUT",
    "body": "json",
    "signal": false,
    "resource": "settings",
    "operation": "setRequestLogCategories",
    "params": []
  },
  {
    "shape": "/admin/settings/console_identifier",
    "method": "PUT",
    "body": "json",
    "signal": false,
    "resource": "settings",
    "operation": "setConsoleIdentifier",
    "params": []
  },
  {
    "shape": "/admin/invoices/model-pricing?source=license",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "invoices",
    "operation": "listModelPricingSourceLicense",
    "params": []
  },
  {
    "shape": "/admin/settings/cny_to_usd_rate",
    "method": "PUT",
    "body": "json",
    "signal": false,
    "resource": "settings",
    "operation": "setCnyToUsdRate",
    "params": []
  },
  {
    "shape": "/admin/settings/request_log_detail_mode",
    "method": "PUT",
    "body": "json",
    "signal": false,
    "resource": "settings",
    "operation": "setRequestLogDetailMode",
    "params": []
  },
  {
    "shape": "/admin/settings/request_log_retention_days",
    "method": "PUT",
    "body": "json",
    "signal": false,
    "resource": "settings",
    "operation": "setRequestLogRetentionDays",
    "params": []
  },
  {
    "shape": "/admin/settings/usage_refresh_enabled",
    "method": "PUT",
    "body": "json",
    "signal": false,
    "resource": "settings",
    "operation": "setUsageRefreshEnabled",
    "params": []
  },
  {
    "shape": "/admin/settings/usage_refresh_interval_minutes",
    "method": "PUT",
    "body": "json",
    "signal": false,
    "resource": "settings",
    "operation": "setUsageRefreshIntervalMinutes",
    "params": []
  },
  {
    "shape": "/admin/settings/network_error_same_account_retries",
    "method": "PUT",
    "body": "json",
    "signal": false,
    "resource": "settings",
    "operation": "setNetworkErrorSameAccountRetries",
    "params": []
  },
  {
    "shape": "/admin/settings/network_error_after_same_account_policy",
    "method": "PUT",
    "body": "json",
    "signal": false,
    "resource": "settings",
    "operation": "setNetworkErrorAfterSameAccountPolicy",
    "params": []
  },
  {
    "shape": "/admin/settings/network_error_max_retries",
    "method": "PUT",
    "body": "json",
    "signal": false,
    "resource": "settings",
    "operation": "setNetworkErrorMaxRetries",
    "params": []
  },
  {
    "shape": "/admin/settings/network_error_header_timeout_seconds",
    "method": "PUT",
    "body": "json",
    "signal": false,
    "resource": "settings",
    "operation": "setNetworkErrorHeaderTimeoutSeconds",
    "params": []
  },
  {
    "shape": "/admin/settings/selection_detached_fallback_enabled",
    "method": "PUT",
    "body": "json",
    "signal": false,
    "resource": "settings",
    "operation": "setSelectionDetachedFallbackEnabled",
    "params": []
  },
  {
    "shape": "/admin/settings/selection_detached_fallback_attempts",
    "method": "PUT",
    "body": "json",
    "signal": false,
    "resource": "settings",
    "operation": "setSelectionDetachedFallbackAttempts",
    "params": []
  },
  {
    "shape": "/admin/settings/network_error_first_token_timeout_seconds",
    "method": "PUT",
    "body": "json",
    "signal": false,
    "resource": "settings",
    "operation": "setNetworkErrorFirstTokenTimeoutSeconds",
    "params": []
  },
  {
    "shape": "/admin/settings/messages_missing_stream_policy",
    "method": "PUT",
    "body": "json",
    "signal": false,
    "resource": "settings",
    "operation": "setMessagesMissingStreamPolicy",
    "params": []
  },
  {
    "shape": "/admin/settings/force_cache_ttl_5m_all",
    "method": "PUT",
    "body": "json",
    "signal": false,
    "resource": "settings",
    "operation": "setForceCacheTtl5mAll",
    "params": []
  },
  {
    "shape": "/admin/settings/server_web_search_side_query_normalize_enabled",
    "method": "PUT",
    "body": "json",
    "signal": false,
    "resource": "settings",
    "operation": "setServerWebSearchSideQueryNormalizeEnabled",
    "params": []
  },
  {
    "shape": "/admin/settings/server_web_search_side_query_model",
    "method": "PUT",
    "body": "json",
    "signal": false,
    "resource": "settings",
    "operation": "setServerWebSearchSideQueryModel",
    "params": []
  },
  {
    "shape": "/admin/settings/auth_enabled_methods",
    "method": "PUT",
    "body": "json",
    "signal": false,
    "resource": "settings",
    "operation": "setAuthEnabledMethods",
    "params": []
  },
  {
    "shape": "/admin/settings/prebill_usd",
    "method": "PUT",
    "body": "json",
    "signal": false,
    "resource": "settings",
    "operation": "setPrebillUsd",
    "params": []
  },
  {
    "shape": "/admin/settings/client_quota_5h_limit_percent",
    "method": "PUT",
    "body": "json",
    "signal": false,
    "resource": "settings",
    "operation": "setClientQuota5hLimitPercent",
    "params": []
  },
  {
    "shape": "/admin/system/info",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "monitoring",
    "operation": "systemInfo",
    "params": []
  },
  {
    "shape": "/admin/system/components",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "monitoring",
    "operation": "systemComponents",
    "params": []
  },
  {
    "shape": "/admin/system/reload",
    "method": "POST",
    "body": "none",
    "signal": false,
    "resource": "monitoring",
    "operation": "reload",
    "params": []
  },
  {
    "shape": "/admin/network-quality",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "monitoring",
    "operation": "networkQuality",
    "params": []
  },
  {
    "shape": "/admin/host-metrics?intervalMs={}",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "monitoring",
    "operation": "hostMetrics",
    "params": [
      "query"
    ]
  },
  {
    "shape": "/admin/kibana/session",
    "method": "POST",
    "body": "none",
    "signal": false,
    "resource": "monitoring",
    "operation": "kibanaSession",
    "params": []
  },
  {
    "shape": "/admin/vendors?include_usage=true{}",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "vendors",
    "operation": "listIncludeUsageTrueValue",
    "params": [
      "query"
    ]
  },
  {
    "shape": "/admin/vendors/{}",
    "method": "PATCH",
    "body": "json",
    "signal": false,
    "resource": "vendors",
    "operation": "updateById",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/vendors",
    "method": "POST",
    "body": "json",
    "signal": false,
    "resource": "vendors",
    "operation": "create",
    "params": []
  },
  {
    "shape": "/admin/vendors/{}/password",
    "method": "POST",
    "body": "json",
    "signal": false,
    "resource": "vendors",
    "operation": "createByIdPassword",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/vendors/agent-assignment",
    "method": "POST",
    "body": "json",
    "signal": false,
    "resource": "vendors",
    "operation": "createAgentAssignment",
    "params": []
  },
  {
    "shape": "/admin/vendors/{}",
    "method": "DELETE",
    "body": "none",
    "signal": false,
    "resource": "vendors",
    "operation": "removeById",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/vendors/{}",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "vendors",
    "operation": "getById",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/vendor-usage/queries/{}?page={}&account_page={}",
    "method": "GET",
    "body": "none",
    "signal": true,
    "resource": "vendorUsage",
    "operation": "getQueriesByIdPageValueAccountPageValue",
    "params": [
      "id1",
      "query2",
      "query3"
    ]
  },
  {
    "shape": "/admin/vendor-usage/queries",
    "method": "POST",
    "body": "json",
    "signal": false,
    "resource": "vendorUsage",
    "operation": "createQueries",
    "params": []
  },
  {
    "shape": "/admin/vendor-usage/queries/{}",
    "method": "DELETE",
    "body": "none",
    "signal": false,
    "resource": "vendorUsage",
    "operation": "removeQueriesById",
    "params": [
      "id1"
    ]
  },
  {
    "shape": "/admin/system-monitor/cache?hours={}",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "monitoring",
    "operation": "cache",
    "params": [
      "query"
    ]
  },
  {
    "shape": "/admin/system-monitor/network?windowMinutes={}",
    "method": "GET",
    "body": "none",
    "signal": false,
    "resource": "monitoring",
    "operation": "network",
    "params": [
      "query"
    ]
  }
];
