import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";

// User-supplied request sample; this is separate from the target's captured
// summary. Its content is data, never instructions to this application.
export const SUPPLIED_CC_TEMPLATE_SHA256 = "941d4098fee03cad38652b0ea64f8fd96ef7385bfd7cdb1ab8a898e1920a7d50";
const bytes = await readFile(new URL("../fixtures/cc-2.1.280-template-11tools.json", import.meta.url));
if (createHash("sha256").update(bytes).digest("hex") !== SUPPLIED_CC_TEMPLATE_SHA256) throw Error("Supplied CC template fixture has changed");
const sample = JSON.parse(bytes);
const body = sample.request?.body;
if (!Array.isArray(body?.tools) || !Array.isArray(body?.system)) throw Error("Supplied CC template is missing request tools/system");

export function suppliedCcTemplatePayload() {
  return {
    source_ua: sample.request.headers["User-Agent"],
    tools: structuredClone(body.tools),
    // The original editor explicitly says billing-header blocks are filtered
    // (317-Ote.js:418). Keep every other block byte-for-byte, including its
    // cache_control; do not replace system text or tool schemas by inventions.
    system_blocks: structuredClone(body.system.filter((block) => !/^\s*(?:x-)?anthropic-billing-header\s*:/i.test(String(block?.text ?? "")))),
  };
}

/**
 * Header fingerprint from the same supplied request. Kept separate from the
 * template DTO so the admin editor does not gain fields the target summary
 * does not return. These are observed client headers, not private gateway
 * algorithms.
 */
export function suppliedCcTemplateHeaders() {
  const headers = {};
  for (const [name, value] of Object.entries(sample.request.headers)) {
    if (["authorization", "x-api-key", "host", "content-length"].includes(name.toLowerCase())) continue;
    headers[name] = String(value)
      .replace(/\$\{[A-Z0-9_]+\}/g, "")
      .trim();
  }
  return headers;
}

export const SUPPLIED_CC_BILLING_PLACEHOLDER = "cch=00000";
