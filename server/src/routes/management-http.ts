import { isAdmin as admin } from "../services/console-authorization.js";
import type { AuthenticatedHandler, ManagementHttpDependencies } from "./http-contracts.js";
export function createManagementHttpHandler({ backend, store, json, error, readJson, publicClient, withTimestamps }: ManagementHttpDependencies): AuthenticatedHandler {
  return async function adminManagementApi(req, res, u, url) {
  const p = url.pathname.slice(4);
  const managed = p === "/admin/clients/pending" ||
    /^\/admin\/clients\/[^/]+\/(?:approve|reject)$/.test(p) ||
    /^\/admin\/groups\/clients\/[^/]+$/.test(p) ||
    /^\/admin\/users\/[^/]+\/delete-banned$/.test(p) ||
    /^\/admin\/users\/[^/]+\/(?:ban|unban|role)$/.test(p);
  if (!managed) return false;
  if (!admin(u)) return error(res, 403, "forbidden", "Platform administrator role required");
  if (p === "/admin/clients/pending" && req.method === "GET") {
    const users = await store.collection("users");
    const groups = await store.collection("groups");
    const groupNames = new Map(groups.filter((group) => !group.deleted_at).map((group) => [group.id, group.name ?? null]));
    const rows = await store.find("clients", (x) => x.status === "pending" && !x.deleted_at);
    return json(res, 200, rows.map((client) => { const owner = users.find((x) => x.id === client.owner_user_id); return { ...publicClient(client), group_name: groupNames.get(client.group_id) ?? null, owner_username: owner?.username || null, owner_email: owner?.email || null }; }));
  }
  let match = p.match(/^\/admin\/clients\/([^/]+)\/(approve|reject)$/);
  if (match && req.method === "POST") {
    const id = decodeURIComponent(match[1]!);
    if (!(await store.get("clients", id))) return error(res, 404, "not_found", "Client not found");
    const status = match[2] === "approve" ? "active" : "rejected";
    const next = await store.update("clients", id, (x) => withTimestamps({ ...x, status, reviewed_by: u.id, reviewed_at: new Date().toISOString() }, { create: false }));
    return json(res, 200, publicClient(next));
  }
  match = p.match(/^\/admin\/groups\/clients\/([^/]+)$/);
  if (match && req.method === "POST") {
    const id = decodeURIComponent(match[1]!);
    if (!(await store.get("clients", id))) return error(res, 404, "not_found", "Client not found");
    const b = await readJson(req);
    const groupId = b.groupId ?? b.group_id ?? null;
    if (groupId && groupId !== "auto" && !(await store.get("groups", groupId))) return error(res, 404, "group_not_found", "Group not found");
    const next = await store.update("clients", id, (x) => withTimestamps({ ...x, group_id: groupId === "auto" ? null : groupId }, { create: false }));
    return json(res, 200, publicClient(next));
  }
  match = p.match(/^\/admin\/users\/([^/]+)\/(ban|unban)$/);
  if (match && req.method === "POST") return json(res, 200, await backend.setUserStatus(u, decodeURIComponent(match[1]!), match[2] === "ban" ? "banned" : "active"));
  match = p.match(/^\/admin\/users\/([^/]+)\/delete-banned$/);
  if (match && req.method === "DELETE") return json(res, 200, await backend.deleteBannedUser(u, decodeURIComponent(match[1]!)));
  match = p.match(/^\/admin\/users\/([^/]+)\/role$/);
  if (match && req.method === "POST") return json(res, 200, await backend.setUserRole(u, decodeURIComponent(match[1]!), (await readJson(req)).role));
  return false;
}

}
