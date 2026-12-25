import { useCallback, useEffect, useState } from 'react';
import { CalendarCheckIcon, ChatCircleDotsIcon, CirclesThreeIcon, HouseIcon, SwapIcon, TreeStructureIcon } from '@phosphor-icons/react';
import { Link, NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCelebrate } from '../hooks/useCelebrate.jsx';
import { usePolling } from '../hooks/usePolling.js';
import Logo from './Logo.jsx';
import VerifyBanner from './VerifyBanner.jsx';

// `icon` is for the phone tab bar. `short` fits its narrow tabs.
const pages = [
  { to: '/dashboard', label: 'Dashboard', icon: HouseIcon },
  { to: '/matches', label: 'Matches', icon: CirclesThreeIcon },
  { to: '/swaps', label: 'Swaps', icon: SwapIcon },
  { to: '/classes', label: 'Classes', icon: CalendarCheckIcon },
  { to: '/chats', label: 'Chats', icon: ChatCircleDotsIcon },
  { to: '/ripple', label: 'Ripple Tree', short: 'Ripple', icon: TreeStructureIcon },
];

const linkClass = ({ isActive }) =>
  `inline-flex min-h-11 items-center rounded-full px-3 font-semibold ${isActive ? 'bg-ink text-white' : 'text-ink-soft hover:bg-mist'}`;

function Unread({ count, className }) {
  if (count === 0) return null;
  return (
    <span className={`rounded-full bg-coral px-1.5 text-xs leading-5 font-semibold text-ink ${className}`}>
      {count > 99 ? '99+' : count}<span className="sr-only"> unread</span>
    </span>
  );
}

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

  const [unread, setUnread] = useState(0);
  const loadUnread = useCallback(async () => setUnread((await api.get('/chats/unread')).count), []);
  usePolling(loadUnread, 20_000);
  useEffect(() => {
    loadUnread().catch(() => {}); // only a badge, so never an error on screen
  }, [pathname, loadUnread]);

  // Someone else may have finished the last class of a circle while I was away.
  const celebrate = useCelebrate();
  useEffect(() => {
    api.get('/swaps').then((data) => celebrate(data.swaps)).catch(() => {});
  }, [celebrate]);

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
          <nav aria-label="Main" className="ml-2 hidden lg:flex">
            {pages.map((page) => <NavLink key={page.to} to={page.to} className={linkClass}>{page.label}{page.to === '/chats' && <Unread count={unread} className="ml-1.5" />}</NavLink>)}
            <NavLink to="/profile" className={linkClass}>Profile</NavLink>
            {user.role === 'admin' && <NavLink to="/admin" className={linkClass}>Admin</NavLink>}
          </nav>
          <Link
            to="/profile"
            aria-label="Profile"
            className="ml-auto grid size-11 shrink-0 place-items-center rounded-full bg-teal-soft font-display text-lg font-semibold lg:hidden"
          >
            {user.name[0].toUpperCase()}
          </Link>
          <button type="button" className="btn btn-quiet px-4 lg:ml-auto" onClick={handleLogout} disabled={busy}>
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
      <main className="mx-auto max-w-5xl px-4 pb-28 lg:pb-16">
        <VerifyBanner />
        <Outlet />
      </main>

      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-6 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
        {pages.map((page) => (
          <NavLink
            key={page.to}
            to={page.to}
            className={({ isActive }) => `grid min-h-16 content-center justify-items-center gap-0.5 text-[10px] sm:text-xs font-semibold ${isActive ? '' : 'text-ink-soft'}`}
          >
            {({ isActive }) => (
              <>
                <span className={`relative rounded-full px-3 py-1 ${isActive ? 'bg-sun' : ''}`}>
                  <page.icon weight={isActive ? 'fill' : 'duotone'} className="size-6" aria-hidden="true" />
                  {page.to === '/chats' && <Unread count={unread} className="absolute -top-1 -right-1" />}
                </span>
                {page.short ?? page.label}
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
