import { defaultUser, makeId } from "./schema.mjs";
import { checkLicenseCapacity, assertLicenseCapacityInState } from "./license-service.mjs";

const normalize = (value) => String(value ?? "").trim().toLowerCase();
const timestamp = () => new Date().toISOString();
const ids = (value) => Array.isArray(value) ? [...new Set(value.map(String))] : [];
const has = (object, key) => Object.hasOwn(object ?? {}, key);
const policyRank = (value) => ({ hidden: 0, view: 1, edit: 2 })[value] ?? -1;
const identityError = (error, message) => ({ error, message });
const vendorRole = (record) => record?.vendor_role || "standard";
const isManager = (record) => record?.role === "vendor" && vendorRole(record) === "admin";
const isActive = (record) => record?.status === "active" && !record.deleted_at;

function identityConflict(state, { id = null, username, email }) {
  const names = new Set([normalize(username), normalize(email)].filter(Boolean));
  return [...state.users, ...state.vendors].find((record) => record.id !== id && (
    names.has(normalize(record.username)) || names.has(normalize(record.email))
  )) ?? null;
}

function projectionFromUser(user, previous = {}) {
  const { password: _password, password_hash: _passwordHash, password_salt: _passwordSalt, login_kinds: _loginKinds, ...publicIdentity } = user;
  const { password: _oldPassword, password_hash: _oldHash, password_salt: _oldSalt, login_kinds: _oldKinds, ...metadata } = previous;
  return { ...metadata, ...publicIdentity, role: "vendor" };
}

function actorFor(state, actor) {
  const current = state.users.find((row) => row.id === actor?.id) ?? actor;
  return current && isActive(current) && (current.role === "admin" || isManager(current)) ? current : null;
}

function manageable(actor, vendor) {
  return actor.role === "admin" || (isManager(actor) && vendor.parent_vendor_id === actor.id && vendorRole(vendor) === "standard");
}

function parentFor(state, id) {
  const parent = state.users.find((row) => row.id === id) ?? state.vendors.find((row) => row.id === id);
  return parent && isManager({ role: "vendor", ...parent }) && isActive(parent) && !parent.parent_vendor_id ? parent : null;
}

function validateHierarchy(state, { id, role, parentId }) {
  if (!["admin", "standard"].includes(role)) return identityError("invalid_vendor", "Vendor role must be admin or standard");
  if (role === "admin" && parentId) return identityError("invalid_parent_vendor", "Vendor administrators cannot have a parent vendor");
  if (parentId && (parentId === id || !parentFor(state, parentId))) return identityError("invalid_parent_vendor", "Parent must be an active vendor administrator");
  if (role !== "admin" && state.vendors.some((row) => !row.deleted_at && row.parent_vendor_id === id)) {
    return identityError("invalid_parent_vendor", "A vendor with child accounts must remain an administrator");
  }
  return null;
}

function policyPatch(actor, input, current = {}) {
  const patch = {};
  if (has(input, "account_policy_access")) {
    const requested = input.account_policy_access;
    if (requested !== null && policyRank(requested) < 0) return identityError("invalid_vendor", "Invalid account policy access");
    if (actor.role !== "admin" && (actor.account_policy_delegate !== true && actor.can_delegate_account_policy !== true)) {
      return identityError("forbidden", "Account policy delegation is not enabled");
    }
    if (actor.role !== "admin" && requested !== null && policyRank(requested) > policyRank(actor.account_policy_access)) {
      return identityError("forbidden", "Requested account policy exceeds the parent vendor's access");
    }
    patch.account_policy_access = requested;
  }
  if (actor.role === "admin" && has(input, "account_policy_delegate")) patch.account_policy_delegate = input.account_policy_delegate === true;
  const policy = has(patch, "account_policy_access") ? patch.account_policy_access : current.account_policy_access;
  const effectivePolicy = policy ?? current.effective_account_policy_access ?? (actor.role === "admin" ? "hidden" : actor.account_policy_access) ?? "hidden";
  patch.can_view_account_policy = policyRank(effectivePolicy) >= policyRank("view");
  patch.can_edit_account_policy = policyRank(effectivePolicy) >= policyRank("edit");
  patch.can_delegate_account_policy = Boolean(patch.account_policy_delegate ?? current.account_policy_delegate);
  return patch;
}

function recoverUser(vendor) {
  // Old captured vendor records have no login credential. Preserve their
  // metadata and status; only an explicit reset installs a password.
  return defaultUser({ ...vendor, role: "vendor", vendor_role: vendorRole(vendor), login_kinds: ["user", "admin"], password_hash: vendor.password_hash ?? null });
}

function revokeSessions(state, id, at) {
  for (const session of state.sessions) if (session.user_id === id && !session.revoked_at) session.revoked_at = session.updated_at = at;
}

