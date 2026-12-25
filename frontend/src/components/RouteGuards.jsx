import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import { ErrorState, PageLoading } from './States.jsx';

// These only decide what to show. Real protection is requireAuth on the server.

export function RequireLogin() {
  const { user, status, retry } = useAuth();
  const { pathname } = useLocation();
  if (status === 'loading') return <PageLoading />;
  if (status === 'error') {
    return <ErrorState title="Cannot reach SkillCircle" message="Check your connection and try again." onRetry={retry} />;
  }
  return user ? <Outlet /> : <Navigate to="/login" replace state={{ from: pathname }} />;
}

// Use inside RequireLogin.
export function AdminOnly() {
  const { user } = useAuth();
  return user.role === 'admin' ? <Outlet /> : <Navigate to="/dashboard" replace />;
}

// The forms are shown at once, without waiting for the login check.
export function GuestOnly() {
  const { user } = useAuth();
  const { state } = useLocation();
  return user ? <Navigate to={state?.from ?? '/dashboard'} replace /> : <Outlet />;
}
