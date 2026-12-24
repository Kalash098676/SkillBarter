import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import { ErrorState, Loading } from './States.jsx';

// These only decide what to show. Real protection is requireAuth on the server.

function AuthGate({ children }) {
  const { status, retry } = useAuth();
  if (status === 'loading') return <Loading label="Checking your login" />;
  if (status === 'error') {
    return <ErrorState title="Cannot reach SkillCircle" message="Check your connection and try again." onRetry={retry} />;
  }
  return children;
}

export function RequireLogin() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  return <AuthGate>{user ? <Outlet /> : <Navigate to="/login" replace state={{ from: pathname }} />}</AuthGate>;
}

// Use inside RequireLogin.
export function AdminOnly() {
  const { user } = useAuth();
  return user.role === 'admin' ? <Outlet /> : <Navigate to="/dashboard" replace />;
}

export function GuestOnly() {
  const { user } = useAuth();
  const { state } = useLocation();
  return <AuthGate>{user ? <Navigate to={state?.from ?? '/dashboard'} replace /> : <Outlet />}</AuthGate>;
}
