import { HandWavingIcon } from '@phosphor-icons/react';
import { Link } from 'react-router';
import CreditOrbit from '../components/CreditOrbit.jsx';
import PageHeader from '../components/PageHeader.jsx';
import SkillIcon from '../components/SkillIcon.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { formatDayTime } from '../utils/time.js';

function SkillList({ title, skills, color, emptyText }) {
  return (
    <section className={`rounded-[2rem] p-6 ${color}`}>
      <h2 className="mb-4 text-3xl">{title}</h2>
      {skills.length === 0 ? (
        <p>{emptyText}</p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {skills.map((skill) => (
            <li key={skill._id} className="flex items-center gap-2 rounded-full bg-white py-1.5 pr-4 pl-2 font-medium">
              <SkillIcon name={skill.name} className="size-7" />
              {skill.name}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// Requests waiting for an answer, and the next class.
function NextUp({ userId }) {
  const swaps = useApi('/swaps');
  const classes = useApi('/sessions');
  if (swaps.error || classes.error) {
    return (
      <p role="alert" className="mt-4 text-danger">
        Your requests and classes did not load.{' '}
        <button type="button" className="link" onClick={() => { swaps.reload(); classes.reload(); }}>Try again</button>
      </p>
    );
  }
  if (!swaps.data || !classes.data) return null;

  const waiting = swaps.data.swaps.filter((swap) => swap.status === 'pending' && !swap.acceptedBy.includes(userId)).length;
  const booked = classes.data.sessions.filter((session) => session.status === 'booked');
  const toFinish = booked.filter((session) => session.role === 'student' && new Date(session.endTime) <= new Date()).length;
  const next = booked.filter((session) => new Date(session.endTime) > new Date()).at(-1); // newest first, so last is soonest

  const items = [
    waiting > 0 && { to: '/swaps', text: `${waiting} swap ${waiting === 1 ? 'request needs' : 'requests need'} your answer` },
    toFinish > 0 && { to: '/classes', text: `${toFinish} finished ${toFinish === 1 ? 'class' : 'classes'} to mark complete` },
    next && { to: '/classes', text: `Next class: ${next.skill} with ${next.with.name}, ${formatDayTime(next.startTime)}` },
  ].filter(Boolean);
  if (items.length === 0) return null;

  return (
    <ul className="mt-6 grid gap-2">
      {items.map((item) => (
        <li key={item.text}>
          <Link to={item.to} className="flex min-h-12 items-center gap-3 rounded-2xl border border-line bg-white px-5 py-3 font-semibold hover:bg-mist">
            <span className="size-3 shrink-0 rounded-full bg-coral" aria-hidden="true" />
            {item.text}
          </Link>
        </li>
      ))}
    </ul>
  );
}

// What matching still needs from this person.
function missingParts(user) {
  return [
    [user.teaches, 'a skill you can teach'],
    [user.wants, 'a skill you want to learn'],
    [user.languages, 'your languages'],
    [user.availability, 'your free hours'],
  ]
    .filter(([list]) => list.length === 0)
    .map(([, label]) => label);
}

export default function Dashboard() {
  const { user } = useAuth();
  const missing = missingParts(user);

  return (
    <>
      <PageHeader title={`Hi, ${user.name.split(' ')[0]}`} tone="coral" icon={HandWavingIcon}>
        <p>{user.city}</p>
        <div className="mt-6 flex flex-wrap gap-3 empty:hidden">
          {missing.length === 0 && <Link to="/matches" className="btn btn-primary">Find matches</Link>}
          {user.role === 'admin' && <Link to="/admin" className="btn btn-quiet lg:hidden">Open admin panel</Link>}
        </div>
      </PageHeader>

      {missing.length > 0 && (
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-[2rem] bg-sun p-6">
          <div>
            <h2 className="text-3xl">Finish your profile</h2>
            <p className="mt-1">Add {new Intl.ListFormat('en').format(missing)}.</p>
          </div>
          <Link to="/profile" className="btn btn-primary">Finish profile</Link>
        </section>
      )}

      <NextUp userId={user.id} />

      <section className="mt-8 grid items-center gap-x-8 rounded-[2rem] bg-ink p-6 text-white md:grid-cols-[1fr_1.5fr] md:py-4 md:pl-10">
        <div>
          <h2 className="text-6xl sm:text-7xl">{user.credits} {user.credits === 1 ? 'credit' : 'credits'}</h2>
          <p className="mt-4 text-lg text-white/80">1 credit is 1 hour of learning. Teach an hour to earn one back.</p>
          {user.heldCredits > 0 && <p className="mt-2 text-lg font-semibold text-sun">{user.heldCredits} more held for booked classes</p>}
        </div>
        <CreditOrbit
          key={[...user.teaches, 0, ...user.wants].map((skill) => skill._id).join()}
          credits={user.credits}
          teaches={user.teaches}
          wants={user.wants}
        />
      </section>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <SkillList title="You teach" skills={user.teaches} color="bg-coral" emptyText="No teaching skills added yet." />
        <SkillList title="You want to learn" skills={user.wants} color="bg-teal" emptyText="No learning goals added yet." />
      </div>
    </>
  );
}
