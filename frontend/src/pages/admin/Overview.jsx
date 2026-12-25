import { Link } from 'react-router';
import CountUp from '../../components/CountUp.jsx';
import { ErrorState, Loading } from '../../components/States.jsx';
import { useApi } from '../../hooks/useApi.js';

const numbers = [
  ['members', 'Members'],
  ['newMembers', 'New in the last 7 days'],
  ['waitingSwaps', 'Requests waiting'],
  ['activeSwaps', 'Active swaps'],
  ['upcomingClasses', 'Upcoming classes'],
  ['completedClasses', 'Completed classes'],
];

export default function Overview() {
  const { data, error, reload } = useApi('/admin/overview');
  if (error) return <ErrorState title="The numbers did not load" message={error} onRetry={reload} />;
  if (!data) return <Loading label="Loading the numbers" shape="list" />;
  return (
    <>
      <section className="card mb-4 flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
        <p className="text-lg font-semibold">
          {data.openReports === 0 ? 'No reports are waiting' : `${data.openReports} ${data.openReports === 1 ? 'report is' : 'reports are'} waiting for you`}
        </p>
        <Link to="/admin/reports" className={`btn ${data.openReports > 0 ? 'btn-primary' : 'btn-quiet'}`}>Open reports</Link>
      </section>
      <dl className="grid grid-cols-2 gap-4 md:grid-cols-3">
        {numbers.map(([key, label], i) => (
          <div key={key} className="card rise flex flex-col-reverse justify-end p-5" style={{ '--delay': `${i * 50}ms` }}>
            <dt className="text-sm text-ink-soft">{label}</dt>
            <dd className="text-3xl font-semibold tabular-nums"><CountUp value={data[key]} /></dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-sm text-ink-soft">Members leaves out admins, demo members and deleted accounts. The swap and class numbers include demo members.</p>
    </>
  );
}
