import type { IncomingMessage, ServerResponse } from 'node:http';
import type { ResourceActor, ResourceBody, ResourceService } from './resource-contracts.js';

export type HttpUser = ResourceActor & Record<string, unknown>;
export type HttpResult = unknown;
export type JsonResponse = (response: ServerResponse, status: number, value: unknown, headers?: Record<string, string | number | readonly string[]>) => void;
export type ErrorResponse = (response: ServerResponse, status: number, code: string, message?: unknown, headers?: Record<string, string | number | readonly string[]>) => void;
export type AuthenticatedHandler = (request: IncomingMessage, response: ServerResponse, user: HttpUser, url: URL) => Promise<HttpResult>;
export interface CredentialReply extends Record<string, unknown> { access_token: string }
export interface VerificationReply extends Record<string, unknown> { access_token?: string }
export interface HttpAuthService {
  sendVerificationCode(email: unknown, options: { exposeCode: boolean }): Promise<unknown>;
  verifyCode(email: unknown, code: unknown): Promise<VerificationReply>;
  login(input: { identifier: unknown; password: unknown; kind: 'admin' | 'user' }): Promise<Record<string, unknown>>;
  verifyTwoFactor(input: { challenge_token: unknown; code: unknown }): Promise<Record<string, unknown>>;
  twoFactorEnrollment(actor: HttpUser): Promise<Record<string, unknown>>;
  register(input: ResourceBody): Promise<CredentialReply>;
  refreshSession(token: string | null): Promise<string>;
  revokeSession(token: string): Promise<unknown>;
  updateMe(actor: HttpUser, input: ResourceBody): Promise<unknown>;
}
export interface CommonHttpDependencies {
  json: JsonResponse;
  error: ErrorResponse;
  readJson(request: IncomingMessage): Promise<ResourceBody>;
  backendError(response: ServerResponse, cause: unknown): void;
}
export interface LicenseAccess { allowed: boolean; reason?: string; blocked?: boolean }
export interface AuthHttpDependencies extends CommonHttpDependencies {
  admitAuthRequest(request: IncomingMessage, action: string, identifier: unknown): Promise<number | null>;
  backend: HttpAuthService;
  licenseEnforcementEnabled(): boolean;
  checkLicenseAccess(): Promise<LicenseAccess>;
  readAuthMethods(): Promise<string[]>;
  consoleIdentifier: unknown;
  publicKeyUsage(request: IncomingMessage, response: ServerResponse, url: URL): Promise<HttpResult>;
  setSession(response: ServerResponse, token: string): void;
  clearSession(response: ServerResponse): void;
  token(request: IncomingMessage): string | null;
  current(request: IncomingMessage): Promise<HttpUser | null>;
  requireUser(request: IncomingMessage, response: ServerResponse): Promise<HttpUser | null>;
  publicAuthUser(user: HttpUser): unknown;
  loginKey(request: IncomingMessage, kind: string, identifier: unknown): string;
  loginLimit(key: string): number | null;
  recordLoginFailure(key: string): number | null;
  clearLoginFailures(key: string): void;
}
export interface ClientHttpDependencies extends CommonHttpDependencies {
  backend: Pick<ResourceService, 'listClients' | 'listClientPage' | 'createClient' | 'getClient' | 'updateClient'
    | 'deleteClient' | 'rotateClient' | 'setClientStatus'>;
}
export interface ManagementRecord extends Record<string, unknown> { id?: unknown }
export interface ManagementStore {
  collection(name: 'users' | 'groups'): Promise<ManagementRecord[]>;
  find(name: 'clients', predicate: (row: ManagementRecord) => boolean): Promise<ManagementRecord[]>;
  get(name: 'clients' | 'groups', id: unknown): Promise<ManagementRecord | null>;
  update(name: 'clients', id: string, update: (row: ManagementRecord) => ManagementRecord): Promise<ManagementRecord>;
}
export interface ManagementHttpDependencies extends CommonHttpDependencies {
  store: ManagementStore;
  backend: Pick<ResourceService, 'setUserStatus' | 'deleteBannedUser' | 'setUserRole' | 'approveClient'>;
  publicClient(row: ManagementRecord): Record<string, unknown>;
  withTimestamps(row: ManagementRecord, options: { create: false }): ManagementRecord;
}

