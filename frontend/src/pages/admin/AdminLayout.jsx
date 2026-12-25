import { useCallback, useEffect, useState } from 'react';
import { Navigate, NavLink, Outlet, ScrollRestoration, useLocation, useNavigate } from 'react-router';
import { api } from '../../api/client.js';
import { ErrorState, PageLoading } from '../../components/States.jsx';
import { useAction } from '../../hooks/useAction.js';
import { useSlidingMarker } from '../../hooks/useSlidingMarker.js';

const pages = [
  { to: '/admin', label: 'Overview', end: true },
  { to: '/admin/reports', label: 'Reports' },
  { to: '/admin/members', label: 'Members' },
  { to: '/admin/skills', label: 'Skills' },
];

function Shell({ admin }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { list, marker } = useSlidingMarker(pathname);
  const { busy, error, run } = useAction();

  async function logout() {
    if (await run(() => api.post('/admin/logout'))) navigate('/admin/login', { replace: true });
  }

  return (
    <div className="min-h-dvh">
      <ScrollRestoration />
      <header className="sticky top-0 z-20 border-b border-line bg-white">
        <div className="mx-auto max-w-5xl px-4">
          <div className="flex h-14 items-center gap-2">
            <img src="/favicon.svg" alt="" width="28" height="28" className="size-7" />
            <span className="text-lg font-semibold tracking-tight">SkillCircle</span>
            <span className="tag bg-ink text-white">Admin</span>
            <span className="ml-auto hidden truncate text-sm text-ink-soft sm:block">{admin.name}</span>
            <button type="button" className="btn px-2 text-ink-soft enabled:hover:text-ink max-sm:ml-auto" onClick={logout} disabled={busy}>
              {busy ? 'Logging out' : 'Log out'}
            </button>
          </div>
          <nav ref={list} aria-label="Admin" className="relative -mx-2 flex">
            {pages.map(({ to, label, end }) => (
              <NavLink key={to} to={to} end={end} className={({ isActive }) => `inline-flex min-h-11 items-center px-2.5 font-semibold transition-colors max-sm:text-sm sm:px-3 ${isActive ? 'text-ink' : 'text-ink-soft hover:text-ink'}`}>
                {label}
              </NavLink>
            ))}
            <span ref={marker} className="marker bottom-0" aria-hidden="true" />
          </nav>
        </div>
        {error && <p role="alert" className="bg-danger-soft px-4 py-2 text-center text-danger">{error}</p>}
      </header>
      <main className="mx-auto max-w-5xl px-4 pt-6 pb-16 sm:pt-8">
        <div key={pathname} className="page-in"><Outlet /></div>
      </main>
    </div>
  );
}

// The admin site has its own login. Being logged in as a member does not count.
// This only decides what to show: the server checks every request.
export default function AdminLayout() {
  const { pathname } = useLocation();
  const [admin, setAdmin] = useState(undefined); // null = not logged in
  const [error, setError] = useState('');

  const check = useCallback(async () => {
    setError('');
    try {
      setAdmin((await api.get('/admin/me?optional')).admin);
    } catch (err) {
      if (err.status === 401) setAdmin(null);
      else setError(err.message);
    }
  }, []);
  // On every page change, because the login ends after 12 hours.
  useEffect(() => {
    check();
  }, [pathname, check]);

  if (admin === null) return <Navigate to="/admin/login" replace />;
  if (admin) return <Shell admin={admin} />;
  return error ? <ErrorState title="The admin panel did not load" message={error} onRetry={check} /> : <PageLoading />;
}
