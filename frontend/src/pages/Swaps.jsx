import { useState } from 'react';
import { SwapIcon } from '@phosphor-icons/react';
import { Link } from 'react-router';
import PageHeader from '../components/PageHeader.jsx';
import { EmptyPage, ErrorState, Loading } from '../components/States.jsx';
import SwapCard from '../components/SwapCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useApi } from '../hooks/useApi.js';

export default function Swaps() {
  const { user, refreshUser } = useAuth();
  const { data, error, reload, refresh } = useApi('/swaps');

  const [justActive, setJustActive] = useState([]); // ids of swaps that started while this page is open
  const header = <PageHeader title="My swaps" icon={SwapIcon} tone="sun">Requests, active swaps and past ones.</PageHeader>;

  if (error) return <>{header}<ErrorState title="Your swaps did not load" message={error} onRetry={reload} /></>;
  if (!data) return <>{header}<Loading label="Loading your swaps" /></>;

  const needsMe = (swap) => swap.status === 'pending' && !swap.acceptedBy.includes(user.id);
  const groups = [
    ['Needs your answer', data.swaps.filter(needsMe)],
    ['Active', data.swaps.filter((swap) => swap.status === 'active')],
    ['Waiting for others', data.swaps.filter((swap) => swap.status === 'pending' && !needsMe(swap))],
    ['Past', data.swaps.filter((swap) => !['pending', 'active'].includes(swap.status))],
  ].filter(([, swaps]) => swaps.length > 0);

  const handleChange = async () => {
    const waiting = data.swaps.filter((swap) => swap.status === 'pending').map((swap) => swap.id);
    const [next] = await Promise.all([refresh(), refreshUser()]);
    setJustActive(next.swaps.filter((swap) => swap.status === 'active' && waiting.includes(swap.id)).map((swap) => swap.id));
  };

  return (
    <>
      {header}
      {groups.length === 0 && (
        <EmptyPage title="No swaps yet" action={<Link to="/matches" className="btn btn-primary">See your matches</Link>}>
          Send a request from your matches. Your classes are booked when everyone accepts.
        </EmptyPage>
      )}
      {groups.map(([title, swaps]) => (
        <section key={title} className="mt-8 first-of-type:mt-0">
          <h2 className="mb-3 text-lg">{title}</h2>
          <div className="grid gap-4">
            {swaps.map((swap, i) => (
              <div key={swap.id} className="rise min-w-0" style={{ '--delay': `${Math.min(i, 5) * 70}ms` }}>
                <SwapCard swap={swap} myId={user.id} isJustActive={justActive.includes(swap.id)} onChange={handleChange} />
              </div>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
