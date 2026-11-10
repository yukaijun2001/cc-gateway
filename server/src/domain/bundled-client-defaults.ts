import type { ClientDefaultsState, InstallClientDefaultsOptions } from './client-defaults-contracts.js';
import { suppliedCcTemplateHeaders, suppliedCcTemplatePayload } from "./cc-template-payload.js";
import { cliproxyApiCcTemplatePayload } from "./cc-template-payload.js";
import { CLIPROXYAPI_CC_DISGUISE_TEMPLATE, TARGET_CC_DISGUISE_TEMPLATE } from "./target-catalog.js";
import { installCliproxyApiTlsProfiles, installSuppliedClaudeCodeTlsProfile } from "./tls-profiles.js";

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

  let cliproxy = state.disguiseTemplates.find((row) => row.id === CLIPROXYAPI_CC_DISGUISE_TEMPLATE.id);
  const cliproxyInserted = !cliproxy;
  if (cliproxyInserted) {
    cliproxy = {
      ...structuredClone(CLIPROXYAPI_CC_DISGUISE_TEMPLATE),
      ...cliproxyApiCcTemplatePayload(),
      is_default: false,
      created_at: timestamp,
      updated_at: timestamp,
    };
    state.disguiseTemplates.push(cliproxy);
  } else if (!cliproxy!.config?.headers) {
    Object.assign(cliproxy!, cliproxyApiCcTemplatePayload(), { is_default: false });
  }
  const cliproxyTls = installCliproxyApiTlsProfiles(state, { templateId: cliproxy!.id, timestamp });

  return {
    template,
    tlsProfile: tls.profile,
    templateInserted: inserted,
    tlsProfileInserted: tls.installed,
    cliproxyTemplate: cliproxy,
    cliproxyTemplateInserted: cliproxyInserted,
    cliproxyTlsProfile: cliproxyTls.inference,
    cliproxyOauthTlsProfile: cliproxyTls.oauth,
  };
}
