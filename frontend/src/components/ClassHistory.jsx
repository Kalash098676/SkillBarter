import { useState } from 'react';
import { api } from '../api/client.js';
import { useAction } from '../hooks/useAction.js';
import { formatDate } from '../utils/time.js';
import ReviewForm from './ReviewForm.jsx';
import SkillIcon from './SkillIcon.jsx';

const OTHER_STATUS = { cancelled: 'Cancelled', disputed: 'Problem reported, waiting for an admin' };

function PastClass({ session, startsOpen, onChange }) {
  const { busy, error, run } = useAction();
  const [isOpen, setOpen] = useState(startsOpen);
  const isStudent = session.role === 'student';
  const canReview = session.status === 'completed' && isStudent && !session.review && !session.with.isDeleted;

  const send = (review) => run(async () => {
    await api.post(`/sessions/${session.id}/review`, review);
    await onChange();
  });

  return (
    <li className="border-t border-line px-5 py-4 first:border-0">
      <div className="flex flex-wrap items-start gap-x-3 gap-y-2">
        <SkillIcon name={session.skill} className="mt-0.5 size-6 shrink-0 text-ink-soft" />
        <div className="min-w-0 flex-1 basis-48">
          <h3 className="text-base break-words">{session.skill}</h3>
          <p className="text-sm break-words text-ink-soft">
            {isStudent ? `You learned from ${session.with.name}` : `You taught ${session.with.name}`}, {formatDate(session.startTime)}
          </p>
          {OTHER_STATUS[session.status] && <p className="text-sm font-semibold">{OTHER_STATUS[session.status]}</p>}
          {session.review && (
            <p className="mt-1 text-sm break-words">
              <span className="font-semibold">{isStudent ? 'Your review' : `${session.with.name}’s review`}: {session.review.rating} of 5</span>
              {session.review.comment && <span className="block text-ink-soft">{session.review.comment}</span>}
            </p>
          )}
        </div>
        {canReview && !isOpen && <button type="button" className="btn btn-quiet" onClick={() => setOpen(true)}>Write a review</button>}
      </div>
      {canReview && isOpen && <ReviewForm teacherName={session.with.name} busy={busy} onSend={send} />}
      {error && <p role="alert" className="mt-3 text-danger">{error}</p>}
    </li>
  );
}

const count = (number, one, many) => `${number} ${number === 1 ? one : many}`;

// Every finished class, newest first, with a short total above it.
export default function ClassHistory({ sessions, onChange }) {
  const completed = sessions.filter((session) => session.status === 'completed');
  const others = sessions.filter((session) => OTHER_STATUS[session.status]);
  const taught = completed.filter((session) => session.role === 'teacher').length;
  const skills = new Set(completed.map((session) => session.skill)).size;
  const people = new Set(completed.map((session) => session.with.id)).size;
  // The form is ready for the newest class without a review, others open on request.
  const nextReview = completed.find((session) => session.role === 'student' && !session.review && !session.with.isDeleted)?.id;

  return (
    <>
      {completed.length > 0 && (
        <section id="completed" className="mt-8 scroll-mt-20 first-of-type:mt-0">
          <h2 className="text-lg">Completed classes</h2>
          <p className="mb-3 text-ink-soft">
            {taught} taught, {completed.length - taught} taken, {count(skills, 'skill', 'skills')}, {count(people, 'person', 'people')} met
          </p>
          <ul className="card">
            {completed.map((session) => <PastClass key={session.id} session={session} startsOpen={session.id === nextReview} onChange={onChange} />)}
          </ul>
        </section>
      )}
      {others.length > 0 && (
        <section className="mt-8 first-of-type:mt-0">
          <h2 className="mb-3 text-lg">Cancelled or reported</h2>
          <ul className="card">
            {others.map((session) => <PastClass key={session.id} session={session} onChange={onChange} />)}
          </ul>
        </section>
      )}
    </>
  );
}
