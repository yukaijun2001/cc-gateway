import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";

const root = new URL("./browser/", import.meta.url);
async function summarize(file) {
  const raw = JSON.parse(await readFile(new URL(file, root), "utf8"));
  assert.equal(raw.ok, true, `${file}: REA did not return successful evidence`);
  const result = raw.data.normalized_result;
  assert.ok(Array.isArray(result.steps) && Array.isArray(result.events.items));
  const failures = result.events.items.filter((event) => event.kind === "request-failed");
  const pages = result.steps.filter((step) => step.step_id.startsWith("settle--")).map((step) => ({
    step: step.step_id,
    url: step.after_url.url,
    heading: step.artifacts.accessibility?.value?.text?.match(/heading "([^\n]+)" \[level=1\]/)?.[1] ?? null,
    status: step.status,
  }));
  return {
    file,
    evidence: raw.data.evidence_id,
    scope: "Controlled local browser replay; this does not prove matching target server behavior or pixel equivalence.",
    actionCount: result.scenario.action_count,
    completedSteps: result.steps.filter((step) => step.status === "completed").length,
    totalSteps: result.steps.length,
    failedSteps: result.steps.filter((step) => step.status !== "completed").map((step) => ({ step: step.step_id, status: step.status, error: step.error })),
    pages,
    pageErrors: result.events.items.filter((event) => event.kind === "page-error").map((event) => ({ step: event.step_index, message: event.message })),
    navigationAborts: failures.filter((event) => event.failure === "net::ERR_ABORTED").map((event) => ({ url: event.url.url, step: event.step_index })),
    requestFailures: failures.filter((event) => event.failure !== "net::ERR_ABORTED").map((event) => ({ url: event.url.url, error: event.failure, step: event.step_index })),
    httpErrors: result.events.items.filter((event) => event.kind === "response" && event.status >= 400).map((event) => ({ url: event.url.url, status: event.status, step: event.step_index })),
    completeness: result.completeness,
    eventOmissions: result.events.omissions,
  };
}

const roleFiles = {
  admin: "admin-policy-fixed-evidence.json",
  vendor_admin: "vendor_admin-evidence.json",
  vendor_standard: "vendor_standard-evidence.json",
  account_viewer: "account_viewer-evidence.json",
  user: "user-evidence.json",
};
const roles = Object.fromEntries(await Promise.all(Object.entries(roleFiles).map(async ([role, file]) => [role, await summarize(file)])));
const beforePolicyFix = await summarize("admin-pre-policy-fix-evidence.json");
const editors = await summarize("template-editors-evidence.json");
const editorLocatorFailure = await summarize("template-editors-locator-failure-evidence.json");
const output = {
  schema: "local-console-browser-sweep/v1",
  scope: "Five local role fixtures using the unchanged original target frontend. Only vendor/admin has separate authenticated real-target evidence.",
  totalMenuPageVisits: Object.values(roles).reduce((sum, result) => sum + result.pages.length, 0),
  totalPageErrors: Object.values(roles).reduce((sum, result) => sum + result.pageErrors.length, 0),
  knownDependencyFailure: "Admin Kibana iframe is unconfigured and blocked by the local framing policy; retained as a failing external integration, not suppressed.",
  roles,
  beforePolicyFix,
  editors,
  editorLocatorFailure,
};
await writeFile(new URL("./browser/summary.json", import.meta.url), JSON.stringify(output, null, 2) + "\n");
console.log(JSON.stringify({ menuPageVisits: output.totalMenuPageVisits, pageErrors: output.totalPageErrors, roleFailures: Object.fromEntries(Object.entries(roles).map(([key, value]) => [key, { steps: value.failedSteps.length, requests: value.requestFailures.length }])), editorFailures: editors.failedSteps, editorErrors: editors.pageErrors }, null, 2));
