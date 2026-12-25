import { useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api/client.js';
import { usePopup } from '../context/PopupContext.jsx';
import { useAction } from '../hooks/useAction.js';
import { toPeople } from '../utils/people.js';
import { formatDayTime } from '../utils/time.js';
import BookingForm from './BookingForm.jsx';
import ReportMember from './ReportMember.jsx';
import SwapCircle from './SwapCircle.jsx';

const DOTS = ['bg-coral', 'bg-sun', 'bg-teal'];
const TYPES = { direct: 'Two-way swap', circle: 'Three-person circle', credit: 'Credit class' };
const STATUS = {
  pending: ['Waiting', 'bg-sun'],
  active: ['Active', 'bg-teal'],
  completed: ['Completed', 'bg-mist'],
  rejected: ['Declined', 'bg-coral-soft'],
  cancelled: ['Cancelled', 'bg-mist'],
};
const CLASS_STATUS = { completed: 'Class completed', disputed: 'Problem reported, waiting for an admin' };

const andList = new Intl.ListFormat('en');

export default function SwapCard({ swap, myId, onChange }) {
  const { busy, error, run } = useAction();
  const { ask } = usePopup();
  const [isBooking, setIsBooking] = useState(false);

  const isMe = (id) => id === myId;
  const nameOf = (id) => swap.members.find((member) => member.id === id).name;
  const others = swap.members.filter((member) => !isMe(member.id));
  const waitingFor = swap.members.filter((member) => !swap.acceptedBy.includes(member.id));
  const needsMe = swap.status === 'pending' && waitingFor.some((member) => isMe(member.id));
  const isSender = isMe(swap.requestedBy);
  const [statusText, statusColor] = STATUS[swap.status];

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

  return (
    <article className="rounded-3xl border border-line bg-white p-5 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-3xl break-words">{andList.format(others.map((member) => member.name))}</h3>
          <p className="mt-1 text-ink-soft">{TYPES[swap.type]}, {others.map((member) => member.city).join(' and ')}</p>
        </div>
        <span className={`rounded-full px-4 py-1.5 font-semibold ${statusColor}`}>{statusText}</span>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-6">
        {swap.type !== 'credit' && ['pending', 'active'].includes(swap.status) && (
          <div className="mx-auto rounded-full bg-ink p-3 sm:mx-0">
            <SwapCircle people={toPeople(swap, myId)} className="w-52" />
          </div>
        )}
        <ol className="grid min-w-0 flex-1 basis-60 gap-3">
          {swap.links.map((link, i) => (
            <li key={link.teacher} className="flex gap-3">
              <span className={`mt-1.5 size-3.5 shrink-0 rounded-full ${DOTS[i]}`} aria-hidden="true" />
              <div>
                <p>
                  {isMe(link.teacher) ? 'You teach' : `${nameOf(link.teacher)} teaches`} <strong>{link.skill}</strong> to{' '}
                  {isMe(link.student) ? 'you' : nameOf(link.student)}
                </p>
                {link.session ? (
                  <p className="text-sm text-ink-soft">{CLASS_STATUS[link.session.status] ?? `Booked for ${formatDayTime(link.session.startTime)}`}</p>
                ) : (
                  swap.status === 'active' && (
                    <p className="text-sm text-ink-soft">{isMe(link.student) ? 'Ready for you to book' : `${nameOf(link.student)} has not booked yet`}</p>
                  )
                )}
              </div>
            </li>
          ))}
        </ol>
      </div>

      {swap.status === 'pending' && !needsMe && (
        <p className="mt-5 text-ink-soft">Waiting for {andList.format(waitingFor.map((member) => member.name))} to accept.</p>
      )}

      {isBooking && canBook ? (
        <div className="mt-6 border-t border-line pt-6">
          <BookingForm swapId={swap.id} teacherName={nameOf(myClass.teacher)} onBooked={async () => { await onChange(); setIsBooking(false); }} />
        </div>
      ) : null}

      <div className="mt-6 flex flex-wrap gap-3 empty:hidden">
        {needsMe && (
          <>
            <button type="button" className="btn btn-primary" disabled={busy} onClick={() => act('accept')}>Accept</button>
            <button type="button" className="btn btn-quiet" disabled={busy} onClick={() => act('reject')}>Decline</button>
          </>
        )}
        {canBook && (
          <button type="button" className={`btn ${isBooking ? 'btn-quiet' : 'btn-primary'}`} onClick={() => setIsBooking(!isBooking)}>
            {isBooking ? 'Close booking' : 'Book your class'}
          </button>
        )}
        {['active', 'completed'].includes(swap.status) &&
          others.map((member) => (
            <Link key={member.id} to={`/chats/${member.id}`} className="btn btn-quiet">Message {member.name.split(' ')[0]}</Link>
          ))}
        {(swap.status === 'active' || (swap.status === 'pending' && isSender)) && (
          <button type="button" className="btn btn-quiet" disabled={busy} onClick={end}>
            {swap.status === 'active' ? 'End swap' : 'Withdraw request'}
          </button>
        )}
      </div>
      {error && <p role="alert" className="mt-3 text-danger">{error}</p>}
      <div className="mt-4 grid gap-1">
        {others.map((member) => <ReportMember key={member.id} userId={member.id} name={member.name} />)}
      </div>
    </article>
  );
}
