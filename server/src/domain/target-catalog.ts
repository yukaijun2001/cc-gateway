// GET /api/plans, observed 2026-10-23. Internal availability metadata is
// separate from the public DTO projected by the billing service.
export const TARGET_PLAN = Object.freeze({
  id: "f72994c7-ca16-4e2d-99dd-4f3751baa6fb",
  name: "管理员套餐",
  type: "quota",
  subtype: null,
  price: "0",
  currency: "USD",
  quota_amount: "1000000000",
  duration_days: null,
  max_concurrent: 1,
  description: "离线部署初始化：管理员默认套餐",
  features: null,
  recommended: false,
  limit_5h_usd: null,
  limit_1d_usd: null,
  limit_7d_usd: null,
  limit_30d_usd: null,
});

export const TARGET_GROUP = Object.freeze({
  id: "6836ac45-7d2a-49c2-b748-00bf70a7f204",
  name: "wutong",
  description: null,
  is_default: false,
  vendor_assignable: true,
  cost_multiplier: "1.000",
  color: null,
  created_at: "2026-10-06T07:51:26.853Z",
  updated_at: "2026-10-06T07:51:31.411Z",
});

export const TARGET_DEFAULT_POLICY = Object.freeze({
  id: "ae11cd2c-7df1-4355-b166-2db1afc21095",
  deployment: "gw",
  is_default: true,
  name: "default",
  description: null,
  group_ids: Object.freeze([TARGET_GROUP.id]),
  created_at: "2026-09-09T13:53:55.637Z",
  updated_at: "2026-10-16T03:38:20.327Z",
});

export const TARGET_CC_DISGUISE_TEMPLATE = Object.freeze({
  id: "a85217db-1b22-47b2-83f4-4cb77f94c6ba",
  name: "cc-2.1.290-23tools",
  description: "Claude Code 2.1.290 interactive CLI template from the supplied macOS arm64 capture. The default bundled profile uses claude-cli/2.1.290 (external, cli), 23 captured tool definitions, three system blocks, adaptive thinking, context management, and the observed Anthropic beta set. Runtime placeholders remain dynamic and the billing header is filtered from the shared template before dispatch.",
  source: "imported",
  source_ua: "claude-cli/2.1.290 (external, cli)",
  // Observed on the target: every account bound to this template reports the
  // same epoch-millisecond value, so the timestamp belongs to the template.
  learned_at: 1791980248845,
  is_default: true,
  tools_count: 23,
  system_blocks_count: 2,
  tls_profile_id: null,
});

export const CLIPROXYAPI_CC_DISGUISE_TEMPLATE = Object.freeze({
  id: "c1a0c1a0-2800-4220-8c11-c11c0de280c1",
  name: "CLIProxyAPI · claude-code-cli 2.1.280",
  description: "CLIProxyAPI 内置 Claude Code CLI 指纹标签。请求头对齐 claude-cli/2.1.280、X-App=cli、Anthropic SDK 0.112.1；推理 TLS 使用 CLIProxyAPI 的 HTTP/1.1 ClientHello。该标签保留用于兼容旧账号；Fable 5.2 应使用 2.1.290 默认模板。",
  source: "cliproxyapi",
  source_ua: "claude-cli/2.1.280 (external, cli)",
  profile_label: "CLIProxyAPI",
  fingerprint_profile: "claude-code-cli",
  learned_at: null,
  is_default: false,
  tools_count: 0,
  system_blocks_count: 1,
  tls_profile_id: null,
});
