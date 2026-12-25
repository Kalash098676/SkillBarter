import { useRouteError } from 'react-router';

// Shown if a page crashes while rendering, in place of a blank screen.
export default function ErrorBoundary() {
  console.error(useRouteError());
  return (
    <main className="grid min-h-dvh place-content-center justify-items-center gap-2 p-6 text-center">
      <h1 className="text-2xl">Something went wrong</h1>
      <p className="text-ink-soft">Your data is safe. Reload the page to continue.</p>
      <button type="button" className="btn btn-primary mt-4" onClick={() => window.location.assign('/')}>Reload</button>
    </main>
  );
}
