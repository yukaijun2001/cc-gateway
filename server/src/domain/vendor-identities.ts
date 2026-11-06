import { defaultUser, makeId } from "./schema.js";
import { checkLicenseCapacity, assertLicenseCapacityInState } from "./license-service.js";
import { accountPolicyRank as policyRank, defaultAccountPolicy, withEffectiveAccountPolicy } from './account-policy-access.js';

import type { BackendRepository, BackendState, BackendRecord, Actor, ServiceFailure } from '../services/backend-contracts.js';
type Identity = BackendRecord;
interface IdentityState extends BackendState { vendors: Identity[]; outboundProxies: Identity[] }
interface IdentityStore extends Omit<BackendRepository, 'transact'> {
  transact<T>(operation: (state: IdentityState) => T | Promise<T>): Promise<T>;
}
interface IdentityFailure extends BackendRecord { error: unknown; message: unknown }
interface CreateIdentityInput { actor: Actor; input?: Identity; passwordHash?: unknown }
interface UpdateIdentityInput { id: unknown; actor: Actor; patch?: Identity; passwordHash?: unknown }
interface Hierarchy { id: unknown; role: unknown; parentId: unknown; agentId: unknown }
const normalize = (value: unknown) => String(value ?? "").trim().toLowerCase();
const timestamp = () => new Date().toISOString();
const ids = (value: unknown) => Array.isArray(value) ? [...new Set(value.map(String))] : [];
const has = (object: unknown, key: string) => Object.hasOwn(object ?? {}, key);
const identityError = (error: unknown, message: unknown): IdentityFailure => ({ error, message });
const vendorRole = (record: Identity | null | undefined) => record?.vendor_role || "standard";
const isManager = (record: Identity | null | undefined) => record?.role === "vendor" && vendorRole(record) === "admin";
const isAgent = (record: Identity | null | undefined) => record?.role === "vendor" && vendorRole(record) === "agent";
const isVendorOperator = (record: Identity | null | undefined) => isManager(record) || isAgent(record);
const isActive = (record: Identity | null | undefined) => record?.status === "active" && !record.deleted_at;

function activeIdentity(record: Identity | null | undefined) {
  return Boolean(record) && !record?.deleted_at;
}

function identityConflict(state: IdentityState, { id = null, username, email }: { id?: unknown; username?: unknown; email?: unknown }) {
  const records = [...state.users, ...state.vendors].filter((record) => record.id !== id && activeIdentity(record));
  const wantedName = normalize(username);
  const wantedEmail = normalize(email);
  // A deleted supplier releases both identifiers. An active account still
  // blocks creation when either its username or its email is reused, even if
  // the other field is different.
  const usernameTaken = Boolean(wantedName) && records.some((record) => normalize(record.username) === wantedName || normalize(record.email) === wantedName);
  const emailTaken = Boolean(wantedEmail) && records.some((record) => normalize(record.username) === wantedEmail || normalize(record.email) === wantedEmail);
  if (!usernameTaken && !emailTaken) return null;
  const message = usernameTaken && emailTaken
    ? "用户名和邮箱已存在"
    : usernameTaken ? "用户名已存在" : "邮箱已存在";
  return identityError("identity_exists", message);
}

function projectionFromUser(user: Identity, previous: Identity = {}): Identity {
  const { password: _password, password_hash: _passwordHash, password_salt: _passwordSalt, login_kinds: _loginKinds, ...publicIdentity } = user;
  const { password: _oldPassword, password_hash: _oldHash, password_salt: _oldSalt, login_kinds: _oldKinds, ...metadata } = previous;
  return { ...metadata, ...publicIdentity, role: "vendor" };
}

function actorFor(state: IdentityState, actor: Actor) {
  const current = state.users.find((row) => row.id === actor?.id) ?? actor;
  return current && isActive(current) && (current.role === "admin" || isVendorOperator(current))
    ? withEffectiveAccountPolicy(current, [...state.vendors, ...state.users], defaultAccountPolicy(state.settings)) : null;
}

