import { useEffect, useRef, useState } from 'react';
import { CalendarCheckIcon } from '@phosphor-icons/react';
import { Link } from 'react-router';
import PageHeader from '../components/PageHeader.jsx';
import ClassCard from '../components/ClassCard.jsx';
import ClassHistory from '../components/ClassHistory.jsx';
import { EmptyPage, ErrorState, Loading } from '../components/States.jsx';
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

  // A class was just completed: show it at the top of the completed ones.
  const completed = data?.sessions.filter((session) => session.status === 'completed').length;
  const before = useRef(undefined);
  useEffect(() => {
    if (before.current !== undefined && completed > before.current) {
      const isCalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      document.getElementById('completed')?.scrollIntoView({ behavior: isCalm ? 'auto' : 'smooth' });
    }
    before.current = completed;
  }, [completed]);

  const header = (
    <PageHeader title="My classes" icon={CalendarCheckIcon} tone="teal">
      {user.credits} free {user.credits === 1 ? 'credit' : 'credits'}, {user.heldCredits} held for booked classes
    </PageHeader>
  );
  if (error) return <>{header}<ErrorState title="Your classes did not load" message={error} onRetry={reload} /></>;
  if (!data) return <>{header}<Loading label="Loading your classes" /></>;

  const soonestFirst = data.sessions.map((session) => ({ session, phase: phaseOf(session, now) })).toReversed();
  const groups = [
    ['Happening now', soonestFirst.filter((item) => item.phase === 'live')],
    ['Finished, not closed yet', soonestFirst.filter((item) => item.phase === 'ended')],
    ['Upcoming', soonestFirst.filter((item) => item.phase === 'upcoming')],
  ].filter(([, items]) => items.length > 0);

  const handleChange = async () => {
    await Promise.all([refresh(), refreshUser()]);
  };

  return (
    <>
      {header}
      {data.sessions.length === 0 && (
        <EmptyPage title="No classes yet" action={<Link to="/swaps" className="btn btn-primary">See your swaps</Link>}>
          When everyone accepts a swap, its classes are booked for you and appear here.
        </EmptyPage>
      )}
      {groups.map(([title, items]) => (
        <section key={title} className="mt-8 first-of-type:mt-0">
          <h2 className="mb-3 text-lg">{title}</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {items.map(({ session, phase }, i) => (
              <div key={session.id} className="rise min-w-0" style={{ '--delay': `${Math.min(i, 5) * 70}ms` }}>
                <ClassCard session={session} phase={phase} now={now} onChange={handleChange} />
              </div>
            ))}
          </div>
        </section>
      ))}
      <ClassHistory sessions={data.sessions} onChange={handleChange} />
    </>
  );
}
