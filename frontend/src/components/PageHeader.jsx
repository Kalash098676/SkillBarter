import { usePageTitle } from '../hooks/usePageTitle.js';

// The top of every page behind the login.
export default function PageHeader({ title, action, children }) {
  usePageTitle(title);
  return (
    <header className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        <h1 className="text-2xl break-words sm:text-3xl">{title}</h1>
        {children && <div className="mt-1 text-ink-soft">{children}</div>}
      </div>
      {action}
    </header>
  );
}
