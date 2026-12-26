import { useState } from 'react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useAction } from '../hooks/useAction.js';
import FormField from './FormField.jsx';

// Asks for the code from the email, until the email is confirmed.
export default function VerifyBanner() {
  const { user, refreshUser } = useAuth();
  const { busy, error, run } = useAction();
  const [code, setCode] = useState('');
  const [notice, setNotice] = useState('');
  const [isDone, setDone] = useState(false);

  if (isDone) {
    return (
      <section aria-label="Email confirmed" className="card mb-6 p-5">
        <p role="status"><span className="font-semibold">Email confirmed.</span> You can now request swaps and book classes.</p>
      </section>
    );
  }
  if (user.emailVerified) return null;

  async function confirm(event) {
    event.preventDefault();
    setNotice('');
    const ok = await run(() => api.post('/auth/verify-email', { code }));
    if (!ok) return;
    setDone(true);
    refreshUser();
  }

  async function resend() {
    setNotice('');
    if (!(await run(() => api.post('/auth/resend-verification')))) return;
    setCode('');
    setNotice('New code sent. Only the newest code works.');
  }

  return (
    <section aria-label="Confirm your email" className="card mb-6 p-5">
      <p className="font-semibold">Confirm your email to start swapping</p>
      <p className="break-words text-ink-soft">We sent a 6-digit code to {user.email}. No email? Look in spam. Until you confirm, other members cannot find you.</p>
      <form onSubmit={confirm} noValidate className="mt-4 flex flex-wrap items-end gap-3">
        <div className="w-44">
          <FormField
            label="Code"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
          />
        </div>
        <button type="submit" className="btn btn-primary" disabled={busy || code.length < 6}>Confirm email</button>
        <button type="button" className="btn btn-quiet" onClick={resend} disabled={busy}>Send a new code</button>
      </form>
      {notice && <p role="status" className="mt-3 font-semibold">{notice}</p>}
      {error && <p role="alert" className="mt-3 text-danger">{error}</p>}
    </section>
  );
}
