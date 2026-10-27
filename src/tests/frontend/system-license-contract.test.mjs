import assert from "node:assert/strict";
import test from "node:test";
import { createBundle } from "../support/bundle.mjs";
import { createHooks, reactModule } from "../support/react.mjs";
import { elements } from "../support/console-form.mjs";

const text = (node) => node == null ? "" : Array.isArray(node) ? node.map(text).join("") : typeof node === "object" ? text(node.props?.children) : String(node);
const unconfigured = { ok: false, status: "not_configured", mode: "offline", licenseType: null, lease: null, signature: null, limits: { users: null, accounts: null }, counts: { users: 5, accounts: 2 }, error: null, gatewayReload: { required: false } };
// These are UI fixtures only; no keys, signature generation or verifier changes.
const configDefaults = { public_key: "", issuer: "", audience: "", server_url: "", timeout_ms: 8000, clock_skew_sec: 60, api_key: "", api_key_configured: false, credentials_readable: true, verifier_configured: false, source: "environment", warnings: [], enforcement: "status_only" };
const active = { ...unconfigured, ok: true, status: "active", licenseType: "offline", signature: null, signature_present: true, capabilities: { can_refresh: true }, lease: { issued_at: "2026-10-26T00:00:00Z", expires_at: "2026-10-27T00:00:00Z" } };

async function page(t, initial = unconfigured, responses = {}) {
  const hooks = createHooks();
  const jsx = (type, props) => ({ type, props });
  const requests = [];
  let status = structuredClone(initial);
  const runtime = { deployment: "docker", version: "test-version", commit: null, deployedAt: null, nodeVersion: "v22-test", uptimeSec: 65, startedAt: "2026-10-26T00:00:00Z", builtAt: "2026-10-25T09:00:00Z" };
  const api = async (route, options = {}) => {
      const body = options.body ? JSON.parse(options.body) : null;
      requests.push({ route, method: options.method || "GET", body });
      if (route in responses) {
        const result = typeof responses[route] === "function" ? await responses[route](body, options) : structuredClone(responses[route]);
        if (route !== "/admin/license/config" && route.startsWith("/admin/license/") && (result?.ok === true || route.endsWith("/refresh") && !result?.currentStatus)) status = structuredClone(result);
        if (result?.currentStatus) status = { ...status, lastRefreshError: result.lastRefreshError };
        return result;
      }
      if (route === "/admin/license/config") return structuredClone(configDefaults);
      if (route === "/admin/settings") return [];
      if (route === "/admin/system/info") return structuredClone(runtime);
      if (route === "/admin/system/components") return { components: [], generated_at: "2026-10-26T00:00:00Z" };
      if (route === "/admin/system/gateway") return { status: "ok", clients: [], detail: "test runtime" };
      if (route === "/admin/system/gateway/workers") return { workers: 1, configuredWorkers: 1, role: "primary", workerIndex: 0 };
      if (route === "/admin/license/status") return structuredClone(status);
      throw Error(`Unexpected request: ${route}`);
    };
  const bundle = await createBundle({ local: true, globals: { URL }, overrides: {
    p: reactModule(hooks.hooks), n: { jsx, jsxs: jsx, Fragment: "Fragment" }, Q: api,
    l9: () => api("/admin/license/status"),
    o9: () => api("/admin/license/refresh", { method: "POST" }),
    c9: (body) => api("/admin/license/offline", { method: "POST", body: JSON.stringify(body) }),
    u9: (body) => api("/admin/license/online", { method: "POST", body: JSON.stringify(body) }),
    d9: () => api("/admin/system/gateway/workers"),
  } });
  const render = () => hooks.render(bundle.resolve("Kne"), { maxPasses: 40 });
  const settle = async () => { for (let i = 0; i < 6; i++) { await new Promise((resolve) => setImmediate(resolve)); render(); } return render(); };
  const fill = (label, value) => {
    const element = elements(render()).find((node) => node.props?.["aria-label"] === label);
    assert.ok(element, `Field missing: ${label}`);
    element.props.onChange({ target: { value, checked: value } });
    render();
  };
  const click = async (label) => {
    const button = elements(render()).find((node) => typeof node.props?.onClick === "function" && text(node) === label);
    assert.ok(button, `Button missing: ${label}`);
    assert.notEqual(button.props.disabled, true);
    await button.props.onClick();
    return settle();
  };
  const toast = () => elements(render()).find((node) => node.props?.toast)?.props.toast;
  t.after(() => hooks.unmount());
  await settle();
  return { requests, render, settle, fill, click, toast, bundle, runtime };
}

