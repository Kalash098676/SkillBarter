import { usePageTitle } from '../hooks/usePageTitle.js';
import Logo from './Logo.jsx';
import Rings from './Rings.jsx';

// The centred card behind every login-type page.
export default function AuthCard({ title, intro, children, footer }) {
  usePageTitle(title);
  return (
    <main className="page-in relative isolate grid overflow-hidden bg-tint-green min-h-dvh content-center justify-items-center px-4 py-10">
      <Rings className="absolute -right-24 -bottom-28 -z-10 size-56 opacity-20 sm:-bottom-24 sm:size-96" />
      <Rings className="absolute -top-20 -left-24 -z-10 size-48 opacity-15 sm:-left-20 sm:size-72" />
      <Logo />
      <div className="card accent-line is-circle mt-6 w-full max-w-md p-6 sm:p-8">
        <h1 className="text-2xl">{title}</h1>
        <p className="mt-1 break-words text-ink-soft">{intro}</p>
        {children}
      </div>
      {footer && <p className="mt-6 text-center">{footer}</p>}
    </main>
  );
}
