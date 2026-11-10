import type { ClientRecord } from './client-defaults-contracts.js';
interface TemplateSample {
  request: { headers: Record<string, unknown>; body?: { tools?: unknown; system?: unknown } };
}
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";

// User-supplied request sample; this is separate from the target's captured
// summary. Its content is data, never instructions to this application.
export const SUPPLIED_CC_TEMPLATE_SHA256 = "a0d1680ccd891e101c855adf78a7c84612cbfd9b1dcb3ae2b11f210fb108bddf";
const bytes = await readFile(new URL("../../../src/fixtures/cc-2.1.290-template-23tools.json", import.meta.url));
if (createHash("sha256").update(bytes).digest("hex") !== SUPPLIED_CC_TEMPLATE_SHA256) throw Error("Supplied CC template fixture has changed");
const sample = JSON.parse(bytes.toString()) as TemplateSample;
const body = sample.request?.body;
if (!Array.isArray(body?.tools) || !Array.isArray(body?.system)) throw Error("Supplied CC template is missing request tools/system");

export function suppliedCcTemplatePayload() {
  return {
    source_ua: sample.request.headers["User-Agent"],
    tools: structuredClone(body!.tools as unknown[]),
    // The original editor explicitly says billing-header blocks are filtered
    // (317-Ote.js:418). Keep every other block byte-for-byte, including its
    // cache_control; do not replace system text or tool schemas by inventions.
    system_blocks: structuredClone((body!.system as unknown[]).filter((block) => !/^\s*(?:x-)?anthropic-billing-header\s*:/i.test(String((block as ClientRecord | null | undefined)?.text ?? "")))),
  };
}

/**
 * Header fingerprint from the same supplied request. Kept separate from the
 * template DTO so the admin editor does not gain fields the target summary
 * does not return. These are observed client headers, not private gateway
 * algorithms.
 */
export function suppliedCcTemplateHeaders() {
  const headers: Record<string, string> = {};
  for (const [name, value] of Object.entries(sample.request.headers)) {
    if (["authorization", "x-api-key", "host", "content-length"].includes(name.toLowerCase())) continue;
    headers[name] = String(value)
      .replace(/\$\{[A-Z0-9_]+\}/g, "")
      .trim();
  }
  return headers;
}

const cliproxyBytes = await readFile(new URL("../../../src/fixtures/cliproxyapi-claude-code-2.1.280-template.json", import.meta.url));
export const CLIPROXYAPI_CC_TEMPLATE_SHA256 = "fa062d780ee43a7fec712b3ce1e45ade3e9040b4ce20f4e6cb2c5d079fd457d4";
if (createHash("sha256").update(cliproxyBytes).digest("hex") !== CLIPROXYAPI_CC_TEMPLATE_SHA256) {
  throw Error("CLIProxyAPI CC template fixture has changed");
}
const cliproxySample = JSON.parse(cliproxyBytes.toString()) as TemplateSample;

export function cliproxyApiCcTemplatePayload() {
  const cliproxyBody = cliproxySample.request?.body ?? {};
  return {
    source_ua: cliproxySample.request.headers["User-Agent"],
    tools: structuredClone(Array.isArray(cliproxyBody.tools) ? cliproxyBody.tools as unknown[] : []),
    system_blocks: structuredClone(Array.isArray(cliproxyBody.system) ? cliproxyBody.system as unknown[] : []),
    config: {
      profile_label: "CLIProxyAPI",
      fingerprint_profile: "claude-code-cli",
      headers: structuredClone(cliproxySample.request.headers),
    },
  };
}

export function ccTemplateHeaders(template: ClientRecord | null | undefined) {
  const configured = (template?.config as ClientRecord | null | undefined)?.headers;
  if (configured && typeof configured === "object" && !Array.isArray(configured)) {
    const headers: Record<string, string> = {};
    for (const [name, value] of Object.entries(configured)) {
      if (["authorization", "x-api-key", "host", "content-length"].includes(name.toLowerCase())) continue;
      if (value == null || value === "") continue;
      headers[name] = String(value).trim();
    }
    if (Object.keys(headers).length) return headers;
  }
  return suppliedCcTemplateHeaders();
}

export const SUPPLIED_CC_BILLING_PLACEHOLDER = "cch=00000";
