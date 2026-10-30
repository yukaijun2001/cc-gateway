-- Relational Gateway persistence. No single-document backend_state storage.
-- All business IDs are UUID v4. Financial amounts use exact numeric storage.
CREATE TABLE gateway_metadata (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 singleton boolean NOT NULL DEFAULT true UNIQUE CHECK (singleton),
 schema_version integer NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE users (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 created_at timestamptz DEFAULT now(),
 updated_at timestamptz DEFAULT now(),
 deleted_at timestamptz,
 name text,
 description text,
 status text,
 username text,
 email text,
 role text,
 vendor_role text,
 password_hash text,
 account_policy_access text,
 parent_vendor_id uuid,
 agent_id uuid,
 invited_by uuid,
 can_view_pool_accounts boolean,
 can_view_account_policy boolean,
 can_edit_account_policy boolean,
 can_delegate_account_policy boolean,
 account_policy_delegate boolean,
 production_bootstrap_admin boolean,
 discount_rate numeric,
 cost_multiplier numeric,
 permissions jsonb,
 login_kinds jsonb,
 invite_bound_at timestamptz,
 free_until timestamptz,
 field_names text[] NOT NULL DEFAULT '{}',
 string_fields text[] NOT NULL DEFAULT '{}',
 numeric_formats jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(numeric_formats) = 'object'),
 ordinal bigint NOT NULL DEFAULT 0,
 extras jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(extras) = 'object')
);
CREATE INDEX users_created_idx ON users(created_at DESC);
CREATE INDEX users_status_idx ON users(status);

CREATE TABLE vendors (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 created_at timestamptz DEFAULT now(),
 updated_at timestamptz DEFAULT now(),
 deleted_at timestamptz,
 name text,
 description text,
 status text,
 username text,
 email text,
 role text,
 vendor_role text,
 password_hash text,
 account_policy_access text,
 parent_vendor_id uuid,
 agent_id uuid,
 invited_by uuid,
 can_view_pool_accounts boolean,
 can_view_account_policy boolean,
 can_edit_account_policy boolean,
 can_delegate_account_policy boolean,
 account_policy_delegate boolean,
 production_bootstrap_admin boolean,
 discount_rate numeric,
 cost_multiplier numeric,
 permissions jsonb,
 login_kinds jsonb,
 invite_bound_at timestamptz,
 free_until timestamptz,
 field_names text[] NOT NULL DEFAULT '{}',
 string_fields text[] NOT NULL DEFAULT '{}',
 numeric_formats jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(numeric_formats) = 'object'),
 ordinal bigint NOT NULL DEFAULT 0,
 extras jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(extras) = 'object')
);
CREATE INDEX vendors_created_idx ON vendors(created_at DESC);
CREATE INDEX vendors_status_idx ON vendors(status);

CREATE TABLE sessions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 created_at timestamptz DEFAULT now(),
 updated_at timestamptz DEFAULT now(),
 deleted_at timestamptz,
 name text,
 description text,
 status text,
 user_id uuid,
 token_hash text,
 kind text,
 expires_at timestamptz,
 revoked_at timestamptz,
 field_names text[] NOT NULL DEFAULT '{}',
 string_fields text[] NOT NULL DEFAULT '{}',
 numeric_formats jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(numeric_formats) = 'object'),
 ordinal bigint NOT NULL DEFAULT 0,
 extras jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(extras) = 'object')
);
CREATE INDEX sessions_created_idx ON sessions(created_at DESC);
CREATE INDEX sessions_user_id_idx ON sessions(user_id);
CREATE INDEX sessions_status_idx ON sessions(status);

CREATE TABLE verification_challenges (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 created_at timestamptz DEFAULT now(),
 updated_at timestamptz DEFAULT now(),
 deleted_at timestamptz,
 name text,
 description text,
 status text,
 email text,
 purpose text,
 code_hash text,
 token_hash text,
 attempts bigint,
 expires_at timestamptz,
 consumed_at timestamptz,
 token_expires_at timestamptz,
 token_consumed_at timestamptz,
 field_names text[] NOT NULL DEFAULT '{}',
 string_fields text[] NOT NULL DEFAULT '{}',
 numeric_formats jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(numeric_formats) = 'object'),
 ordinal bigint NOT NULL DEFAULT 0,
 extras jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(extras) = 'object')
);
CREATE INDEX verification_challenges_created_idx ON verification_challenges(created_at DESC);
CREATE INDEX verification_challenges_status_idx ON verification_challenges(status);

CREATE TABLE oauth_states (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 created_at timestamptz DEFAULT now(),
 updated_at timestamptz DEFAULT now(),
 deleted_at timestamptz,
 name text,
 description text,
 status text,
 owner_user_id uuid,
 account_id uuid,
 state text,
 provider text,
 oauth_flow text,
 redirect_uri text,
 scope text,
 code_verifier text,
 expires_at timestamptz,
 claimed_at timestamptz,
 consumed_at timestamptz,
 field_names text[] NOT NULL DEFAULT '{}',
 string_fields text[] NOT NULL DEFAULT '{}',
 numeric_formats jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(numeric_formats) = 'object'),
 ordinal bigint NOT NULL DEFAULT 0,
 extras jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(extras) = 'object')
);
CREATE INDEX oauth_states_created_idx ON oauth_states(created_at DESC);
CREATE INDEX oauth_states_owner_user_id_idx ON oauth_states(owner_user_id);
CREATE INDEX oauth_states_account_id_idx ON oauth_states(account_id);
CREATE INDEX oauth_states_status_idx ON oauth_states(status);

