/** Explicit relational columns; only extensible protocol/config fields remain JSONB.
 * `extras` contains fields not yet represented here, never a duplicate full row.
 * Keeping the domain transaction interface lets billing/OAuth mutate together.
 */
const fields = (names: string, type: string): Record<string, string> => Object.fromEntries(names.split(/\s+/).filter(Boolean).map(name => [name, type]));
const text = (names: string) => fields(names, 'text');
const uuid = (names: string) => fields(names, 'uuid');
const bool = (names: string) => fields(names, 'boolean');
const money = (names: string) => fields(names, 'numeric');
const count = (names: string) => fields(names, 'bigint');
const time = (names: string) => fields(names, 'timestamptz');
const json = (names: string) => fields(names, 'jsonb');
const common = { ...time('created_at updated_at deleted_at'), ...text('name description status') };
const own = uuid('owner_user_id');
const identity = { ...text('username email role vendor_role password_hash status account_policy_access'), ...uuid('parent_vendor_id agent_id invited_by'), ...bool('can_view_pool_accounts can_view_account_policy can_edit_account_policy can_delegate_account_policy account_policy_delegate production_bootstrap_admin'), ...money('discount_rate cost_multiplier'), ...json('permissions login_kinds'), ...time('invite_bound_at free_until') };
const tokenUsage = { ...uuid('user_id client_id account_id oauth_account_id group_id'), ...text('client_name model request_model billed_model trace_id'), ...count('input_tokens output_tokens cache_read_input_tokens cache_creation_input_tokens cache_creation_1h_input_tokens total_tokens request_count status_code'), ...money('cost_official_usd spend_usd billing_multiplier'), ...bool('blocked billing_evaluation_failed'), ...time('created_at') };
const job = { ...own, ...text('status error error_code mode'), ...uuid('task_id run_id account_id'), ...time('started_at completed_at expires_at next_run_at'), ...count('attempt_count total_count success_count failed_count') };
export interface Entity { table: string; columns: Record<string, string>; arrays?: Record<string, [string, string, string]>; credentials?: boolean }
const entry = (table: string, columns: Record<string, string>, options: Pick<Entity, 'arrays' | 'credentials'> = {}): Entity => ({ table, columns: { ...common, ...columns }, ...options });
export const ENTITIES: Readonly<Record<string, Entity>> = Object.freeze({
  users: entry('users', identity),
  vendors: entry('vendors', identity),
  sessions: entry('sessions', { ...uuid('user_id'), ...text('token_hash kind'), ...time('expires_at revoked_at') }),
  verificationChallenges: entry('verification_challenges', { ...text('email purpose code_hash token_hash'), ...count('attempts'), ...time('expires_at consumed_at token_expires_at token_consumed_at') }),
  oauthStates: entry('oauth_states', { ...own, ...uuid('account_id'), ...text('state provider oauth_flow redirect_uri scope code_verifier'), ...time('expires_at claimed_at consumed_at') }),
  groups: entry('groups', { ...own, ...money('cost_multiplier'), ...bool('is_default vendor_assignable'), ...text('color') }),
  clients: entry('api_keys', { ...own, ...uuid('group_id'), ...text('token_hash token_salt token_prefix'), ...money('quota_usd quota_5h_usd quota_7d_usd spend_usd used_usd'), ...time('last_used_at token_created_at') }),
  plans: entry('plans', { ...text('type subtype currency'), ...money('price quota_amount limit_5h_usd limit_1d_usd limit_7d_usd limit_30d_usd'), ...count('duration_days max_concurrent sort_order'), ...bool('enabled recommended'), ...json('features') }),
  subscriptions: entry('subscriptions', { ...uuid('user_id plan_id'), ...text('plan_type currency'), ...money('balance amount'), ...time('started_at expires_at ended_at') }),
  orders: entry('orders', { ...uuid('user_id plan_id'), ...text('out_trade_no currency pay_type trade_no'), ...money('amount'), ...time('paid_at') }),
  logs: entry('request_logs', { ...tokenUsage, ...text('client_ip block_reason block_source error_message'), ...count('latency_ms first_token_ms'), ...bool('streaming ip_allowlist_would_block') }),
  usage: entry('usage_records', tokenUsage),
  oauthAccounts: entry('oauth_accounts', { ...own, ...uuid('group_id outbound_proxy_id policy_template_id cc_template_id disguise_template_id tls_profile_id'), ...text('email provider auth_kind inference_backend oauth_flow credential_kind account_type account_uuid organization_uuid outbound_proxy_mode health_status last_error'), ...count('token_revision slots priority weight'), ...time('token_expires_at last_refresh_at last_identity_at last_used_at'), ...bool('enabled'), ...json('usage_windows subscription_info') }, { arrays: { group_ids: ['oauth_account_groups', 'groups', 'group_id'] }, credentials: true }),
  vendorUsageQueries: entry('vendor_usage_queries', job),
  outboundProxies: entry('outbound_proxies', { ...own, ...text('scheme host username password_enc url_enc'), ...count('port'), ...bool('enabled available_for_binding assignment_locked'), ...json('last_test') }, { arrays: { vendor_ids: ['proxy_vendor_grants', 'users', 'user_id'] } }),
  proxyTestRuns: entry('proxy_test_runs', job),
  policyTemplates: entry('policy_templates', { ...own, ...text('deployment'), ...bool('is_default') }, { arrays: { group_ids: ['policy_template_groups', 'groups', 'group_id'] } }),
  disguiseTemplates: entry('disguise_templates', { ...uuid('tls_profile_id'), ...text('source source_ua profile_label fingerprint_profile'), ...bool('is_default is_builtin'), ...count('tools_count system_blocks_count'), ...json('config tools system_blocks') }),
  tlsProfiles: entry('tls_profiles', { ...text('source profile_label config_yaml ja3 ja3_string'), ...bool('is_default is_builtin enable_grease'), ...count('seed_revision'), ...json('cipher_suites extensions supported_groups signature_algorithms') }),
  onboardingQueue: entry('onboarding_queue', job),
  onboardingTasks: entry('onboarding_tasks', { ...job, ...bool('enabled') }),
  onboardingRuns: entry('onboarding_runs', job),
  onboardingEvents: entry('onboarding_events', { ...job, ...text('level event message'), ...json('metadata') }),
  bulkRuns: entry('bulk_runs', job),
  settings: entry('settings', { ...own, ...text('key'), ...json('value') }),
  alerts: entry('alerts', { ...uuid('rule_id channel_id'), ...text('severity message'), ...time('resolved_at') }),
  alertRules: entry('alert_rules', { ...bool('enabled'), ...text('metric operator'), ...money('threshold'), ...time('last_triggered_at') }),
  alertChannels: entry('alert_channels', { ...bool('enabled'), ...text('type url_enc recipients_enc subject_enc body_template_enc'), ...time('last_tested_at') }),
  alertDeliveries: entry('alert_deliveries', { ...uuid('rule_id channel_id'), ...text('error'), ...time('delivered_at') }),
  modelPricing: entry('model_pricing', { ...text('model_pattern billing_expression source'), ...bool('enabled'), ...money('input_mtok output_mtok cache_read_mtok cache_write_mtok cache_write_1h_mtok'), ...time('effective_from') }),
  billingFailures: entry('billing_failures', { ...uuid('user_id client_id'), ...text('trace_id error'), ...money('prebill_usd'), ...json('usage_snapshot') }),
  campaigns: entry('campaigns', { ...text('type code'), ...bool('enabled'), ...time('started_at expires_at') }),
  moderationLogs: entry('moderation_logs', { ...uuid('user_id client_id'), ...text('trace_id action reason error_code'), ...bool('cache_hit blocked') }),
  modelMappings: entry('model_mappings', { ...text('source_model target_model'), ...bool('enabled') }),
  auditLogs: entry('audit_logs', { ...text('actor_user_id action resource resource_id'), ...json('details') }),
  // Monitoring used dynamic state keys outside the original COLLECTIONS list.
  // They are explicit SQL entities too, rather than silently losing alert data.
  monitoring_moderation_logs: entry('monitoring_moderation_logs', { ...text('trace_id action reason'), ...bool('blocked') }),
  monitoring_audit_logs: entry('monitoring_audit_logs', { ...text('actor_user_id action resource resource_id'), ...json('details') }),
  monitoring_alert_rules: entry('monitoring_alert_rules', { ...bool('enabled'), ...text('metric operator'), ...money('threshold'), ...time('last_triggered_at') }),
  monitoring_alert_channels: entry('monitoring_alert_channels', { ...bool('enabled'), ...text('type url_enc recipients_enc subject_enc body_template_enc'), ...time('last_tested_at') }),
  monitoring_alert_deliveries: entry('monitoring_alert_deliveries', { ...uuid('rule_id channel_id'), ...text('error'), ...time('delivered_at') }),
  monitoring_model_mappings: entry('monitoring_model_mappings', { ...text('source_model target_model'), ...bool('enabled') }),
});
export const CREDENTIAL_FIELDS = Object.freeze(['access_token_enc', 'refresh_token_enc', 'access_token_fingerprint', 'refresh_token_fingerprint', 'session_key_enc', 'api_key_enc']);
export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
