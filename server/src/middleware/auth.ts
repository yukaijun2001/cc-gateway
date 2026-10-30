import type { RequestHandler } from "express";
import { verifyConsoleToken, AuthenticationError } from "../services/console-auth.js";

// Resource routes still resolve the current user and revocation record from the
// database. Never use JWT claims alone to authorize a changed role or disabled user.
export function authenticateConsole(env: NodeJS.ProcessEnv = process.env): RequestHandler {
  return (request, response, next) => {
    try {
      const authorization = request.get("authorization") ?? "";
      if (!/^Bearer\s+\S+$/i.test(authorization)) throw new AuthenticationError();
      response.locals.console_claims = verifyConsoleToken(authorization.replace(/^Bearer\s+/i, ""), { env });
      next();
    } catch (error) { next(error); }
  };
}
