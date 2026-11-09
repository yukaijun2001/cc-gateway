import { BackendError } from "../services/backend-error.js";
import type { ResourceContext, ResourceReply } from "./resource-contracts.js";
import { response, ok, created, booleanParam, queryOptions, requireRole, hasAccountPoolView, canWriteAccountPool } from "./resource-helpers.js";

export async function authResources(context: ResourceContext): Promise<ResourceReply | undefined> {
  const { service, verb, p, params, actor, body, token } = context;
// Public/authentication endpoints.
if (verb === "GET" && p.join("/") === "auth/methods") return ok({ methods: await service.publicAuthMethods() });
if (verb === "GET" && p.join("/") === "public/console-identifier") return ok({ value: "" });
if (verb === "POST" && p.join("/") === "auth/send-code") return ok(await service.sendVerificationCode(body.email));
if (verb === "POST" && p.join("/") === "auth/verify-code") return ok(await service.verifyCode(body.email, body.code));
if (verb === "POST" && (p.join("/") === "auth/login" || p.join("/") === "auth/admin-login")) {
  return ok(await service.login({ ...body, kind: p[1] === "admin-login" ? "admin" : "user" }));
}
if (verb === "POST" && p.join("/") === "auth/2fa/verify") return ok(await service.verifyTwoFactor(body));
if (verb === "POST" && ["auth/register-password", "auth/complete-register"].includes(p.join("/"))) {
  return created(await service.register(body));
}
if (verb === "POST" && p.join("/") === "auth/refresh") return ok({ access_token: await service.refreshSession(token) });
if (verb === "POST" && p.join("/") === "auth/logout") return ok({ ok: await service.revokeSession(token) });
if (verb === "GET" && p.join("/") === "auth/me") return ok(await service.me(actor));
if (verb === "PATCH" && p.join("/") === "auth/me") return ok(await service.updateMe(actor, body));

// The captured pricing page is reachable from the public route tree.
if (p[0] === "plans" && p.length === 1 && verb === "GET") return ok(await service.listPlans(actor, { catalog: true }));


  return undefined;
}