CREATE TABLE groups (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 created_at timestamptz DEFAULT now(),
 updated_at timestamptz DEFAULT now(),
 deleted_at timestamptz,
 name text,
 description text,
 status text,
 owner_user_id uuid,
 cost_multiplier numeric,
 is_default boolean,
 vendor_assignable boolean,
 color text,
 field_names text[] NOT NULL DEFAULT '{}',
 string_fields text[] NOT NULL DEFAULT '{}',
 numeric_formats jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(numeric_formats) = 'object'),
 ordinal bigint NOT NULL DEFAULT 0,
 extras jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(extras) = 'object')
);
CREATE INDEX groups_created_idx ON groups(created_at DESC);
CREATE INDEX groups_owner_user_id_idx ON groups(owner_user_id);
CREATE INDEX groups_status_idx ON groups(status);

CREATE TABLE api_keys (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 created_at timestamptz DEFAULT now(),
 updated_at timestamptz DEFAULT now(),
 deleted_at timestamptz,
 name text,
 description text,
 status text,
 owner_user_id uuid,
 group_id uuid,
 token_hash text,
 token_salt text,
 token_prefix text,
 quota_usd numeric,
 quota_5h_usd numeric,
 quota_7d_usd numeric,
 spend_usd numeric,
 used_usd numeric,
 last_used_at timestamptz,
 token_created_at timestamptz,
 field_names text[] NOT NULL DEFAULT '{}',
 string_fields text[] NOT NULL DEFAULT '{}',
 numeric_formats jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(numeric_formats) = 'object'),
 ordinal bigint NOT NULL DEFAULT 0,
 extras jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(extras) = 'object')
);
CREATE INDEX api_keys_created_idx ON api_keys(created_at DESC);
CREATE INDEX api_keys_owner_user_id_idx ON api_keys(owner_user_id);
CREATE INDEX api_keys_status_idx ON api_keys(status);

CREATE TABLE plans (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 created_at timestamptz DEFAULT now(),
 updated_at timestamptz DEFAULT now(),
 deleted_at timestamptz,
 name text,
 description text,
 status text,
 type text,
 subtype text,
 currency text,
 price numeric,
 quota_amount numeric,
 limit_5h_usd numeric,
 limit_1d_usd numeric,
 limit_7d_usd numeric,
 limit_30d_usd numeric,
 duration_days bigint,
 max_concurrent bigint,
 sort_order bigint,
 enabled boolean,
 recommended boolean,
 features jsonb,
 field_names text[] NOT NULL DEFAULT '{}',
 string_fields text[] NOT NULL DEFAULT '{}',
 numeric_formats jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(numeric_formats) = 'object'),
 ordinal bigint NOT NULL DEFAULT 0,
 extras jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(extras) = 'object')
);
CREATE INDEX plans_created_idx ON plans(created_at DESC);
CREATE INDEX plans_status_idx ON plans(status);

CREATE TABLE subscriptions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 created_at timestamptz DEFAULT now(),
 updated_at timestamptz DEFAULT now(),
 deleted_at timestamptz,
 name text,
 description text,
 status text,
 user_id uuid,
 plan_id uuid,
 plan_type text,
 currency text,
 balance numeric,
 amount numeric,
 started_at timestamptz,
 expires_at timestamptz,
 ended_at timestamptz,
 field_names text[] NOT NULL DEFAULT '{}',
 string_fields text[] NOT NULL DEFAULT '{}',
 numeric_formats jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(numeric_formats) = 'object'),
 ordinal bigint NOT NULL DEFAULT 0,
 extras jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(extras) = 'object')
);
CREATE INDEX subscriptions_created_idx ON subscriptions(created_at DESC);
CREATE INDEX subscriptions_user_id_idx ON subscriptions(user_id);
CREATE INDEX subscriptions_status_idx ON subscriptions(status);

CREATE TABLE orders (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 created_at timestamptz DEFAULT now(),
 updated_at timestamptz DEFAULT now(),
 deleted_at timestamptz,
 name text,
 description text,
 status text,
 user_id uuid,
 plan_id uuid,
 out_trade_no text,
 currency text,
 pay_type text,
 trade_no text,
 amount numeric,
 paid_at timestamptz,
 field_names text[] NOT NULL DEFAULT '{}',
 string_fields text[] NOT NULL DEFAULT '{}',
 numeric_formats jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(numeric_formats) = 'object'),
 ordinal bigint NOT NULL DEFAULT 0,
 extras jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(extras) = 'object')
);
CREATE INDEX orders_created_idx ON orders(created_at DESC);
CREATE INDEX orders_user_id_idx ON orders(user_id);
CREATE INDEX orders_status_idx ON orders(status);

CREATE TABLE request_logs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 created_at timestamptz DEFAULT now(),
 updated_at timestamptz DEFAULT now(),
 deleted_at timestamptz,
 name text,
 description text,
 status text,
 user_id uuid,
 client_id uuid,
 account_id uuid,
 oauth_account_id uuid,
 group_id uuid,
 client_name text,
 model text,
 request_model text,
 billed_model text,
 trace_id text,
 input_tokens bigint,
 output_tokens bigint,
 cache_read_input_tokens bigint,
 cache_creation_input_tokens bigint,
 cache_creation_1h_input_tokens bigint,
 total_tokens bigint,
 request_count bigint,
 status_code bigint,
 cost_official_usd numeric,
 spend_usd numeric,
 billing_multiplier numeric,
 blocked boolean,
 billing_evaluation_failed boolean,
 client_ip text,
 block_reason text,
 block_source text,
 error_message text,
 latency_ms bigint,
 first_token_ms bigint,
 streaming boolean,
 ip_allowlist_would_block boolean,
 field_names text[] NOT NULL DEFAULT '{}',
 string_fields text[] NOT NULL DEFAULT '{}',
 numeric_formats jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(numeric_formats) = 'object'),
 ordinal bigint NOT NULL DEFAULT 0,
 extras jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(extras) = 'object')
);
CREATE INDEX request_logs_created_idx ON request_logs(created_at DESC);
CREATE INDEX request_logs_user_id_idx ON request_logs(user_id);
CREATE INDEX request_logs_client_id_idx ON request_logs(client_id);
CREATE INDEX request_logs_account_id_idx ON request_logs(account_id);
CREATE INDEX request_logs_oauth_account_id_idx ON request_logs(oauth_account_id);
CREATE INDEX request_logs_status_idx ON request_logs(status);

