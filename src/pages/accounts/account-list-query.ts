/**
 * Query string of the account pool list request. The page and the boot-time
 * read (api/console-boot-reads.ts) both build it here, so a console opened on
 * /admin/accounts can start the default list request before the page code has
 * loaded and the page takes that response over instead of asking again.
 */
export const accountPageSize = 20;

export interface AccountListQuery {
  page: number;
  pageSize: number;
  search?: string;
  createdFrom?: string;
  createdTo?: string;
  group?: string;
  owner?: string;
  status: string;
  recoveryWindow: string;
  fableRecoveryWindow: string;
  sort?: { key: string; direction: string } | null;
}

export function accountListQuery(input: AccountListQuery): string {
  const query = new URLSearchParams('page_mode=1');
  query.set('page', String(input.page));
  query.set('page_size', String(input.pageSize));
  if (input.search) query.set('query', input.search);
  if (input.createdFrom) query.set('created_from', input.createdFrom);
  if (input.createdTo) query.set('created_to', input.createdTo);
  if (input.group) query.set('group', input.group);
  if (input.owner) query.set('owner', input.owner);
  query.set('status', input.status);
  query.set('recovery_window', input.recoveryWindow);
  query.set('fable_recovery_window', input.fableRecoveryWindow);
  query.set('sort', input.sort?.key ?? 'today_cost');
  query.set('direction', input.sort?.direction ?? 'desc');
  return query.toString();
}

/** The list the page requests when opened with no filters (its initial state). */
export function defaultAccountListPath(): string {
  return `/admin/oauth-accounts?${accountListQuery({ page: 1, pageSize: accountPageSize, status: 'all', recoveryWindow: 'all', fableRecoveryWindow: 'all' })}`;
}
