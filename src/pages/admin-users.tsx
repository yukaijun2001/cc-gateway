import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { useConsoleHydration, useConsoleRefresh } from '../api/use-console-read.ts';
import type { ComponentType, ReactNode } from 'react';
import { clientResources, groupResources, userResources } from '../api/resources.ts';
import type { ClientRecord } from '../api/clients.ts';
import type { GroupRecord } from '../api/groups.ts';
import type { UserRecord } from '../api/users.ts';
import { ConsoleButton } from '../components/console-buttons.tsx';
import { ConsoleBadge, ConsoleInput, ConsoleSelect, ConsoleToolbar, FieldLabel } from '../components/console-controls.tsx';
import { LoadError, Skeleton, SkeletonText } from '../components/skeleton.tsx';

export const USERS_PAGE_SIZE = 50;
export interface UserWithClients extends UserRecord { clients?: ClientRecord[] | null }
export interface UserToast { message: string; tone: string }
export interface UserEditorProps {
  user: UserWithClients;
  onClose(): void;
  onChange(): void;
  onError?(message: string): void;
}
export interface UserClientRowProps {
  user: UserWithClients;
  groups: GroupRecord[];
  onChange(): void;
  onError?(message: string): void;
}
/** Bridge to the unchanged editor, label dictionaries and dialog instance. */
export interface UsersPageDependencies {
  UserEditor: ComponentType<UserEditorProps>;
  roleLabels: Record<string, ReactNode>;
  permissionLabels: Record<string, ReactNode>;
  alert(message: string): unknown;
  confirm(message: string, options: { danger: boolean }): Promise<boolean>;
}

export function userStatusBadge(status?: string) {
  const labels: Record<string, string> = { active: '正常', banned: '已封禁', disabled: '已停用', suspended: '已停用', pending: '待审核', inactive: '未激活', deleted: '已删除' };
  const tone = status === 'active' ? 'ok' : status === 'banned' ? 'err' : 'warn';
  return <ConsoleBadge tone={tone}>{labels[status ?? ''] ?? '未知状态'}</ConsoleBadge>;
}
export function clientStatusBadge(status?: string) {
  return status === 'active' ? <ConsoleBadge tone="ok">启用</ConsoleBadge>
    : status === 'pending' ? <ConsoleBadge tone="warn">待审核</ConsoleBadge>
      : status === 'suspended' || status === 'disabled' ? <ConsoleBadge tone="err">已停用</ConsoleBadge>
        : status === 'rejected' ? <ConsoleBadge tone="err">已驳回</ConsoleBadge>
          : status === 'deleted' ? <ConsoleBadge tone="mute">已删除</ConsoleBadge>
            : <ConsoleBadge tone="mute">未知状态</ConsoleBadge>;
}
export function formatUserCreatedAt(value?: string | number | null) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString('zh-CN', {
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
  });
}
export function formatUserDateInput(value?: string | number | null) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (part: number) => String(part).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function UsersToast({ toast, onClose }: { toast: UserToast | null; onClose(): void }) {
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(onClose, 3500);
    return () => clearTimeout(timer);
  }, [toast, onClose]);
  if (!toast) return null;
  const color = toast.tone === 'err' ? 'var(--err)' : 'var(--ok)';
  return <div className="fixed top-6 right-6 z-[60]">
    <div className="flex items-center gap-3 bg-[var(--surface)] border px-4 py-2.5 rounded text-[13px]" style={{ borderColor: color, color }}>
      <span>{toast.message}</span>
      <button onClick={onClose} className="text-[var(--ink-3)] hover:text-[var(--ink)]">×</button>
    </div>
  </div>;
}