CREATE TABLE usage_records (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 created_at timestamptz DEFAULT now(),
 updated_at timestamptz DEFAULT now(),
 deleted_at timestamptz,
 name text,
 description text,
 status text,
 user_id uuid,
 client_id uuid,
 account_id uuid,
 oauth_account_id uuid,
 group_id uuid,
 client_name text,
 model text,
 request_model text,
 billed_model text,
 trace_id text,
 input_tokens bigint,
 output_tokens bigint,
 cache_read_input_tokens bigint,
 cache_creation_input_tokens bigint,
 cache_creation_1h_input_tokens bigint,
 total_tokens bigint,
 request_count bigint,
 status_code bigint,
 cost_official_usd numeric,
 spend_usd numeric,
 billing_multiplier numeric,
 blocked boolean,
 billing_evaluation_failed boolean,
 field_names text[] NOT NULL DEFAULT '{}',
 string_fields text[] NOT NULL DEFAULT '{}',
 numeric_formats jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(numeric_formats) = 'object'),
 ordinal bigint NOT NULL DEFAULT 0,
 extras jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(extras) = 'object')
);
CREATE INDEX usage_records_created_idx ON usage_records(created_at DESC);
CREATE INDEX usage_records_user_id_idx ON usage_records(user_id);
CREATE INDEX usage_records_client_id_idx ON usage_records(client_id);
CREATE INDEX usage_records_account_id_idx ON usage_records(account_id);
CREATE INDEX usage_records_oauth_account_id_idx ON usage_records(oauth_account_id);
CREATE INDEX usage_records_status_idx ON usage_records(status);

CREATE TABLE oauth_accounts (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 created_at timestamptz DEFAULT now(),
 updated_at timestamptz DEFAULT now(),
 deleted_at timestamptz,
 name text,
 description text,
 status text,
 owner_user_id uuid,
 group_id uuid,
 outbound_proxy_id uuid,
 policy_template_id uuid,
 cc_template_id uuid,
 disguise_template_id uuid,
 tls_profile_id uuid,
 email text,
 provider text,
 auth_kind text,
 inference_backend text,
 oauth_flow text,
 credential_kind text,
 account_type text,
 account_uuid text,
 organization_uuid text,
 outbound_proxy_mode text,
 health_status text,
 last_error text,
 token_revision bigint,
 slots bigint,
 priority bigint,
 weight bigint,
 token_expires_at timestamptz,
 last_refresh_at timestamptz,
 last_identity_at timestamptz,
 last_used_at timestamptz,
 enabled boolean,
 usage_windows jsonb,
 subscription_info jsonb,
 field_names text[] NOT NULL DEFAULT '{}',
 string_fields text[] NOT NULL DEFAULT '{}',
 numeric_formats jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(numeric_formats) = 'object'),
 ordinal bigint NOT NULL DEFAULT 0,
 extras jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(extras) = 'object')
);
CREATE INDEX oauth_accounts_created_idx ON oauth_accounts(created_at DESC);
CREATE INDEX oauth_accounts_owner_user_id_idx ON oauth_accounts(owner_user_id);
CREATE INDEX oauth_accounts_status_idx ON oauth_accounts(status);

CREATE TABLE vendor_usage_queries (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 created_at timestamptz DEFAULT now(),
 updated_at timestamptz DEFAULT now(),
 deleted_at timestamptz,
 name text,
 description text,
 status text,
 owner_user_id uuid,
 error text,
 error_code text,
 mode text,
 task_id uuid,
 run_id uuid,
 account_id uuid,
 started_at timestamptz,
 completed_at timestamptz,
 expires_at timestamptz,
 next_run_at timestamptz,
 attempt_count bigint,
 total_count bigint,
 success_count bigint,
 failed_count bigint,
 field_names text[] NOT NULL DEFAULT '{}',
 string_fields text[] NOT NULL DEFAULT '{}',
 numeric_formats jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(numeric_formats) = 'object'),
 ordinal bigint NOT NULL DEFAULT 0,
 extras jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(extras) = 'object')
);
CREATE INDEX vendor_usage_queries_created_idx ON vendor_usage_queries(created_at DESC);
CREATE INDEX vendor_usage_queries_owner_user_id_idx ON vendor_usage_queries(owner_user_id);
CREATE INDEX vendor_usage_queries_account_id_idx ON vendor_usage_queries(account_id);
CREATE INDEX vendor_usage_queries_status_idx ON vendor_usage_queries(status);

CREATE TABLE outbound_proxies (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 created_at timestamptz DEFAULT now(),
 updated_at timestamptz DEFAULT now(),
 deleted_at timestamptz,
 name text,
 description text,
 status text,
 owner_user_id uuid,
 scheme text,
 host text,
 username text,
 password_enc text,
 url_enc text,
 port bigint,
 enabled boolean,
 available_for_binding boolean,
 assignment_locked boolean,
 last_test jsonb,
 field_names text[] NOT NULL DEFAULT '{}',
 string_fields text[] NOT NULL DEFAULT '{}',
 numeric_formats jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(numeric_formats) = 'object'),
 ordinal bigint NOT NULL DEFAULT 0,
 extras jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(extras) = 'object')
);
CREATE INDEX outbound_proxies_created_idx ON outbound_proxies(created_at DESC);
CREATE INDEX outbound_proxies_owner_user_id_idx ON outbound_proxies(owner_user_id);
CREATE INDEX outbound_proxies_status_idx ON outbound_proxies(status);

