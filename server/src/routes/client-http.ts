import type { AuthenticatedHandler, ClientHttpDependencies } from "./http-contracts.js";
export function createClientHttpHandler({ backend, json, error, readJson, backendError }: ClientHttpDependencies): AuthenticatedHandler {
  return async function clientApi(req, res, u, url) {
  const p = url.pathname.slice(4);
  if (p !== "/clients" && !p.startsWith("/clients/")) return false;
  try {
    if (p === "/clients") {
      if (req.method === "GET") {
        const includeDeleted = ["1", "true"].includes(url.searchParams.get("include_deleted") ?? "");
        if (url.searchParams.get('page_mode') === '1') return json(res, 200, await backend.listClientPage(u, { includeDeleted, page: Number(url.searchParams.get('page') || 1), limit: Number(url.searchParams.get('limit') || 100) }));
        return json(res, 200, await backend.listClients(u, { includeDeleted }));
      }
      if (req.method === "POST") return json(res, 201, await backend.createClient(u, await readJson(req)));
      return error(res, 405, "method_not_allowed");
    }
    const item = p.match(/^\/clients\/([^/]+)$/);
    if (item) {
      const id = decodeURIComponent(item[1]!);
      if (req.method === "GET") return json(res, 200, await backend.getClient(u, id));
      if (req.method === "PATCH") return json(res, 200, await backend.updateClient(u, id, await readJson(req)));
      if (req.method === "DELETE") return json(res, 200, await backend.deleteClient(u, id));
      return error(res, 405, "method_not_allowed");
    }
    const action = p.match(/^\/clients\/([^/]+)\/(enable|disable|suspend|activate|rotate)$/);
    if (action && req.method === "POST") {
      const id = decodeURIComponent(action[1]!);
      if (action[2] === "rotate") return json(res, 200, await backend.rotateClient(u, id));
      const status = ["enable", "activate"].includes(action[2] ?? "") ? "active" : action[2] === "disable" ? "disabled" : "suspended";
      return json(res, 200, await backend.setClientStatus(u, id, status));
    }
    return error(res, 404, "unknown_action", "Unknown client action");
  } catch (cause) { return backendError(res, cause); }
}

}