function manageable(actor: Identity, vendor: Identity) {
  if (actor.role === "admin") return true;
  if (isAgent(actor)) return vendor.agent_id === actor.id && vendorRole(vendor) !== "agent";
  return isManager(actor) && vendor.parent_vendor_id === actor.id && vendorRole(vendor) === "standard";
}

function parentFor(state: IdentityState, id: unknown) {
  const parent = state.users.find((row) => row.id === id) ?? state.vendors.find((row) => row.id === id);
  return parent && isManager({ role: "vendor", ...parent }) && isActive(parent) && !parent.parent_vendor_id ? parent : null;
}

function agentFor(state: IdentityState, id: unknown) {
  const agent = state.users.find((row) => row.id === id) ?? state.vendors.find((row) => row.id === id);
  return agent && isAgent({ role: "vendor", ...agent }) && isActive(agent) ? agent : null;
}

function validateHierarchy(state: IdentityState, { id, role, parentId, agentId }: Hierarchy) {
  if (!(["agent", "admin", "standard"] as unknown[]).includes(role)) return identityError("invalid_vendor", "Vendor role must be agent, admin or standard");
  if (role === "agent" && (parentId || agentId)) return identityError("invalid_parent_vendor", "A vendor agent cannot have a parent or an agent");
  if (role === "admin" && parentId) return identityError("invalid_parent_vendor", "Vendor administrators cannot have a parent vendor");
  if (parentId && (parentId === id || !parentFor(state, parentId))) return identityError("invalid_parent_vendor", "Parent must be an active vendor administrator");
  if (agentId && (agentId === id || !agentFor(state, agentId))) return identityError("invalid_agent", "Agent must be an active vendor agent");
  if (role !== "admin" && state.vendors.some((row) => !row.deleted_at && row.parent_vendor_id === id)) {
    return identityError("invalid_parent_vendor", "A vendor with child accounts must remain an administrator");
  }
  if (role !== "agent" && state.vendors.some((row) => !row.deleted_at && row.agent_id === id)) {
    return identityError("invalid_vendor", "A vendor with member accounts must remain an agent");
  }
  return null;
}

function policyPatch(actor: Identity, input: Identity, current: Identity, state: IdentityState): Identity {
  const patch: Identity = {};
  if (has(input, "account_policy_access")) {
    const requested = input.account_policy_access;
    if (requested !== null && policyRank(requested) < 0) return identityError("invalid_vendor", "Invalid account policy access");
    if (actor.role !== "admin" && requested !== null && actor.can_delegate_account_policy !== true) {
      return identityError("forbidden", "Account policy delegation is not enabled");
    }
    if (actor.role !== "admin" && requested !== null && policyRank(requested) > policyRank(actor.effective_account_policy_access)) {
      return identityError("forbidden", "Requested account policy exceeds the parent vendor's access");
    }
    patch.account_policy_access = requested;
  }
  if (has(input, 'account_policy_delegate')) {
    if (typeof input.account_policy_delegate !== 'boolean') return identityError('invalid_vendor', '账号策略委派开关必须是布尔值');
    if (actor.role !== 'admin' && input.account_policy_delegate === true
      && (!isAgent(actor) || actor.can_delegate_account_policy !== true || current.vendor_role !== 'admin')) {
      return identityError('forbidden', '平台管理员未授权你配置子供应商的账号策略权限');
    }
    patch.account_policy_delegate = current.vendor_role === 'standard' ? false : input.account_policy_delegate;
  }
  const effective = withEffectiveAccountPolicy({ ...current, ...patch }, [...state.vendors, ...state.users], defaultAccountPolicy(state.settings));
  for (const key of ['effective_account_policy_access', 'can_view_account_policy', 'can_edit_account_policy', 'can_delegate_account_policy']) patch[key] = effective[key];
  return patch;
}