test("unconfigured license shows real counts, empty claims, actual runtime timestamps and supported formats", async (t) => {
  const f = await page(t);
  const rendered = text(f.render());
  assert.match(rendered, /未配置/);
  assert.match(rendered, /限制状态待确认/);
  assert.match(rendered, /平台管理员可在本页配置授权/);
  assert.doesNotMatch(rendered, /服务将无法正常使用|2CGLIC1|2CGONLINE1/);
  const licenseCards = elements(f.render()).filter((node) => node.props?.label);
  assert.equal(text(licenseCards.find((node) => node.props.label === "Users").props.value), "5 / —");
  assert.equal(text(licenseCards.find((node) => node.props.label === "Accounts").props.value), "2 / —");
  assert.equal(text(licenseCards.find((node) => node.props.label === "Expires").props.value), "—");
  const runtime = elements(f.render()).find((node) => node.props?.items?.some((item) => item.label === "Version"));
  assert.equal(text(runtime.props.items.find((item) => item.label === "Version").value), "test-version");
  assert.equal(runtime.props.items.find((item) => item.label === "Started").value, f.bundle.resolve("fs")(f.runtime.startedAt));
  assert.equal(runtime.props.items.find((item) => item.label === "Built").value, f.bundle.resolve("fs")(f.runtime.builtAt));
  assert.ok(elements(f.render()).some((node) => node.props?.["aria-label"] === "授权服务 URL"));
});

test("enforcement status is rendered from the authoritative server DTO and admin recovery remains visible", async (t) => {
  const entitled = await page(t, {
    ...active,
    enforcement: "enforced",
    access: { allowed: true, blocked: false, reason: "active" },
  });
  assert.match(text(entitled.render()), /授权有效（授权控制已启用）/);
  assert.match(text(entitled.render()), /服务端正在按此授权及其额度限制业务访问/);
  assert.ok(elements(entitled.render()).some(node => node.props?.["aria-label"] === "可信公钥 PEM"), "configuration form remains available with an active license");

  const blocked = await page(t, {
    ...unconfigured,
    enforcement: "enforced",
    access: { allowed: false, blocked: true, reason: "license_required" },
  });
  assert.match(text(blocked.render()), /服务已受限/);
  assert.match(text(blocked.render()), /受保护的业务请求已被服务端限制/);
  assert.ok(elements(blocked.render()).some(node => node.props?.["aria-label"] === "可信公钥 PEM"), "platform admin can recover licensing while business access is blocked");
  assert.ok(elements(blocked.render()).some(node => node.props?.["aria-label"] === "离线签名授权"));
});

test("offline form unwraps a string JSON signed_license and consumes the flat success DTO", async (t) => {
  const f = await page(t, unconfigured, { "/admin/license/offline": active });
  f.fill("离线签名授权", JSON.stringify({ signed_license: " header.payload.signature " }));
  await f.click("更新离线授权");
  const request = f.requests.find((row) => row.route === "/admin/license/offline");
  assert.deepEqual(request.body, { signed_license: "header.payload.signature" });
  assert.equal(f.toast().tone, "ok");
  assert.doesNotMatch(f.toast().message, /重载/);
  assert.match(text(f.render()), /有效/);
  assert.equal(elements(f.render()).find((node) => node.props?.["aria-label"] === "离线签名授权").props.value, "");
});

