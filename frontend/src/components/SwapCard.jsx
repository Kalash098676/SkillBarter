import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api/client.js';
import { usePopup } from '../context/PopupContext.jsx';
import { useAction } from '../hooks/useAction.js';
import { toPeople } from '../utils/people.js';
import { formatDayTime } from '../utils/time.js';
import { pointAt } from '../utils/pointAt.js';
import ActionMenu from './ActionMenu.jsx';
import BookingForm from './BookingForm.jsx';
import Confetti from './Confetti.jsx';
import ReportMember from './ReportMember.jsx';
import SwapCircle from './SwapCircle.jsx';

const DOTS = ['bg-coral', 'bg-sun', 'bg-teal'];
const TYPES = { direct: 'Two-way swap', circle: 'Three-person circle', credit: 'Credit class' };
const STATUS = {
  pending: ['Waiting', 'bg-sun-soft text-sun'],
  active: ['Active', 'bg-brand-soft text-brand'],
  completed: ['Completed', 'bg-mist text-ink-soft'],
  rejected: ['Declined', 'bg-mist text-ink-soft'],
  cancelled: ['Cancelled', 'bg-mist text-ink-soft'],
};
// The line on top: the people while it is active, otherwise the status.
const ACCENT = {
  pending: '[--accent:var(--color-sun)]',
  completed: '[--accent:var(--color-brand)]',
  rejected: '[--accent:var(--color-line)]',
  cancelled: '[--accent:var(--color-line)]',
};
const CLASS_STATUS = { completed: 'Class completed', disputed: 'Problem reported, waiting for an admin' };

const andList = new Intl.ListFormat('en');

function Status({ status, isJustActive }) {
  const [text, color] = STATUS[status];
  if (!isJustActive) {
    return <span className={`tag ${color}`}>{status === 'pending' && <span className="pulse-dot" aria-hidden="true" />}{text}</span>;
  }
  const [oldText, oldColor] = STATUS.pending;
  return (
    <span className="grid justify-items-end *:col-start-1 *:row-start-1">
      <span className={`tag status-before ${oldColor}`} aria-hidden="true">{oldText}</span>
      <span className={`tag status-after ${color}`}>{text}</span>
    </span>
  );
}

