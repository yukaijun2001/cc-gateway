import { BackendError } from '../services/backend-error.js';
import type { ResourceActor, ResourceBody, ResourceReply, ResourceService } from './resource-contracts.js';
import { actorFor, ok, paramsOf, parts, queryOptions, response, unsupported } from './resource-helpers.js';
import { authResources } from './auth-resources.js';
import { clientResources } from './client-resources.js';
import { subscriptionResources } from './subscription-resources.js';
import { adminResources } from './admin-resources.js';
import { accountResources } from './account-resources.js';
import { proxyResources } from './proxy-resources.js';

export interface ResourceRequest {
  method?: string;
  pathname?: string;
  searchParams?: URLSearchParams | string;
  body?: ResourceBody;
  user?: ResourceActor | null;
  token?: string | null;
}

/** Resource dispatcher for existing internal callers; preserves service call order. */
export function createBackendRouter(service: ResourceService) {
  if (!service) throw new TypeError('createBackendRouter requires a BackendService');
  return async function route({ method = 'GET', pathname = '/', searchParams, body = {}, user = null, token = null }: ResourceRequest = {}): Promise<ResourceReply> {
    const requestMethod = String(method).toUpperCase();
    const verb = requestMethod === 'HEAD' ? 'GET' : requestMethod;
    // Keep decoding outside the error adapter, matching the previous contract.
    const p = parts(pathname);
    const params = paramsOf(searchParams);
    const actor = actorFor(user);
    try {
      const publicResult = await authResources({ service, verb, p, params, actor, body, token });
      if (publicResult) return publicResult;
      if (!actor) return response(401, { error: 'unauthorized', message: 'Authentication required' });
      const context = { service, verb, p, params, actor, body, token };
      for (const handler of [clientResources, subscriptionResources, adminResources, accountResources, proxyResources]) {
        const result = await handler(context);
        if (result) return result;
      }
      if (p[0] === 'admin' && p[1] === 'audit' && verb === 'GET') return ok(await service.audit(actor, queryOptions(params)));
      if (p[0] === 'healthz' && verb === 'GET') return ok(await service.health());
      return unsupported(pathname, verb);
    } catch (error) {
      if (error instanceof BackendError) {
        return response(error.status, { error: error.code, message: error.message, ...(error.details === undefined ? {} : { details: error.details }) });
      }
      if (error && typeof error === 'object' && 'status' in error && error.status === 402
        && 'code' in error && typeof error.code === 'string' && error.code.startsWith('license_')) {
        return response(402, { error: error.code, message: ('message' in error && error.message) || 'A valid application license is required' });
      }
      return response(500, { error: 'server_error', message: 'Internal server error' });
    }
  };
}