test("offline form rejects wrapper formats and object signed_license without sending", async (t) => {
  const f = await page(t);
  for (const input of ["unsupported-wrapper", '{"signed_license":{"claims":{}}}', "{bad-json}"]) {
    f.fill("离线签名授权", input);
    await f.click("更新离线授权");
    assert.equal(f.toast().tone, "err");
  }
  assert.equal(f.requests.some((row) => row.route === "/admin/license/offline"), false);
});

test("HTTP success with ok=false retains the input and surfaces normalized error, never success", async (t) => {
  const f = await page(t, unconfigured, { "/admin/license/offline": { ok: false, status: "invalid", error: { message: "签名验证失败" }, gatewayReload: { ok: false } } });
  f.fill("离线签名授权", "header.payload.signature");
  await f.click("更新离线授权");
  assert.equal(f.toast().tone, "err");
  assert.equal(f.toast().message, "签名验证失败");
  assert.equal(elements(f.render()).find((node) => node.props?.["aria-label"] === "离线签名授权").props.value, "header.payload.signature");
  assert.match(text(f.render()), /未配置/);
  assert.doesNotMatch(text(f.render()), /\[object Object\]/);
});

test("online form prefills backend endpoint and sends URL plus authorization_code", async (t) => {
  const endpoint = "https://license.example.test/activate";
  const f = await page(t, { ...unconfigured, licenseServerUrl: endpoint }, { "/admin/license/online": { ...active, mode: "online", licenseType: "online", licenseServerUrl: endpoint } });
  assert.equal(elements(f.render()).find((node) => node.props?.["aria-label"] === "授权服务 URL").props.value, endpoint);
  f.fill("在线授权码", "example-test-code");
  await f.click("更新在线授权");
  assert.deepEqual(f.requests.find((row) => row.route === "/admin/license/online").body, { license_server_url: endpoint, authorization_code: "example-test-code" });
  assert.equal(f.toast().tone, "ok");
  assert.doesNotMatch(f.toast().message, /重载/);
  assert.equal(elements(f.render()).find((node) => node.props?.["aria-label"] === "在线授权码").props.value, "");
});

test("online invalid URL is rejected and blank URL lets backend configured defaults apply", async (t) => {
  const f = await page(t, unconfigured, { "/admin/license/online": { ok: false, status: "not_configured", message: { message: "授权服务未配置" } } });
  f.fill("在线授权码", "example-test-code");
  for (const endpoint of ["file:///tmp/license", "https://user:pass@license.example.test/", "https://license.example.test/activate?token=example", "https://license.example.test/activate#fragment"]) {
    f.fill("授权服务 URL", endpoint);
    await f.click("更新在线授权");
    assert.equal(f.toast().tone, "err");
  }
  assert.equal(f.requests.some((row) => row.route === "/admin/license/online"), false);
  f.fill("授权服务 URL", "");
  await f.click("更新在线授权");
  assert.deepEqual(f.requests.find((row) => row.route === "/admin/license/online").body, { authorization_code: "example-test-code" });
  assert.equal(f.toast().tone, "err");
  assert.equal(f.toast().message, "授权服务未配置");
});

test("offline refresh re-verifies, online refresh renews, expired is distinct from invalid", async (t) => {
  const offline = await page(t, active, { "/admin/license/refresh": { ...active, ok: false, status: "expired", error: "license_expired" } });
  await offline.click("重新验证离线授权");
  assert.equal(offline.toast().tone, "err");
  assert.match(text(offline.render()), /已过期/);
  assert.doesNotMatch(text(offline.render()), /\[object Object\]/);
  const online = await page(t, { ...active, mode: "online" }, { "/admin/license/refresh": { ...active, mode: "online", status: "refreshed" } });
  await online.click("续期在线授权");
  assert.equal(online.toast().message, "在线授权已续期");
  assert.equal(online.toast().tone, "ok");
  const invalid = await page(t, { ...unconfigured, status: "invalid", error: { message: "无效签名" } });
  assert.match(text(invalid.render()), /无效/);
  assert.match(text(invalid.render()), /无效签名/);
});