export function createUsersPageComponents({ UserEditor, roleLabels, permissionLabels, alert, confirm }: UsersPageDependencies) {
  function userRoleBadge(role?: string, vendorRole?: string | null) {
    const tone = role === 'account_viewer' ? 'info' : 'mute';
    const vendorLabels: Record<string, string> = { agent: '总代理', admin: '供应商管理员', standard: '供应商' };
    const label = role === 'vendor' ? vendorLabels[vendorRole ?? ''] ?? '供应商' : roleLabels[String(role)] ?? '未知角色';
    return <ConsoleBadge tone={tone}>{label}</ConsoleBadge>;
  }
  function userPermissionBadges(permissions?: string[] | null) {
    const known = (permissions ?? []).filter(permission => permissionLabels[permission]);
    return known.length === 0 ? null : <div className="mt-1 flex flex-wrap gap-1">
      {known.map(permission => <ConsoleBadge key={permission} tone="info">{permissionLabels[permission]}</ConsoleBadge>)}
    </div>;
  }
  function handleUserOperationError(error: unknown, callback?: (message: string) => void) {
    const message = error instanceof Error ? error.message : '操作失败';
    if (callback) callback(message); else alert(message);
  }
  function UserClientRow({ user, groups, onChange, onError }: UserClientRowProps) {
    const [expanded, setExpanded] = useState(false);
    const [busy, setBusy] = useState(false);
    const [editing, setEditing] = useState(false);
    async function ban() {
      if (await confirm(`封禁 ${user.email}？
该用户名下所有 client 将立刻失效。`, { danger: true })) {
        setBusy(true);
        try { await userResources.ban(user.id); onChange(); }
        catch (error) { handleUserOperationError(error, onError); }
        finally { setBusy(false); }
      }
    }
    async function unban() {
      setBusy(true);
      try { await userResources.unban(user.id); onChange(); }
      catch (error) { handleUserOperationError(error, onError); }
      finally { setBusy(false); }
    }
    async function deleteBannedUser() {
      if (user.status !== 'banned') return;
      if (await confirm(`永久删除已封禁用户 ${user.email}？\n该用户的客户端、会话、订阅、订单、用量、请求日志及名下账号都会被删除，且无法恢复。`, { danger: true })) {
        setBusy(true);
        try { await userResources.deleteBanned(user.id); onChange(); }
        catch (error) { handleUserOperationError(error, onError); }
        finally { setBusy(false); }
      }
    }
    async function bindGroup(clientId: string, selected: string) {
      setBusy(true);
      try {
        const groupId = selected === '' || selected === 'auto' ? null : selected;
        await groupResources.bindClient(clientId, { groupId }); onChange();
      } catch (error) { handleUserOperationError(error, onError); }
      finally { setBusy(false); }
    }
    async function approve(clientId: string) {
      setBusy(true);
      try { await clientResources.approve(clientId); onChange(); }
      catch (error) { handleUserOperationError(error, onError); }
      finally { setBusy(false); }
    }
    async function reject(clientId: string, name: string) {
      if (await confirm(`驳回并删除客户端「${name}」？此操作不可恢复。`, { danger: true })) {
        setBusy(true);
        try { await clientResources.reject(clientId); onChange(); }
        catch (error) { handleUserOperationError(error, onError); }
        finally { setBusy(false); }
      }
    }
    async function suspend(clientId: string, name: string) {
      if (await confirm(`停用客户端「${name}」？用户将无法继续使用该 client。`, { danger: true })) {
        setBusy(true);
        try { await clientResources.suspend(clientId); onChange(); }
        catch (error) { handleUserOperationError(error, onError); }
        finally { setBusy(false); }
      }
    }
    async function activate(clientId: string) {
      setBusy(true);
      try { await clientResources.activate(clientId); onChange(); }
      catch (error) { handleUserOperationError(error, onError); }
      finally { setBusy(false); }
    }
    const clients = user.clients ?? [];
    return <Fragment>
      <tr className="border-b border-[var(--rule)]">
        <td className="px-4 py-3 text-[var(--ink)]">{user.email}</td>
        <td className="px-4 py-3 text-[var(--ink-2)]">{user.username}</td>
        <td className="px-4 py-3">{userRoleBadge(user.role, user.vendor_role)}{userPermissionBadges(user.permissions)}</td>
        <td className="px-4 py-3">{userStatusBadge(user.status)}</td>
        <td className="px-4 py-3 tabular-nums text-[var(--ink-2)]">{clients.length}</td>
        <td className="pl-4 pr-5 py-3">
          <div className="flex flex-wrap gap-1.5 justify-end">
            <ConsoleButton size="sm" variant="ghost" onClick={() => setExpanded(value => !value)}>{expanded ? '收起' : '展开'}</ConsoleButton>
            <ConsoleButton size="sm" variant="default" disabled={busy} onClick={() => setEditing(true)}>编辑</ConsoleButton>
            {user.status === 'active' ? <ConsoleButton size="sm" variant="danger" disabled={busy} onClick={ban}>封禁</ConsoleButton> : <ConsoleButton size="sm" variant="default" disabled={busy} onClick={unban}>解封</ConsoleButton>}
            {user.status === 'banned' && <ConsoleButton size="sm" variant="danger" disabled={busy} onClick={deleteBannedUser}>删除</ConsoleButton>}
          </div>
        </td>
      </tr>
      {expanded && <tr>
        <td colSpan={6} className="bg-[var(--rule-2)] px-4 py-3">
          {clients.length === 0 ? <div className="text-[13px] text-[var(--ink-3)]">该用户没有 client。</div> : <table className="w-full text-[13px] border-collapse">
            <thead>
              <tr className="text-left text-[12px] text-[var(--ink-3)]">
                <th className="px-2 py-1.5">名称</th><th className="px-2 py-1.5">状态</th><th className="px-2 py-1.5">账号组</th><th className="px-2 py-1.5">创建时间</th><th className="px-2 py-1.5 text-right">操作</th>
              </tr>
            </thead>
            <tbody>{clients.map(client => <tr key={client.id} className="border-t border-[var(--rule)]">
              <td className="px-2 py-1.5 text-[var(--ink)]">{client.name}</td>
              <td className="px-2 py-1.5">{clientStatusBadge(client.status)}</td>
              <td className="px-2 py-1.5">
                <ConsoleSelect value={client.group_id ?? ''} disabled={busy} onChange={event => bindGroup(client.id, event.target.value)}>
                  <option value="">自动（auto）</option>{groups.map(group => <option key={group.id} value={group.id}>{group.name}</option>)}
                </ConsoleSelect>
              </td>
              <td className="px-2 py-1.5 text-[var(--ink-3)] tabular-nums">{formatUserCreatedAt(client.created_at)}</td>
              <td className="px-2 py-1.5">
                <div className="flex flex-wrap gap-1 justify-end">
                  {client.status === 'pending' && <Fragment>
                    <ConsoleButton size="sm" variant="primary" disabled={busy} onClick={() => approve(client.id)}>审核通过</ConsoleButton>
                    <ConsoleButton size="sm" variant="danger" disabled={busy} onClick={() => reject(client.id, client.name)}>驳回</ConsoleButton>
                  </Fragment>}
                  {client.status === 'active' && <ConsoleButton size="sm" variant="danger" disabled={busy} onClick={() => suspend(client.id, client.name)}>停用</ConsoleButton>}
                  {client.status === 'suspended' && <ConsoleButton size="sm" variant="default" disabled={busy} onClick={() => activate(client.id)}>启用</ConsoleButton>}
                </div>
              </td>
            </tr>)}</tbody>
          </table>}
        </td>
      </tr>}
      {editing && <UserEditor user={user} onClose={() => setEditing(false)} onChange={onChange} onError={onError} />}
    </Fragment>;
  }

  function UsersPage() {
    const requestSequence = useRef(0);
    const [users, setUsers] = useState<UserWithClients[]>([]);
    const [groups, setGroups] = useState<GroupRecord[]>([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [loaded, setLoaded] = useState(false);
    const [toast, setToast] = useState<UserToast | null>(null);
    const reload = useCallback(async () => {
      const sequence = ++requestSequence.current;
      setLoading(true); setLoadError(null);
      try {
        const query = new URLSearchParams({ expand: 'clients', page: String(page), limit: String(USERS_PAGE_SIZE) });
        if (search.trim()) query.set('search', search.trim());
        const [response, availableGroups] = await Promise.all([userResources.list(query.toString()), groupResources.list()]);
        if (sequence !== requestSequence.current) return;
        setUsers((response.users ?? []) as UserWithClients[]); setTotal(response.total ?? 0); setGroups(availableGroups.items ?? []); setLoaded(true);
      } catch (error) {
        if (sequence === requestSequence.current) setLoadError(error instanceof Error ? error.message : '加载失败');
      } finally { if (sequence === requestSequence.current) setLoading(false); }
    }, [page, search]);
    useEffect(() => { reload(); return () => { requestSequence.current++; }; }, [reload]);
    const hydrationQuery = new URLSearchParams({ expand: 'clients', page: String(page), limit: String(USERS_PAGE_SIZE) });
    if (search.trim()) hydrationQuery.set('search', search.trim());
    useConsoleHydration([`/admin/users?${hydrationQuery}`, '/admin/groups'], ([usersValue, groupsValue]) => {
      const value = usersValue as {users?: UserWithClients[]; total?: number};
      setUsers(value.users ?? []); setTotal(value.total ?? 0); setGroups((groupsValue as {items?: GroupRecord[]}).items ?? []); setLoaded(true); setLoading(false);
    });
    useConsoleRefresh(reload);
    useEffect(() => { setPage(1); }, [search]);
    const pages = Math.max(1, Math.ceil(total / USERS_PAGE_SIZE));
    return <div className="max-w-[1200px] mx-auto space-y-6">
      <header>
        <h1 className="text-[26px] font-semibold tracking-tight">用户与客户端</h1>
        <p className="text-[14px] text-[var(--mute)] mt-1">{'管理账号状态、角色与 client 分组 · 共 '}{loaded ? total : <SkeletonText width="2em" />}{' 个用户'}</p>
      </header>
      <ConsoleToolbar><FieldLabel label="搜索"><ConsoleInput value={search} onChange={event => setSearch(event.target.value)} placeholder="邮箱或用户名…" className="w-[240px]" /></FieldLabel></ConsoleToolbar>
      {/* With rows on screen the failed refresh is reported above them; an empty table shows it in place. */}
      {loadError && users.length > 0 && <LoadError compact title="刷新失败" message={loadError} onRetry={() => void reload()} retrying={loading} />}
      <div className="border border-[var(--rule)] rounded-2xl bg-[var(--surface)] shadow-[var(--shadow-xs)] overflow-x-auto">
        <table aria-busy={loading} className="w-full border-collapse text-[13.5px] min-w-[760px]">
          <thead><tr className="border-b border-[var(--rule)] bg-[var(--surface-2)] text-left text-[12.5px] font-medium text-[var(--ink-3)]">
            <th className="px-4 py-2.5">邮箱</th><th className="px-4 py-2.5">用户名</th><th className="px-4 py-2.5">角色</th><th className="px-4 py-2.5">状态</th><th className="px-4 py-2.5">Clients</th><th className="pl-4 pr-5 py-2.5 text-right">操作</th>
          </tr></thead>
          <tbody>
            {users.map(user => <UserClientRow key={user.id} user={user} groups={groups} onChange={reload} onError={message => setToast({ message, tone: 'err' })} />)}
            {users.length === 0 && !loading && !loadError && <tr><td colSpan={6} className="px-3 py-8 text-center text-[var(--ink-3)]">没有用户。</td></tr>}
            {users.length === 0 && !loading && loadError && <tr><td colSpan={6} className="p-3"><LoadError title="用户列表加载失败" message={loadError} onRetry={() => void reload()} /></td></tr>}
            {users.length === 0 && loading && Array.from({ length: 8 }, (_, row) => <tr key={row} aria-hidden="true" className="border-b border-[var(--rule)] last:border-b-0">
              <td className="px-4 py-3"><SkeletonText width={`${10 + (row * 3) % 6}em`} /></td>
              <td className="px-4 py-3"><SkeletonText width={`${5 + (row * 2) % 4}em`} /></td>
              <td className="px-4 py-3"><Skeleton className="h-6 w-14 rounded-full" /></td>
              <td className="px-4 py-3"><Skeleton className="h-6 w-12 rounded-full" /></td>
              <td className="px-4 py-3"><SkeletonText width="1.2em" /></td>
              <td className="pl-4 pr-5 py-3"><div className="flex gap-1.5 justify-end">{[12, 12, 12].map((width, index) => <Skeleton key={index} className="h-8 rounded-[9px]" style={{ width: width * 4 }} />)}</div></td>
            </tr>)}
          </tbody>
        </table>
      </div>
      {pages > 1 && <div className="flex items-center justify-center gap-3">
        <ConsoleButton size="sm" variant="default" disabled={page <= 1 || loading} onClick={() => setPage(value => Math.max(1, value - 1))}>上一页</ConsoleButton>
        <span className="text-[13px] text-[var(--ink-3)] tabular-nums">{page}{' / '}{pages}</span>
        <ConsoleButton size="sm" variant="default" disabled={page >= pages || loading} onClick={() => setPage(value => Math.min(pages, value + 1))}>下一页</ConsoleButton>
      </div>}
      <UsersToast toast={toast} onClose={() => setToast(null)} />
    </div>;
  }
  return { UsersPage, UserClientRow, UsersToast, userRoleBadge, userPermissionBadges, handleUserOperationError };
}
