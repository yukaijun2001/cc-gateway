import type { RequestHandler } from "express";

export function corsPolicy(env: NodeJS.ProcessEnv = process.env): RequestHandler {
  const origins = new Set((env.CORS_ORIGINS ?? "").split(",").map(value => value.trim()).filter(Boolean).map(value => {
    const url = new URL(value);
    if (!/^https?:$/.test(url.protocol) || url.origin !== value.replace(/\/$/, "")) throw new Error("CORS_ORIGINS must contain exact HTTP(S) origins");
    return url.origin;
  }));
  const allowedHeaders = new Set(["accept", "authorization", "content-type", "x-request-id", "x-api-key", "anthropic-version", "anthropic-beta", "anthropic-dangerous-direct-browser-access"]);
  return (request, response, next) => {
    const origin = request.get("origin");
    if (origin) {
      // Same-origin browser calls remain valid behind the trusted nginx hop.
      const ownOrigin = `${request.protocol}://${request.get("host")}`;
      if (!origins.has(origin) && origin !== ownOrigin) { response.status(403).json({ error: "Origin is not allowed" }); return; }
      response.setHeader("Access-Control-Allow-Origin", origin);
      response.setHeader("Access-Control-Allow-Credentials", "true");
      response.vary("Origin");
    }
    if (request.method === "OPTIONS") {
      const headers = (request.get("access-control-request-headers") ?? "").toLowerCase().split(",").map(header => header.trim()).filter(Boolean);
      if (headers.some(header => !allowedHeaders.has(header))) { response.status(400).json({ error: "Unsupported CORS request header" }); return; }
      response.setHeader("Access-Control-Allow-Methods", "GET,HEAD,POST,PUT,PATCH,DELETE,OPTIONS");
      response.setHeader("Access-Control-Allow-Headers", headers.join(", "));
      response.setHeader("Access-Control-Max-Age", "600");
      response.status(204).end(); return;
    }
    next();
  };
}