CREATE TABLE proxy_test_runs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 created_at timestamptz DEFAULT now(),
 updated_at timestamptz DEFAULT now(),
 deleted_at timestamptz,
 name text,
 description text,
 status text,
 owner_user_id uuid,
 error text,
 error_code text,
 mode text,
 task_id uuid,
 run_id uuid,
 account_id uuid,
 started_at timestamptz,
 completed_at timestamptz,
 expires_at timestamptz,
 next_run_at timestamptz,
 attempt_count bigint,
 total_count bigint,
 success_count bigint,
 failed_count bigint,
 field_names text[] NOT NULL DEFAULT '{}',
 string_fields text[] NOT NULL DEFAULT '{}',
 numeric_formats jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(numeric_formats) = 'object'),
 ordinal bigint NOT NULL DEFAULT 0,
 extras jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(extras) = 'object')
);
CREATE INDEX proxy_test_runs_created_idx ON proxy_test_runs(created_at DESC);
CREATE INDEX proxy_test_runs_owner_user_id_idx ON proxy_test_runs(owner_user_id);
CREATE INDEX proxy_test_runs_account_id_idx ON proxy_test_runs(account_id);
CREATE INDEX proxy_test_runs_status_idx ON proxy_test_runs(status);

CREATE TABLE policy_templates (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 created_at timestamptz DEFAULT now(),
 updated_at timestamptz DEFAULT now(),
 deleted_at timestamptz,
 name text,
 description text,
 status text,
 owner_user_id uuid,
 deployment text,
 is_default boolean,
 field_names text[] NOT NULL DEFAULT '{}',
 string_fields text[] NOT NULL DEFAULT '{}',
 numeric_formats jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(numeric_formats) = 'object'),
 ordinal bigint NOT NULL DEFAULT 0,
 extras jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(extras) = 'object')
);
CREATE INDEX policy_templates_created_idx ON policy_templates(created_at DESC);
CREATE INDEX policy_templates_owner_user_id_idx ON policy_templates(owner_user_id);
CREATE INDEX policy_templates_status_idx ON policy_templates(status);

CREATE TABLE disguise_templates (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 created_at timestamptz DEFAULT now(),
 updated_at timestamptz DEFAULT now(),
 deleted_at timestamptz,
 name text,
 description text,
 status text,
 tls_profile_id uuid,
 source text,
 source_ua text,
 profile_label text,
 fingerprint_profile text,
 is_default boolean,
 is_builtin boolean,
 tools_count bigint,
 system_blocks_count bigint,
 config jsonb,
 tools jsonb,
 system_blocks jsonb,
 field_names text[] NOT NULL DEFAULT '{}',
 string_fields text[] NOT NULL DEFAULT '{}',
 numeric_formats jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(numeric_formats) = 'object'),
 ordinal bigint NOT NULL DEFAULT 0,
 extras jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(extras) = 'object')
);
CREATE INDEX disguise_templates_created_idx ON disguise_templates(created_at DESC);
CREATE INDEX disguise_templates_status_idx ON disguise_templates(status);

CREATE TABLE tls_profiles (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 created_at timestamptz DEFAULT now(),
 updated_at timestamptz DEFAULT now(),
 deleted_at timestamptz,
 name text,
 description text,
 status text,
 source text,
 profile_label text,
 config_yaml text,
 ja3 text,
 ja3_string text,
 is_default boolean,
 is_builtin boolean,
 enable_grease boolean,
 seed_revision bigint,
 cipher_suites jsonb,
 extensions jsonb,
 supported_groups jsonb,
 signature_algorithms jsonb,
 field_names text[] NOT NULL DEFAULT '{}',
 string_fields text[] NOT NULL DEFAULT '{}',
 numeric_formats jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(numeric_formats) = 'object'),
 ordinal bigint NOT NULL DEFAULT 0,
 extras jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(extras) = 'object')
);
CREATE INDEX tls_profiles_created_idx ON tls_profiles(created_at DESC);
CREATE INDEX tls_profiles_status_idx ON tls_profiles(status);

CREATE TABLE onboarding_queue (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 created_at timestamptz DEFAULT now(),
 updated_at timestamptz DEFAULT now(),
 deleted_at timestamptz,
 name text,
 description text,
 status text,
 owner_user_id uuid,
 error text,
 error_code text,
 mode text,
 task_id uuid,
 run_id uuid,
 account_id uuid,
 started_at timestamptz,
 completed_at timestamptz,
 expires_at timestamptz,
 next_run_at timestamptz,
 attempt_count bigint,
 total_count bigint,
 success_count bigint,
 failed_count bigint,
 field_names text[] NOT NULL DEFAULT '{}',
 string_fields text[] NOT NULL DEFAULT '{}',
 numeric_formats jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(numeric_formats) = 'object'),
 ordinal bigint NOT NULL DEFAULT 0,
 extras jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(extras) = 'object')
);
CREATE INDEX onboarding_queue_created_idx ON onboarding_queue(created_at DESC);
CREATE INDEX onboarding_queue_owner_user_id_idx ON onboarding_queue(owner_user_id);
CREATE INDEX onboarding_queue_account_id_idx ON onboarding_queue(account_id);
CREATE INDEX onboarding_queue_status_idx ON onboarding_queue(status);

