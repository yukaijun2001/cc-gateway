import { makeId, withTimestamps } from "./schema.js";

export interface AuthSetting { key: string; value?: unknown; updated_at?: string | null; [key: string]: unknown }
export interface AuthMethodsStore {
  find(name: "settings", predicate: (row: AuthSetting) => boolean): Promise<AuthSetting[]>;
  transact<T>(operation: (state: { settings: AuthSetting[] }) => T): Promise<T>;
}
export const AUTH_METHODS = Object.freeze(["magic_code", "password_login", "password_register"]);

export function parseAuthMethods(value: unknown): string[] | null {
  let methods = value;
  if (typeof methods === "string") {
    try { methods = JSON.parse(methods); } catch { return null; }
  }
  if (!Array.isArray(methods) || !methods.length || methods.some((method) => !AUTH_METHODS.includes(method))) return null;
  return AUTH_METHODS.filter((method) => (methods as unknown[]).includes(method));
}

/**
 * One read projection for the public login methods and the admin settings UI.
 * The fallback is not persisted: an explicit administrator save remains the
 * authority across restarts, while a fresh deployment may bootstrap from env.
 */
export function authMethodsSetting(settings: AuthSetting[], fallback: unknown = ["magic_code"]) {
  const existing = settings.find((row) => row.key === "auth_enabled_methods");
  const methods = parseAuthMethods(existing?.value) || parseAuthMethods(fallback) || ["magic_code"];
  return {
    ...(existing || { key: "auth_enabled_methods", updated_at: null }),
    value: JSON.stringify(methods),
  };
}

export async function readAuthMethods(store: AuthMethodsStore, fallback: unknown = ["magic_code"]): Promise<string[]> {
  const settings = await store.find("settings", (row) => row.key === "auth_enabled_methods");
  return JSON.parse(authMethodsSetting(settings, fallback).value);
}

export async function writeAuthMethods(store: AuthMethodsStore, value: unknown) {
  const methods = parseAuthMethods(value);
  if (!methods) return null;
  return store.transact((state) => {
    const existing = state.settings.find((row) => row.key === "auth_enabled_methods");
    if (existing) {
      existing.value = JSON.stringify(methods);
      existing.updated_at = new Date().toISOString();
      return existing;
    }
    const setting = withTimestamps({ id: makeId("setting_"), key: "auth_enabled_methods", value: JSON.stringify(methods) }, { create: true });
    state.settings.push(setting);
    return setting;
  });
}
