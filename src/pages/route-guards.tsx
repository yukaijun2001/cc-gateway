import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../store/preserved-console.ts';
import { ConsoleShellSkeleton } from '../shell/shell-skeleton.tsx';
import { DataPanelSkeleton, SkeletonText } from '../components/skeleton.tsx';
import { canAccessAdminConsole, canManageVendors, canViewAccountPool, isPlatformAdministrator, isSignedIn, isVendor } from '../permissions/console-access.ts';

export function RequireSession() {
  const { user, loading } = useAuth();
  return loading ? <ConsoleShellSkeleton /> : user ? <Outlet /> : <Navigate to="/auth" replace />;
}
export function RequireGuest() {
  const { user, loading } = useAuth();
  return loading ? <div className="flex min-h-screen items-center justify-center bg-[var(--canvas)] p-4"><div className="w-full max-w-[440px] space-y-6 rounded-2xl border border-[var(--rule)] bg-[var(--surface)] p-8"><div className="text-[24px]"><SkeletonText width="7em" /></div><DataPanelSkeleton label="正在确认登录状态" formFields={2} rows={0} /></div></div> : user ? <Navigate to="/" replace /> : <Outlet />;
}
export function RequirePlatformAdministrator() {
  const { user } = useAuth();
  return isPlatformAdministrator(user) ? <Outlet /> : <Navigate to="/" replace />;
}
export function RequireVendorManager() {
  const { user } = useAuth();
  return canManageVendors(user) ? <Outlet /> : <Navigate to="/admin/accounts" replace />;
}
export function RequireAccountPoolAccess() {
  const { user } = useAuth();
  return canViewAccountPool(user) ? <Outlet /> : <Navigate to="/" replace />;
}
export function RequireAdminConsole() {
  const { user } = useAuth();
  return canAccessAdminConsole(user) ? <Outlet /> : <Navigate to="/" replace />;
}
export function RequireAccountOperator() {
  const { user } = useAuth();
  return !isPlatformAdministrator(user) && !isVendor(user) ? <Navigate to="/" replace /> : <Outlet />;
}
export function RequireUserConsole() {
  const { user } = useAuth();
  return isVendor(user) ? <Navigate to="/admin/accounts" replace /> : isSignedIn(user) ? <Outlet /> : <Navigate to="/auth" replace />;
}
