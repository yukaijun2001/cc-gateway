import { canAccessConsole as canAdmin, canManageVendors as canVendorAdmin, authorizeAdminRoute } from "../services/console-authorization.js";
import type { AuthenticatedHandler, GenericResourceDependencies, ManagementRecord } from "./http-contracts.js";
function route(pathname: string, base: string) { if (pathname === base) return { id: null, rest: [] }; if (!pathname.startsWith(`${base}/`)) return null; const p = pathname.slice(base.length + 1).split("/").filter(Boolean); return { id: p.shift() || null, rest: p }; }
function page(rows: ManagementRecord[], url: URL) { const q = url.searchParams; let out = [...rows]; for (const [k, v] of q) { if (["limit", "page", "page_size", "expand", "include_deleted", "days", "since", "until", "source", "available_for_binding", "cursor_at", "cursor_id"].includes(k)) continue; if (k === "q" || k === "search") out = out.filter((r) => JSON.stringify(r).toLowerCase().includes(v.toLowerCase())); else if (v) out = out.filter((r) => String(r[k] ?? "") === v); } const p = Math.max(1, Number(q.get("page") || 1)); const l = Math.min(1000, Math.max(1, Number(q.get("limit") || q.get("page_size") || 1000))); return { items: out.slice((p - 1) * l, p * l), total: out.length, page: p, limit: l }; }
export function createGenericResourceHandler(dependencies: GenericResourceDependencies): AuthenticatedHandler {
  const { definitions: RESOURCES, store, backend, json, error, readJson, backendError, groupView, exposed, hashPassword, withTimestamps, checkLicenseCapacity, assertLicenseCapacityInState } = dependencies;
  return async function resourceApi(req, res, u, url) {
  const p = url.pathname.slice(4);
  const cfg = RESOURCES.find(([base]) => route(p, base));
  if (!cfg) return false;
  const [base, collection, make] = cfg;
  if (base === "/groups" && !["GET", "HEAD"].includes(req.method ?? "")) return error(res, 403, "forbidden", "调用组只能由管理员修改");
  const m = route(p, base)!;
  if (p.startsWith("/admin") && !canAdmin(u)) return error(res, 403, "forbidden");
  if (p.startsWith("/admin") && authorizeAdminRoute(u, p, req.method ?? "") !== true) return error(res, 403, "forbidden");
  if (collection === "vendors" && !canVendorAdmin(u)) return error(res, 403, "forbidden");

  // Identities never fall through to arbitrary resource merges or cloning.
  // Keep all alternate verbs behind the same audited, transactional service.
  if (collection === "users" && !["GET", "HEAD"].includes(req.method ?? "")) {
    if (!m.id) {
      if (req.method !== "POST") return error(res, 405, "method_not_allowed");
      try { return json(res, 201, await backend.createUser(u, await readJson(req))); }
      catch (cause) { return backendError(res, cause); }
    }
    if (!m.rest.length && ["PATCH", "PUT"].includes(req.method ?? "")) {
      try { return json(res, 200, await backend.updateUser(u, m.id, await readJson(req))); }
      catch (cause) { return backendError(res, cause); }
    }
    if (m.rest.join("/") === "password" && req.method === "POST") {
      try { const input = await readJson(req); return json(res, 200, await backend.changeUserPassword(u, m.id, input.password)); }
      catch (cause) { return backendError(res, cause); }
    }
    if (!m.rest.length && req.method === "DELETE") {
      try { return json(res, 200, await backend.deleteBannedUser(u, m.id)); }
      catch (cause) { return backendError(res, cause); }
    }
    if (m.rest.length) return error(res, 404, "unknown_action", "Unsupported user operation");
    return error(res, 405, "method_not_allowed");
  }
  // Supplier identities have their own hierarchy-aware API. An unsupported
  // verb/action must never reach the generic store mutation fallback.
  if (collection === "vendors" && !["GET", "HEAD"].includes(req.method ?? "")) return error(res, 405, "method_not_allowed");

  if (!m.id && req.method === "GET") {
    const stored = await store.collection(collection);
    const includeDeletedUsers = ["1", "true"].includes(url.searchParams.get("include_deleted") ?? "");
    const visible = collection === "users" && !includeDeletedUsers ? stored.filter((user) => !user.deleted_at) : stored;
    const q = page(visible, url);
    const groupAccounts = collection === "groups" ? await store.collection("oauthAccounts") : [];
    const groupClients = collection === "groups" ? await store.collection("clients") : [];
    const rows = collection === "groups"
      ? q.items.map((group) => groupView(group, groupAccounts, groupClients))
      : exposed(collection, q.items);
    if (collection === "oauthAccounts") return json(res, 200, { accounts: rows, summary: null, pagination: { page: q.page, page_size: q.limit, total_rows: q.total, total_pages: Math.max(1, Math.ceil(q.total / q.limit)), from: q.total ? (q.page - 1) * q.limit + 1 : 0, to: Math.min(q.page * q.limit, q.total) } });
    if (collection === "outboundProxies") return json(res, 200, { proxies: rows, total: q.total, page: q.page, limit: q.limit });
    if (collection === "vendors") return json(res, 200, { items: rows, total: q.total, page: q.page, limit: q.limit });
    if (collection === "groups" && base === "/admin/groups") return json(res, 200, { items: rows });
    if (collection === "users") {
      if (url.searchParams.get("expand") === "clients") {
        const clients = exposed("clients", (await store.collection("clients")).filter((client) => !client.deleted_at));
        const byOwner = new Map<unknown, ManagementRecord[]>();
        for (const client of clients) {
          const owned = byOwner.get(client.owner_user_id) ?? [];
          owned.push(client);
          byOwner.set(client.owner_user_id, owned);
        }
        return json(res, 200, { users: rows.map((user) => ({ ...user, clients: byOwner.get(user.id) ?? [] })), total: q.total, page: q.page, limit: q.limit });
      }
      return json(res, 200, { users: rows, total: q.total, page: q.page, limit: q.limit });
    }
    if (["policyTemplates", "disguiseTemplates"].includes(collection)) return json(res, 200, { items: rows, total: q.total, page: q.page, limit: q.limit });
    if (collection === "tlsProfiles") return json(res, 200, { profiles: rows });
    // /api/groups is the narrow assignment projection (6 keys).  The admin
    // console list (/api/admin/groups) keeps the full 11-key row.
    if (collection === "groups" && base === "/groups") {
      return json(res, 200, { items: rows.map(({ id, name, description, cost_multiplier, is_default, vendor_assignable }) => ({ id, name, description, cost_multiplier, is_default, vendor_assignable })) });
    }
    return json(res, 200, rows);
  }
  if (!m.id && ["POST", "PUT", "PATCH"].includes(req.method ?? "")) {
    if (collection === "groups") {
      try { return json(res, 201, groupView(await backend.createGroup(u, await readJson(req)), await store.collection("oauthAccounts"), await store.collection("clients"))); }
      catch (cause) { return backendError(res, cause); }
    }
    const x = make(await readJson(req));
    const kind = collection === "users" || collection === "vendors" ? "users" : null;
    const capacity = kind ? await checkLicenseCapacity(kind, 1) : null;
    if (capacity?.enforced && !capacity.allowed) return error(res, 402, capacity.reason || "license_limit_exceeded", "当前许可证的用户数额度已用完。请升级授权或清理名额后重试。");
    try {
      if (capacity?.enforced) await store.transact(state => { assertLicenseCapacityInState(state, kind, capacity.limit, 1); state[collection].push(structuredClone(x)); });
      else await store.insert(collection, x);
    } catch (cause) {
      const failure = cause && typeof cause === "object" ? cause as { status?: number; code?: string; message?: unknown } : {};
      if (failure.status === 402 || failure.code?.startsWith?.("license_")) return error(res, failure.status || 402, failure.code || "license_limit_exceeded", failure.message);
      throw cause;
    }
    // Group creation returned above; preserve the original non-group projection.
    return json(res, 201, exposed(collection, [x])[0]);
  }
  if (!m.id) return error(res, 405, "method_not_allowed", "Method not allowed for this resource");

  if (m.rest.length) {
    const action = m.rest.join("/");
    const old = await store.get(collection, m.id);
    if (!old) return error(res, 404, "not_found", "Resource not found");
    if (action === "test" && req.method === "POST") return json(res, 200, { ok: false, status: "not_configured", offline: true, code: "upstream_not_configured", message: "Resource test adapter is not configured", id: m.id });
    if (action === "password" && req.method === "POST") {
      const b = await readJson(req);
      const encoded = await hashPassword(String(b.password ?? ""), { allowShort: process.env.NODE_ENV !== "production" || process.env.ALLOW_INSECURE_TEST_CREDENTIALS === "true" });
      await store.transact(state => {
        const user = state[collection].find(row => row.id === m.id);
        if (!user) return;
        user.password_hash = encoded;
        if (collection === "users" || collection === "vendors") {
          const at = new Date().toISOString();
          for (const session of state.sessions || []) if (session.user_id === m.id && !session.revoked_at) {
            Object.assign(session, { revoked_at: at, updated_at: at });
          }
        }
      });
      return json(res, 200, { ok: true });
    }
    if (action === "set-default" && req.method === "POST") {
      await store.transact((s) => s[collection].forEach((x) => { x.is_default = x.id === m.id; }));
      return json(res, 200, await store.get(collection, m.id));
    }
    if (action === "clone" && req.method === "POST") {
      const x = make({ ...old, id: undefined, name: `${old.name || "item"} copy` });
      await store.insert(collection, x);
      return json(res, 201, x);
    }
    return error(res, 404, "unknown_action", `Unknown resource action: ${action}`);
  }

  const old = await store.get(collection, m.id);
  if (!old) return error(res, 404, "not_found");
  if (req.method === "GET") return json(res, 200, collection === "groups" ? groupView(old, await store.collection("oauthAccounts"), await store.collection("clients")) : exposed(collection, [old])[0]);
  if (req.method === "DELETE") {
    if (collection === "groups") {
      try { await backend.deleteGroup(u, m.id); return json(res, 200, { ok: true, id: m.id }); }
      catch (cause) { return backendError(res, cause); }
    }
    await store.remove(collection, m.id); return json(res, 200, { ok: true, id: m.id });
  }
  if (["PATCH", "PUT"].includes(req.method ?? "")) {
    const b = await readJson(req);
    if (collection === "groups") {
      try { return json(res, 200, groupView(await backend.updateGroup(u, m.id, b), await store.collection("oauthAccounts"), await store.collection("clients"))); }
      catch (cause) { return backendError(res, cause); }
    }
    const next = await store.update(collection, m.id, (x) => withTimestamps({ ...x, ...b, id: x.id }, { create: false }));
    return json(res, 200, exposed(collection, [next])[0]);
  }
  return error(res, 405, "method_not_allowed", "Method not allowed for this resource");
}

}
