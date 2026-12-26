import { useEffect, useRef, useState } from 'react';
import { ArrowRightIcon, CheckIcon } from '@phosphor-icons/react';
import { Link, Navigate, useLocation } from 'react-router';
import { api } from '../api/client.js';
import AuthCard from '../components/AuthCard.jsx';
import Burst from '../components/Burst.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useAction } from '../hooks/useAction.js';

const LENGTH = 6;
const WAIT = 60; // seconds between two emails, the same as on the server

// The step after signing up: the code from the email. It can be done later.
export default function VerifyEmail() {
  const { user, refreshUser } = useAuth();
  const { busy, error, run } = useAction();
  const next = useLocation().state?.from ?? '/dashboard';
  const [code, setCode] = useState('');
  const [notice, setNotice] = useState('');
  const [wait, setWait] = useState(0);
  const [isDone, setDone] = useState(false);
  const input = useRef(null);

  useEffect(() => {
    if (wait === 0) return undefined;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  if (isDone) {
    return (
      <AuthCard title="Email confirmed" intro="Other members can find you now.">
        <div className="mt-6 grid justify-items-center gap-6" role="status">
          <Burst><span className="badge-in grid size-16 place-items-center rounded-full bg-brand text-white"><CheckIcon weight="bold" className="size-8" aria-hidden="true" /></span></Burst>
          <Link to={next} replace className="btn btn-primary w-full">Continue<ArrowRightIcon className="size-5" aria-hidden="true" /></Link>
        </div>
      </AuthCard>
    );
  }
  if (user.emailVerified) return <Navigate to={next} replace />;

  async function confirm(value) {
    if (busy) return;
    setNotice('');
    if (await run(() => api.post('/auth/verify-email', { code: value }))) {
      setDone(true);
      refreshUser();
    } else {
      setCode('');
      input.current?.focus();
    }
  }

  // The last digit sends the code, so nobody has to look for the button.
  function handleChange(event) {
    const value = event.target.value.replace(/\D/g, '').slice(0, LENGTH);
    setCode(value);
    if (value.length === LENGTH) confirm(value);
  }

  async function resend() {
    setNotice('');
    if (!(await run(() => api.post('/auth/resend-verification')))) return;
    setCode('');
    setWait(WAIT);
    setNotice('New code sent. Only the newest one works.');
  }

  return (
    <AuthCard
      title="Check your email"
      intro={<>We sent a 6-digit code to <strong className="font-semibold text-ink">{user.email}</strong>.</>}
      footer={<Link to={next} className="link">Do this later</Link>}
    >
      <form onSubmit={(event) => { event.preventDefault(); if (code.length === LENGTH) confirm(code); }} noValidate className="mt-6">
        <label htmlFor="code" className="mb-1.5 block text-sm font-semibold">Code</label>
        <input
          ref={input}
          id="code"
          name="code"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          autoFocus
          placeholder="••••••"
          aria-invalid={Boolean(error)}
          aria-describedby="code-note"
          readOnly={busy}
          value={code}
          onChange={handleChange}
          className={`input code-input ${error ? 'border-danger' : ''}`}
        />
        <div id="code-note" className="mt-3 min-h-6">
          {error
            ? <p role="alert" className="text-danger">{error}</p>
            : <p role="status" className="text-ink-soft">{busy ? 'One moment' : notice || 'No email? Look in your spam folder too.'}</p>}
        </div>
        <button type="submit" className="btn btn-primary mt-4 w-full" disabled={busy || code.length < LENGTH}>Confirm email</button>
        <button type="button" className="btn mt-2 w-full text-ink-soft enabled:hover:text-ink" onClick={resend} disabled={busy || wait > 0}>
          {wait > 0 ? `Send again in ${wait} s` : 'Send a new code'}
        </button>
      </form>
    </AuthCard>
  );
}
