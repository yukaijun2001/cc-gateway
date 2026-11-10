import { Router } from 'express';
export type GatewayRouter = Router;
import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { BackendError } from '../services/backend-error.js';
import { createConsoleApiHandler } from './console-api.js';
import { errorProperties } from './http-contracts.js';
import type { ConsoleHttpDependencies, ErrorResponse, JsonResponse } from './http-contracts.js';

export interface GatewayHttpDependencies {
  console: ConsoleHttpDependencies;
  host: string;
  port: number;
  requestTimeoutMs: number;
  upstreamTimeoutMs: number;
  applyHttpHeaders(request: IncomingMessage, response: ServerResponse): void;
  auditRequest(request: IncomingMessage, response: ServerResponse, started: bigint): void;
  requestOrigin(request: IncomingMessage): string | null;
  corsAllowed(request: IncomingMessage, origin: string | null): boolean;
  json: JsonResponse;
  error: ErrorResponse;
  backendError(response: ServerResponse, cause: BackendError): void;
  storeRead(): Promise<unknown>;
  cachePing(): Promise<unknown>;
  workerStatus(): { initialized: boolean; enabled: boolean; running: boolean };
  messages(request: IncomingMessage, response: ServerResponse, countTokens: boolean): Promise<unknown>;
  models(request: IncomingMessage, response: ServerResponse): Promise<unknown>;
  kibana(request: IncomingMessage, response: ServerResponse, url: URL): Promise<unknown>;
}

/** Real Express routes. Body streams are never parsed before a domain handler. */
export function createGatewayHttpRouter(dependencies: GatewayHttpDependencies): Router {
  const router = Router({ caseSensitive: true, strict: true });
  const { json, error } = dependencies;
  const consoleApi = createConsoleApiHandler(dependencies.console);
  const parsedUrls = new WeakMap<Request, URL>();
  const originalUrls = new WeakMap<Request, string>();
  const urlOf = (request: Request) => parsedUrls.get(request)
    ?? new URL(request.url || '/', `http://${request.headers.host || `${dependencies.host}:${dependencies.port}`}`);
  const failure = (cause: unknown, response: Response) => {
    if (cause instanceof BackendError && !response.headersSent) return dependencies.backendError(response, cause);
    const properties = errorProperties(cause);
    if (!response.headersSent && properties.expose && properties.statusCode === 400) return json(response, 400, { error: properties.message });
    if (!response.headersSent) {
      const status = typeof properties.statusCode === 'number' && properties.statusCode ? properties.statusCode : 500;
      return error(response, status, properties.statusCode ? 'request_error' : 'server_error', properties.statusCode ? properties.message : 'Internal server error');
    }
    response.destroy();
  };
  const execute = (handler: (request: Request, response: Response, next: NextFunction) => Promise<unknown>): RequestHandler =>
    (request, response, next) => { void handler(request, response, next).catch(cause => failure(cause, response)); };

  router.use((request, response, next) => {
    const started = process.hrtime.bigint();
    dependencies.applyHttpHeaders(request, response);
    response.req = request;
    response.setTimeout(dependencies.requestTimeoutMs, () => {
      if (!response.headersSent) error(response, 408, 'request_timeout', 'Request timed out');
      request.destroy();
    });
    response.once('finish', () => {
      // Routing uses a normalized pathname, but access logs retain the actual
      // incoming request target, as they did before the Express migration.
      const routedUrl = request.url;
      request.url = originalUrls.get(request) ?? request.url;
      try { dependencies.auditRequest(request, response, started); }
      finally { request.url = routedUrl; }
    });
    next();
  });
  router.use(execute(async (request, response, next) => {
    const url = urlOf(request);
    parsedUrls.set(request, url);
    originalUrls.set(request, request.url);
    // The previous dispatcher matched WHATWG URL.pathname. Normalize before
    // Express matches its layers, without decoding escaped slashes/segments a
    // second time. Keep originalUrl untouched and query bytes/order intact.
    request.url = url.pathname + (url.search || (url.href.endsWith('?') ? '?' : ''));
    if (/^\/(?:api\/)?v1\/messages(?:\/count_tokens)?$/.test(url.pathname)) {
      response.setTimeout(dependencies.upstreamTimeoutMs + 10_000);
    }
    const origin = dependencies.requestOrigin(request);
    if (origin === 'invalid' || !dependencies.corsAllowed(request, origin)) return error(response, 403, 'cors_forbidden', 'Origin is not allowed');
    const cookieMutation = /^\/api\//.test(url.pathname) && !['GET', 'HEAD', 'OPTIONS'].includes(request.method)
      && !/^Bearer\s+\S+$/i.test(request.headers.authorization ?? '')
      && /(?:^|;\s*)offline_session=/.test(request.headers.cookie ?? '');
    if (cookieMutation && (!origin || request.headers['sec-fetch-site'] === 'cross-site')) return error(response, 403, 'csrf_forbidden', 'Cookie requests must include a trusted Origin');
    next();
  }));
  router.all('/healthz', execute(async (request, response) => {
    if (!['GET', 'HEAD'].includes(request.method)) return error(response, 405, 'method_not_allowed', 'Method not allowed for this resource');
    return json(response, 200, { ok: true, status: 'alive', mode: 'offline-api' });
  }));
  router.all('/readyz', execute(async (request, response) => {
    if (!['GET', 'HEAD'].includes(request.method)) return error(response, 405, 'method_not_allowed', 'Method not allowed for this resource');
    try {
      await Promise.race([
        Promise.all([dependencies.storeRead(), dependencies.cachePing()]),
        new Promise<never>((_, reject) => setTimeout(() => reject(new Error('dependency_probe_timeout')), 1_500)),
      ]);
    } catch { return error(response, 503, 'not_ready', 'Service is not ready'); }
    const worker = dependencies.workerStatus();
    const ready = worker.initialized && (!worker.enabled || worker.running);
    return json(response, ready ? 200 : 503, {
      ok: ready, status: ready ? 'ready' : 'not_ready', mode: 'offline-api', persistent: true,
      onboarding_worker: { enabled: worker.enabled, running: worker.running },
    });
  }));
  router.all(['/v1/messages', '/api/v1/messages'], execute(async (request, response) => dependencies.messages(request, response, false)));
  router.all(['/v1/messages/count_tokens', '/api/v1/messages/count_tokens'], execute(async (request, response) => dependencies.messages(request, response, true)));
  router.all(['/v1/models', '/api/v1/models'], execute(async (request, response) => dependencies.models(request, response)));
  router.all(/^\/admin\/kibana\//, execute(async (request, response) => dependencies.kibana(request, response, urlOf(request))));
  router.all(/^\/api\//, execute(async (request, response, next) => {
    const url = urlOf(request);
    if (url.pathname === '/api/auth/callback' && ['GET', 'HEAD'].includes(request.method)) return next();
    const result = await consoleApi(request, response, url);
    if (result === false) next();
  }));
  router.use((request, _response, next) => {
    // A downstream SPA or default 404 receives the same raw target as before.
    request.url = originalUrls.get(request) ?? request.url;
    next();
  });
  return router;
}
