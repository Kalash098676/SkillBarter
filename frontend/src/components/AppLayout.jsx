import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import Logo from './Logo.jsx';
import VerifyBanner from './VerifyBanner.jsx';

// `icon` is drawn in a 24x24 box for the phone tab bar.
const pages = [
  { to: '/dashboard', label: 'Dashboard', icon: 'M4 11 12 4l8 7v9h-5v-6H9v6H4z' },
  { to: '/matches', label: 'Matches', icon: 'M9 5a5 5 0 1 0 0 14 5 5 0 0 0 0-14zm6 0a5 5 0 1 1 0 14 5 5 0 0 1 0-14z' },
  { to: '/swaps', label: 'Swaps', icon: 'M4 9h15l-4-4M20 15H5l4 4' },
  { to: '/classes', label: 'Classes', icon: 'M5 6h14v14H5zM5 10h14M9 3v4M15 3v4' },
  { to: '/ripple', label: 'Ripple Tree', icon: 'M12 11a1 1 0 1 0 0 2 1 1 0 0 0 0-2zm0-4a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm0-4a9 9 0 1 0 0 18 9 9 0 0 0 0-18z' },
];

const linkClass = ({ isActive }) =>
  `inline-flex min-h-11 items-center rounded-full px-3 font-semibold lg:px-4 ${isActive ? 'bg-sun-soft' : 'text-ink-soft hover:bg-mist'}`;

export default function AppLayout() {
  const { user, logout, refreshUser } = useAuth();
  const { pathname } = useLocation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Credits can change without this user doing anything, for example when a
  // student finishes a class. So look again on every page change.
  useEffect(() => {
    refreshUser();
  }, [pathname, refreshUser]);

  async function handleLogout() {
    setBusy(true);
    setError('');
    try {
      await logout(); // RequireLogin then redirects to the login page
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="min-h-dvh bg-mist">
      <ScrollRestoration />
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3">
          <Logo to="/dashboard" />
          <nav aria-label="Main" className="ml-2 hidden md:flex">
            {pages.map((page) => <NavLink key={page.to} to={page.to} className={linkClass}>{page.label}</NavLink>)}
            <NavLink to="/profile" className={linkClass}>Profile</NavLink>
            {user.role === 'admin' && <NavLink to="/admin" className={linkClass}>Admin</NavLink>}
          </nav>
          <Link
            to="/profile"
            aria-label="Profile"
            className="ml-auto grid size-11 shrink-0 place-items-center rounded-full bg-teal-soft font-display text-lg font-semibold md:hidden"
          >
            {user.name[0].toUpperCase()}
          </Link>
          <button type="button" className="btn btn-quiet px-4 md:ml-auto" onClick={handleLogout} disabled={busy}>
            {busy ? 'Logging out' : 'Log out'}
          </button>
        </div>
        {error && (
          <p role="alert" className="bg-coral-soft px-4 py-2 text-center text-danger">
            {error}
          </p>
        )}
      </header>

      {/* Extra space at the bottom, so the phone tab bar never covers content. */}
      <main className="mx-auto max-w-5xl px-4 pt-8 pb-28 sm:pt-12 md:pb-12">
        <VerifyBanner />
        <Outlet />
      </main>

      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
        {pages.map((page) => (
          <NavLink
            key={page.to}
            to={page.to}
            className={({ isActive }) => `grid min-h-16 content-center justify-items-center gap-0.5 text-[11px] font-semibold ${isActive ? '' : 'text-ink-soft'}`}
          >
            {({ isActive }) => (
              <>
                <span className={`rounded-full px-4 py-1 ${isActive ? 'bg-sun' : ''}`}>
                  <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d={page.icon} />
                  </svg>
                </span>
                {page.label}
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
