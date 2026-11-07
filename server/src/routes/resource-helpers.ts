import { BackendError } from "../services/backend-error.js";
import type { QueryOptions, ResourceActor, ResourceReply } from "./resource-contracts.js";
export function response(status: number, body: unknown, headers: Record<string, string> = {}): ResourceReply {
  return { status, body, headers: { "x-rebuild-backend": "persistent-local", ...headers } };
}

export function ok(body: unknown) { return response(200, body); }
export function created(body: unknown) { return response(201, body); }
export function unsupported(pathname: string, method: string) {
  return response(501, { error: "not_implemented", message: `Offline route is not implemented: ${method} ${pathname}` });
}

export function parts(pathname: string) {
  return String(pathname || "/").replace(/^\/api(?=\/|$)/, "").split("/").filter(Boolean).map((part) => decodeURIComponent(part));
}

export function paramsOf(searchParams?: URLSearchParams | string) {
  if (searchParams instanceof URLSearchParams) return searchParams;
  return new URLSearchParams(searchParams || "");
}

export function booleanParam(value: unknown) {
  return value === true || value === "1" || value === "true";
}

export function queryOptions(params: URLSearchParams): QueryOptions {
  const options: QueryOptions = {};
  for (const key of ["page", "limit", "page_size", "search", "query", "sortBy", "direction", "since", "until", "client_id", "model", "owner_user_id", "granularity", "cursor_at", "cursor_id", "blocked", "days"]) {
    if (params.has(key)) options[key] = params.get(key);
  }
  return options;
}

export function actorFor(user: ResourceActor | null) {
  return user && typeof user === "object" && user.id ? user : null;
}

export function requireRole(user: ResourceActor | null, role = "admin") {
  if (!user) throw new BackendError(401, "unauthorized", "Authentication required");
  if (role === "admin" && user.role !== "admin") throw new BackendError(403, "forbidden", "Platform administrator role required");
  if (role === "vendor-manager" && user.role !== "admin" && !(user.role === "vendor" && user.vendor_role === "admin")) throw new BackendError(403, "forbidden", "仅平台管理员或供应商管理员可以管理供应商");
}

export function hasAccountPoolView(user: ResourceActor | null) {
  return user?.role === "admin" || user?.role === "vendor" || user?.role === "account_viewer"
    || (Array.isArray(user?.permissions) && user.permissions.includes("account_pool_view"));
}

export function canWriteAccountPool(user: ResourceActor | null) {
  return user?.role === "admin" || user?.role === "vendor";
}

