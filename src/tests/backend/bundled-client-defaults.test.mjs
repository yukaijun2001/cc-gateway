import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { emptyState } from "../../backend/schema.mjs";
import { suppliedCcTemplatePayload } from "../../backend/cc-template-payload.mjs";
import {
  installBundledClientDefaults,
} from "../../backend/bundled-client-defaults.mjs";
import {
  SUPPLIED_CLAUDE_CODE_TLS_PROFILE,
  SUPPLIED_CLAUDE_CODE_TLS_PROFILE_ID,
} from "../../backend/tls-profiles.mjs";
import { TARGET_CC_DISGUISE_TEMPLATE } from "../../backend/target-catalog.mjs";

const timestamp = "2026-10-25T00:00:00.000Z";
const expectedPayload = suppliedCcTemplatePayload();

// Fresh server installs both bundled records and binds the exact supplied
// Claude Code 2.1.280 template to its matching TLS profile.
const fresh = emptyState();
const first = installBundledClientDefaults(fresh, { timestamp });
assert.equal(first.templateInserted, true);
assert.equal(first.tlsProfileInserted, true);
assert.equal(first.template.id, TARGET_CC_DISGUISE_TEMPLATE.id);
assert.equal(first.template.name, "cc-2.1.280-405");
assert.equal(first.template.is_default, true);
assert.deepEqual(first.template.tools, expectedPayload.tools);
assert.deepEqual(first.template.system_blocks, expectedPayload.system_blocks);
assert.equal(first.template.tls_profile_id, SUPPLIED_CLAUDE_CODE_TLS_PROFILE_ID);
assert.equal(first.tlsProfile.id, SUPPLIED_CLAUDE_CODE_TLS_PROFILE_ID);
assert.equal(first.tlsProfile.is_default, true);
assert.equal(first.tlsProfile.is_builtin, false, "bundled seed keeps the observed console deletion behavior");
assert.equal(first.tlsProfile.ja3, "1523504b38f0fae0d881d4b6554aac1b");
assert.equal(first.tlsProfile.config_yaml, SUPPLIED_CLAUDE_CODE_TLS_PROFILE.config_yaml);

// Restart is idempotent and leaves administrator edits/default choices alone.
first.template.description = "administrator edit";
first.tlsProfile.name = "administrator TLS label";
const repeated = installBundledClientDefaults(fresh, { timestamp: "2026-10-26T00:00:00.000Z" });
assert.equal(repeated.templateInserted, false);
assert.equal(repeated.tlsProfileInserted, false);
assert.equal(repeated.template.description, "administrator edit");
assert.equal(repeated.tlsProfile.name, "administrator TLS label");
assert.equal(fresh.disguiseTemplates.length, 1);
assert.equal(fresh.tlsProfiles.length, 1);

// Replica/snapshot state can contain other defaults but not the bundled pair.
// Add the pair without displacing those explicit choices.
const snapshot = emptyState();
snapshot.disguiseTemplates.push({ id: "snapshot-cc", name: "snapshot default", is_default: true });
snapshot.tlsProfiles.push({ id: "snapshot-tls", name: "snapshot TLS", is_default: true });
const snapshotInstall = installBundledClientDefaults(snapshot, { timestamp });
assert.equal(snapshotInstall.template.is_default, false);
assert.equal(snapshotInstall.tlsProfile.is_default, false);
assert.equal(snapshotInstall.template.tls_profile_id, SUPPLIED_CLAUDE_CODE_TLS_PROFILE_ID);
assert.equal(snapshot.disguiseTemplates.find((item) => item.id === "snapshot-cc").is_default, true);
assert.equal(snapshot.tlsProfiles.find((item) => item.id === "snapshot-tls").is_default, true);

// A snapshot without any prior default gets the exact bundled pair as defaults.
const noDefaultSnapshot = emptyState();
noDefaultSnapshot.disguiseTemplates.push({ id: "snapshot-cc", name: "non-default", is_default: false });
noDefaultSnapshot.tlsProfiles.push({ id: "snapshot-tls", name: "non-default TLS", is_default: false });
const noDefaultInstall = installBundledClientDefaults(noDefaultSnapshot, { timestamp });
assert.equal(noDefaultInstall.template.is_default, true);
assert.equal(noDefaultInstall.tlsProfile.is_default, true);

// Existing row from the earlier build gets the missing reference but keeps
// its content and selected default.
const oldBuild = emptyState();
oldBuild.disguiseTemplates.push({
  ...structuredClone(TARGET_CC_DISGUISE_TEMPLATE),
  ...expectedPayload,
  tls_profile_id: null,
  is_default: true,
  description: "customized CC content",
});
oldBuild.tlsProfiles.push({ ...structuredClone(SUPPLIED_CLAUDE_CODE_TLS_PROFILE), is_default: false, is_builtin: false, name: "customized TLS name" });
const upgraded = installBundledClientDefaults(oldBuild, { timestamp });
assert.equal(upgraded.template.description, "customized CC content");
assert.equal(upgraded.template.tls_profile_id, SUPPLIED_CLAUDE_CODE_TLS_PROFILE_ID);
assert.equal(upgraded.tlsProfile.name, "customized TLS name");
assert.equal(upgraded.tlsProfile.is_default, false);

const fixture = await readFile(new URL("../../fixtures/cc-2.1.280-template-11tools.json", import.meta.url));
assert.ok(fixture.length > 0);
console.log("bundled client defaults: PASS (Claude Code 2.1.280 CC + TLS, fresh/snapshot/restart)");
