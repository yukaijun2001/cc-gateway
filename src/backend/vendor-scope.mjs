/** Ownership scope shared by the supplier account, archive, and usage APIs. */
export async function vendorOwnerIds(store, user) {
  const owners = new Set(user?.id ? [user.id] : []);
  if (user?.role !== 'vendor' || user.vendor_role !== 'admin') return owners;
  for (const vendor of await store.collection('vendors')) {
    if (!vendor.deleted_at && vendor.parent_vendor_id === user.id) owners.add(vendor.id);
  }
  return owners;
}

export function rowOwnerId(row, accountOwners = new Map()) {
  const accountId = row?.account_id || row?.oauth_account_id;
  return accountId ? (accountOwners.get(accountId) ?? null) : (row?.user_id ?? null);
}
