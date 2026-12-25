import { Fragment, useEffect, useRef, useState } from 'react';
import { CalendarCheckIcon } from '@phosphor-icons/react';
import { Link } from 'react-router';
import PageHeader from '../components/PageHeader.jsx';
import ClassCard from '../components/ClassCard.jsx';
import Passport from '../components/Passport.jsx';
import { ErrorState, Loading } from '../components/States.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useApi } from '../hooks/useApi.js';

function phaseOf(session, now) {
  if (session.status !== 'booked') return 'past';
  if (now < new Date(session.startTime)) return 'upcoming';
  return now < new Date(session.endTime) ? 'live' : 'ended';
}

export default function Classes() {
  const { user, refreshUser } = useAuth();
  const { data, error, reload, refresh } = useApi('/sessions');

  // Buttons depend on the time, so look at the clock again every 30 seconds.
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);

  // A class was just completed: go to the passport and watch the new stamp.
  const completed = data?.sessions.filter((session) => session.status === 'completed').length;
  const before = useRef(undefined);
  useEffect(() => {
    if (before.current !== undefined && completed > before.current) {
      document.getElementById('passport')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    before.current = completed;
  }, [completed]);

  if (error) return <ErrorState title="Your classes did not load" message={error} onRetry={reload} />;
  if (!data) return <Loading label="Loading your classes" />;

  const newestFirst = data.sessions.map((session) => ({ session, phase: phaseOf(session, now) }));
  const soonestFirst = newestFirst.toReversed();
  const groups = [
    ['Happening now', soonestFirst.filter((item) => item.phase === 'live')],
    ['Finished, not closed yet', soonestFirst.filter((item) => item.phase === 'ended')],
    ['Upcoming', soonestFirst.filter((item) => item.phase === 'upcoming')],
    ['Past', newestFirst.filter((item) => item.phase === 'past')],
  ].filter(([, items]) => items.length > 0);

  const handleChange = async () => {
    await Promise.all([refresh(), refreshUser()]);
  };

  return (
    <>
      <PageHeader title="My classes" tone="teal" icon={CalendarCheckIcon}>
        {user.credits} free {user.credits === 1 ? 'credit' : 'credits'}, {user.heldCredits} held for booked classes
      </PageHeader>
      {groups.length === 0 && (
        <section className="mt-6 grid justify-items-center gap-4 rounded-3xl border border-line bg-white px-6 py-14 text-center">
          <h2 className="text-2xl">No classes yet</h2>
          <p className="max-w-md text-ink-soft">Once a swap is active, book your class from the Swaps page.</p>
          <Link to="/swaps" className="btn btn-primary">See your swaps</Link>
        </section>
      )}
      {groups.map(([title, items]) => (
        <Fragment key={title}>
          {title === 'Past' && <Passport sessions={data.sessions} />}
          <section className="mt-8">
            <h2 className="mb-3 text-xl">{title}</h2>
            <div className="grid gap-4 md:grid-cols-2">
              {items.map(({ session, phase }) => <ClassCard key={session.id} session={session} phase={phase} onChange={handleChange} />)}
            </div>
          </section>
        </Fragment>
      ))}
    </>
  );
}