CREATE TABLE onboarding_tasks (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 created_at timestamptz DEFAULT now(),
 updated_at timestamptz DEFAULT now(),
 deleted_at timestamptz,
 name text,
 description text,
 status text,
 owner_user_id uuid,
 error text,
 error_code text,
 mode text,
 task_id uuid,
 run_id uuid,
 account_id uuid,
 started_at timestamptz,
 completed_at timestamptz,
 expires_at timestamptz,
 next_run_at timestamptz,
 attempt_count bigint,
 total_count bigint,
 success_count bigint,
 failed_count bigint,
 enabled boolean,
 field_names text[] NOT NULL DEFAULT '{}',
 string_fields text[] NOT NULL DEFAULT '{}',
 numeric_formats jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(numeric_formats) = 'object'),
 ordinal bigint NOT NULL DEFAULT 0,
 extras jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(extras) = 'object')
);
CREATE INDEX onboarding_tasks_created_idx ON onboarding_tasks(created_at DESC);
CREATE INDEX onboarding_tasks_owner_user_id_idx ON onboarding_tasks(owner_user_id);
CREATE INDEX onboarding_tasks_account_id_idx ON onboarding_tasks(account_id);
CREATE INDEX onboarding_tasks_status_idx ON onboarding_tasks(status);

CREATE TABLE onboarding_runs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 created_at timestamptz DEFAULT now(),
 updated_at timestamptz DEFAULT now(),
 deleted_at timestamptz,
 name text,
 description text,
 status text,
 owner_user_id uuid,
 error text,
 error_code text,
 mode text,
 task_id uuid,
 run_id uuid,
 account_id uuid,
 started_at timestamptz,
 completed_at timestamptz,
 expires_at timestamptz,
 next_run_at timestamptz,
 attempt_count bigint,
 total_count bigint,
 success_count bigint,
 failed_count bigint,
 field_names text[] NOT NULL DEFAULT '{}',
 string_fields text[] NOT NULL DEFAULT '{}',
 numeric_formats jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(numeric_formats) = 'object'),
 ordinal bigint NOT NULL DEFAULT 0,
 extras jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(extras) = 'object')
);
CREATE INDEX onboarding_runs_created_idx ON onboarding_runs(created_at DESC);
CREATE INDEX onboarding_runs_owner_user_id_idx ON onboarding_runs(owner_user_id);
CREATE INDEX onboarding_runs_account_id_idx ON onboarding_runs(account_id);
CREATE INDEX onboarding_runs_status_idx ON onboarding_runs(status);

CREATE TABLE onboarding_events (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 created_at timestamptz DEFAULT now(),
 updated_at timestamptz DEFAULT now(),
 deleted_at timestamptz,
 name text,
 description text,
 status text,
 owner_user_id uuid,
 error text,
 error_code text,
 mode text,
 task_id uuid,
 run_id uuid,
 account_id uuid,
 started_at timestamptz,
 completed_at timestamptz,
 expires_at timestamptz,
 next_run_at timestamptz,
 attempt_count bigint,
 total_count bigint,
 success_count bigint,
 failed_count bigint,
 level text,
 event text,
 message text,
 metadata jsonb,
 field_names text[] NOT NULL DEFAULT '{}',
 string_fields text[] NOT NULL DEFAULT '{}',
 numeric_formats jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(numeric_formats) = 'object'),
 ordinal bigint NOT NULL DEFAULT 0,
 extras jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(extras) = 'object')
);
CREATE INDEX onboarding_events_created_idx ON onboarding_events(created_at DESC);
CREATE INDEX onboarding_events_owner_user_id_idx ON onboarding_events(owner_user_id);
CREATE INDEX onboarding_events_account_id_idx ON onboarding_events(account_id);
CREATE INDEX onboarding_events_status_idx ON onboarding_events(status);

CREATE TABLE bulk_runs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 created_at timestamptz DEFAULT now(),
 updated_at timestamptz DEFAULT now(),
 deleted_at timestamptz,
 name text,
 description text,
 status text,
 owner_user_id uuid,
 error text,
 error_code text,
 mode text,
 task_id uuid,
 run_id uuid,
 account_id uuid,
 started_at timestamptz,
 completed_at timestamptz,
 expires_at timestamptz,
 next_run_at timestamptz,
 attempt_count bigint,
 total_count bigint,
 success_count bigint,
 failed_count bigint,
 field_names text[] NOT NULL DEFAULT '{}',
 string_fields text[] NOT NULL DEFAULT '{}',
 numeric_formats jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(numeric_formats) = 'object'),
 ordinal bigint NOT NULL DEFAULT 0,
 extras jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(extras) = 'object')
);
CREATE INDEX bulk_runs_created_idx ON bulk_runs(created_at DESC);
CREATE INDEX bulk_runs_owner_user_id_idx ON bulk_runs(owner_user_id);
CREATE INDEX bulk_runs_account_id_idx ON bulk_runs(account_id);
CREATE INDEX bulk_runs_status_idx ON bulk_runs(status);

CREATE TABLE settings (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 created_at timestamptz DEFAULT now(),
 updated_at timestamptz DEFAULT now(),
 deleted_at timestamptz,
 name text,
 description text,
 status text,
 owner_user_id uuid,
 key text,
 value jsonb,
 field_names text[] NOT NULL DEFAULT '{}',
 string_fields text[] NOT NULL DEFAULT '{}',
 numeric_formats jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(numeric_formats) = 'object'),
 ordinal bigint NOT NULL DEFAULT 0,
 extras jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(extras) = 'object')
);
CREATE INDEX settings_created_idx ON settings(created_at DESC);
CREATE INDEX settings_owner_user_id_idx ON settings(owner_user_id);
CREATE INDEX settings_status_idx ON settings(status);

