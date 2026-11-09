import type { ConsolePrincipal } from '../services/console-authorization.js';

/** Request values stay unknown until the existing domain validators examine them. */
export type ResourceBody = Readonly<Record<string, unknown>>;
export interface ResourceActor extends ConsolePrincipal { id: string }
export type OptionalActor = ResourceActor | null;
export type PathId = string | undefined;
export type QueryOptions = Record<string, string | null>;
export interface ResourceReply { status: number; body: unknown; headers: Record<string, string> }
export interface UsageBucket { spend_usd?: unknown; request_count?: unknown }
export interface UsageResult { buckets: UsageBucket[] }
export interface OAuthAccountView { id?: unknown; [field: string]: unknown }
export interface ImportedAccount { account: OAuthAccountView; overwritten?: boolean; [field: string]: unknown }
export type SubscriptionResult = unknown[] | { subscriptions?: unknown } | null | undefined;

/** Explicit boundary for each existing service operation; no dynamic method bag. */
export interface ResourceService {
  sendVerificationCode(email: unknown, options?: { exposeCode: boolean }): Promise<unknown>;
  verifyCode(email: unknown, code: unknown): Promise<unknown>;
  login(input: ResourceBody): Promise<unknown>;
  verifyTwoFactor(input: ResourceBody): Promise<unknown>;
  register(input: ResourceBody): Promise<unknown>;
  publicAuthMethods(): Promise<string[]>;
  refreshSession(token: string | null): Promise<string>;
  revokeSession(token: string | null): Promise<unknown>;
  me(actor: OptionalActor): Promise<unknown>;
  updateMe(actor: OptionalActor, input: ResourceBody): Promise<unknown>;
  listPlans(actor: OptionalActor, options?: { catalog: boolean }): Promise<unknown>;
  listClients(actor: ResourceActor, options: { includeDeleted: boolean }): Promise<unknown>;
  listClientPage(actor: ResourceActor, options: { includeDeleted: boolean; page: number; limit: number }): Promise<unknown>;
  createClient(actor: ResourceActor, input: ResourceBody): Promise<unknown>;
  getClient(actor: ResourceActor, id: PathId): Promise<unknown>;
  updateClient(actor: ResourceActor, id: PathId, input: ResourceBody): Promise<unknown>;
  deleteClient(actor: ResourceActor, id: PathId): Promise<unknown>;
  setClientStatus(actor: ResourceActor, id: PathId, status: string): Promise<unknown>;
  approveClient(actor: ResourceActor, id: PathId, approved?: boolean): Promise<unknown>;
  rotateClient(actor: ResourceActor, id: PathId): Promise<unknown>;
  listGroups(actor: ResourceActor): Promise<unknown>;
  listLogs(actor: ResourceActor, options: QueryOptions): Promise<unknown>;
  usage(actor: ResourceActor, options: QueryOptions): Promise<UsageResult>;
  billing(actor: ResourceActor): Promise<unknown>;
  listSubscriptions(actor: ResourceActor, options?: { user_id: PathId }): Promise<SubscriptionResult>;
  listPendingOrders(actor: ResourceActor): Promise<unknown>;
  previewSubscription(actor: ResourceActor, input: { plan_id: unknown }): Promise<unknown>;
  subscribe(actor: ResourceActor, input: ResourceBody): Promise<unknown>;
  activateOrder(actor: ResourceActor, input: ResourceBody): Promise<unknown>;
  getOrder(actor: ResourceActor, id: string): Promise<unknown>;
  createGroup(actor: ResourceActor, input: ResourceBody): Promise<unknown>;
  updateGroup(actor: ResourceActor, id: PathId, input: ResourceBody): Promise<unknown>;
  deleteGroup(actor: ResourceActor, id: PathId): Promise<unknown>;
  createPlan(actor: ResourceActor, input: ResourceBody): Promise<unknown>;
  updatePlan(actor: ResourceActor, id: PathId, input: ResourceBody): Promise<unknown>;
  deletePlan(actor: ResourceActor, id: PathId): Promise<unknown>;
  updateSubscription(actor: ResourceActor, id: PathId, input: ResourceBody): Promise<unknown>;
  revokeSubscription(actor: ResourceActor, id: PathId): Promise<unknown>;
  grantSubscription(actor: ResourceActor, id: unknown, input: ResourceBody): Promise<unknown>;
  previewGrantSubscription(actor: ResourceActor, id: PathId, input: ResourceBody): Promise<unknown>;
  adjustQuotaBalance(actor: ResourceActor, id: PathId, input: ResourceBody): Promise<unknown>;
  listUsers(actor: ResourceActor, options: QueryOptions): Promise<unknown>;
  updateUser(actor: ResourceActor, id: PathId, input: ResourceBody): Promise<unknown>;
  setUserStatus(actor: ResourceActor, id: PathId, status: string): Promise<unknown>;
  deleteBannedUser(actor: ResourceActor, id: PathId): Promise<unknown>;
  setUserRole(actor: ResourceActor, id: PathId, role: unknown): Promise<unknown>;
  listVendors(actor: ResourceActor, options: { includeUsage: boolean }): Promise<unknown>;
  createVendor(actor: ResourceActor, input: ResourceBody): Promise<unknown>;
  getUser(id: PathId): Promise<unknown>;
  updateVendor(actor: ResourceActor, id: PathId, input: ResourceBody): Promise<unknown>;
  changeVendorPassword(actor: ResourceActor, id: PathId, password: unknown): Promise<unknown>;
  deleteVendor(actor: ResourceActor, id: PathId): Promise<unknown>;
  vendorUsage(actor: ResourceActor, options: QueryOptions): Promise<unknown>;
  listOAuthAccounts(actor: ResourceActor, options?: QueryOptions): Promise<{ accounts: OAuthAccountView[] }>;
  createOAuthAccount(actor: ResourceActor, input: ResourceBody): Promise<unknown>;
  importOAuthToken(actor: ResourceActor, input: ResourceBody): Promise<ImportedAccount>;
  oauthSummary(actor: ResourceActor): Promise<unknown>;
  oauthEffectiveCapacity(actor: ResourceActor): Promise<unknown>;
  oauthUsageWindows(actor: ResourceActor): Promise<unknown>;
  updateOAuthAccount(actor: ResourceActor, id: PathId, input: ResourceBody): Promise<unknown>;
  deleteOAuthAccount(actor: ResourceActor, id: PathId): Promise<unknown>;
  oauthAction(actor: ResourceActor, id: PathId, action: PathId): Promise<unknown>;
  listProxies(actor: ResourceActor, options: QueryOptions): Promise<unknown>;
  createProxy(actor: ResourceActor, input: ResourceBody): Promise<unknown>;
  updateProxy(actor: ResourceActor, id: PathId, input: ResourceBody): Promise<unknown>;
  deleteProxies(actor: ResourceActor, ids: unknown): Promise<unknown>;
  testProxy(actor: ResourceActor, id: PathId): Promise<unknown>;
  audit(actor: ResourceActor, options: QueryOptions): Promise<unknown>;
  health(): Promise<unknown>;
}

export interface ResourceContext {
  service: ResourceService;
  verb: string;
  p: string[];
  params: URLSearchParams;
  actor: OptionalActor;
  body: ResourceBody;
  token: string | null;
}
export type AuthenticatedResourceContext = Omit<ResourceContext, 'actor'> & { actor: ResourceActor };
