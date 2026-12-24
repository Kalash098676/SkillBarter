import { useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api/client.js';
import AuthCard from '../components/AuthCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useAction } from '../hooks/useAction.js';
import { useLinkToken } from '../hooks/useLinkToken.js';

// Confirming needs a click. Some mail apps open every link to scan it, and that
// must not use up the link.
export default function VerifyEmail() {
  const token = useLinkToken();
  const { refreshUser } = useAuth();
  const { busy, error, run } = useAction();
  const [done, setDone] = useState(false);

  if (done) {
    return (
      <AuthCard title="Email confirmed" intro="You can now request swaps and book classes.">
        <Link to="/dashboard" className="btn btn-primary mt-6">Go to your dashboard</Link>
      </AuthCard>
    );
  }
  if (!token) return <AuthCard title="This link is not complete" intro="Open the link from your email again. You can ask for a new one after logging in." />;

  async function confirm() {
    const ok = await run(async () => {
      await api.post('/auth/verify-email', { token });
      await refreshUser();
    });
    if (ok) setDone(true);
  }

  return (
    <AuthCard title="Confirm your email" intro="One click and your account is ready.">
      {error && (
        <p role="alert" className="mt-5 rounded-2xl bg-coral-soft px-4 py-3 text-danger">
          {error} <Link to="/dashboard" className="link">Open SkillCircle</Link>
        </p>
      )}
      <button type="button" className="btn btn-primary mt-6 w-full" onClick={confirm} disabled={busy}>
        {busy ? 'Confirming' : 'Confirm email'}
      </button>
    </AuthCard>
  );
}