function resourcePatchError(actor: Identity, input: Identity) {
  if (actor.role === 'admin') return null;
  if (['group_ids', 'cc_template_ids', 'policy_template_ids', 'parent_vendor_id', 'agent_id'].some(key => has(input, key))) {
    return identityError('forbidden', '资源授权和层级归属由平台管理员调整');
  }
  if (has(input, 'can_view_pool_accounts')) {
    if (typeof input.can_view_pool_accounts !== 'boolean') return identityError('invalid_vendor', '账号池可见范围必须是布尔值');
    if (input.can_view_pool_accounts === true && actor.can_view_pool_accounts !== true) return identityError('forbidden', '不能授予超出自身范围的账号池查看权限');
  }
  return null;
}

function recoverUser(vendor: Identity) {
  // Old captured vendor records have no login credential. Preserve their
  // metadata and status; only an explicit reset installs a password.
  return defaultUser({ ...vendor, role: "vendor", vendor_role: vendorRole(vendor), login_kinds: ["user", "admin"], password_hash: vendor.password_hash ?? null });
}

function revokeSessions(state: IdentityState, id: unknown, at: string) {
  for (const session of state.sessions) if (session.user_id === id && !session.revoked_at) session.revoked_at = session.updated_at = at;
}

function visibleProxyIds(state: IdentityState, actor: Identity) {
  return state.outboundProxies.filter((row) => !row.deleted_at && (actor.role === "admin" || row.owner_user_id === actor.id || (ids(row.vendor_ids) as unknown[]).includes(actor.id))).map((row) => row.id);
}

function validateProxyGrant(state: IdentityState, actor: Identity, requested: unknown) {
  if (!Array.isArray(requested)) return identityError("invalid_vendor", "Proxy ids must be an array");
  const available = new Set(visibleProxyIds(state, actor));
  return ids(requested).some((id) => !available.has(id)) ? identityError("forbidden", "Proxy is not available for vendor assignment") : null;
}

function setProxyGrants(state: IdentityState, id: unknown, requestedIds: unknown[], assignOnce: unknown, at: string) {
  const selected = new Set(requestedIds);
  for (const proxy of state.outboundProxies) {
    const grants = ids(proxy.vendor_ids);
    const granted = (grants as unknown[]).includes(id);
    if (selected.has(proxy.id) && !granted) {
      proxy.vendor_ids = [...grants, id];
      if (assignOnce) proxy.assignment_locked = true;
      proxy.updated_at = at;
    } else if (!selected.has(proxy.id) && granted) {
      proxy.vendor_ids = grants.filter((vendorId) => vendorId !== id);
      proxy.updated_at = at;
    }
  }
}

