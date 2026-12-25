import { Link } from 'react-router';
import Logo from '../components/Logo.jsx';
import { usePageTitle } from '../hooks/usePageTitle.js';

export default function NotFound() {
  usePageTitle('Page not found');
  return (
    <main className="page-in grid min-h-dvh place-content-center justify-items-center gap-2 p-6 text-center">
      <Logo />
      <h1 className="mt-6 text-2xl">This page doesn’t exist</h1>
      <p className="text-ink-soft">The link may be old or mistyped.</p>
      <Link to="/" className="btn btn-primary mt-4">Go home</Link>
    </main>
  );
}
