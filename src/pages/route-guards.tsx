import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../store/preserved-console.ts';
import { canAccessAdminConsole, canManageVendors, canViewAccountPool, isPlatformAdministrator, isSignedIn, isVendor } from '../permissions/console-access.ts';

export function RequireSession() {
  const { user, loading } = useAuth();
  return loading ? <div className="flex items-center justify-center h-screen text-[14px] text-[var(--mute)]">Loading…</div> : user ? <Outlet /> : <Navigate to="/auth" replace />;
}
export function RequireGuest() {
  const { user, loading } = useAuth();
  return loading ? <div className="flex items-center justify-center h-screen text-[14px] text-[var(--mute)]">Loading…</div> : user ? <Navigate to="/" replace /> : <Outlet />;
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
