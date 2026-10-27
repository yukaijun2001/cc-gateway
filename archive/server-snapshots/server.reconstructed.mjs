#!/usr/bin/env node
/**
 * Self-contained local server for the captured console.
 *
 * Static bytes under public/ are the generated mirror. The API implementation
 * is deliberately small and deterministic: anonymous contracts are served
 * from the capture, while authenticated fixtures are created in memory and
 * receive process-local random session tokens. The server has no remote API
 * forwarding path, so offline credentials cannot leave this process.
 */
import http from "node:http";
import { randomBytes } from "node:crypto";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_ROOT = path.join(HERE, "public");
const FIXTURES_ROOT = path.join(HERE, "fixtures");
const DEFAULT_HOST = process.env.HOST || "127.0.0.1";
const DEFAULT_PORT = Number(process.env.PORT || 3000);
const MAX_BODY = 1024 * 1024;
const sessions = new Map();

const MIME = new Map([
  [".html", "text/html; charset=utf-8"],
  [".js", "application/javascript; charset=utf-8"],
  [".mjs", "application/javascript; charset=utf-8"],
  [".css", "text/css; charset=utf-8"],
  [".json", "application/json; charset=utf-8"],
  [".svg", "image/svg+xml"],
  [".woff2", "font/woff2"],
  [".ico", "image/x-icon"],
  [".png", "image/png"],
  [".jpg", "image/jpeg"],
  [".jpeg", "image/jpeg"],
  [".webp", "image/webp"],
]);
const args = process.argv.slice(2);
function flag(name, fallback) {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : fallback;
}
const HOST = flag("host", DEFAULT_HOST);
const PORT = Number(flag("port", DEFAULT_PORT));

// These are the only anonymous API bodies captured from the target.
const CAPTURED_API = Object.freeze({
  "auth/methods": { methods: ["magic_code"] },
  "public/console-identifier": { value: "" },
});

function json(res, status, value, extra = {}) {
  const body = JSON.stringify(value);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    ...extra,
    "content-length": Buffer.byteLength(body),
  });
  if (res.req?.method === "HEAD") res.end();
  else res.end(body);
}

function error(res, status, code, message = code) {
  return json(res, status, { error: code, message });
}

function capturedFixture(res, name) {
  const value = CAPTURED_API[name];
  return value ? json(res, 200, value, { "x-rebuild-fixture": "captured-anonymous" }) : error(res, 404, "not_found");
}

