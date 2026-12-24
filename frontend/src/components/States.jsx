// The three states every page needs: loading, error and empty.

export function Loading({ label = 'Loading' }) {
  return (
    <div role="status" className="grid min-h-64 place-items-center">
      <svg viewBox="0 0 48 48" className="size-14 animate-spin" aria-hidden="true">
        <circle cx="24" cy="24" r="16" fill="none" className="stroke-line" strokeWidth="3" />
        <circle cx="24" cy="8" r="5" className="fill-coral" />
        <circle cx="37.9" cy="32" r="5" className="fill-sun" />
        <circle cx="10.1" cy="32" r="5" className="fill-teal" />
      </svg>
      <span className="sr-only">{label}</span>
    </div>
  );
}

export function ErrorState({ title = 'This page did not load', message, onRetry }) {
  return (
    <div role="alert" className="mx-auto grid min-h-64 max-w-sm place-content-center justify-items-center gap-4 p-6 text-center">
      <h2 className="text-2xl">{title}</h2>
      <p className="text-ink-soft">{message}</p>
      {onRetry && (
        <button type="button" className="btn btn-primary" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function EmptyState({ children }) {
  return (
    <div className="flex items-center gap-3 text-ink-soft">
      <span className="size-9 shrink-0 rounded-full border-2 border-dashed border-line" aria-hidden="true" />
      <p>{children}</p>
    </div>
  );
}
