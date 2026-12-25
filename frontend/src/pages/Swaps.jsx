import { SwapIcon } from '@phosphor-icons/react';
import { Link } from 'react-router';
import PageHeader from '../components/PageHeader.jsx';
import { ErrorState, Loading } from '../components/States.jsx';
import SwapCard from '../components/SwapCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useApi } from '../hooks/useApi.js';

export default function Swaps() {
  const { user, refreshUser } = useAuth();
  const { data, error, reload, refresh } = useApi('/swaps');

  if (error) return <ErrorState title="Your swaps did not load" message={error} onRetry={reload} />;
  if (!data) return <Loading label="Loading your swaps" />;

  const needsMe = (swap) => swap.status === 'pending' && !swap.acceptedBy.includes(user.id);
  const groups = [
    ['Needs your answer', data.swaps.filter(needsMe)],
    ['Active', data.swaps.filter((swap) => swap.status === 'active')],
    ['Waiting for others', data.swaps.filter((swap) => swap.status === 'pending' && !needsMe(swap))],
    ['Past', data.swaps.filter((swap) => !['pending', 'active'].includes(swap.status))],
  ].filter(([, swaps]) => swaps.length > 0);

  const handleChange = async () => {
    await Promise.all([refresh(), refreshUser()]);
  };

  return (
    <>
      <PageHeader title="My swaps" tone="sun" icon={SwapIcon} />
      {groups.length === 0 && (
        <section className="mt-6 grid justify-items-center gap-4 rounded-3xl border border-line bg-white px-6 py-14 text-center">
          <h2 className="text-2xl">No swaps yet</h2>
          <p className="max-w-md text-ink-soft">Send a request from your matches. It starts when everyone accepts.</p>
          <Link to="/matches" className="btn btn-primary">See your matches</Link>
        </section>
      )}
      {groups.map(([title, swaps]) => (
        <section key={title} className="mt-8">
          <h2 className="mb-3 text-xl">{title}</h2>
          <div className="grid gap-4">
            {swaps.map((swap) => <SwapCard key={swap.id} swap={swap} myId={user.id} onChange={handleChange} />)}
          </div>
        </section>
      ))}
    </>
  );
}