test("failed reload cannot show success, successful reload refreshes runtime information", async (t) => {
  const failed = await page(t, unconfigured, { "/admin/system/reload": { ok: false, error: { message: "重载失败原因" } } });
  await failed.click("重载配置");
  assert.equal(failed.toast().tone, "err");
  assert.equal(failed.toast().message, "重载失败原因");
  const success = await page(t, unconfigured, { "/admin/system/reload": { ok: true, message: "已应用", elapsed_ms: 2 } });
  const previous = success.requests.filter((row) => row.route === "/admin/system/info").length;
  await success.click("重载配置");
  assert.equal(success.toast().tone, "ok");
  assert.equal(success.requests.filter((row) => row.route === "/admin/system/info").length, previous + 1);
});

test("signature remains private and missing renewal credentials produce a persistent warning", async (t) => {
  const f = await page(t, unconfigured, { "/admin/license/online": {
    ...active, mode: "online", warning: "授权服务未提供续期凭证，请重新激活在线授权。", capabilities: { can_refresh: false },
  } });
  f.fill("在线授权码", "test-code");
  await f.click("更新在线授权");
  assert.match(text(f.render()), /授权服务未提供续期凭证/);
  assert.match(text(f.render()), /已配置签名授权（完整签名不回显）/);
  assert.equal(elements(f.render()).find((node) => text(node) === "复制签名" && node.props?.onClick)?.props.disabled, true);
  assert.equal(f.toast().tone, "ok", "activation may succeed without falsely claiming renewal succeeded");
  assert.doesNotMatch(f.toast().message, /续期/);
});

test("failed renewal reloads the still-valid current status and displays the last refresh error", async (t) => {
  const f = await page(t, { ...active, mode: "online" }, { "/admin/license/refresh": {
    ...active, ok: false, mode: "online", status: "upstream_error", currentStatus: "active", error: { message: "授权服务连接失败" },
    lastRefreshError: { code: "license_unreachable", message: "无法连接授权服务。", at: "2026-10-26T00:05:00Z" },
  } });
  await f.click("续期在线授权");
  assert.equal(f.toast().tone, "err");
  assert.equal(f.toast().message, "授权服务连接失败");
  assert.match(text(f.render()), /最近续期失败：无法连接授权服务/);
  const license = elements(f.render()).find((node) => node.props?.label === "License");
  assert.equal(text(license.props.value), "有效");
});


test("license verifier configuration is editable from the server and explicitly not an activation", async t => {
  const f = await page(t);
  const rendered = text(f.render());
  assert.match(rendered, /授权验证配置/);
  assert.match(rendered, /尚未配置可信公钥/);
  assert.match(rendered, /保存配置不等于授权生效/);
  assert.match(rendered, /数据库.*无需重启/);
  for (const label of ["可信公钥 PEM", "签发方 Issuer", "受众 Audience", "默认授权服务 URL", "授权服务 API Key", "授权请求超时（毫秒）", "时钟容差（秒）", "清除授权服务 API Key"]) {
    assert.ok(elements(f.render()).some(node => node.props?.["aria-label"] === label), label);
  }
  assert.equal(elements(f.render()).find(node => node.props?.["aria-label"] === "授权服务 API Key").props.type, "password");
  assert.equal(elements(f.render()).find(node => node.props?.onClick && text(node) === "保存授权验证配置").props.disabled, true);
});