export async function createVendorIdentity(store: IdentityStore, { actor, input = {}, passwordHash }: CreateIdentityInput) {
  // Target parity (probed 2026-10-25): three distinct messages, in this order,
  // and every one of them is a plain `{"error": …}` body.
  const username = String(input?.username ?? "").trim();
  const email = normalize(input?.email);
  if (!username || !email) return identityError("invalid_vendor", "username and email are required");
  if (!passwordHash) return identityError("invalid_vendor", "password is required");
  const capacity = await checkLicenseCapacity(store, "users", 0);
  if (capacity.enforced && !(["active", "license_limit_exceeded"] as unknown[]).includes(capacity.reason)) return identityError(capacity.reason || "license_invalid", "A valid application license is required");
  const id = makeId("vendor_");
  const at = timestamp();
  return store.transact((state) => {
    const currentActor = actorFor(state, actor);
    if (!currentActor) return identityError("forbidden", "Vendor management access required");
    const resourceError = resourcePatchError(currentActor, input);
    if (resourceError) return resourceError;
    try { if (capacity.enforced) assertLicenseCapacityInState(state, "users", capacity.limit, 1); }
    catch (cause) { const failure = cause as ServiceFailure; return identityError(failure.code || "license_limit_exceeded", failure.message); }
    const conflict = identityConflict(state, { username, email });
    if (conflict) return conflict;
    const admin = currentActor.role === "admin";
    const agentActor = isAgent(currentActor);
    const requestedRole = input.vendor_role ?? "standard";
    const role = admin ? requestedRole : agentActor ? requestedRole === "admin" ? "admin" : "standard" : "standard";
    const parentId = admin ? role === "admin" || role === "agent" ? null : input.parent_vendor_id || null : agentActor ? null : currentActor.id;
    const agentId = role === "agent" ? null : admin ? input.agent_id || null : agentActor ? currentActor.id : currentActor.agent_id ?? null;
    const hierarchyError = validateHierarchy(state, { id, role, parentId, agentId });
    if (hierarchyError) return hierarchyError;
    const actorVendor = state.vendors.find((row) => row.id === currentActor.id) ?? {};
    const inherited = { ...actorVendor, ...currentActor };
    const identity: Identity = { id, role: 'vendor', vendor_role: role, parent_vendor_id: parentId, agent_id: agentId,
      status: 'active', account_policy_access: null, account_policy_delegate: false };
    const policy = policyPatch(currentActor, input, identity, state);
    if (policy.error) return policy;
    const proxyIds = admin ? ids(input.proxy_ids) : visibleProxyIds(state, currentActor);
    const proxyError = admin && has(input, "proxy_ids") ? validateProxyGrant(state, currentActor, input.proxy_ids) : null;
    if (proxyError) return proxyError;
    const user = defaultUser({
      id, username, email, role: "vendor", vendor_role: role, parent_vendor_id: parentId, agent_id: agentId,
      status: "active", login_kinds: ["user", "admin"], password_hash: passwordHash, permissions: [],
      can_view_pool_accounts: has(input, 'can_view_pool_accounts') ? input.can_view_pool_accounts === true : !admin && inherited.can_view_pool_accounts === true,
      account_policy_access: admin ? input.account_policy_access ?? null : has(input, "account_policy_access") ? input.account_policy_access : null,
      // The supplier console exposes the delegation switch for administrators
      // and agents. A vendor agent may only pass the grant on when it holds
      // the delegation capability itself (`account_policy_delegate`).
      account_policy_delegate: role !== "standard" && input.account_policy_delegate === true
        && (admin || (agentActor && currentActor.account_policy_delegate === true)),
      group_ids: ids(admin ? input.group_ids : inherited.group_ids),
      cc_template_ids: ids(admin ? input.cc_template_ids : inherited.cc_template_ids),
      policy_template_ids: ids(admin ? input.policy_template_ids : inherited.policy_template_ids),
      proxy_ids: proxyIds, proxy_assign_once: admin && input.proxy_assign_once === true,
      ...policy, created_at: at, updated_at: at,
    });
    if (role === "standard") user.account_policy_delegate = user.can_delegate_account_policy = false;
    state.users.push(user);
    const vendor = projectionFromUser(user);
    state.vendors.push(vendor);
    setProxyGrants(state, id, proxyIds, user.proxy_assign_once, at);
    return { user, vendor };
  });
}