CREATE TABLE alerts (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 created_at timestamptz DEFAULT now(),
 updated_at timestamptz DEFAULT now(),
 deleted_at timestamptz,
 name text,
 description text,
 status text,
 rule_id uuid,
 channel_id uuid,
 severity text,
 message text,
 resolved_at timestamptz,
 field_names text[] NOT NULL DEFAULT '{}',
 string_fields text[] NOT NULL DEFAULT '{}',
 numeric_formats jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(numeric_formats) = 'object'),
 ordinal bigint NOT NULL DEFAULT 0,
 extras jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(extras) = 'object')
);
CREATE INDEX alerts_created_idx ON alerts(created_at DESC);
CREATE INDEX alerts_status_idx ON alerts(status);

CREATE TABLE alert_rules (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 created_at timestamptz DEFAULT now(),
 updated_at timestamptz DEFAULT now(),
 deleted_at timestamptz,
 name text,
 description text,
 status text,
 enabled boolean,
 metric text,
 operator text,
 threshold numeric,
 last_triggered_at timestamptz,
 field_names text[] NOT NULL DEFAULT '{}',
 string_fields text[] NOT NULL DEFAULT '{}',
 numeric_formats jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(numeric_formats) = 'object'),
 ordinal bigint NOT NULL DEFAULT 0,
 extras jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(extras) = 'object')
);
CREATE INDEX alert_rules_created_idx ON alert_rules(created_at DESC);
CREATE INDEX alert_rules_status_idx ON alert_rules(status);

CREATE TABLE alert_channels (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 created_at timestamptz DEFAULT now(),
 updated_at timestamptz DEFAULT now(),
 deleted_at timestamptz,
 name text,
 description text,
 status text,
 enabled boolean,
 type text,
 url_enc text,
 recipients_enc text,
 subject_enc text,
 body_template_enc text,
 last_tested_at timestamptz,
 field_names text[] NOT NULL DEFAULT '{}',
 string_fields text[] NOT NULL DEFAULT '{}',
 numeric_formats jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(numeric_formats) = 'object'),
 ordinal bigint NOT NULL DEFAULT 0,
 extras jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(extras) = 'object')
);
CREATE INDEX alert_channels_created_idx ON alert_channels(created_at DESC);
CREATE INDEX alert_channels_status_idx ON alert_channels(status);

CREATE TABLE alert_deliveries (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 created_at timestamptz DEFAULT now(),
 updated_at timestamptz DEFAULT now(),
 deleted_at timestamptz,
 name text,
 description text,
 status text,
 rule_id uuid,
 channel_id uuid,
 error text,
 delivered_at timestamptz,
 field_names text[] NOT NULL DEFAULT '{}',
 string_fields text[] NOT NULL DEFAULT '{}',
 numeric_formats jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(numeric_formats) = 'object'),
 ordinal bigint NOT NULL DEFAULT 0,
 extras jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(extras) = 'object')
);
CREATE INDEX alert_deliveries_created_idx ON alert_deliveries(created_at DESC);
CREATE INDEX alert_deliveries_status_idx ON alert_deliveries(status);

CREATE TABLE model_pricing (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 created_at timestamptz DEFAULT now(),
 updated_at timestamptz DEFAULT now(),
 deleted_at timestamptz,
 name text,
 description text,
 status text,
 model_pattern text,
 billing_expression text,
 source text,
 enabled boolean,
 input_mtok numeric,
 output_mtok numeric,
 cache_read_mtok numeric,
 cache_write_mtok numeric,
 cache_write_1h_mtok numeric,
 effective_from timestamptz,
 field_names text[] NOT NULL DEFAULT '{}',
 string_fields text[] NOT NULL DEFAULT '{}',
 numeric_formats jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(numeric_formats) = 'object'),
 ordinal bigint NOT NULL DEFAULT 0,
 extras jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(extras) = 'object')
);
CREATE INDEX model_pricing_created_idx ON model_pricing(created_at DESC);
CREATE INDEX model_pricing_status_idx ON model_pricing(status);

CREATE TABLE billing_failures (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 created_at timestamptz DEFAULT now(),
 updated_at timestamptz DEFAULT now(),
 deleted_at timestamptz,
 name text,
 description text,
 status text,
 user_id uuid,
 client_id uuid,
 trace_id text,
 error text,
 prebill_usd numeric,
 usage_snapshot jsonb,
 field_names text[] NOT NULL DEFAULT '{}',
 string_fields text[] NOT NULL DEFAULT '{}',
 numeric_formats jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(numeric_formats) = 'object'),
 ordinal bigint NOT NULL DEFAULT 0,
 extras jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(extras) = 'object')
);
CREATE INDEX billing_failures_created_idx ON billing_failures(created_at DESC);
CREATE INDEX billing_failures_user_id_idx ON billing_failures(user_id);
CREATE INDEX billing_failures_client_id_idx ON billing_failures(client_id);
CREATE INDEX billing_failures_status_idx ON billing_failures(status);

CREATE TABLE campaigns (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 created_at timestamptz DEFAULT now(),
 updated_at timestamptz DEFAULT now(),
 deleted_at timestamptz,
 name text,
 description text,
 status text,
 type text,
 code text,
 enabled boolean,
 started_at timestamptz,
 expires_at timestamptz,
 field_names text[] NOT NULL DEFAULT '{}',
 string_fields text[] NOT NULL DEFAULT '{}',
 numeric_formats jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(numeric_formats) = 'object'),
 ordinal bigint NOT NULL DEFAULT 0,
 extras jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(extras) = 'object')
);
CREATE INDEX campaigns_created_idx ON campaigns(created_at DESC);
CREATE INDEX campaigns_status_idx ON campaigns(status);

