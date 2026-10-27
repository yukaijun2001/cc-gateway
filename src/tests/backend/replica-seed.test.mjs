import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { loadReplicaSeed } from "../../backend/replica-seed.mjs";

const root = await mkdtemp(path.join(tmpdir(), "replica-seed-"));
try {
  await writeFile(path.join(root, "me.json"), JSON.stringify({ id: "supplier-admin", username: "wutong_admin" }));
  await writeFile(path.join(root, "groups.json"), JSON.stringify({ items: [{ id: "group-wutong", name: "wutong", is_default: false, vendor_assignable: true }] }));
  await writeFile(path.join(root, "policies.json"), JSON.stringify({ items: [{ id: "policy-default", name: "default", is_default: true, group_ids: ["group-wutong"] }], account_policy_visible: false }));
  await writeFile(path.join(root, "disguise.json"), JSON.stringify({ items: [{ id: "cc-imported", name: "cc-2.1.280-405", is_default: true, tools_count: 11, system_blocks_count: 2 }] }));

  const state = await loadReplicaSeed(root);
  assert.equal(state.groups[0].id, "group-wutong");
  assert.equal(state.policyTemplates[0].rules, undefined);
  assert.equal(state.policyTemplates[0].policy, undefined);
  assert.equal(state.policyTemplates[0].account_options, undefined);
  assert.equal(state.disguiseTemplates[0].config, undefined);
  assert.equal(state.disguiseTemplates[0].tools, undefined);
  assert.equal(state.disguiseTemplates[0].tools_count, 11);
  assert.equal(state.disguiseTemplates[0].system_blocks_count, 2);
} finally {
  await rm(root, { recursive: true, force: true });
}

console.log("replica seed: PASS (captured summaries remain summaries)");
