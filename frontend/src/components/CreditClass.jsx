import { useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { usePopup } from '../context/PopupContext.jsx';
import { useAction } from '../hooks/useAction.js';
import { useApi } from '../hooks/useApi.js';
import { requestPopup } from '../utils/requestPopup.jsx';
import Avatar from './Avatar.jsx';
import Reviews from './Reviews.jsx';
import { EmptyState, ErrorState, Loading } from './States.jsx';

function Teacher({ teacher, skill, canPay }) {
  const [sent, setSent] = useState(false);
  const { busy, error, run } = useAction();
  const { show } = usePopup();
  const { refreshUser } = useAuth();

  async function send() {
    let result;
    if (await run(async () => { result = await api.post('/swaps/credit', { teacher: teacher.id, skill }); })) {
      setSent(true);
      show(requestPopup(result.status, [teacher.name]));
      if (result.status === 'active') refreshUser(); // a credit may be held now
    }
  }

  return (
    <li className="flex flex-wrap items-center justify-between gap-3 border-t border-line py-4">
      <Avatar name={teacher.name} />
      <div className="min-w-0 flex-1 basis-40">
        <p className="font-semibold break-words">{teacher.name}</p>
        <p className="text-sm text-ink-soft">
          {[teacher.city, teacher.languages.join(', ')].filter(Boolean).join(' · ')}
        </p>
        <Reviews userId={teacher.id} avgRating={teacher.avgRating} />
        {error && <p role="alert" className="mt-1 text-sm text-danger">{error}</p>}
      </div>
      {sent ? (
        <p role="status">Request sent. <Link to="/swaps" className="link">See it in Swaps</Link></p>
      ) : (
        <button type="button" className="btn btn-quiet" onClick={send} disabled={busy || !canPay}>
          {busy ? 'Sending' : 'Request class'}
        </button>
      )}
    </li>
  );
}

function TeacherList({ skill, canPay }) {
  const { data, error, reload } = useApi(`/teachers?skill=${skill}`);
  if (error) return <ErrorState title="Teachers did not load" message={error} onRetry={reload} />;
  if (!data) return <Loading label="Finding teachers" shape="list" />;
  if (data.teachers.length === 0) {
    return <div className="mt-6"><EmptyState>Nobody else teaches this skill yet.</EmptyState></div>;
  }
  return (
    <ul className="mt-6">
      {data.teachers.map((teacher) => <Teacher key={teacher.id} teacher={teacher} skill={skill} canPay={canPay} />)}
    </ul>
  );
}

// Learn from any teacher for one credit, without teaching them something back.
export default function CreditClass({ skill, onSkillChange }) {
  const { user } = useAuth();
  const { data, error, reload } = useApi('/profile/options');
  const canPay = user.credits > 0;

  return (
    <section id="credit-class" className="card min-w-0 scroll-mt-20 p-5 sm:p-6">
      <h2 className="text-xl">Learn with a credit</h2>
      <p className="mt-1 text-ink-soft">
        {canPay
          ? `Ask any teacher for a one-hour class. You have ${user.credits} free ${user.credits === 1 ? 'credit' : 'credits'}.`
          : 'You have no free credits. Teach a class to earn one.'}
      </p>
      {error ? (
        <ErrorState title="Skills did not load" message={error} onRetry={reload} />
      ) : (
        <label className="mt-4 grid gap-1.5">
          <span className="text-sm font-semibold">Skill</span>
          <select
            className="input"
            value={skill}
            onChange={(event) => onSkillChange(event.target.value)}
            disabled={!data}
          >
            <option value="">{data ? 'Choose a skill' : 'Loading skills'}</option>
            {data?.skills
              .filter((item) => !user.teaches.some((mine) => mine._id === item._id))
              .map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}
          </select>
        </label>
      )}
      {skill && <TeacherList key={skill} skill={skill} canPay={canPay} />}
    </section>
  );
}
