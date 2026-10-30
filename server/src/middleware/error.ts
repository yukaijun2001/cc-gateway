import type { ErrorRequestHandler } from "express";

export const errorHandler: ErrorRequestHandler = (cause: unknown, _request, response, next) => {
  if (response.headersSent) { next(cause); return; }
  const error = cause && typeof cause === "object" ? cause as Record<string, unknown> : {};
  const status = Number(error.status ?? error.statusCode);
  const safeStatus = Number.isInteger(status) && status >= 400 && status < 600 ? status : 500;
  response.status(safeStatus).json({ error: safeStatus === 500 ? "Internal server error"
    : typeof error.message === "string" ? error.message : "Request failed" });
};
