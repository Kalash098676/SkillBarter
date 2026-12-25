import { useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api/client.js';
import { usePopup } from '../context/PopupContext.jsx';
import { useAction } from '../hooks/useAction.js';
import { useCelebrate } from '../hooks/useCelebrate.jsx';
import { formatDayTime, formatTime } from '../utils/time.js';
import ReasonForm from './ReasonForm.jsx';
import ReviewForm from './ReviewForm.jsx';
import SkillIcon from './SkillIcon.jsx';

// phase: upcoming | live | ended | past
export default function ClassCard({ session, phase, onChange }) {
  const { busy, error, run } = useAction();
  const { ask } = usePopup();
  const celebrate = useCelebrate();
  const [isReporting, setIsReporting] = useState(false);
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
    <article className="overflow-hidden rounded-3xl border border-line bg-white p-5 sm:p-6">
      <div className="flex gap-4">
        <span className={`grid size-16 shrink-0 place-items-center rounded-2xl ${isStudent ? 'bg-teal' : 'bg-coral'}`}>
          <SkillIcon name={session.skill} className="size-10" />
        </span>
        <div className="min-w-0">
          <h3 className="text-2xl break-words">{session.skill}</h3>
          <p>{isStudent ? `You learn from ${session.with.name}` : `You teach ${session.with.name}`}</p>
          <p className="text-ink-soft">{formatDayTime(session.startTime)} to {formatTime(session.endTime)} IST</p>
          {phase === 'past' && <p className="mt-1 font-semibold">{{ completed: 'Completed', cancelled: 'Cancelled', disputed: 'Problem reported, waiting for an admin' }[session.status]}</p>}
          {phase === 'ended' && !isStudent && <p className="mt-1">Waiting for {session.with.name} to mark it complete.</p>}
        </div>
      </div>

      {phase !== 'past' && !isReporting && (
        <div className="mt-5 flex flex-wrap gap-3">
          {(phase === 'upcoming' || phase === 'live') && (
            <a href={session.meetLink} target="_blank" rel="noreferrer" className="btn btn-primary">Join on Google Meet</a>
          )}
          <Link to={`/chats/${session.with.id}`} className="btn btn-quiet">Message</Link>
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
      {session.review && (
        <div className="mt-4 border-t border-line pt-4">
          <p className="font-semibold">{isStudent ? 'Your review' : `${session.with.name}’s review`}: {session.review.rating} of 5</p>
          {session.review.comment && <p className="mt-1 break-words text-ink-soft">{session.review.comment}</p>}
        </div>
      )}
      {session.status === 'completed' && isStudent && !session.review && (
        <ReviewForm teacherName={session.with.name} busy={busy} onSend={(review) => act('review', review)} />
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