export async function updateVendorIdentity(store: IdentityStore, { id, patch = {}, actor, passwordHash }: UpdateIdentityInput) {
  const at = timestamp();
  // Read the signed limit outside the store transaction. The state transition
  // and count assertion below remain atomic against the transaction snapshot.
  // Fetching this even for ordinary edits is cheap (online status is cached),
  // while applying it only when a billable user is newly activated keeps
  // over-limit customers able to edit/deactivate accounts for recovery.
  const capacity = await checkLicenseCapacity(store, "users", 0);
  return store.transact((state) => {
    const currentActor = actorFor(state, actor);
    if (!currentActor) return identityError("forbidden", "Vendor management access required");
    const vendorIndex = state.vendors.findIndex((row) => row.id === id && !row.deleted_at);
    const vendor = state.vendors[vendorIndex];
    if (!vendor || !manageable(currentActor, vendor)) return identityError("not_found", "Vendor not found");
    const userIndex = state.users.findIndex((row) => row.id === id);
    const current = userIndex < 0 ? recoverUser(vendor) : state.users[userIndex]!;
    if (current.role !== "vendor") return identityError("identity_conflict", "Vendor identity conflicts with another account");
    const resourceError = resourcePatchError(currentActor, patch);
    if (resourceError) return resourceError;
    const next = { ...current };
    if (has(patch, "email")) {
      next.email = normalize(patch.email);
      if (!next.email) return identityError("invalid_email", "Email is required");
    }
    const conflict = identityConflict(state, { id, username: next.username, email: next.email });
    if (conflict) return conflict;
    if (has(patch, "status") && !(["active", "suspended"] as unknown[]).includes(patch.status)) return identityError("invalid_status", "Status must be active or suspended");
    const admin = currentActor.role === "admin";
    if (admin) {
      for (const key of ["vendor_role", "parent_vendor_id", "agent_id", "can_view_pool_accounts", "proxy_assign_once"]) if (has(patch, key)) next[key] = patch[key];
      for (const key of ["group_ids", "cc_template_ids", "policy_template_ids"]) if (has(patch, key)) {
        if (!Array.isArray(patch[key])) return identityError("invalid_vendor", `${key} must be an array`);
        next[key] = ids(patch[key]);
      }
      next.vendor_role = vendorRole(next);
      next.parent_vendor_id = next.parent_vendor_id || null;
      next.agent_id = next.agent_id || null;
      // Target copy: "子供应商跟随上级的归属；要调整请修改它的供应商管理员。"
      if (next.vendor_role === "standard" && next.parent_vendor_id) {
        const parent = state.vendors.find((row) => row.id === next.parent_vendor_id && !row.deleted_at);
        next.agent_id = parent?.agent_id ?? null;
      }
      if (next.vendor_role === "agent") { next.parent_vendor_id = null; next.agent_id = null; }
      const hierarchyError = validateHierarchy(state, { id, role: next.vendor_role, parentId: next.parent_vendor_id, agentId: next.agent_id });
      if (hierarchyError) return hierarchyError;
    } else {
      if (has(patch, 'vendor_role') && patch.vendor_role !== vendorRole(current)) {
        if (!isAgent(currentActor) || !['admin', 'standard'].includes(String(patch.vendor_role))) return identityError('forbidden', '只能管理直属供应商的角色');
        next.vendor_role = patch.vendor_role;
        const hierarchyError = validateHierarchy(state, { id, role: next.vendor_role, parentId: next.parent_vendor_id, agentId: next.agent_id });
        if (hierarchyError) return hierarchyError;
      }
      if (has(patch, 'can_view_pool_accounts')) next.can_view_pool_accounts = patch.can_view_pool_accounts;
    }
    const policy = policyPatch(currentActor, patch, next, state);
    if (policy.error) return policy;
    Object.assign(next, policy);
    if (vendorRole(next) === "standard") next.account_policy_delegate = next.can_delegate_account_policy = false;
    if (has(patch, "proxy_ids")) {
      const proxyError = validateProxyGrant(state, currentActor, patch.proxy_ids);
      if (proxyError) return proxyError;
      next.proxy_ids = ids(patch.proxy_ids);
    }
    if (has(patch, "proxy_assign_once")) next.proxy_assign_once = patch.proxy_assign_once === true;
    if (has(patch, "status")) next.status = patch.status;
    if (passwordHash) next.password_hash = passwordHash;
    next.updated_at = at;
    // Validation has finished before the first mutation, so errors never
    // leave a half-updated identity or partially applied proxy grants.
    const billable = (row: Identity | null | undefined) => !row?.deleted_at && !["banned", "suspended", "disabled", "deleted", "inactive"].includes(String(row?.status || "active").toLowerCase());
    const previouslyBillable = userIndex >= 0 && billable(current);
    if (!previouslyBillable && billable(next) && capacity.enforced) {
      if (!(["active", "license_limit_exceeded"] as unknown[]).includes(capacity.reason)) {
        return identityError(capacity.reason || "license_invalid", "A valid application license is required");
      }
      try { assertLicenseCapacityInState(state, "users", capacity.limit, 1); }
      catch (cause) { const failure = cause as ServiceFailure; return identityError(failure.code || "license_limit_exceeded", failure.message); }
    }
    if (userIndex < 0) state.users.push(next);
    else state.users[userIndex] = next;
    state.vendors[vendorIndex] = projectionFromUser(next, vendor);
    // A supplier follows its administrator when a platform administrator
    // assigns that administrator to a different agent in the edit dialog.
    if (admin && vendorRole(next) === "admin" && has(patch, "agent_id")) {
      const childIds = new Set([...state.users, ...state.vendors]
        .filter((row) => !row.deleted_at && row.parent_vendor_id === id).map((row) => row.id));
      for (const row of [...state.users, ...state.vendors]) {
        if (!row.deleted_at && childIds.has(row.id) && (row.agent_id ?? null) !== next.agent_id) {
          row.agent_id = next.agent_id;
          row.updated_at = at;
        }
      }
    }
    if (has(patch, "proxy_ids")) setProxyGrants(state, id, next.proxy_ids as unknown[], next.proxy_assign_once, at);
    // Target UI: changing an agent's status offers "同时停用/启用名下全部供应商".
    let membersUpdated = 0;
    if (has(patch, "status") && vendorRole(next) === "agent" && patch.apply_status_to_members === true) {
      const memberIds = new Set(state.vendors.filter((row) => !row.deleted_at && row.agent_id === id).map((row) => row.id));
      for (const row of state.vendors) if (memberIds.has(row.id)) row.status = next.status, row.updated_at = at, membersUpdated++;
      for (const row of state.users) if (memberIds.has(row.id)) row.status = next.status, row.updated_at = at;
    }
    if (passwordHash || next.status !== "active") revokeSessions(state, id, at);
    return { user: next, vendor: state.vendors[vendorIndex], members_updated: membersUpdated };
  });
}