export interface ConsoleHttpDependencies extends CommonHttpDependencies {
  auth: AuthHttpDependencies;
  clients: ClientHttpDependencies;
  management: ManagementHttpDependencies;
  requestOrigin(request: IncomingMessage): string | null;
  corsAllowed(request: IncomingMessage, origin: string | null): boolean;
  allowedCorsHeaders(value: string | string[] | undefined): string;
  requireUser(request: IncomingMessage, response: ServerResponse): Promise<HttpUser | null>;
  licenseEnforcementEnabled(): boolean;
  checkLicenseAccess(): Promise<LicenseAccess>;
  billing(request: IncomingMessage, response: ServerResponse, url: URL, user: HttpUser | null): Promise<HttpResult>;
  special: AuthenticatedHandler;
  newBuild: AuthenticatedHandler;
  extended: AuthenticatedHandler;
  monitoring: AuthenticatedHandler;
  consoleUsage: AuthenticatedHandler;
  system: AuthenticatedHandler;
  resources: AuthenticatedHandler;
  prepared?: AuthenticatedHandler;
}

export type ResourceCollection = 'groups' | 'users' | 'vendors' | 'outboundProxies' | 'policyTemplates'
  | 'disguiseTemplates' | 'tlsProfiles' | 'oauthAccounts' | 'clients' | 'sessions';
export interface ResourceStore {
  collection(name: ResourceCollection): Promise<ManagementRecord[]>;
  get(name: ResourceCollection, id: string): Promise<ManagementRecord | null>;
  insert(name: ResourceCollection, value: ManagementRecord): Promise<unknown>;
  remove(name: ResourceCollection, id: string): Promise<unknown>;
  update(name: ResourceCollection, id: string, update: (row: ManagementRecord) => ManagementRecord): Promise<ManagementRecord>;
  transact<T>(update: (state: Record<ResourceCollection, ManagementRecord[]>) => T): Promise<T>;
}
export interface ResourceCapacity { enforced?: boolean; allowed?: boolean; reason?: string; limit?: number }
export type ResourceDefinition = readonly [string, ResourceCollection, (input: ResourceBody) => ManagementRecord];
export interface GenericResourceDependencies extends CommonHttpDependencies {
  definitions: readonly ResourceDefinition[];
  store: ResourceStore;
  backend: {
    createUser(actor: HttpUser, input: ResourceBody): Promise<ManagementRecord>;
    updateUser(actor: HttpUser, id: string, input: ResourceBody): Promise<ManagementRecord>;
    changeUserPassword(actor: HttpUser, id: string, password: unknown): Promise<unknown>;
    deleteBannedUser(actor: HttpUser, id: string): Promise<unknown>;
    createGroup(actor: HttpUser, input: ResourceBody): Promise<ManagementRecord>;
    deleteGroup(actor: HttpUser, id: string): Promise<unknown>;
    updateGroup(actor: HttpUser, id: string, input: ResourceBody): Promise<ManagementRecord>;
  };
  groupView(group: ManagementRecord, accounts: ManagementRecord[], clients: ManagementRecord[]): ManagementRecord;
  exposed(collection: ResourceCollection, rows: ManagementRecord[]): ManagementRecord[];
  withTimestamps(row: ManagementRecord, options: { create: false }): ManagementRecord;
  hashPassword(password: string, options: { allowShort: boolean }): Promise<string>;
  checkLicenseCapacity(kind: 'users', additional: number): Promise<ResourceCapacity>;
  assertLicenseCapacityInState(state: Record<ResourceCollection, ManagementRecord[]>, kind: 'users' | null, limit: number | undefined, additional: number): void;
}

export function errorProperties(cause: unknown): { expose?: unknown; statusCode?: unknown; message?: unknown } {
  if (cause === null || (typeof cause !== 'object' && typeof cause !== 'function')) return {};
  return {
    expose: 'expose' in cause ? cause.expose : undefined,
    statusCode: 'statusCode' in cause ? cause.statusCode : undefined,
    message: 'message' in cause ? cause.message : undefined,
  };
}