// isJustActive: the last person accepted a moment ago, so show it happening.
export default function SwapCard({ swap, myId, isJustActive, onChange }) {
  const card = useRef(null);
  useEffect(() => {
    if (!isJustActive) return;
    // It moved to another group, which may be off screen.
    const isCalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    card.current.scrollIntoView({ block: 'nearest', behavior: isCalm ? 'auto' : 'smooth' });
  }, [isJustActive]);
  const { busy, error, run } = useAction();
  const { ask } = usePopup();
  const [isBooking, setIsBooking] = useState(false);
  const [reported, setReported] = useState(null); // the member a report is written about
  const menu = useRef(null);
  const [active, setActive] = useState(null); // the teacher pointed at

  const isMe = (id) => id === myId;
  const nameOf = (id) => swap.members.find((member) => member.id === id).name;
  const others = swap.members.filter((member) => !isMe(member.id));
  const reachable = others.filter((member) => !member.isDeleted);
  const waitingFor = swap.members.filter((member) => !swap.acceptedBy.includes(member.id));
  const needsMe = swap.status === 'pending' && waitingFor.some((member) => isMe(member.id));
  const isSender = isMe(swap.requestedBy);

  const act = (action) => run(async () => {
    await api.post(`/swaps/${swap.id}/${action}`);
    await onChange();
  });
  async function end() {
    const question =
      swap.status === 'pending'
        ? { title: 'Withdraw this request?', text: 'Nobody can accept it after that.', yes: 'Withdraw', no: 'Keep request' }
        : { title: 'End this swap?', text: 'Booked classes in it will be cancelled.', yes: 'End swap', no: 'Keep swap' };
    if (await ask(question)) act('cancel');
  }

  const myClass = swap.links.find((link) => isMe(link.student));
  const canBook = swap.status === 'active' && myClass && !myClass.session;
  const hasLinks = swap.status === 'active' && swap.links.some((link) => link.session?.status === 'booked' && (isMe(link.teacher) || isMe(link.student)));
  const chats = ['pending', 'active', 'completed'].includes(swap.status)
    ? reachable.map((member) => ({ label: `Message ${member.name.split(' ')[0]}`, to: `/chats/${member.id}` }))
    : [];
  // One main button and one other one. Everything else is in the menu.
  const isAnswering = needsMe || (isBooking && canBook);
  const more = [
    ...(isAnswering ? chats : []),
    ...(hasLinks && canBook ? [{ label: 'See video links', to: '/classes' }] : []),
    ...(swap.status === 'active' ? [{ label: 'End swap', onSelect: end, isRisky: true }] : []),
    ...(swap.status === 'pending' && isSender ? [{ label: 'Withdraw request', onSelect: end, isRisky: true }] : []),
    ...reachable.map((member) => ({ label: `Report ${member.name}`, onSelect: () => setReported(member) })),
  ];

  return (
    <article ref={card} className={`card card-lift accent-line scroll-mt-20 scroll-mb-24 p-5 sm:p-6 ${ACCENT[swap.status] ?? (swap.type === 'circle' ? 'is-circle' : 'is-pair')}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-xl break-words">{andList.format(others.map((member) => member.name))}</h3>
          <p className="text-sm text-ink-soft">{[TYPES[swap.type], andList.format(others.map((member) => member.city).filter(Boolean))].filter(Boolean).join(', ')}</p>
        </div>
        <Status status={swap.status} isJustActive={isJustActive} />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-8 gap-y-4">
        {swap.type !== 'credit' && ['pending', 'active'].includes(swap.status) && (
          <div className="relative mx-auto w-64 shrink-0 sm:mx-0">
            {/* My answer was the last one, so my line closes the circle. */}
            <SwapCircle people={toPeople(swap, myId)} active={active} onActive={setActive} closing={isJustActive ? swap.links.findIndex((link) => isMe(link.teacher)) : undefined} delay={0.3} className="w-full" />
            {isJustActive && <Confetti delay={1.3} />}
          </div>
        )}
        <ol className="-mx-3 grid min-w-0 flex-1 basis-60 gap-1">
          {swap.links.map((link, i) => (
            <li key={link.teacher} {...pointAt(i, active, setActive)}>
              <span className={`mt-2 size-2.5 shrink-0 rounded-full ${DOTS[i]}`} aria-hidden="true" />
              <div className="min-w-0">
                <p className="break-words">
                  {isMe(link.teacher) ? 'You teach' : `${nameOf(link.teacher)} teaches`} <strong>{link.skill}</strong> to{' '}
                  {isMe(link.student) ? 'you' : nameOf(link.student)}
                </p>
                {link.session ? (
                  <p className="text-sm text-ink-soft">{CLASS_STATUS[link.session.status] ?? `Booked for ${formatDayTime(link.session.startTime)}`}</p>
                ) : (
                  swap.status === 'active' && (
                    <p className="text-sm text-ink-soft">{isMe(link.student) ? 'No time yet. Choose one below.' : `${nameOf(link.student)} has not chosen a time yet`}</p>
                  )
                )}
              </div>
            </li>
          ))}
        </ol>
      </div>

      {swap.status === 'pending' && !needsMe && (
        <p className="mt-4 text-ink-soft">Waiting for {andList.format(waitingFor.map((member) => member.name))} to accept.</p>
      )}

      {isBooking && canBook ? (
        <div className="rise mt-5 border-t border-line pt-5">
          <BookingForm swapId={swap.id} teacherName={nameOf(myClass.teacher)} onBooked={async () => { await onChange(); setIsBooking(false); }} />
        </div>
      ) : null}

      <div className="mt-5 flex flex-wrap gap-3 empty:hidden">
        {needsMe && (
          <>
            <button type="button" className="btn btn-primary" disabled={busy} onClick={() => act('accept')}>Accept</button>
            <button type="button" className="btn btn-quiet" disabled={busy} onClick={() => act('reject')}>Decline</button>
          </>
        )}
        {canBook && (
          <button type="button" className={`btn ${isBooking ? 'btn-quiet' : 'btn-primary'}`} onClick={() => setIsBooking(!isBooking)}>
            {isBooking ? 'Close' : 'Choose a time'}
          </button>
        )}
        {hasLinks && !canBook && <Link to="/classes" className="btn btn-primary">See video links</Link>}
        {!isAnswering && chats.length === 1 && <Link to={chats[0].to} className="btn btn-quiet">{chats[0].label}</Link>}
        {!isAnswering && chats.length > 1 && <ActionMenu isMain text="Message" hint="someone in this circle" items={chats.map(({ label, to }) => ({ label: label.replace('Message ', ''), to }))} />}
        {more.length > 0 && <ActionMenu ref={menu} items={more} disabled={busy} />}
      </div>
      {error && <p role="alert" className="mt-3 text-danger">{error}</p>}
      {reported && <ReportMember key={reported.id} userId={reported.id} name={reported.name} onClose={() => { setReported(null); menu.current?.focus(); }} />}
    </article>
  );
}