export async function deleteVendorIdentity(store: IdentityStore, { id, actor }: { id: unknown; actor: Actor }) {
  const at = timestamp();
  return store.transact((state) => {
    const currentActor = actorFor(state, actor);
    if (!currentActor) return identityError("forbidden", "Vendor management access required");
    const vendorIndex = state.vendors.findIndex((row) => row.id === id && !row.deleted_at);
    const vendor = state.vendors[vendorIndex];
    if (!vendor || !manageable(currentActor, vendor)) return identityError("not_found", "Vendor not found");
    const userIndex = state.users.findIndex((row) => row.id === id);
    const user = userIndex < 0 ? recoverUser(vendor) : state.users[userIndex]!;
    if (user.role !== "vendor") return identityError("identity_conflict", "Vendor identity conflicts with another account");
    // Counters mirrored from the target's DELETE envelope (probed 2026-10-25):
    // every grant the vendor held is revoked, and owned resources are released.
    const counts: { released_accounts: number; released_proxies: number; revoked_group_grants: number; revoked_policy_template_grants: number; revoked_cc_template_grants: number; revoked_proxy_grants: number; released_members?: number } = {
      released_accounts: 0,
      released_proxies: 0,
      revoked_group_grants: ids(vendor.group_ids).length,
      revoked_policy_template_grants: ids(vendor.policy_template_ids).length,
      revoked_cc_template_grants: ids(vendor.cc_template_ids).length,
      revoked_proxy_grants: 0,
    };
    const deleted = { ...user, status: "disabled", deleted_at: at, updated_at: at };
    const deletedVendor = projectionFromUser({ ...deleted, status: "deleted" }, vendor);
    // Delete both login and vendor records by ID. Keep the returned tombstone
    // only as the in-memory result; historical billing rows retain their IDs.
    state.users = state.users.filter((row) => row.id !== id);
    state.vendors = state.vendors.filter((row) => row.id !== id);
    revokeSessions(state, id, at);
    // Keep API-key records for historical accounting, but prevent further use.
    for (const client of state.clients || []) if (client.owner_user_id === id && !client.deleted_at && ["active", "pending"].includes(String(client.status))) {
      client.status = "suspended";
      client.updated_at = at;
    }
    for (const account of state.oauthAccounts) if (account.owner_user_id === id) account.owner_user_id = null, account.updated_at = at, counts.released_accounts++;
    for (const proxy of state.outboundProxies) {
      if (proxy.owner_user_id === id) proxy.owner_user_id = null, proxy.updated_at = at, counts.released_proxies++;
      if ((ids(proxy.vendor_ids) as unknown[]).includes(id)) {
        proxy.vendor_ids = ids(proxy.vendor_ids).filter((vendorId) => vendorId !== id);
        proxy.updated_at = at;
        counts.revoked_proxy_grants++;
      }
    }
    // Direct children of a removed manager lose both attributions. Members of
    // a removed agent lose only that agent; their surviving manager remains.
    // Collect IDs first so both identity projections are updated together.
    const identities = [...state.users, ...state.vendors];
    const children = new Set(identities.filter((row) => row.parent_vendor_id === id).map((row) => row.id));
    const agentMembers = new Set(identities.filter((row) => row.agent_id === id).map((row) => row.id));
    const released = new Set([...children, ...agentMembers]);
    for (const row of identities) {
      if (!released.has(row.id)) continue;
      if (children.has(row.id)) row.parent_vendor_id = null;
      row.agent_id = null;
      row.updated_at = at;
    }
    counts.released_members = released.size;
    return { user: deleted, vendor: deletedVendor, counts };
  });
}

