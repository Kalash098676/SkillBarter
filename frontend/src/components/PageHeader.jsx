import { usePageTitle } from '../hooks/usePageTitle.js';
import Rings from './Rings.jsx';

// The top of every page behind the login. With an icon it gets the colour of
// the page: tone is one of the .tone- classes in index.css.
export default function PageHeader({ title, action, icon: Icon, tone = 'brand', children }) {
  usePageTitle(title);
  return (
    <header className={`tone-${tone} mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-4 ${Icon ? 'tone-band relative isolate overflow-hidden rounded-xl p-4 sm:p-6' : ''}`}>
      {Icon && <Rings className="night-rings drift absolute -top-8 -right-6 -z-10 size-44" />}
      {Icon && <Icon weight="fill" className="band-icon" aria-hidden="true" />}
      <div className="flex min-w-0 items-center gap-4">
        {Icon && (
          <span className="header-icon grid size-12 shrink-0 place-items-center rounded-xl bg-white text-(--tone)">
            <Icon weight="fill" className="size-6" aria-hidden="true" />
          </span>
        )}
        <div className="min-w-0">
          <h1 className="text-2xl break-words sm:text-3xl">{title}</h1>
          {children && <div className={`mt-1 text-ink-soft ${Icon ? 'on-dark' : ''}`}>{children}</div>}
        </div>
      </div>
      {action}
    </header>
  );
}
