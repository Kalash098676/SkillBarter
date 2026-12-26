import { ChatCircleDotsIcon } from '@phosphor-icons/react';
import { Link } from 'react-router';
import Avatar from '../components/Avatar.jsx';
import PageHeader from '../components/PageHeader.jsx';
import { EmptyPage, ErrorState, Loading } from '../components/States.jsx';
import { useApi } from '../hooks/useApi.js';
import { usePolling } from '../hooks/usePolling.js';
import { formatRecent } from '../utils/time.js';

export default function Chats() {
  const { data, error, reload, refresh } = useApi('/chats');
  usePolling(refresh, 10_000);

  const header = <PageHeader title="Chats" icon={ChatCircleDotsIcon} tone="fitness">Plan your classes with the people you swap with.</PageHeader>;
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
              <Link to={`/chats/${person.id}`} className={`row flex items-center gap-4 p-4 -outline-offset-2 sm:px-5 ${unread > 0 ? 'bg-(--tone-soft)' : ''}`}>
                <Avatar name={person.name} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{person.name}</span>
                  <span className={`block truncate ${unread > 0 ? 'font-semibold' : 'text-ink-soft'}`}>{last ? `${last.mine ? 'You: ' : ''}${last.text}` : 'Say hello and plan your class'}</span>
                </span>
                <span className="grid shrink-0 justify-items-end gap-1 text-sm text-ink-soft">
                  {last && formatRecent(last.sentAt)}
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
