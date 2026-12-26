import { Fragment, useEffect, useRef, useState } from 'react';
import { CaretLeftIcon } from '@phosphor-icons/react';
import { Link, useParams } from 'react-router';
import { api } from '../api/client.js';
import Avatar from '../components/Avatar.jsx';
import ReportMember from '../components/ReportMember.jsx';
import { ErrorState, Loading } from '../components/States.jsx';
import { useAction } from '../hooks/useAction.js';
import { useApi } from '../hooks/useApi.js';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { usePolling } from '../hooks/usePolling.js';
import { dayKey, dayLabel, formatTime } from '../utils/time.js';

// Links people send, such as a Meet link, become clickable. Only http(s) links
// match, and everything else stays plain text.
function MessageText({ text }) {
  return text.split(/(https?:\/\/[^\s]+)/).map((part, i) =>
    i % 2 === 1 ? <a key={i} href={part} target="_blank" rel="noreferrer" className="underline underline-offset-2">{part}</a> : part,
  );
}

// The time stands under the last of several quick messages of one person.
const isLastOfGroup = (message, next) =>
  !next || next.mine !== message.mine || new Date(next.sentAt) - new Date(message.sentAt) > 5 * 60_000 || dayKey(next.sentAt) !== dayKey(message.sentAt);

function closedReason({ person, isPending, left }) {
  if (person.isDeleted) return 'This member has deleted their account.';
  if (isPending && left === 0) return 'You have sent 5 messages. You can write more once everyone accepts the request.';
  return 'This chat is read-only, because you share no open swap.';
}

function Conversation({ id }) {
  const { data, error, reload, refresh } = useApi(`/chats/${id}`);
  const { busy, error: sendError, run } = useAction();
  const [text, setText] = useState('');
  const [isReporting, setReporting] = useState(false);
  const listRef = useRef(null);
  usePolling(refresh, 4_000);
  usePageTitle(data ? `Chat with ${data.person.name}` : 'Chat');

  // Messages that were already there when the chat was opened do not move.
  const oldIds = useRef(null);
  if (data && !oldIds.current) oldIds.current = new Set(data.messages.map((message) => message.id));

  const lastId = data?.messages.at(-1)?.id;
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [lastId]);

  if (error) return <ErrorState title="This chat did not load" message={error} onRetry={reload} />;
  if (!data) return <Loading label="Loading the chat" shape="list" />;

  async function handleSubmit(event) {
    event.preventDefault();
    if (busy || !text.trim()) return;
    if (await run(() => api.post(`/chats/${id}`, { text }))) {
      setText((now) => (now === text ? '' : now)); // keep what was typed meanwhile
      await refresh().catch(() => {}); // the next poll shows it otherwise
    }
  }

  return (
    <>
      <section className="card flex h-[calc(100dvh-13.5rem)] min-h-96 flex-col overflow-hidden lg:h-[calc(100dvh-11rem)]">
        <header className="flex items-center gap-2 border-b border-line px-3 py-2">
          <Link to="/chats" aria-label="All chats" className="grid size-11 shrink-0 place-items-center rounded-lg text-ink-soft transition-colors hover:bg-mist hover:text-ink">
            <CaretLeftIcon className="size-5" aria-hidden="true" />
          </Link>
          <Avatar name={data.person.name} className="size-9" />
          <h1 className="min-w-0 truncate text-lg">{data.person.name}</h1>
        </header>

        {/* The log announces new messages, the list inside it keeps them countable. */}
        <div ref={listRef} role="log" aria-label="Messages" tabIndex={0} className="chat-log flex flex-1 flex-col overflow-y-auto -outline-offset-2">
        <ol className="flex flex-auto shrink-0 flex-col gap-1.5 p-4 sm:p-6">
          {data.messages.length === 0 && <li className="m-auto max-w-xs text-center text-ink-soft">No messages yet. Agree on a time, or share what you want to learn.</li>}
          {data.messages.map((message, i) => (
            <Fragment key={message.id}>
            {(i === 0 || dayKey(message.sentAt) !== dayKey(data.messages[i - 1].sentAt)) && (
              <li className="my-2 self-center rounded-full bg-white px-3 py-1 text-xs font-semibold text-ink-soft shadow-sm">{dayLabel(message.sentAt)}</li>
            )}
            <li className={`max-w-[85%] sm:max-w-[70%] ${message.mine ? 'self-end' : 'self-start'} ${oldIds.current.has(message.id) ? '' : message.mine ? 'from-right' : 'from-left'}`}>
              <p className={`rounded-xl px-3.5 py-2 break-words whitespace-pre-line ${message.mine ? 'rounded-br-sm bg-brand text-white' : 'rounded-bl-sm border border-line bg-white'}`}>
                <span className="sr-only">{message.mine ? 'You: ' : `${data.person.name}: `}</span>
                <MessageText text={message.text} />
              </p>
              {isLastOfGroup(message, data.messages[i + 1]) && (
                <p className={`mt-1 mb-2 px-1 text-xs text-ink-soft ${message.mine ? 'text-right' : ''}`}>{formatTime(message.sentAt)}</p>
              )}
            </li>
            </Fragment>
          ))}
        </ol>
        </div>

        {data.canSend ? (
          <form onSubmit={handleSubmit} className="border-t border-line p-3 sm:p-4">
            {data.left !== null && (
              <p className="mb-2 px-2 text-sm text-ink-soft">
                {data.left} {data.left === 1 ? 'message' : 'messages'} left until everyone accepts the request.
              </p>
            )}
            {sendError && <p role="alert" className="mb-2 px-2 text-danger">{sendError}</p>}
            <div className="flex items-end gap-2">
              <textarea
                aria-label="Message"
                placeholder="Write a message"
                rows="1"
                maxLength={1000}
                value={text}
                onChange={(event) => setText(event.target.value)}
                onKeyDown={(event) => {
                  // isComposing: Enter also picks a word on Hindi and other keyboards.
                  if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) handleSubmit(event);
                }}
                className="input field-sizing-content max-h-32 min-w-0 flex-1 resize-none py-2.5"
              />
              <button type="submit" className="btn btn-primary shrink-0" disabled={busy || !text.trim()}>{busy ? 'Sending' : 'Send'}</button>
            </div>
          </form>
        ) : (
          <p className="border-t border-line p-4 text-center text-ink-soft">{closedReason(data)}</p>
        )}
      </section>
      {!data.person.isDeleted && (isReporting
        ? <ReportMember userId={id} name={data.person.name} onClose={() => setReporting(false)} />
        : <button type="button" className="btn btn-plain -ml-2 text-sm" onClick={() => setReporting(true)}>Report {data.person.name}</button>)}
    </>
  );
}

export default function Chat() {
  const { id } = useParams();
  return <Conversation key={id} id={id} />;
}
