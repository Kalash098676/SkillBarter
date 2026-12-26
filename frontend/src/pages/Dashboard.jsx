import { ArrowRightIcon, ArrowUpRightIcon, BellRingingIcon, CalendarCheckIcon, CaretRightIcon, CheckCircleIcon, CoinsIcon, SwapIcon } from '@phosphor-icons/react';
import { Link } from 'react-router';
import Clip from '../components/Clip.jsx';
import CountUp from '../components/CountUp.jsx';
import DashboardCircle from '../components/DashboardCircle.jsx';
import HoursChart from '../components/HoursChart.jsx';
import { EmptyState, Loading } from '../components/States.jsx';
import SkillTag from '../components/SkillTag.jsx';
import WeekStrip from '../components/WeekStrip.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { formatDayTime } from '../utils/time.js';

function SkillList({ title, skills, emptyText }) {
  return (
    <section>
      <h3 className="mb-2 text-sm text-ink-soft">{title}</h3>
      {skills.length === 0 ? (
        <p>{emptyText}</p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {skills.map((skill) => (
            <li key={skill._id}><SkillTag name={skill.name} category={skill.category} /></li>
          ))}
        </ul>
      )}
    </section>
  );
}

// Requests waiting for an answer, and the next class.
function NextUp({ userId, swaps, classes }) {
  if (swaps.error || classes.error) {
    return (
      <p role="alert" className="text-danger">
        Your requests and classes did not load.{' '}
        <button type="button" className="link" onClick={() => { swaps.reload(); classes.reload(); }}>Try again</button>
      </p>
    );
  }
  if (!swaps.data || !classes.data) return <Loading label="Loading your requests and classes" shape="list" />;

  const waiting = swaps.data.swaps.filter((swap) => swap.status === 'pending' && !swap.acceptedBy.includes(userId)).length;
  const booked = classes.data.sessions.filter((session) => session.status === 'booked');
  const toFinish = booked.filter((session) => session.role === 'student' && new Date(session.endTime) <= new Date()).length;
  const next = booked.filter((session) => new Date(session.endTime) > new Date()).at(-1); // newest first, so last is soonest

  const items = [
    waiting > 0 && { to: '/swaps', icon: BellRingingIcon, color: 'bg-sun-soft text-sun', text: `${waiting} swap ${waiting === 1 ? 'request needs' : 'requests need'} your answer` },
    toFinish > 0 && { to: '/classes', icon: CheckCircleIcon, color: 'bg-coral-soft text-coral', text: `${toFinish} finished ${toFinish === 1 ? 'class' : 'classes'} to mark complete` },
    next && { to: '/classes', icon: CalendarCheckIcon, color: 'bg-teal-soft text-teal', text: `Next class: ${next.skill} with ${next.with.name}, ${formatDayTime(next.startTime)}` },
  ].filter(Boolean);
  if (items.length === 0) return <EmptyState>Nothing is waiting for you right now.</EmptyState>;

  return (
    <ul>
      {items.map((item) => (
        <li key={item.text} className="border-t border-line first:border-0">
          <Link to={item.to} className="row -mx-2 flex min-h-12 items-center justify-between gap-3 rounded-lg px-2 py-3 font-semibold">
            <span className={`grid size-11 shrink-0 place-items-center rounded-lg ${item.color}`}><item.icon className="size-6" aria-hidden="true" /></span>
            <span className="min-w-0 flex-1 break-words">{item.text}</span>
            <CaretRightIcon className="row-arrow size-5 shrink-0 text-ink-soft" aria-hidden="true" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

// A number that leads to its page.
function Stat({ to, tone, icon: Icon, value, label, hint, delay }) {
  return (
    <li className="rise" style={{ '--delay': `${delay}ms` }}>
      <Link to={to} className={`stat card card-lift tone-${tone}`}>
        <span className="flex items-start justify-between">
          <span className="stat-icon"><Icon weight="fill" className="size-6" aria-hidden="true" /></span>
          <ArrowUpRightIcon weight="bold" className="stat-arrow size-5" aria-hidden="true" />
        </span>
        <span className="min-w-0">
          <span className="block text-3xl leading-none font-semibold text-(--tone) tabular-nums">{value === undefined ? <span aria-label="Loading">–</span> : <CountUp value={value} />}</span>
          <span className="mt-1.5 block font-semibold">{label}</span>
          <span className="block text-sm text-ink-soft">{hint}</span>
        </span>
      </Link>
    </li>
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
  const swaps = useApi('/swaps');
  const classes = useApi('/sessions');
  const missing = missingParts(user);
  const countOf = (list, status) => list?.filter((item) => item.status === status).length;
  const active = countOf(swaps.data?.swaps, 'active');
  const booked = countOf(classes.data?.sessions, 'booked');
  const done = countOf(classes.data?.sessions, 'completed');
  usePageTitle('Dashboard');

  return (
    <>
      <header className="relative isolate mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-4 overflow-hidden rounded-xl bg-night p-5 text-white sm:min-h-44 sm:p-8">
        <div className="absolute inset-0 -z-10">
          <Clip name="hero" isFirst><div className="absolute inset-0 bg-night/70 sm:bg-transparent sm:bg-linear-to-r sm:from-night/90 sm:to-night/35" /></Clip>
        </div>
        <div className="min-w-0">
          <h1 className="text-2xl break-words sm:text-3xl">Hi, {user.name.split(' ')[0]}</h1>
          <p className="mt-1">Teach an hour, learn an hour.</p>
        </div>
        {missing.length === 0 && <Link to="/matches" className="btn btn-light">Find matches<ArrowRightIcon className="size-5" aria-hidden="true" /></Link>}
      </header>

      {missing.length > 0 && (
        <section className="card accent-line is-circle mb-4 flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
          <div>
            <h2 className="text-xl">Finish your profile</h2>
            <p className="mt-1 text-ink-soft">Add {new Intl.ListFormat('en').format(missing)}. Then you get matches.</p>
          </div>
          <Link to="/profile" className="btn btn-primary">Finish profile</Link>
        </section>
      )}

      <ul className="mb-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4" aria-label="Your numbers">
        <Stat to="/classes" tone="brand" icon={CoinsIcon} value={user.credits} label={user.credits === 1 ? 'credit' : 'credits'} hint={user.heldCredits > 0 ? `${user.heldCredits} more held` : '1 pays for 1 hour'} delay={0} />
        <Stat to="/swaps" tone="sun" icon={SwapIcon} value={active} label={active === 1 ? 'active swap' : 'active swaps'} hint="See your swaps" delay={60} />
        <Stat to="/classes" tone="teal" icon={CalendarCheckIcon} value={booked} label={booked === 1 ? 'open class' : 'open classes'} hint="See times and links" delay={120} />
        <Stat to="/classes" tone="coral" icon={CheckCircleIcon} value={done} label={done === 1 ? 'class done' : 'classes done'} hint="Taught and taken" delay={180} />
      </ul>

      <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
        <section className="card rise min-w-0 p-5 sm:p-6" style={{ '--delay': '220ms' }}>
          <h2 className="mb-3 text-xl">Next up</h2>
          {classes.data && <WeekStrip sessions={classes.data.sessions} />}
          <NextUp userId={user.id} swaps={swaps} classes={classes} />
        </section>
        <section className="card card-lift accent-line is-circle rise flex min-w-0 flex-col p-5 sm:p-6 lg:row-span-2" style={{ '--delay': '260ms' }}>
          <DashboardCircle userId={user.id} swaps={swaps} canMatch={missing.length === 0} />
        </section>
        <section className="card rise min-w-0 p-5 sm:p-6" style={{ '--delay': '300ms' }}>
          <h2 className="mb-4 text-xl">Your hours</h2>
          {classes.data ? <HoursChart sessions={classes.data.sessions} /> : classes.error ? <p className="text-ink-soft">Your hours did not load.</p> : <Loading label="Loading your hours" shape="list" />}
        </section>
        <section className="card rise min-w-0 p-5 sm:p-6 lg:col-span-2" style={{ '--delay': '340ms' }}>
          <div className="mb-4 flex items-center justify-between gap-4">
            <h2 className="text-xl">Your skills</h2>
            <Link to="/profile" state={{ edit: true }} className="link -my-2 inline-flex min-h-11 items-center">Edit</Link>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <SkillList title="You teach" skills={user.teaches} emptyText="No teaching skills added yet." />
            <SkillList title="You want to learn" skills={user.wants} emptyText="No learning goals added yet." />
          </div>
        </section>
      </div>
    </>
  );
}
