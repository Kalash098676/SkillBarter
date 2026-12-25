import { useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api/client.js';
import { usePopup } from '../context/PopupContext.jsx';
import { useAction } from '../hooks/useAction.js';
import { useCelebrate } from '../hooks/useCelebrate.jsx';
import { formatDayTime, formatTime } from '../utils/time.js';
import BookingForm from './BookingForm.jsx';
import ReasonForm from './ReasonForm.jsx';
import SkillIcon, { categoryClass } from './SkillIcon.jsx';

// A class that is not closed yet. phase: upcoming | live | ended
export default function ClassCard({ session, phase, onChange }) {
  const { busy, error, run } = useAction();
  const { ask } = usePopup();
  const celebrate = useCelebrate();
  const [isReporting, setIsReporting] = useState(false);
  const [isMoving, setIsMoving] = useState(false);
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

  return (
    <article className={`card card-lift accent-line p-5 ${categoryClass(session.skill)}`}>
      <div className="flex gap-3">
        <SkillIcon name={session.skill} hasTile />
        <div className="min-w-0 flex-1">
          <h3 className="text-lg break-words">{session.skill}</h3>
          <p>{isStudent ? `You learn from ${session.with.name}` : `You teach ${session.with.name}`}</p>
          <p className="text-ink-soft">{formatDayTime(session.startTime)} to {formatTime(session.endTime)} IST</p>
          {phase === 'ended' && !isStudent && <p className="mt-1">Waiting for {session.with.name} to mark it complete.</p>}
        </div>
        {phase === 'live' && <span className="tag h-fit bg-brand-soft text-brand"><span className="pulse-dot" aria-hidden="true" />Live</span>}
      </div>

      {!isReporting && (
        <div className="mt-4 flex flex-wrap gap-3">
          {(phase === 'upcoming' || phase === 'live') && (
            <a href={session.meetLink} target="_blank" rel="noreferrer" className="btn btn-primary">{isGoogle ? 'Join on Google Meet' : 'Join video call'}</a>
          )}
          <Link to={`/chats/${session.with.id}`} className="btn btn-quiet">Message</Link>
          {phase === 'upcoming' && isStudent && (
            <button type="button" className="btn btn-quiet" aria-expanded={isMoving} onClick={() => setIsMoving(!isMoving)}>
              {isMoving ? 'Keep this time' : 'Change time'}
            </button>
          )}
          {phase === 'upcoming' && (
            <button type="button" className="btn btn-quiet" disabled={busy} onClick={cancel}>
              Cancel class
            </button>
          )}
          {phase === 'ended' && isStudent && (
            <button type="button" className="btn btn-primary" disabled={busy} onClick={complete}>
              {busy ? 'Saving' : 'Mark complete'}
            </button>
          )}
          {phase === 'ended' && (
            <button type="button" className="btn btn-quiet" disabled={busy} onClick={() => setIsReporting(true)}>Report a problem</button>
          )}
        </div>
      )}
      {!isGoogle && !needsLogin && ['upcoming', 'live'].includes(phase) && !isMoving && (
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
      {isMoving && phase === 'upcoming' && (
        <div className="rise mt-5 border-t border-line pt-5">
          <BookingForm swapId={session.swap} sessionId={session.id} teacherName={session.with.name} onBooked={async () => { await onChange(); setIsMoving(false); }} />
        </div>
      )}
      {isReporting && phase === 'ended' && (
        <ReasonForm
          label="What went wrong?"
          note="An admin will decide who gets the credit."
          busy={busy}
          onClose={() => setIsReporting(false)}
          onSend={(reason) => act('dispute', { reason })}
        />
      )}
      {error && <p role="alert" className="mt-3 text-danger">{error}</p>}
    </article>
  );
}
