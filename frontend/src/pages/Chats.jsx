import { ChatCircleDotsIcon } from '@phosphor-icons/react';
import { Link } from 'react-router';
import PageHeader from '../components/PageHeader.jsx';
import { ErrorState, Loading } from '../components/States.jsx';
import { useApi } from '../hooks/useApi.js';
import { usePolling } from '../hooks/usePolling.js';
import { formatDayTime } from '../utils/time.js';

export default function Chats() {
  const { data, error, reload, refresh } = useApi('/chats');
  usePolling(refresh, 10_000);

  if (error) return <ErrorState title="Your chats did not load" message={error} onRetry={reload} />;
  if (!data) return <Loading label="Loading your chats" />;

  return (
    <>
      <PageHeader title="Chats" tone="coral" icon={ChatCircleDotsIcon} />
      {data.chats.length === 0 ? (
        <section className="mt-6 grid justify-items-center gap-4 rounded-3xl border border-line bg-white px-6 py-14 text-center">
          <h2 className="text-2xl">No chats yet</h2>
          <p className="max-w-md text-ink-soft">You can write to someone as soon as everybody has accepted your swap.</p>
          <Link to="/swaps" className="btn btn-primary">See your swaps</Link>
        </section>
      ) : (
        <ul className="mt-6 overflow-hidden rounded-3xl border border-line bg-white">
          {data.chats.map(({ person, last, unread }) => (
            <li key={person.id} className="border-t border-line first:border-0">
              <Link to={`/chats/${person.id}`} className="flex items-center gap-4 p-4 -outline-offset-2 hover:bg-mist sm:px-6">
                <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-full bg-teal-soft font-display text-lg font-semibold">
                  {person.name[0].toUpperCase()}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{person.name}</span>
                  <span className="block truncate text-ink-soft">{last ? `${last.mine ? 'You: ' : ''}${last.text}` : 'Say hello and plan your class'}</span>
                </span>
                <span className="grid shrink-0 justify-items-end gap-1 text-sm text-ink-soft">
                  {last && formatDayTime(last.sentAt)}
                  {unread > 0 && <span className="rounded-full bg-coral px-2 font-semibold text-ink">{unread} new</span>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
