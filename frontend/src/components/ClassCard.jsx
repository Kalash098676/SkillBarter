import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api/client.js';
import { usePopup } from '../context/PopupContext.jsx';
import { useAction } from '../hooks/useAction.js';
import { useCelebrate } from '../hooks/useCelebrate.jsx';
import { formatDay, formatDayNumber, formatMonth, formatTime, formatWeekday, canJoin, startsIn } from '../utils/time.js';
import ActionMenu from './ActionMenu.jsx';
import BookingForm from './BookingForm.jsx';
import ReasonForm from './ReasonForm.jsx';
import SkillIcon, { categoryClass } from './SkillIcon.jsx';

// A class that is not closed yet. phase: upcoming | live | ended
export default function ClassCard({ session, phase, now, onChange }) {
  const { busy, error, run } = useAction();
  const { ask } = usePopup();
  const celebrate = useCelebrate();
  const [isReporting, setIsReporting] = useState(false);
  const [isMoving, setIsMoving] = useState(false);
  const menu = useRef(null);
  const moving = useRef(null);
  useEffect(() => { if (isMoving) moving.current?.focus(); }, [isMoving]);
  const isGoogle = session.meetLink.startsWith('https://meet.google.com/');
  const needsLogin = session.meetLink.startsWith('https://meet.jit.si/'); // one of the two has to log in there
  const isStudent = session.role === 'student';

  const act = (action, body) => run(async () => {
    await api.post(`/sessions/${session.id}/${action}`, body);
    await onChange();
  });

  async function cancel() {
    const isSure = await ask({ title: 'Cancel this class?', text: 'The held credit goes back to the student.', yes: 'Cancel class', no: 'Keep class' });
    if (isSure) act('cancel');
  }

  async function complete() {
    const isDone = await act('complete');
    // This may have been the last class of a circle. Only a bonus, so errors are ignored.
    if (isDone) api.get('/swaps').then((data) => celebrate(data.swaps)).catch(() => {});
  }

  const isUpcoming = phase === 'upcoming';
  const isJoinable = canJoin(session, now.getTime());
  const chat = { label: 'Message', to: `/chats/${session.with.id}` };
  // One main button and one other one. Everything else is in the menu.
  const more = [
    ...(isUpcoming && !isJoinable ? [{ ...chat, label: `Message ${session.with.name.split(' ')[0]}` }] : []),
    ...(isUpcoming && isStudent && !isMoving ? [{ label: 'Change time', onSelect: () => setIsMoving(true) }] : []),
    ...(isUpcoming ? [{ label: 'Cancel class', onSelect: cancel, isRisky: true }] : []),
    ...(phase === 'ended' ? [{ label: 'Report a problem', onSelect: () => setIsReporting(true) }] : []),
  ];

  return (
    <article className={`card card-lift accent-line h-full p-5 ${categoryClass(session.skill)}`}>
      <div className="flex gap-4">
        <div className="date-tile" aria-hidden="true">
          <span>{formatWeekday(session.startTime)}</span>
          <strong>{formatDayNumber(session.startTime)}</strong>
          <span>{formatMonth(session.startTime)}</span>
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="flex items-center gap-2 text-lg"><SkillIcon name={session.skill} className="size-5 shrink-0 text-(--cat)" /><span className="min-w-0 break-words">{session.skill}</span></h3>
          <p>{isStudent ? `You learn from ${session.with.name}` : `You teach ${session.with.name}`}</p>
          <p className="text-ink-soft"><span className="sr-only">{formatDay(session.startTime)}, </span>{formatTime(session.startTime)} to {formatTime(session.endTime)} IST</p>
          {isUpcoming && <p className="mt-1 font-semibold text-(--cat)">Starts {startsIn(session.startTime, now.getTime()).toLowerCase()}</p>}
          {phase === 'ended' && !isStudent && <p className="mt-1">Waiting for {session.with.name} to mark it complete.</p>}
        </div>
        {phase === 'live' && <span className="tag h-fit bg-brand-soft text-brand"><span className="pulse-dot" aria-hidden="true" />Live</span>}
      </div>

      {!isReporting && (
        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
          {isJoinable && <a href={session.meetLink} target="_blank" rel="noreferrer" className="btn btn-primary glow-once">{isGoogle ? 'Join on Google Meet' : 'Join video call'}</a>}
          {isUpcoming && !isJoinable && <a href={session.meetLink} target="_blank" rel="noreferrer" className="btn btn-quiet">Video link</a>}
          {phase === 'ended' && isStudent && (
            <button type="button" className="btn btn-primary" disabled={busy} onClick={complete}>
              {busy ? 'Saving' : 'Mark complete'}
            </button>
          )}
          {(!isUpcoming || isJoinable) && <Link to={chat.to} className="btn btn-quiet">{chat.label}</Link>}
          {more.length > 0 && <ActionMenu ref={menu} items={more} disabled={busy} />}
        </div>
      )}
      {!isGoogle && !needsLogin && isJoinable && !isMoving && (
        <p className="mt-3 text-sm text-ink-soft">Enter your name there and press “Join meeting”. No login needed.</p>
      )}
      {needsLogin && ['upcoming', 'live'].includes(phase) && !isMoving && (
        <div className="mt-4 rounded-lg bg-mist p-3 text-sm">
          <p>
            {isStudent
              ? `${session.with.name} starts the call. If Jitsi asks you to wait, stay on that page.`
              : <>You start the call: press <strong>Join meeting</strong>, then <strong>Log-in</strong>, and sign in with Google or GitHub.</>}
          </p>
          <p className="mt-1 text-ink-soft">On a phone, choose “Join in browser”.</p>
        </div>
      )}
      {isMoving && isUpcoming && (
        <div ref={moving} tabIndex={-1} role="group" aria-label="Choose another time" className="outline-none rise mt-5 border-t border-line pt-5">
          <BookingForm swapId={session.swap} sessionId={session.id} teacherName={session.with.name} onBooked={async () => { await onChange(); setIsMoving(false); }} />
          <button type="button" className="btn btn-quiet mt-3" onClick={() => { setIsMoving(false); menu.current?.focus(); }}>Keep this time</button>
        </div>
      )}
      {isReporting && phase === 'ended' && (
        <ReasonForm
          label="What went wrong?"
          note="An admin will decide who gets the credit."
          busy={busy}
          onClose={() => { setIsReporting(false); requestAnimationFrame(() => menu.current?.focus()); }}
          onSend={(reason) => act('dispute', { reason })}
        />
      )}
      {error && <p role="alert" className="mt-3 text-danger">{error}</p>}
    </article>
  );
}