function parseCookies(value = "") {
  const out = {};
  for (const part of value.split(";")) {
    const i = part.indexOf("=");
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

function tokenFrom(req) {
  const auth = req.headers.authorization || "";
  if (/^Bearer\s+/i.test(auth)) return auth.replace(/^Bearer\s+/i, "").trim();
  return parseCookies(req.headers.cookie).offline_session || null;
}

function currentUser(req) {
  const token = tokenFrom(req);
  return token ? sessions.get(token) || null : null;
}

async function userFromEnv(kind) {
  const isAdmin = kind === "admin";
  const identifier = process.env[isAdmin ? "OFFLINE_ADMIN_IDENTIFIER" : "OFFLINE_USER_IDENTIFIER"] || "";
  const password = process.env[isAdmin ? "OFFLINE_ADMIN_PASSWORD" : "OFFLINE_USER_PASSWORD"] || "";
  const role = process.env[isAdmin ? "OFFLINE_ADMIN_ROLE" : "OFFLINE_USER_ROLE"] || (isAdmin ? "vendor" : "user");
  const vendorRole = process.env.OFFLINE_VENDOR_ROLE || (role === "vendor" ? "standard" : undefined);
  const email = process.env[isAdmin ? "OFFLINE_ADMIN_EMAIL" : "OFFLINE_USER_EMAIL"] || (identifier.includes("@") ? identifier : "");
  if (!identifier || !password) return null;
  const capturedShape = isAdmin ? await fixture("auth-me") : {};
  return {
    ...capturedShape,
    id: process.env[isAdmin ? "OFFLINE_ADMIN_ID" : "OFFLINE_USER_ID"] || `offline-${isAdmin ? "admin" : "user"}`,
    username: identifier,
    email,
    role,
    ...(vendorRole ? { vendor_role: vendorRole } : {}),
    can_view_pool_accounts: process.env.OFFLINE_CAN_VIEW_POOL_ACCOUNTS === "true",
    permissions: [],
    status: "active",
  };
}

function credentialsMatch(body, fixture) {
  if (!fixture || !body || typeof body !== "object") return false;
  const suppliedIdentifier = String(body.identifier ?? body.email ?? "");
  return suppliedIdentifier === fixture.username || (fixture.email && suppliedIdentifier === fixture.email)
    ? String(body.password ?? "") === (fixture.password || "")
    : false;
}

// Password is kept only in this local closure and never in a user/session
// object. This also makes accidental JSON serialization of a session safe.
async function configuredFixture(kind) {
  const user = await userFromEnv(kind);
  if (!user) return null;
  const isAdmin = kind === "admin";
  return {
    user,
    username: user.username,
    email: user.email,
    password: process.env[isAdmin ? "OFFLINE_ADMIN_PASSWORD" : "OFFLINE_USER_PASSWORD"],
  };
}

function issueSession(user) {
  const token = randomBytes(32).toString("hex");
  sessions.set(token, { ...user });
  return token;
}

function setSession(res, token) {
  res.setHeader("set-cookie", `offline_session=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax`);
}

function clearSession(res) {
  res.setHeader("set-cookie", "offline_session=; Path=/; HttpOnly; Max-Age=0; SameSite=Lax");
}

function requireUser(req, res) {
  const user = currentUser(req);
  if (!user) {
    error(res, 401, "unauthorized", "Authentication required");
    return null;
  }
  return user;
}

function isAdmin(user) { return user?.role === "admin"; }
function isVendor(user) { return user?.role === "vendor"; }
function isVendorAdmin(user) { return isVendor(user) && user.vendor_role === "admin"; }

function allowedForPath(user, pathname) {
  if (pathname === "/admin") return isAdmin(user);
  if (!pathname.startsWith("/admin/")) return true;
  if (pathname === "/admin/accounts" || pathname.startsWith("/admin/accounts/")) return isAdmin(user) || isVendor(user) || user?.role === "account_viewer";
  if (pathname === "/admin/groups" || pathname.startsWith("/admin/groups/")) return isAdmin(user) || isVendor(user);
  if (pathname === "/admin/oauth-accounts" || pathname.startsWith("/admin/oauth-accounts/")) return isAdmin(user) || isVendor(user) || user?.role === "account_viewer";
  if (pathname === "/admin/outbound-proxies" || pathname.startsWith("/admin/outbound-proxies/")) return isAdmin(user) || isVendor(user);
  if (pathname === "/admin/proxies" || pathname.startsWith("/admin/proxies/")) return isAdmin(user) || isVendor(user);
  if (pathname === "/admin/vendor-usage" || pathname.startsWith("/admin/vendor-usage/")) return isAdmin(user) || isVendor(user);
  if (pathname === "/admin/vendors" || pathname.startsWith("/admin/vendors/")) return isAdmin(user) || isVendorAdmin(user);
  return isAdmin(user);
}

const CAPTURED_GET = new Map([
  ["/clients", ["clients", 200]],
  ["/me/logs", ["logs", 200]],
  ["/me/usage", ["usage-error", 500]],
  ["/admin/vendor-usage", ["vendor-usage", 200]],
  ["/admin/groups", ["admin-groups", 200]],
  ["/admin/oauth-accounts", ["oauth-accounts", 200]],
  ["/admin/oauth-accounts/effective-capacity", ["oauth-effective-capacity", 200]],
  ["/admin/oauth-accounts/today-summary", ["oauth-today-summary", 200]],
  ["/admin/oauth-accounts/usage-windows/all", ["oauth-usage-windows-all", 200]],
  ["/admin/outbound-proxies", ["admin-outbound-proxies", 200]],
]);

async function fixture(name) {
  return JSON.parse(await readFile(path.join(FIXTURES_ROOT, `${name}.json`), "utf8"));
}

async function readBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY) throw Object.assign(new Error("request body too large"), { statusCode: 413 });
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function readJson(req) {
  const body = await readBody(req);
  if (!body.length) return {};
  try { return JSON.parse(body.toString("utf8")); }
  catch { throw Object.assign(new Error("invalid JSON"), { statusCode: 400 }); }
}

async function handleApi(req, res, url) {
  const { pathname } = url;
  const apiPath = pathname.slice(4) || "/";

  if (req.method === "OPTIONS") {
    res.writeHead(204, { "access-control-allow-methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS", "access-control-allow-headers": "Content-Type, Authorization" });
    return res.end();
  }
  if (req.method === "GET" && apiPath === "/auth/methods") return capturedFixture(res, "auth/methods");
  if (req.method === "GET" && apiPath === "/public/console-identifier") return capturedFixture(res, "public/console-identifier");

  if (req.method === "POST" && (apiPath === "/auth/admin-login" || apiPath === "/auth/login")) {
    let body;
    try { body = await readJson(req); } catch (e) { return error(res, e.statusCode || 400, "invalid_request", e.message); }
    const kind = apiPath === "/auth/admin-login" ? "admin" : "user";
    const account = await configuredFixture(kind);
    if (!account) return error(res, 503, "offline_login_not_configured", "Set the offline login environment variables first");
    if (!credentialsMatch(body, account)) return error(res, 401, "invalid_credentials", "Invalid credentials");
    const accessToken = issueSession(account.user);
    setSession(res, accessToken);
    return json(res, 200, { accessToken, user: account.user }, { "x-rebuild-fixture": "local-session" });
  }

  if (req.method === "POST" && apiPath === "/auth/refresh") {
    const user = currentUser(req);
    if (!user) return error(res, 401, "session_expired", "Session expired");
    const accessToken = issueSession(user);
    setSession(res, accessToken);
    return json(res, 200, { accessToken });
  }
  if (req.method === "POST" && apiPath === "/auth/logout") {
    const token = tokenFrom(req);
    if (token) sessions.delete(token);
    clearSession(res);
    return json(res, 200, { ok: true });
  }
  if (req.method === "GET" && apiPath === "/auth/me") {
    const user = requireUser(req, res);
    return user ? json(res, 200, user) : undefined;
  }

  const user = requireUser(req, res);
  if (!user) return;
  if (req.method === "GET" && apiPath === "/admin/vendors" && !allowedForPath(user, apiPath)) {
    return json(res, 403, await fixture("vendors-error"), { "x-rebuild-fixture": "captured-sanitized" });
  }
  if (apiPath.startsWith("/admin") && !allowedForPath(user, apiPath)) return error(res, 403, "forbidden", "Insufficient role for this route");
  if (req.method === "GET" || req.method === "HEAD") {
    const record = CAPTURED_GET.get(apiPath);
    if (record) {
      const [name, status] = record;
      return json(res, status, await fixture(name), { "x-rebuild-fixture": "captured-sanitized" });
    }
  }
  return error(res, 501, "not_captured", "This API transition was not captured; no local behavior is invented");
}

async function serveStatic(req, res, url) {
  if (req.method !== "GET" && req.method !== "HEAD") return error(res, 405, "method_not_allowed", "Only GET and HEAD are supported");
  let relative = decodeURIComponent(url.pathname);
  if (relative === "/") relative = "/index.html";
  const hasExtension = path.posix.basename(relative).includes(".");
  const candidate = path.resolve(PUBLIC_ROOT, `.${relative}`);
  if (!candidate.startsWith(`${PUBLIC_ROOT}${path.sep}`)) return error(res, 400, "invalid_path", "Invalid path");
  let file = candidate;
  try { if (!(await stat(file)).isFile()) throw new Error("not file"); }
  catch {
    if (hasExtension) return error(res, 404, "not_found", "Asset not found");
    file = path.join(PUBLIC_ROOT, "index.html");
  }
  try {
    const data = await readFile(file);
    res.writeHead(200, {
      "content-type": MIME.get(path.extname(file).toLowerCase()) || "application/octet-stream",
      "cache-control": path.basename(file) === "index.html" ? "no-store" : "public, max-age=3600",
      "content-length": data.length,
    });
    if (req.method === "HEAD") res.end(); else res.end(data);
  } catch { error(res, 404, "not_found", "File not found"); }
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || "/", `http://${req.headers.host || `${HOST}:${PORT}`}`);
    if (url.pathname === "/healthz") return json(res, 200, { ok: true, mode: "offline-api" });
    if (url.pathname.startsWith("/api/")) return await handleApi(req, res, url);
    return await serveStatic(req, res, url);
  } catch (e) {
    if (!res.headersSent) error(res, e.statusCode || 500, "server_error", e.statusCode ? e.message : "Internal server error");
    else res.destroy();
  }
});

server.on("error", (e) => {
  if (e.code === "EADDRINUSE") {
    console.error(`Cannot bind ${HOST}:${PORT}: address already in use`);
    process.exitCode = 2;
  } else {
    console.error(`Server error: ${e.message}`);
    process.exitCode = 1;
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Rebuild server listening at http://${HOST}:${PORT}`);
  console.log(`Static root: ${PUBLIC_ROOT}`);
  console.log("API mode: offline fixtures");
});

process.on("SIGINT", () => server.close(() => process.exit(0)));
process.on("SIGTERM", () => server.close(() => process.exit(0)));
