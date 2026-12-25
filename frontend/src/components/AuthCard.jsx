import { usePageTitle } from '../hooks/usePageTitle.js';
import Logo from './Logo.jsx';

// The centred card behind every login-type page.
export default function AuthCard({ title, intro, children, footer }) {
  usePageTitle(title);
  return (
    <main className="page-in grid min-h-dvh content-center justify-items-center px-4 py-10">
      <Logo />
      <div className="card mt-6 w-full max-w-md p-6 sm:p-8">
        <h1 className="text-2xl">{title}</h1>
        <p className="mt-1 break-words text-ink-soft">{intro}</p>
        {children}
      </div>
      {footer && <p className="mt-6 text-center">{footer}</p>}
    </main>
  );
}