function visibleProxyIds(state, actor) {
  return state.outboundProxies.filter((row) => !row.deleted_at && (actor.role === "admin" || row.owner_user_id === actor.id || ids(row.vendor_ids).includes(actor.id))).map((row) => row.id);
}

function validateProxyGrant(state, actor, requested) {
  if (!Array.isArray(requested)) return identityError("invalid_vendor", "Proxy ids must be an array");
  const available = new Set(visibleProxyIds(state, actor));
  return ids(requested).some((id) => !available.has(id)) ? identityError("forbidden", "Proxy is not available for vendor assignment") : null;
}

function setProxyGrants(state, id, requestedIds, assignOnce, at) {
  const selected = new Set(requestedIds);
  for (const proxy of state.outboundProxies) {
    const grants = ids(proxy.vendor_ids);
    const granted = grants.includes(id);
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

export async function createVendorIdentity(store, { actor, input = {}, passwordHash }) {
  // Target parity (probed 2026-10-25): three distinct messages, in this order,
  // and every one of them is a plain `{"error": …}` body.
  const username = String(input?.username ?? "").trim();
  const email = normalize(input?.email);
  if (!username || !email) return identityError("invalid_vendor", "username and email are required");
  if (!passwordHash) return identityError("invalid_vendor", "password is required");
  const capacity = await checkLicenseCapacity(store, "users", 0);
  if (capacity.enforced && !["active", "license_limit_exceeded"].includes(capacity.reason)) return identityError(capacity.reason || "license_invalid", "A valid application license is required");
  const id = makeId("vendor_");
  const at = timestamp();
  return store.transact((state) => {
    const currentActor = actorFor(state, actor);
    if (!currentActor) return identityError("forbidden", "Vendor management access required");
    try { if (capacity.enforced) assertLicenseCapacityInState(state, "users", capacity.limit, 1); }
    catch (cause) { return identityError(cause.code || "license_limit_exceeded", cause.message); }
    // Target body (probed 2026-10-25): 409 {"error":"username or email already exists"}
    if (identityConflict(state, { username, email })) return identityError("identity_exists", "username or email already exists");
    const admin = currentActor.role === "admin";
    const role = admin ? input.vendor_role ?? "standard" : "standard";
    const parentId = admin ? role === "admin" ? null : input.parent_vendor_id || null : currentActor.id;
    const hierarchyError = validateHierarchy(state, { id, role, parentId });
    if (hierarchyError) return hierarchyError;
    const actorVendor = state.vendors.find((row) => row.id === currentActor.id) ?? {};
    const inherited = { ...actorVendor, ...currentActor };
    const policy = policyPatch(currentActor, input, { account_policy_access: admin ? "hidden" : null, effective_account_policy_access: currentActor.account_policy_access, account_policy_delegate: false });
    if (policy.error) return policy;
    const proxyIds = admin ? ids(input.proxy_ids) : visibleProxyIds(state, currentActor);
    const proxyError = admin && has(input, "proxy_ids") ? validateProxyGrant(state, currentActor, input.proxy_ids) : null;
    if (proxyError) return proxyError;
    const user = defaultUser({
      id, username, email, role: "vendor", vendor_role: role, parent_vendor_id: parentId,
      status: "active", login_kinds: ["user", "admin"], password_hash: passwordHash, permissions: [],
      can_view_pool_accounts: admin ? input.can_view_pool_accounts === true : inherited.can_view_pool_accounts === true,
      account_policy_access: admin ? input.account_policy_access ?? null : has(input, "account_policy_access") ? input.account_policy_access : null,
      account_policy_delegate: admin && role === "admin" && input.account_policy_delegate === true,
      group_ids: ids(admin ? input.group_ids : inherited.group_ids),
      cc_template_ids: ids(admin ? input.cc_template_ids : inherited.cc_template_ids),
      policy_template_ids: ids(admin ? input.policy_template_ids : inherited.policy_template_ids),
      proxy_ids: proxyIds, proxy_assign_once: admin && input.proxy_assign_once === true,
      ...policy, created_at: at, updated_at: at,
    });
    if (role !== "admin") user.account_policy_delegate = user.can_delegate_account_policy = false;
    state.users.push(user);
    const vendor = projectionFromUser(user);
    state.vendors.push(vendor);
    setProxyGrants(state, id, proxyIds, user.proxy_assign_once, at);
    return { user, vendor };
  });
}

export async function updateVendorIdentity(store, { id, patch = {}, actor, passwordHash }) {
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
    const current = userIndex < 0 ? recoverUser(vendor) : state.users[userIndex];
    if (current.role !== "vendor") return identityError("identity_conflict", "Vendor identity conflicts with another account");
    const next = { ...current };
    if (has(patch, "email")) {
      next.email = normalize(patch.email);
      if (!next.email) return identityError("invalid_email", "Email is required");
    }
    if (identityConflict(state, { id, username: next.username, email: next.email })) return identityError("identity_exists", "Username or email is already registered");
    if (has(patch, "status") && !["active", "suspended"].includes(patch.status)) return identityError("invalid_status", "Status must be active or suspended");
    const admin = currentActor.role === "admin";
    if (admin) {
      for (const key of ["vendor_role", "parent_vendor_id", "can_view_pool_accounts", "proxy_assign_once"]) if (has(patch, key)) next[key] = patch[key];
      for (const key of ["group_ids", "cc_template_ids", "policy_template_ids"]) if (has(patch, key)) {
        if (!Array.isArray(patch[key])) return identityError("invalid_vendor", `${key} must be an array`);
        next[key] = ids(patch[key]);
      }
      next.vendor_role = vendorRole(next);
      next.parent_vendor_id = next.parent_vendor_id || null;
      const hierarchyError = validateHierarchy(state, { id, role: next.vendor_role, parentId: next.parent_vendor_id });
      if (hierarchyError) return hierarchyError;
    }
    const policy = policyPatch(currentActor, patch, next);
    if (policy.error) return policy;
    Object.assign(next, policy);
    if (vendorRole(next) !== "admin") next.account_policy_delegate = next.can_delegate_account_policy = false;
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
    const billable = (row) => !row?.deleted_at && !["banned", "suspended", "disabled", "deleted", "inactive"].includes(String(row?.status || "active").toLowerCase());
    const previouslyBillable = userIndex >= 0 && billable(current);
    if (!previouslyBillable && billable(next) && capacity.enforced) {
      if (!["active", "license_limit_exceeded"].includes(capacity.reason)) {
        return identityError(capacity.reason || "license_invalid", "A valid application license is required");
      }
      try { assertLicenseCapacityInState(state, "users", capacity.limit, 1); }
      catch (cause) { return identityError(cause.code || "license_limit_exceeded", cause.message); }
    }
    if (userIndex < 0) state.users.push(next);
    else state.users[userIndex] = next;
    state.vendors[vendorIndex] = projectionFromUser(next, vendor);
    if (has(patch, "proxy_ids")) setProxyGrants(state, id, next.proxy_ids, next.proxy_assign_once, at);
    if (passwordHash || next.status !== "active") revokeSessions(state, id, at);
    return { user: next, vendor: state.vendors[vendorIndex] };
  });
}

