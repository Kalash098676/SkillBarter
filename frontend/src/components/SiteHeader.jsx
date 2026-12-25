import { Link } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import Logo from './Logo.jsx';

// The header of the public pages.
export default function SiteHeader() {
  const { user } = useAuth();
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-white">
      <span className="scroll-line three-line" aria-hidden="true" />
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-1 px-4 sm:gap-2">
        <Logo />
        <Link to="/#how-it-works" className="nav-link ml-auto hidden min-h-11 items-center rounded-lg px-3 font-semibold text-ink-soft transition-colors hover:text-ink sm:inline-flex">How it works</Link>
        {user ? (
          <Link to="/dashboard" className="btn btn-primary max-sm:ml-auto">Dashboard</Link>
        ) : (
          <>
            <Link to="/login" className="nav-link inline-flex min-h-11 items-center rounded-lg px-3 font-semibold text-ink-soft transition-colors hover:text-ink max-sm:ml-auto">Log in</Link>
            <Link to="/register" className="btn btn-primary max-sm:px-3 max-sm:text-sm">Create account</Link>
          </>
        )}
      </div>
    </header>
  );
}
