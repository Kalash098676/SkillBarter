import { usePageTitle } from '../hooks/usePageTitle.js';
import Logo from './Logo.jsx';
import PageScene from './PageScene.jsx';

// The centred card behind every login-type page.
export default function AuthCard({ title, intro, children, footer }) {
  usePageTitle(title);
  return (
    <main className="page-in relative isolate grid overflow-hidden bg-night min-h-dvh content-center justify-items-center px-4 py-10">
      <PageScene isDark />
      <div className="on-dark text-white"><Logo /></div>
      <div className="card accent-line is-circle rise mt-6 w-full shadow-float max-w-md p-6 sm:p-8">
        <h1 className="text-2xl">{title}</h1>
        <p className="mt-1 break-words text-ink-soft">{intro}</p>
        {children}
      </div>
      {footer && <p className="on-dark mt-6 text-center text-white">{footer}</p>}
    </main>
  );
}
