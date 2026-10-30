import type { ResourceTransport, JsonValue, JsonObject, ResourceSegment } from './resource-transport.ts';
import type { ConsoleUser } from '../store/console-state.ts';

export interface AdminLoginRequest { identifier: string; email: string; password: string }
export interface AdminLoginResponse { access_token: string; user: ConsoleUser }

/** Profile endpoints; caller-owned DTO/query serialization is preserved. */
export function createProfileApi({ requestJson }: ResourceTransport) {
  return {
    adminLogin: (body: AdminLoginRequest) => requestJson<AdminLoginResponse>("/auth/admin-login", { method: 'POST', body: JSON.stringify(body) }),
    updateMe: (body: JsonObject) => requestJson<JsonValue>("/auth/me", { method: 'PATCH', body: JSON.stringify(body) }),
  };
}