CREATE TABLE moderation_logs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 created_at timestamptz DEFAULT now(),
 updated_at timestamptz DEFAULT now(),
 deleted_at timestamptz,
 name text,
 description text,
 status text,
 user_id uuid,
 client_id uuid,
 trace_id text,
 action text,
 reason text,
 error_code text,
 cache_hit boolean,
 blocked boolean,
 field_names text[] NOT NULL DEFAULT '{}',
 string_fields text[] NOT NULL DEFAULT '{}',
 numeric_formats jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(numeric_formats) = 'object'),
 ordinal bigint NOT NULL DEFAULT 0,
 extras jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(extras) = 'object')
);
CREATE INDEX moderation_logs_created_idx ON moderation_logs(created_at DESC);
CREATE INDEX moderation_logs_user_id_idx ON moderation_logs(user_id);
CREATE INDEX moderation_logs_client_id_idx ON moderation_logs(client_id);
CREATE INDEX moderation_logs_status_idx ON moderation_logs(status);

CREATE TABLE model_mappings (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 created_at timestamptz DEFAULT now(),
 updated_at timestamptz DEFAULT now(),
 deleted_at timestamptz,
 name text,
 description text,
 status text,
 source_model text,
 target_model text,
 enabled boolean,
 field_names text[] NOT NULL DEFAULT '{}',
 string_fields text[] NOT NULL DEFAULT '{}',
 numeric_formats jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(numeric_formats) = 'object'),
 ordinal bigint NOT NULL DEFAULT 0,
 extras jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(extras) = 'object')
);
CREATE INDEX model_mappings_created_idx ON model_mappings(created_at DESC);
CREATE INDEX model_mappings_status_idx ON model_mappings(status);

CREATE TABLE audit_logs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 created_at timestamptz DEFAULT now(),
 updated_at timestamptz DEFAULT now(),
 deleted_at timestamptz,
 name text,
 description text,
 status text,
 actor_user_id text,
 action text,
 resource text,
 resource_id text,
 details jsonb,
 field_names text[] NOT NULL DEFAULT '{}',
 string_fields text[] NOT NULL DEFAULT '{}',
 numeric_formats jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(numeric_formats) = 'object'),
 ordinal bigint NOT NULL DEFAULT 0,
 extras jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(extras) = 'object')
);
CREATE INDEX audit_logs_created_idx ON audit_logs(created_at DESC);
CREATE INDEX audit_logs_status_idx ON audit_logs(status);

CREATE TABLE monitoring_moderation_logs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 created_at timestamptz DEFAULT now(),
 updated_at timestamptz DEFAULT now(),
 deleted_at timestamptz,
 name text,
 description text,
 status text,
 trace_id text,
 action text,
 reason text,
 blocked boolean,
 field_names text[] NOT NULL DEFAULT '{}',
 string_fields text[] NOT NULL DEFAULT '{}',
 numeric_formats jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(numeric_formats) = 'object'),
 ordinal bigint NOT NULL DEFAULT 0,
 extras jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(extras) = 'object')
);
CREATE INDEX monitoring_moderation_logs_created_idx ON monitoring_moderation_logs(created_at DESC);
CREATE INDEX monitoring_moderation_logs_status_idx ON monitoring_moderation_logs(status);

CREATE TABLE monitoring_audit_logs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 created_at timestamptz DEFAULT now(),
 updated_at timestamptz DEFAULT now(),
 deleted_at timestamptz,
 name text,
 description text,
 status text,
 actor_user_id text,
 action text,
 resource text,
 resource_id text,
 details jsonb,
 field_names text[] NOT NULL DEFAULT '{}',
 string_fields text[] NOT NULL DEFAULT '{}',
 numeric_formats jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(numeric_formats) = 'object'),
 ordinal bigint NOT NULL DEFAULT 0,
 extras jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(extras) = 'object')
);
CREATE INDEX monitoring_audit_logs_created_idx ON monitoring_audit_logs(created_at DESC);
CREATE INDEX monitoring_audit_logs_status_idx ON monitoring_audit_logs(status);

CREATE TABLE monitoring_alert_rules (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 created_at timestamptz DEFAULT now(),
 updated_at timestamptz DEFAULT now(),
 deleted_at timestamptz,
 name text,
 description text,
 status text,
 enabled boolean,
 metric text,
 operator text,
 threshold numeric,
 last_triggered_at timestamptz,
 field_names text[] NOT NULL DEFAULT '{}',
 string_fields text[] NOT NULL DEFAULT '{}',
 numeric_formats jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(numeric_formats) = 'object'),
 ordinal bigint NOT NULL DEFAULT 0,
 extras jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(extras) = 'object')
);
CREATE INDEX monitoring_alert_rules_created_idx ON monitoring_alert_rules(created_at DESC);
CREATE INDEX monitoring_alert_rules_status_idx ON monitoring_alert_rules(status);

CREATE TABLE monitoring_alert_channels (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 created_at timestamptz DEFAULT now(),
 updated_at timestamptz DEFAULT now(),
 deleted_at timestamptz,
 name text,
 description text,
 status text,
 enabled boolean,
 type text,
 url_enc text,
 recipients_enc text,
 subject_enc text,
 body_template_enc text,
 last_tested_at timestamptz,
 field_names text[] NOT NULL DEFAULT '{}',
 string_fields text[] NOT NULL DEFAULT '{}',
 numeric_formats jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(numeric_formats) = 'object'),
 ordinal bigint NOT NULL DEFAULT 0,
 extras jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(extras) = 'object')
);
CREATE INDEX monitoring_alert_channels_created_idx ON monitoring_alert_channels(created_at DESC);
CREATE INDEX monitoring_alert_channels_status_idx ON monitoring_alert_channels(status);

