import { ArrowRightIcon, ArrowUpRightIcon, BellRingingIcon, CalendarCheckIcon, CaretRightIcon, CheckCircleIcon, CoinsIcon, SwapIcon, UserIcon } from '@phosphor-icons/react';
import { Link } from 'react-router';
import CountUp from '../components/CountUp.jsx';
import DashboardCircle from '../components/DashboardCircle.jsx';
import HoursChart from '../components/HoursChart.jsx';
import { EmptyState, Loading } from '../components/States.jsx';
import SkillTag from '../components/SkillTag.jsx';
import WeekStrip from '../components/WeekStrip.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { clips } from '../utils/clips.js';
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

// What this person has to do comes first and large, then the next class.
// missing: what the profile still needs, see missingParts().
function NextUp({ userId, swaps, classes, missing }) {
  if (swaps.error || classes.error) {
    return (
      <p role="alert" className="text-danger">
        Your requests and classes did not load.{' '}
        <button type="button" className="link" onClick={() => { swaps.reload(); classes.reload(); }}>Try again</button>
      </p>
    );
  }
  if (!swaps.data || !classes.data) return <Loading label="Loading your requests and classes" shape="list" />;

  const waiting = swaps.data.swaps.filter((swap) => swap.status === 'pending' && !swap.acceptedBy.includes(userId));
  const sender = waiting.length === 1 && waiting[0].members.find((member) => member.id === waiting[0].requestedBy);
  const booked = classes.data.sessions.filter((session) => session.status === 'booked');
  const toFinish = booked.filter((session) => session.role === 'student' && new Date(session.endTime) <= new Date()).length;
  const open = booked.filter((session) => new Date(session.endTime) > new Date());
  const next = open.at(-1); // newest first, so last is soonest

  const tasks = [
    waiting.length > 0 && {
      to: '/swaps', tone: 'sun', icon: BellRingingIcon, action: 'Answer now',
      title: `${waiting.length} swap ${waiting.length === 1 ? 'request needs' : 'requests need'} your answer`,
      text: sender ? `${sender.name} is waiting for you to accept or decline.` : 'Nothing starts until you accept or decline.',
    },
    toFinish > 0 && {
      to: '/classes', tone: 'coral', icon: CheckCircleIcon, action: 'Mark complete',
      title: `${toFinish} finished ${toFinish === 1 ? 'class' : 'classes'} to mark complete`,
      text: 'Then the teacher gets the credit.',
    },
    missing.length > 0 && {
      to: '/profile', tone: 'brand', icon: UserIcon, action: 'Finish profile',
      title: 'Finish your profile',
      text: `Add ${new Intl.ListFormat('en').format(missing)}. Then you get matches.`,
    },
  ].filter(Boolean);
  const [first, ...others] = tasks;
  const rows = [
    ...others,
    next && { to: '/classes', tone: 'teal', icon: CalendarCheckIcon, title: `Next class: ${next.skill} with ${next.with.name}, ${formatDayTime(next.startTime)}` },
  ].filter(Boolean);
  if (!first && rows.length === 0) return <EmptyState>Nothing is waiting for you right now.</EmptyState>;

  return (
    <>
      {first && (
        <div className={`tone-${first.tone} todo`}>
          <span className="stat-icon size-12 shrink-0"><first.icon weight="fill" className="size-7" aria-hidden="true" /></span>
          <div className="min-w-0 flex-1 basis-56">
            <h3 className="text-xl break-words">{first.title}</h3>
            <p className="mt-0.5 break-words">{first.text}</p>
          </div>
          <Link viewTransition to={first.to} className="btn btn-primary max-sm:w-full">{first.action}<ArrowRightIcon className="size-5" aria-hidden="true" /></Link>
        </div>
      )}
      <div className={`grid items-center gap-x-8 gap-y-4 empty:hidden ${first ? 'mt-4' : ''} ${rows.length > 0 && open.length > 0 ? 'lg:grid-cols-[3fr_2fr]' : ''}`}>
        {rows.length > 0 && (
          <ul className="min-w-0">
            {rows.map((item) => (
              <li key={item.title} className="border-t border-line first:border-0">
                <Link viewTransition to={item.to} className={`tone-${item.tone} row -mx-2 flex min-h-12 items-center justify-between gap-3 rounded-lg px-2 py-3 font-semibold`}>
                  <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-(--tone-soft) text-(--tone)"><item.icon className="size-6" aria-hidden="true" /></span>
                  <span className="min-w-0 flex-1 break-words">{item.title}</span>
                  <CaretRightIcon className="row-arrow size-5 shrink-0 text-ink-soft" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        )}
        {open.length > 0 && <WeekStrip sessions={open} />}
      </div>
    </>
  );
}

// A number that leads to its page.
function Stat({ to, tone, icon: Icon, value, label, hint, delay }) {
  return (
    <li className="rise" style={{ '--delay': `${delay}ms` }}>
      <Link viewTransition to={to} className={`stat card card-lift tone-${tone}`}>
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
      <header className="page-band relative isolate mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-4 overflow-hidden rounded-xl bg-night p-5 text-white sm:min-h-44 sm:p-8">
        <div className="absolute inset-0 -z-10">
          <img src={clips.hero.poster} alt="" fetchPriority="high" decoding="async" className="size-full object-cover" />
          <div className="absolute inset-0 bg-night/70 sm:bg-transparent sm:bg-linear-to-r sm:from-night/90 sm:to-night/35" />
        </div>
        <div className="min-w-0">
          <h1 className="text-2xl break-words sm:text-3xl">Hi, {user.name.split(' ')[0]}</h1>
          <p className="mt-1">Teach an hour, learn an hour.</p>
        </div>
        {missing.length === 0 && <Link viewTransition to="/matches" className="btn btn-light">Find matches<ArrowRightIcon className="size-5" aria-hidden="true" /></Link>}
      </header>

      <section className="card rise mb-4 min-w-0 p-5 sm:p-6">
        <h2 className="mb-3 text-xl">Next up</h2>
        <NextUp userId={user.id} swaps={swaps} classes={classes} missing={missing} />
      </section>

      <ul className="mb-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4" aria-label="Your numbers">
        <Stat to="/classes" tone="brand" icon={CoinsIcon} value={user.credits} label={user.credits === 1 ? 'credit' : 'credits'} hint={user.heldCredits > 0 ? `${user.heldCredits} more held` : '1 pays for 1 hour'} delay={0} />
        <Stat to="/swaps" tone="sun" icon={SwapIcon} value={active} label={active === 1 ? 'active swap' : 'active swaps'} hint="See your swaps" delay={60} />
        <Stat to="/classes" tone="teal" icon={CalendarCheckIcon} value={booked} label={booked === 1 ? 'open class' : 'open classes'} hint="See times and links" delay={120} />
        <Stat to="/classes" tone="coral" icon={CheckCircleIcon} value={done} label={done === 1 ? 'class done' : 'classes done'} hint="Taught and taken" delay={180} />
      </ul>

      <div className="grid items-start gap-4 lg:grid-cols-[3fr_2fr]">
        <section className="card card-lift accent-line is-circle rise flex min-w-0 flex-col p-5 sm:p-6" style={{ '--delay': '260ms' }}>
          <DashboardCircle userId={user.id} swaps={swaps} canMatch={missing.length === 0} />
        </section>
        <div className="grid min-w-0 content-start gap-4 lg:order-first">
        <section className="card rise min-w-0 p-5 sm:p-6" style={{ '--delay': '300ms' }}>
          <h2 className="mb-4 text-xl">Your hours</h2>
          {classes.data ? <HoursChart sessions={classes.data.sessions} /> : classes.error ? <p className="text-ink-soft">Your hours did not load.</p> : <Loading label="Loading your hours" shape="list" />}
        </section>
        <section className="card rise min-w-0 p-5 sm:p-6" style={{ '--delay': '340ms' }}>
          <div className="mb-4 flex items-center justify-between gap-4">
            <h2 className="text-xl">Your skills</h2>
            <Link viewTransition to="/profile" state={{ edit: true }} className="link -my-2 -mr-2 inline-flex min-h-11 min-w-11 items-center justify-center">Edit</Link>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <SkillList title="You teach" skills={user.teaches} emptyText="No teaching skills added yet." />
            <SkillList title="You want to learn" skills={user.wants} emptyText="No learning goals added yet." />
          </div>
        </section>
        </div>
      </div>
    </>
  );
}
