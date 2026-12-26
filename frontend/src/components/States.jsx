import Rings from './Rings.jsx';

// The three states every page needs: loading, error and empty.

const Bar = ({ className }) => <div className={`rounded-md bg-line ${className}`} />;

const SHAPES = {
  cards: (
    <div className="grid gap-4">
      {[0, 1].map((i) => (
        <div key={i} className="card grid gap-3 p-5 sm:p-6">
          <Bar className="h-6 w-48 max-w-full" />
          <Bar className="h-4 w-32" />
          <Bar className="mt-3 h-4 w-full max-w-md" />
          <Bar className="h-4 w-full max-w-sm" />
          <Bar className="mt-3 h-11 w-36" />
        </div>
      ))}
    </div>
  ),
  list: (
    <div className="grid gap-5 py-4">
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex items-center gap-4">
          <Bar className="size-10 shrink-0" />
          <div className="grid flex-1 gap-2">
            <Bar className="h-4 w-40 max-w-full" />
            <Bar className="h-3.5 w-56 max-w-full" />
          </div>
        </div>
      ))}
    </div>
  ),
};

// Grey shapes where the content will be. shape: cards or list.
export function Loading({ label = 'Loading', shape = 'cards' }) {
  return (
    <div role="status">
      <span className="sr-only">{label}</span>
      <div className="skeleton" aria-hidden="true">{SHAPES[shape]}</div>
    </div>
  );
}

// The whole screen, before it is known who is logged in.
export function PageLoading() {
  return (
    <div className="min-h-dvh">
      <div className="h-16 border-b border-line bg-white" />
      <div className="mx-auto max-w-5xl px-4 py-8">
        <div className="skeleton mb-6" aria-hidden="true"><Bar className="h-9 w-56" /></div>
        <Loading />
      </div>
    </div>
  );
}

export function ErrorState({ title = 'This page did not load', message, onRetry }) {
  return (
    <div role="alert" className="mx-auto grid max-w-sm justify-items-center gap-2 px-4 py-12 text-center">
      <h2 className="text-xl">{title}</h2>
      <p className="text-ink-soft">{message}</p>
      {onRetry && <button type="button" className="btn btn-quiet mt-3" onClick={onRetry}>Try again</button>}
    </div>
  );
}

// A page without content yet: what it is for, and the next step.
export function EmptyPage({ title, children, action }) {
  return (
    <section className="card tone-glow grid justify-items-center gap-2 px-6 py-12 text-center">
      <Rings className="drift mb-3 size-24" />
      <h2 className="text-xl">{title}</h2>
      <p className="max-w-md text-ink-soft">{children}</p>
      <div className="mt-4">{action}</div>
    </section>
  );
}

export function EmptyState({ children }) {
  return <p className="rounded-lg border border-line bg-mist px-4 py-3 text-ink-soft">{children}</p>;
}
