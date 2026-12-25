import { Link } from 'react-router';
import PageHeader from '../components/PageHeader.jsx';
import { EmptyPage, ErrorState, Loading } from '../components/States.jsx';
import { useApi } from '../hooks/useApi.js';
import { usePolling } from '../hooks/usePolling.js';
import { formatDayTime } from '../utils/time.js';

export default function Chats() {
  const { data, error, reload, refresh } = useApi('/chats');
  usePolling(refresh, 10_000);

  const header = <PageHeader title="Chats" />;
  if (error) return <>{header}<ErrorState title="Your chats did not load" message={error} onRetry={reload} /></>;
  if (!data) return <>{header}<Loading label="Loading your chats" shape="list" /></>;

  return (
    <>
      {header}
      {data.chats.length === 0 ? (
        <EmptyPage title="No chats yet" action={<Link to="/swaps" className="btn btn-primary">See your swaps</Link>}>
          A chat opens as soon as one of you sends a swap request.
        </EmptyPage>
      ) : (
        <ul className="card overflow-hidden">
          {data.chats.map(({ person, last, unread }, i) => (
            <li key={person.id} className="rise border-t border-line first:border-0" style={{ '--delay': `${Math.min(i, 8) * 40}ms` }}>
              <Link to={`/chats/${person.id}`} className="flex items-center gap-4 p-4 -outline-offset-2 transition-colors hover:bg-mist sm:px-5">
                <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-soft font-semibold text-brand">
                  {person.name[0].toUpperCase()}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{person.name}</span>
                  <span className="block truncate text-ink-soft">{last ? `${last.mine ? 'You: ' : ''}${last.text}` : 'Say hello and plan your class'}</span>
                </span>
                <span className="grid shrink-0 justify-items-end gap-1 text-sm text-ink-soft">
                  {last && formatDayTime(last.sentAt)}
                  {unread > 0 && <span className="badge-in rounded-full bg-coral px-2 font-semibold text-white">{unread} new</span>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