test("license configuration saves real API fields, rereads canonical values and refreshes current status", async t => {
  const publicKey = "-----BEGIN PUBLIC KEY-----\nZmFrZS10ZXN0LW9ubHk=\n-----END PUBLIC KEY-----";
  let saved = { ...configDefaults };
  const f = await page(t, unconfigured, { "/admin/license/config": (body, options) => {
    if (options.method === "PUT") {
      saved = { ...body, issuer: body.issuer.trim(), api_key: "", api_key_configured: !!body.api_key, verifier_configured: true, credentials_readable: true, source: "database", warnings: [], enforcement: "status_only", updated_at: "2026-10-26T10:00:00Z" };
      return { ...saved };
    }
    return { ...saved };
  } });
  f.fill("可信公钥 PEM", publicKey);
  f.fill("签发方 Issuer", " issuer-fixture ");
  f.fill("受众 Audience", "gateway-fixture");
  f.fill("默认授权服务 URL", "https://license.example.test/activate");
  f.fill("授权服务 API Key", "secret-api-fixture");
  f.fill("授权请求超时（毫秒）", "12000");
  f.fill("时钟容差（秒）", "0");
  const beforeStatus = f.requests.filter(row => row.route === "/admin/license/status").length;
  await f.click("保存授权验证配置");
  const write = f.requests.find(row => row.route === "/admin/license/config" && row.method === "PUT");
  assert.deepEqual(write.body, { public_key: publicKey, issuer: "issuer-fixture", audience: "gateway-fixture", server_url: "https://license.example.test/activate", api_key: "secret-api-fixture", clear_api_key: false, timeout_ms: 12000, clock_skew_sec: 0 });
  assert.equal(f.requests.filter(row => row.route === "/admin/license/config" && row.method === "GET").length, 2);
  assert.equal(f.requests.filter(row => row.route === "/admin/license/status").length, beforeStatus + 1);
  assert.equal(elements(f.render()).find(node => node.props?.["aria-label"] === "授权服务 API Key").props.value, "");
  assert.equal(elements(f.render()).find(node => node.props?.["aria-label"] === "授权服务 URL").props.value, "https://license.example.test/activate");
  assert.equal(f.toast().tone, "ok");
  assert.match(f.toast().message, /已保存.*重新读取/);
  assert.match(text(f.render()), /未配置/);
  assert.doesNotMatch(text(f.render()), /secret-api-fixture/);
  assert.equal(f.requests.some(row => ["/admin/license/online", "/admin/license/offline"].includes(row.route)), false);
});

test("blank license API key is preserved and explicit clear is independently sent", async t => {
  let config = { ...configDefaults, source: "database", api_key_configured: true };
  const f = await page(t, unconfigured, { "/admin/license/config": (body, options) => {
    if (options.method === "PUT") config = { ...config, ...body, api_key: "", api_key_configured: !body.clear_api_key };
    return { ...config };
  } });
  f.fill("签发方 Issuer", "new-issuer");
  await f.click("保存授权验证配置");
  let write = f.requests.filter(row => row.method === "PUT").at(-1);
  assert.equal(write.body.api_key, "");
  assert.equal(write.body.clear_api_key, false);
  f.fill("清除授权服务 API Key", true);
  await f.click("保存授权验证配置");
  write = f.requests.filter(row => row.method === "PUT").at(-1);
  assert.equal(write.body.clear_api_key, true);
  assert.equal(elements(f.render()).find(node => node.props?.["aria-label"] === "清除授权服务 API Key").props.checked, false);
});

test("invalid license config and private key are refused before save", async t => {
  const f = await page(t);
  for (const [label, bad, reset] of [
    ["可信公钥 PEM", "-----BEGIN PRIVATE KEY-----\nsecret\n-----END PRIVATE KEY-----", ""],
    ["可信公钥 PEM", "not-a-public-key", ""],
    ["默认授权服务 URL", "https://user:pass@license.example.test/", ""],
    ["授权请求超时（毫秒）", "99", "8000"],
    ["授权请求超时（毫秒）", "3.5", "8000"],
    ["时钟容差（秒）", "301", "60"],
    ["时钟容差（秒）", "", "60"],
  ]) {
    f.fill(label, bad);
    await f.click("保存授权验证配置");
    assert.equal(f.toast().tone, "err", label);
    f.fill(label, reset);
  }
  assert.equal(f.requests.some(row => row.route === "/admin/license/config" && row.method === "PUT"), false);
});

