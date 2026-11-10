import type { ClientRecord, ClientDefaultsState, InstallClientDefaultsOptions } from './client-defaults-contracts.js';
import { suppliedCcTemplateHeaders, suppliedCcTemplatePayload } from "./cc-template-payload.js";
import { TARGET_CC_DISGUISE_TEMPLATE } from "./target-catalog.js";
import { installCliproxyApiTlsProfiles, installSuppliedClaudeCodeTlsProfile } from "./tls-profiles.js";

const RETIRED_CC_TEMPLATE_ID = "c1a0c1a0-2800-4220-8c11-c11c0de280c1";

function migrateRetiredTemplateBindings(state: ClientDefaultsState, timestamp: string) {
  for (const collection of ["oauthAccounts", "onboardingTasks", "onboardingQueue", "users", "vendors"]) {
    const rows = state[collection];
    if (!Array.isArray(rows)) continue;
    for (const entry of rows) {
      if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue;
      const row = entry as ClientRecord;
      let changed = false;
      for (const field of ["cc_template_id", "disguise_template_id"]) {
        if (row[field] !== RETIRED_CC_TEMPLATE_ID) continue;
        row[field] = TARGET_CC_DISGUISE_TEMPLATE.id;
        changed = true;
      }
      if (Array.isArray(row.cc_template_ids) && row.cc_template_ids.includes(RETIRED_CC_TEMPLATE_ID)) {
        row.cc_template_ids = [...new Set(row.cc_template_ids.map(id => id === RETIRED_CC_TEMPLATE_ID ? TARGET_CC_DISGUISE_TEMPLATE.id : id))];
        changed = true;
      }
      if (["onboardingTasks", "onboardingQueue"].includes(collection) && row.config && typeof row.config === "object" && !Array.isArray(row.config)) {
        const config = row.config as ClientRecord;
        for (const field of ["cc_template_id", "disguise_template_id"]) {
          if (config[field] !== RETIRED_CC_TEMPLATE_ID) continue;
          config[field] = TARGET_CC_DISGUISE_TEMPLATE.id;
          changed = true;
        }
      }
      if (changed) row.updated_at = timestamp;
    }
  }
}

/**
 * Install the project-shipped Claude Code 2.1.290 CC template and TLS profile.
 * This runs after either an empty-state startup or replica snapshot loading.
 * Existing template/profile content and an explicitly selected alternative
 * default remain untouched.
 */
export function installBundledClientDefaults(input: unknown, { timestamp = new Date().toISOString() }: InstallClientDefaultsOptions = {}) {
  if (!input || typeof input !== "object") throw new TypeError("state is required");
  const state = input as ClientDefaultsState;
  if (!Array.isArray(state.disguiseTemplates)) state.disguiseTemplates = [];
  if (!Array.isArray(state.tlsProfiles)) state.tlsProfiles = [];
  state.disguiseTemplates = state.disguiseTemplates.filter(row => row.id !== RETIRED_CC_TEMPLATE_ID);

  let template = state.disguiseTemplates.find((row) => row.id === TARGET_CC_DISGUISE_TEMPLATE.id);
  const inserted = !template;
  if (inserted) {
    const hasExistingDefault = state.disguiseTemplates.some((row) => row.is_default === true);
    template = {
      ...structuredClone(TARGET_CC_DISGUISE_TEMPLATE),
      ...suppliedCcTemplatePayload(),
      is_default: !hasExistingDefault,
      created_at: timestamp,
      updated_at: timestamp,
    };
    state.disguiseTemplates.push(template);
  } else {
    const currentVersion = String(template!.source_ua || "");
    const legacy = /claude-cli\/2\.1\.280\b/.test(currentVersion)
      || String(template!.name || "").includes("2.1.280")
      || Number(template!.tools_count || 0) === 11;
    // Older snapshots kept only the summary DTO. Enrich those rows once. A
    // bundled 2.1.280 row is upgraded in place so existing account bindings
    // immediately use the new client version and tool set after restart.
    if (legacy || (!Object.hasOwn(template!, "tools") && !Object.hasOwn(template!, "system_blocks") && !Object.hasOwn(template!, "config"))) {
      Object.assign(template!, suppliedCcTemplatePayload());
      template!.config = { ...(template!.config && typeof template!.config === "object" && !Array.isArray(template!.config) ? template!.config : {}), headers: suppliedCcTemplateHeaders() };
      Object.assign(template!, {
        name: TARGET_CC_DISGUISE_TEMPLATE.name,
        description: TARGET_CC_DISGUISE_TEMPLATE.description,
        source: TARGET_CC_DISGUISE_TEMPLATE.source,
        tools_count: TARGET_CC_DISGUISE_TEMPLATE.tools_count,
        system_blocks_count: TARGET_CC_DISGUISE_TEMPLATE.system_blocks_count,
        updated_at: timestamp,
      });
    }
    if (template!.learned_at === undefined || template!.learned_at === null) {
      template!.learned_at = TARGET_CC_DISGUISE_TEMPLATE.learned_at;
    }
  }

  if (!state.disguiseTemplates.some((row) => row.is_default)) {
    template!.is_default = true;
  }

  const tls = installSuppliedClaudeCodeTlsProfile(state, {
    templateId: TARGET_CC_DISGUISE_TEMPLATE.id,
    timestamp,
    preserveExistingDefault: true,
  });
  if (!template!.tls_profile_id && tls.profile) {
    template!.tls_profile_id = tls.profile.id;
    template!.updated_at = timestamp;
  }

  migrateRetiredTemplateBindings(state, timestamp);
  const cliproxyTls = installCliproxyApiTlsProfiles(state, { timestamp });

  return {
    template,
    tlsProfile: tls.profile,
    templateInserted: inserted,
    tlsProfileInserted: tls.installed,
    cliproxyTlsProfile: cliproxyTls.inference,
    cliproxyOauthTlsProfile: cliproxyTls.oauth,
  };
}
