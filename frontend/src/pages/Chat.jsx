import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { api } from '../api/client.js';
import ReportMember from '../components/ReportMember.jsx';
import { ErrorState, Loading } from '../components/States.jsx';
import { useAction } from '../hooks/useAction.js';
import { useApi } from '../hooks/useApi.js';
import { usePolling } from '../hooks/usePolling.js';
import { formatDayTime } from '../utils/time.js';

// Links people send, such as a Meet link, become clickable. Only http(s) links
// match, and everything else stays plain text.
function MessageText({ text }) {
  return text.split(/(https?:\/\/[^\s]+)/).map((part, i) =>
    i % 2 === 1 ? <a key={i} href={part} target="_blank" rel="noreferrer" className="underline underline-offset-2">{part}</a> : part,
  );
}

function Conversation({ id }) {
  const { data, error, reload, refresh } = useApi(`/chats/${id}`);
  const { busy, error: sendError, run } = useAction();
  const [text, setText] = useState('');
  const listRef = useRef(null);
  usePolling(refresh, 4_000);

  const lastId = data?.messages.at(-1)?.id;
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [lastId]);

  if (error) return <ErrorState title="This chat did not load" message={error} onRetry={reload} />;
  if (!data) return <Loading label="Loading the chat" />;

  async function handleSubmit(event) {
    event.preventDefault();
    if (busy || !text.trim()) return;
    if (await run(() => api.post(`/chats/${id}`, { text }))) {
      setText('');
      await refresh().catch(() => {}); // the next poll shows it otherwise
    }
  }

  return (
    <>
      <section className="flex h-[calc(100dvh-13.5rem)] min-h-96 flex-col overflow-hidden rounded-3xl border border-line bg-white lg:h-[calc(100dvh-12rem)]">
        <header className="flex items-center gap-3 border-b border-line px-4 py-3 sm:px-6">
          <Link to="/chats" aria-label="All chats" className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-mist">
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
          </Link>
          <h1 className="min-w-0 truncate text-xl">{data.person.name}</h1>
        </header>

        <ol ref={listRef} role="log" aria-label="Messages" tabIndex={0} className="flex flex-1 flex-col gap-3 overflow-y-auto p-4 -outline-offset-2 sm:p-6">
          {data.messages.length === 0 && <li className="m-auto max-w-xs text-center text-ink-soft">No messages yet. Agree on a time, or share what you want to learn.</li>}
          {data.messages.map((message) => (
            <li key={message.id} className={`max-w-[85%] sm:max-w-[70%] ${message.mine ? 'self-end' : 'self-start'}`}>
              <p className={`rounded-3xl px-4 py-2.5 break-words whitespace-pre-line ${message.mine ? 'rounded-br-md bg-ink text-white' : 'rounded-bl-md bg-teal-soft'}`}>
                <span className="sr-only">{message.mine ? 'You: ' : `${data.person.name}: `}</span>
                <MessageText text={message.text} />
              </p>
              <p className={`mt-1 px-2 text-xs text-ink-soft ${message.mine ? 'text-right' : ''}`}>{formatDayTime(message.sentAt)}</p>
            </li>
          ))}
        </ol>

        {data.canSend ? (
          <form onSubmit={handleSubmit} className="border-t border-line p-3 sm:p-4">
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
                className="field-sizing-content max-h-32 min-h-12 min-w-0 flex-1 resize-none rounded-3xl border border-line px-4 py-3"
              />
              <button type="submit" className="btn btn-primary shrink-0" disabled={busy || !text.trim()}>{busy ? 'Sending' : 'Send'}</button>
            </div>
          </form>
        ) : (
          <p className="border-t border-line p-4 text-center text-ink-soft">You can write again when you share an active swap.</p>
        )}
      </section>
      <div className="mt-3 px-2"><ReportMember userId={id} name={data.person.name} /></div>
    </>
  );
}

export default function Chat() {
  const { id } = useParams();
  return <Conversation key={id} id={id} />;
}
