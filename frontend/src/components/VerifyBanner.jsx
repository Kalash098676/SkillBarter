import { useState } from 'react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useAction } from '../hooks/useAction.js';

export default function VerifyBanner() {
  const { user } = useAuth();
  const { busy, error, run } = useAction();
  const [sent, setSent] = useState(false);
  if (user.emailVerified) return null;

  async function resend() {
    setSent(false);
    if (await run(() => api.post('/auth/resend-verification'))) setSent(true);
  }

  return (
    <section aria-label="Confirm your email" className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-coral-soft p-5">
      <div className="min-w-0 flex-1 basis-64">
        <p className="font-semibold">Confirm your email to start swapping</p>
        <p className="break-words">We sent a link to {user.email}. Until then, other members cannot find you.</p>
        {sent && <p role="status" className="mt-1 font-semibold">New link sent.</p>}
        {error && <p role="alert" className="mt-1 text-danger">{error}</p>}
      </div>
      <button type="button" className="btn btn-quiet" onClick={resend} disabled={busy}>{busy ? 'Sending' : 'Send a new link'}</button>
    </section>
  );
}
