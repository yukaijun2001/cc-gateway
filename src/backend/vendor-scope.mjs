/** Ownership scope shared by the supplier account, archive, and usage APIs. */
export async function vendorOwnerIds(store, user) {
  const owners = new Set(user?.id ? [user.id] : []);
  if (user?.role !== 'vendor') return owners;
  const vendors = await store.collection('vendors');
  if (user.vendor_role === 'agent') {
    // 总代理看自己名下的供应商管理员和普通供应商，而不是只看自己这一行。
    const members = vendors.filter((vendor) => !vendor.deleted_at && vendor.agent_id === user.id);
    for (const vendor of members) owners.add(vendor.id);
    const memberIds = new Set(members.map((vendor) => vendor.id));
    for (const vendor of vendors) {
      if (!vendor.deleted_at && memberIds.has(vendor.parent_vendor_id)) owners.add(vendor.id);
    }
    return owners;
  }
  if (user.vendor_role !== 'admin') return owners;
  for (const vendor of vendors) {
    if (!vendor.deleted_at && vendor.parent_vendor_id === user.id) owners.add(vendor.id);
  }
  return owners;
}

export function rowOwnerId(row, accountOwners = new Map()) {
  const accountId = row?.account_id || row?.oauth_account_id;
  return accountId ? (accountOwners.get(accountId) ?? null) : (row?.user_id ?? null);
}
