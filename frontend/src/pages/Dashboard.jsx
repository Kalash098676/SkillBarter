import { Link } from 'react-router';
import { EmptyState } from '../components/States.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { formatDayTime } from '../utils/time.js';

function SkillList({ title, skills, chipColor, emptyText }) {
  return (
    <section className="rounded-3xl border border-line bg-white p-6">
      <h2 className="mb-4 text-xl">{title}</h2>
      {skills.length === 0 ? (
        <EmptyState>{emptyText}</EmptyState>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {skills.map((skill) => (
            <li key={skill._id} className={`rounded-full px-4 py-2 font-medium ${chipColor}`}>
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
      <h1 className="text-3xl break-words sm:text-4xl">Hi, {user.name.split(' ')[0]}</h1>
      <p className="mt-1 text-ink-soft">{user.city}</p>
      {user.role === 'admin' && <Link to="/admin" className="btn btn-quiet mt-4 md:hidden">Open admin panel</Link>}

      {missing.length === 0 && (
        <Link to="/matches" className="btn btn-primary mt-6">Find matches</Link>
      )}
      {missing.length > 0 && (
        <section className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-sun-soft p-6">
          <div>
            <h2 className="text-xl">Finish your profile</h2>
            <p className="mt-1">Add {new Intl.ListFormat('en').format(missing)}.</p>
          </div>
          <Link to="/profile" className="btn btn-primary">Finish profile</Link>
        </section>
      )}

      <NextUp userId={user.id} />

      <div className="mt-8 grid gap-4 md:grid-cols-3">
        <section className="flex items-center gap-5 rounded-3xl bg-ink p-6 text-white">
          <span className="grid size-20 shrink-0 place-items-center rounded-full border-4 border-sun font-display text-4xl font-semibold">
            {user.credits}
          </span>
          <div>
            <h2 className="text-xl">{user.credits === 1 ? 'Credit' : 'Credits'}</h2>
            <p className="text-white/80">
              {user.heldCredits > 0 ? `${user.heldCredits} more held for booked classes` : '1 credit = 1 hour of learning'}
            </p>
          </div>
        </section>
        <SkillList title="You teach" skills={user.teaches} chipColor="bg-coral-soft" emptyText="No teaching skills added yet." />
        <SkillList title="You want to learn" skills={user.wants} chipColor="bg-teal-soft" emptyText="No learning goals added yet." />
      </div>
    </>
  );
}