export async function deleteVendorIdentity(store, { id, actor }) {
  const at = timestamp();
  return store.transact((state) => {
    const currentActor = actorFor(state, actor);
    if (!currentActor) return identityError("forbidden", "Vendor management access required");
    const vendorIndex = state.vendors.findIndex((row) => row.id === id && !row.deleted_at);
    const vendor = state.vendors[vendorIndex];
    if (!vendor || !manageable(currentActor, vendor)) return identityError("not_found", "Vendor not found");
    const userIndex = state.users.findIndex((row) => row.id === id);
    const user = userIndex < 0 ? recoverUser(vendor) : state.users[userIndex];
    if (user.role !== "vendor") return identityError("identity_conflict", "Vendor identity conflicts with another account");
    // Counters mirrored from the target's DELETE envelope (probed 2026-10-25):
    // every grant the vendor held is revoked, and owned resources are released.
    const counts = {
      released_accounts: 0,
      released_proxies: 0,
      revoked_group_grants: ids(vendor.group_ids).length,
      revoked_policy_template_grants: ids(vendor.policy_template_ids).length,
      revoked_cc_template_grants: ids(vendor.cc_template_ids).length,
      revoked_proxy_grants: 0,
    };
    const deleted = { ...user, status: "disabled", deleted_at: at, updated_at: at };
    if (userIndex < 0) state.users.push(deleted);
    else state.users[userIndex] = deleted;
    state.vendors[vendorIndex] = projectionFromUser({ ...deleted, status: "deleted" }, vendor);
    revokeSessions(state, id, at);
    for (const account of state.oauthAccounts) if (account.owner_user_id === id) account.owner_user_id = null, account.updated_at = at, counts.released_accounts++;
    for (const proxy of state.outboundProxies) {
      if (proxy.owner_user_id === id) proxy.owner_user_id = null, proxy.updated_at = at, counts.released_proxies++;
      if (ids(proxy.vendor_ids).includes(id)) {
        proxy.vendor_ids = ids(proxy.vendor_ids).filter((vendorId) => vendorId !== id);
        proxy.updated_at = at;
        counts.revoked_proxy_grants++;
      }
    }
    return { user: deleted, vendor: state.vendors[vendorIndex], counts };
  });
}
