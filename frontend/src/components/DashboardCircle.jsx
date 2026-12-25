import { Link } from 'react-router';
import { useApi } from '../hooks/useApi.js';
import { toPeople } from '../utils/people.js';
import { EmptyState, Loading } from './States.jsx';
import SwapCircle from './SwapCircle.jsx';

function Circle({ title, people, to, action }) {
  return (
    <>
      <h2 className="text-xl">{title}</h2>
      <SwapCircle people={people} drawing delay={0.4} className="mx-auto my-auto w-full max-w-80 pt-2" />
      <Link to={to} className="btn btn-quiet mt-3 w-full">{action}</Link>
    </>
  );
}

function BestMatch() {
  const { data, error, reload } = useApi('/matches');
  const match = data?.matches[0];
  if (match) {
    const people = match.members.map((member, i) => ({
      name: i === 0 ? 'You' : member.name.split(' ')[0],
      teaches: match.links[i].skills[0].name,
    }));
    return <Circle title="Your best match" people={people} to="/matches" action="See your matches" />;
  }
  return (
    <>
      <h2 className="mb-3 text-xl">Your best match</h2>
      {error && <p role="alert" className="text-danger">Your matches did not load. <button type="button" className="link" onClick={reload}>Try again</button></p>}
      {!error && !data && <Loading label="Finding your best match" shape="list" />}
      {data && <EmptyState>No match yet. More skills and free hours help.</EmptyState>}
    </>
  );
}

// The newest active swap as a circle, or the best match when there is none.
export default function DashboardCircle({ userId, swaps, canMatch }) {
  if (!swaps.data && !swaps.error) {
    return (
      <>
        <h2 className="mb-3 text-xl">Your circle</h2>
        <Loading label="Loading your circle" shape="list" />
      </>
    );
  }
  const swap = swaps.data?.swaps.find(({ status, links }) => status === 'active' && links.length > 1); // not a credit class
  if (swap) return <Circle title={swap.links.length === 3 ? 'Your circle' : 'Your swap'} people={toPeople(swap, userId)} to="/swaps" action="Open your swaps" />;
  if (canMatch) return <BestMatch />;
  return (
    <>
      <h2 className="mb-3 text-xl">Your circle</h2>
      <EmptyState>It appears here once your profile is finished.</EmptyState>
    </>
  );
}