CREATE TABLE monitoring_alert_deliveries (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 created_at timestamptz DEFAULT now(),
 updated_at timestamptz DEFAULT now(),
 deleted_at timestamptz,
 name text,
 description text,
 status text,
 rule_id uuid,
 channel_id uuid,
 error text,
 delivered_at timestamptz,
 field_names text[] NOT NULL DEFAULT '{}',
 string_fields text[] NOT NULL DEFAULT '{}',
 numeric_formats jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(numeric_formats) = 'object'),
 ordinal bigint NOT NULL DEFAULT 0,
 extras jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(extras) = 'object')
);
CREATE INDEX monitoring_alert_deliveries_created_idx ON monitoring_alert_deliveries(created_at DESC);
CREATE INDEX monitoring_alert_deliveries_status_idx ON monitoring_alert_deliveries(status);

CREATE TABLE monitoring_model_mappings (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 created_at timestamptz DEFAULT now(),
 updated_at timestamptz DEFAULT now(),
 deleted_at timestamptz,
 name text,
 description text,
 status text,
 source_model text,
 target_model text,
 enabled boolean,
 field_names text[] NOT NULL DEFAULT '{}',
 string_fields text[] NOT NULL DEFAULT '{}',
 numeric_formats jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(numeric_formats) = 'object'),
 ordinal bigint NOT NULL DEFAULT 0,
 extras jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(extras) = 'object')
);
CREATE INDEX monitoring_model_mappings_created_idx ON monitoring_model_mappings(created_at DESC);
CREATE INDEX monitoring_model_mappings_status_idx ON monitoring_model_mappings(status);

CREATE TABLE oauth_credentials (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 account_id uuid NOT NULL UNIQUE REFERENCES oauth_accounts(id) ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED,
 access_token_enc text,
 refresh_token_enc text,
 access_token_fingerprint text,
 refresh_token_fingerprint text,
 session_key_enc text,
 api_key_enc text,
 field_names text[] NOT NULL DEFAULT '{}',
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE oauth_account_groups (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 parent_id uuid NOT NULL REFERENCES oauth_accounts(id) ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED,
 group_id uuid NOT NULL,
 ordinal integer NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(parent_id, group_id)
);
CREATE INDEX oauth_account_groups_group_id_idx ON oauth_account_groups(group_id);

CREATE TABLE proxy_vendor_grants (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 parent_id uuid NOT NULL REFERENCES outbound_proxies(id) ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED,
 user_id uuid NOT NULL,
 ordinal integer NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(parent_id, user_id)
);
CREATE INDEX proxy_vendor_grants_user_id_idx ON proxy_vendor_grants(user_id);

CREATE TABLE policy_template_groups (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 parent_id uuid NOT NULL REFERENCES policy_templates(id) ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED,
 group_id uuid NOT NULL,
 ordinal integer NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(parent_id, group_id)
);
CREATE INDEX policy_template_groups_group_id_idx ON policy_template_groups(group_id);
-- Existing domain deletes deliberately retain historical/reference UUID values.
-- Do not add target-side RESTRICT/CASCADE/SET NULL foreign keys here: those
-- would change accepted deletes, erase references, or rewrite routing choices.
-- Relationship ownership is enforced above only for dependent credentials and
-- link rows whose parent itself is removed. Lookups still use these indexes.
CREATE INDEX users_parent_vendor_id_idx ON users(parent_vendor_id);
CREATE INDEX users_agent_id_idx ON users(agent_id);
CREATE INDEX api_keys_group_id_idx ON api_keys(group_id);
CREATE INDEX oauth_accounts_group_id_idx ON oauth_accounts(group_id);
CREATE INDEX oauth_accounts_outbound_proxy_id_idx ON oauth_accounts(outbound_proxy_id);
CREATE INDEX oauth_accounts_policy_template_id_idx ON oauth_accounts(policy_template_id);
CREATE INDEX oauth_accounts_cc_template_id_idx ON oauth_accounts(cc_template_id);
CREATE INDEX oauth_accounts_disguise_template_id_idx ON oauth_accounts(disguise_template_id);
CREATE INDEX oauth_accounts_tls_profile_id_idx ON oauth_accounts(tls_profile_id);
CREATE INDEX disguise_templates_tls_profile_id_idx ON disguise_templates(tls_profile_id);
CREATE INDEX subscriptions_plan_id_idx ON subscriptions(plan_id);
CREATE INDEX orders_plan_id_idx ON orders(plan_id);

CREATE UNIQUE INDEX users_username_unique ON users(lower(username)) WHERE username IS NOT NULL AND username <> '' AND deleted_at IS NULL;
CREATE UNIQUE INDEX users_email_unique ON users(lower(email)) WHERE email IS NOT NULL AND email <> '' AND deleted_at IS NULL;
CREATE UNIQUE INDEX vendors_username_unique ON vendors(lower(username)) WHERE username IS NOT NULL AND username <> '' AND deleted_at IS NULL;
CREATE UNIQUE INDEX vendors_email_unique ON vendors(lower(email)) WHERE email IS NOT NULL AND email <> '' AND deleted_at IS NULL;
ALTER TABLE settings ADD CONSTRAINT settings_key_unique UNIQUE(key);
CREATE UNIQUE INDEX sessions_token_unique ON sessions(token_hash) WHERE token_hash IS NOT NULL;
CREATE UNIQUE INDEX api_keys_token_unique ON api_keys(token_hash) WHERE token_hash IS NOT NULL;
CREATE UNIQUE INDEX oauth_states_state_unique ON oauth_states(state) WHERE state IS NOT NULL;
CREATE INDEX usage_user_time_idx ON usage_records(user_id, created_at DESC);
CREATE INDEX usage_account_time_idx ON usage_records(oauth_account_id, created_at DESC);
CREATE INDEX request_logs_trace_idx ON request_logs(trace_id);
CREATE INDEX pricing_model_effective_idx ON model_pricing(model_pattern,effective_from DESC);
CREATE INDEX oauth_states_expiration_idx ON oauth_states(expires_at) WHERE consumed_at IS NULL;
