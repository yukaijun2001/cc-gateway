import test from "node:test";
import assert from "node:assert/strict";
import { installBundledClientDefaults } from "../../server/compat/backend/bundled-client-defaults.mjs";
import { oauthFingerprintForTemplate, oauthRequestOptions } from "../../server/compat/backend/integrations.mjs";
import { CLIPROXYAPI_CC_DISGUISE_TEMPLATE, TARGET_CC_DISGUISE_TEMPLATE } from "../../server/compat/backend/target-catalog.mjs";
import { CLIPROXYAPI_OAUTH_TLS_PROFILE_ID, SUPPLIED_CLAUDE_CODE_TLS_PROFILE_ID } from "../../server/compat/backend/tls-profiles.mjs";

test("bundled defaults keep the project template and add a labeled CLIProxyAPI template", () => {
  const state = { disguiseTemplates: [], tlsProfiles: [] };
  const installed = installBundledClientDefaults(state);
  const project = state.disguiseTemplates.find((row) => row.id === TARGET_CC_DISGUISE_TEMPLATE.id);
  const cliproxy = state.disguiseTemplates.find((row) => row.id === CLIPROXYAPI_CC_DISGUISE_TEMPLATE.id);

  assert.equal(project.is_default, true);
  assert.equal(project.tls_profile_id, SUPPLIED_CLAUDE_CODE_TLS_PROFILE_ID);
  assert.equal(cliproxy.is_default, false);
  assert.equal(cliproxy.profile_label, "CLIProxyAPI");
  assert.equal(cliproxy.tls_profile_id, installed.cliproxyTlsProfile.id);
  assert.equal(oauthFingerprintForTemplate(project), "project");
  assert.equal(oauthFingerprintForTemplate(cliproxy), "cliproxyapi");
});

test("OAuth onboarding selects the TLS profile that matches the chosen template label", () => {
  const state = { disguiseTemplates: [], tlsProfiles: [] };
  installBundledClientDefaults(state);
  const profiles = Object.fromEntries(state.tlsProfiles.map((row) => [row.id, row]));
  const project = oauthRequestOptions("https://platform.claude.com/v1/oauth/token", {
    env: { OAUTH_HTTP_TRANSPORT: "utls" },
    oauthFingerprint: "project",
    fetchImpl: () => {},
  });
  const cliproxy = oauthRequestOptions("https://platform.claude.com/v1/oauth/token", {
    env: { OAUTH_HTTP_TRANSPORT: "utls" },
    oauthFingerprint: "cliproxyapi",
    fetchImpl: () => {},
  });

  assert.equal(project.fetchOptions.tlsProfile.id, SUPPLIED_CLAUDE_CODE_TLS_PROFILE_ID);
  assert.deepEqual(project.fetchOptions.tlsProfile.extensions, profiles[SUPPLIED_CLAUDE_CODE_TLS_PROFILE_ID].extensions);
  assert.equal(cliproxy.fetchOptions.tlsProfile.id, CLIPROXYAPI_OAUTH_TLS_PROFILE_ID);
  assert.equal(cliproxy.fetchOptions.tlsProfile.alpn_protocols.length, 0);
  assert.ok(cliproxy.fetchOptions.tlsProfile.extensions.includes(21) === false);
});
