import { Link } from 'react-router';

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-content-center justify-items-center gap-4 p-6 text-center">
      <h1 className="text-4xl">This page doesn’t exist</h1>
      <p className="text-ink-soft">The link may be old or mistyped.</p>
      <Link to="/" className="btn btn-primary">Go home</Link>
    </main>
  );
}