test("config API failures retain the draft, prevent fake saved success and support reread retry", async t => {
  let failRead = true, failSave = true;
  const f = await page(t, unconfigured, { "/admin/license/config": (_body, options) => {
    if (options.method === "PUT") { if (failSave) throw Error("配置保存失败"); return configDefaults; }
    if (failRead) throw Error("配置暂不可读取");
    return { ...configDefaults, issuer: "server-issuer" };
  } });
  assert.match(text(f.render()), /配置暂不可读取/);
  assert.equal(elements(f.render()).find(node => node.props?.onClick && text(node) === "保存授权验证配置").props.disabled, true);
  failRead = false;
  await f.click("重新读取配置");
  f.fill("签发方 Issuer", "draft-issuer");
  await f.click("保存授权验证配置");
  assert.equal(f.toast().tone, "err");
  assert.equal(elements(f.render()).find(node => node.props?.["aria-label"] === "签发方 Issuer").props.value, "draft-issuer");
  failSave = false; failRead = true;
  await f.click("保存授权验证配置");
  assert.equal(f.toast().tone, "err", "PUT alone is not enough to claim verified persistence");
  assert.match(f.toast().message, /重新读取/);
});

test("config response masks credentials and rejects malformed objects without breaking license status", async t => {
  const malformed = await page(t, active, { "/admin/license/config": { public_key: {}, issuer: [] } });
  assert.match(text(malformed.render()), /授权配置响应无效/);
  assert.match(text(malformed.render()), /有效/);
  const f = await page(t, active, { "/admin/license/config": { ...configDefaults, api_key: "server-must-not-echo", api_key_configured: true, credentials_readable: false, warnings: ["需要重新配置服务令牌"] } });
  assert.equal(elements(f.render()).find(node => node.props?.["aria-label"] === "授权服务 API Key").props.value, "");
  assert.match(text(f.render()), /无法解密/);
  assert.match(text(f.render()), /需要重新配置服务令牌/);
  assert.doesNotMatch(text(f.render()), /server-must-not-echo|\[object Object\]/);
});

test("pending initialization is distinct from a valid or rejected license", async t => {
  const f = await page(t, { ...unconfigured, status: "pending_init" });
  const card = elements(f.render()).find(node => node.props?.label === "License");
  assert.equal(text(card.props.value), "待初始化");
  assert.equal(card.props.tone, "warn");
  assert.match(text(f.render()), /初始化完成前不视为有效授权/);
});

test("saved configuration does not claim success when status revalidation fails", async t => {
  let saved = { ...configDefaults }, statusReads = 0;
  const f = await page(t, active, {
    "/admin/license/status": () => { if (++statusReads > 1) throw Error("授权状态重新验证失败"); return active; },
    "/admin/license/config": (body, options) => {
      if (options.method === "PUT") saved = { ...saved, ...body, source: "database", api_key: "" };
      return { ...saved };
    }
  });
  f.fill("签发方 Issuer", "fixture-issuer");
  await f.click("保存授权验证配置");
  assert.equal(f.toast().tone, "err");
  assert.equal(f.toast().message, "授权状态重新验证失败");
  assert.match(text(f.render()), /当前来源：数据库/);
  assert.equal(elements(f.render()).some(node => node.props?.label === "License"), false, "changed verifier must not retain stale active status after failed revalidation");
  assert.match(text(f.render()), /授权状态重新验证失败/);
});

test("online renewal warning exposes endpoint binding and undecryptable credential causes", async t => {
  for (const warning of ["授权服务地址已变更，请重新激活在线授权。", "续期凭据无法解密，请恢复原加密密钥。", { message: "服务 API Key 无法解密" }]) {
    const f = await page(t, { ...active, mode: "online", renewal_warning: warning, capabilities: { can_refresh: false } });
    assert.ok(text(f.render()).includes(typeof warning === "string" ? warning : warning.message));
    assert.doesNotMatch(text(f.render()), /\[object Object\]/);
    assert.equal(text(elements(f.render()).find(node => node.props?.label === "License").props.value), "有效", "renewal warning must not falsify the still-valid signature status");
  }
});
