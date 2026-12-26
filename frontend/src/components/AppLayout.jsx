import { useCallback, useEffect, useState } from 'react';
import { CalendarCheckIcon, ChatCircleDotsIcon, CirclesThreeIcon, HouseIcon, SwapIcon, TreeStructureIcon } from '@phosphor-icons/react';
import { Link, NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCelebrate } from '../hooks/useCelebrate.jsx';
import { usePolling } from '../hooks/usePolling.js';
import { useSlidingMarker } from '../hooks/useSlidingMarker.js';
import Logo from './Logo.jsx';
import PageScene from './PageScene.jsx';
import VerifyBanner from './VerifyBanner.jsx';

// `icon` is for the phone tab bar. `short` fits its narrow tabs.
const pages = [
  { to: '/dashboard', tone: 'brand', label: 'Dashboard', short: 'Home', icon: HouseIcon },
  { to: '/matches', tone: 'coral', label: 'Matches', icon: CirclesThreeIcon },
  { to: '/swaps', tone: 'sun', label: 'Swaps', icon: SwapIcon },
  { to: '/classes', tone: 'teal', label: 'Classes', icon: CalendarCheckIcon },
  { to: '/chats', tone: 'fitness', label: 'Chats', icon: ChatCircleDotsIcon },
  { to: '/ripple', tone: 'career', label: 'Ripple Tree', short: 'Ripple', icon: TreeStructureIcon },
];

const linkClass = ({ isActive }) =>
  `inline-flex items-center px-3 font-semibold transition-colors ${isActive ? 'text-ink' : 'nav-link is-low text-ink-soft hover:text-ink'}`;

function Unread({ count, className }) {
  if (count === 0) return null;
  return (
    <span className={`badge-in rounded-full bg-coral px-1.5 text-xs leading-5 font-semibold text-white ${className}`}>
      {count > 99 ? '99+' : count}<span className="sr-only"> unread</span>
    </span>
  );
}

export default function AppLayout() {
  const { user, logout, refreshUser } = useAuth();
  const { pathname } = useLocation();
  // The lines under the menus have the colour of the open page.
  const tone = pages.find((page) => pathname.startsWith(page.to))?.tone ?? 'brand';
  const top = useSlidingMarker(pathname);
  const bottom = useSlidingMarker(pathname);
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
    <div className={`tone-${tone} page-glow isolate min-h-dvh`}>
      <ScrollRestoration />
      <PageScene key={tone} />
      <header className="sticky top-0 z-20 border-b border-line bg-white">
        <div className="mx-auto flex h-16 max-w-5xl items-center gap-3 px-4">
          <Logo to="/dashboard" />
          <nav ref={top.list} aria-label="Main" className="relative ml-4 hidden self-stretch lg:flex">
            {pages.map((page) => <NavLink key={page.to} to={page.to} className={linkClass}>{page.label}{page.to === '/chats' && <Unread count={unread} className="ml-1.5" />}</NavLink>)}
            <NavLink to="/profile" className={linkClass}>Profile</NavLink>
            <span ref={top.marker} className="marker bottom-0" aria-hidden="true" />
          </nav>
          <Link
            to="/profile"
            aria-label="Profile"
            className="ml-auto grid size-11 shrink-0 place-items-center rounded-full border border-line bg-brand-soft font-semibold text-brand lg:hidden"
          >
            {user.name[0].toUpperCase()}
          </Link>
          <button type="button" className="btn px-2 text-ink-soft enabled:hover:text-ink lg:ml-auto" onClick={handleLogout} disabled={busy}>
            {busy ? 'Logging out' : 'Log out'}
          </button>
        </div>
        {error && (
          <p role="alert" className="bg-danger-soft px-4 py-2 text-center text-danger">
            {error}
          </p>
        )}
      </header>

      {/* Extra space at the bottom, so the phone tab bar never covers content. */}
      <main className="mx-auto max-w-5xl px-4 pt-6 pb-28 sm:pt-8 lg:pb-16">
        <VerifyBanner />
        <div key={pathname} className="page-steps"><Outlet /></div>
      </main>

      <nav ref={bottom.list} aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-6 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
        {pages.map((page) => (
          <NavLink
            key={page.to}
            to={page.to}
            className={({ isActive }) => `grid min-h-16 min-w-0 content-center justify-items-center gap-1 text-xs font-semibold transition-colors ${isActive ? 'is-active text-(--tone)' : 'text-ink-soft'}`}
          >
            <span className="tab-icon">
              <page.icon weight={pathname.startsWith(page.to) ? 'fill' : 'regular'} className="size-6" aria-hidden="true" />
              {page.to === '/chats' && <Unread count={unread} className="absolute -top-2 -right-3" />}
            </span>
            {page.short ?? page.label}
          </NavLink>
        ))}
        <span ref={bottom.marker} className="marker -top-px" aria-hidden="true" />
      </nav>
    </div>
  );
}
