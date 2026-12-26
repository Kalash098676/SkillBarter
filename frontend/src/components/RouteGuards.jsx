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

// The forms are shown at once, without waiting for the login check. Somebody who
// still has to confirm the email gets that step first.
export function GuestOnly() {
  const { user } = useAuth();
  const { state } = useLocation();
  if (!user) return <Outlet />;
  const next = state?.from ?? '/dashboard';
  return user.emailVerified ? <Navigate to={next} replace /> : <Navigate to="/verify-email" replace state={{ from: next === '/verify-email' ? '/dashboard' : next }} />;
}