/**
 * POST /admin/vendors/agent-assignment
 * Target contract (from the shipped supplier-console bundle):
 *   body     { vendor_ids: string[], agent_id: string | null }
 *   response { changed: number, children_followed: number }
 *   toast    `已调整 ${changed} 个供应商的归属，${children_followed} 个子供应商随上级一起调整`
 * The console refuses a batch that contains an agent or a child vendor
 * ("子供应商和总代理不能单独调整归属，选中它们时整批不会保存"), so the
 * server rejects the whole batch instead of writing a partial result.
 */
export async function assignVendorsToAgent(store: IdentityStore, { actor, vendorIds = [], agentId = null }: { actor: Actor; vendorIds?: unknown; agentId?: unknown }) {
  const at = timestamp();
  const requested = ids(vendorIds);
  return store.transact((state) => {
    const currentActor = actorFor(state, actor);
    if (!currentActor) return identityError("forbidden", "Vendor management access required");
    if (!requested.length) return identityError("invalid_vendor", "vendor_ids are required");
    const targetAgentId = agentId == null || agentId === "" ? null : String(agentId);
    if (targetAgentId && !agentFor(state, targetAgentId)) return identityError("invalid_agent", "Agent must be an active vendor agent");
    if (currentActor.role !== "admin" && targetAgentId !== currentActor.id && targetAgentId !== null) {
      return identityError("forbidden", "Agents may only assign their own members");
    }
    const selected = requested.map((id) => state.vendors.find((row) => row.id === id && !row.deleted_at));
    if (selected.some((row) => !row)) return identityError("not_found", "Vendor not found");
    if (selected.some((row) => vendorRole(row) === "agent")) {
      return identityError("invalid_vendor", "Agent vendors cannot be reassigned individually");
    }
    if (selected.some((row) => row!.parent_vendor_id)) {
      return identityError("invalid_parent_vendor", "Child vendors follow their administrator and cannot be reassigned individually");
    }
    if (currentActor.role !== "admin" && selected.some((row) => row!.agent_id !== currentActor.id)) {
      return identityError("forbidden", "Vendor is outside your roster");
    }
    let changed = 0;
    let childrenFollowed = 0;
    for (const selectedVendor of selected) {
      const vendor = selectedVendor!;
      if ((vendor.agent_id ?? null) === targetAgentId) continue;
      vendor.agent_id = targetAgentId;
      vendor.updated_at = at;
      changed++;
      for (const child of state.vendors) {
        if (child.deleted_at || child.parent_vendor_id !== vendor.id) continue;
        if ((child.agent_id ?? null) === targetAgentId) continue;
        child.agent_id = targetAgentId;
        child.updated_at = at;
        childrenFollowed++;
      }
      const user = state.users.find((row) => row.id === vendor.id);
      if (user) { user.agent_id = targetAgentId; user.updated_at = at; }
      for (const child of state.vendors) {
        const childUser = child.parent_vendor_id === vendor.id ? state.users.find((row) => row.id === child.id) : null;
        if (childUser) { childUser.agent_id = child.agent_id; childUser.updated_at = at; }
      }
    }
    return { changed, children_followed: childrenFollowed };
  });
}
