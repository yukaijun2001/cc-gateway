/** Anthropic's Messages API accepts request bodies up to 32 MiB. The gateway
 * applies the same inbound default so it is never stricter than upstream;
 * CLAUDE_MAX_BODY_BYTES may lower it but not raise it. */
export const MESSAGES_BODY_LIMIT_BYTES = 32 * 1024 * 1024;

/** The Docker account runtime receives the rewritten outbound body, which the
 * CC template can make slightly larger than the caller's request. The headroom
 * leaves the final size decision to the upstream API. */
export const RUNTIME_BODY_LIMIT_BYTES = MESSAGES_BODY_LIMIT_BYTES + 1024 * 1024;
