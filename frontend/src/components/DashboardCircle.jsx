import { Link } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { drawnCircle } from '../utils/myCircle.js';
import { toPeople } from '../utils/people.js';
import { Loading } from './States.jsx';
import SwapCircle from './SwapCircle.jsx';

function Circle({ title, text, people, to, state, action }) {
  return (
    <>
      <h2 className="text-xl">{title}</h2>
      {text && <p className="mt-1 text-ink-soft">{text}</p>}
      <SwapCircle people={people} drawing delay={0.4} className="mx-auto mt-4 w-full max-w-80" />
      <Link viewTransition to={to} state={state} className="btn btn-quiet mt-3 w-full">{action}</Link>
    </>
  );
}

function BestMatch() {
  const { user } = useAuth();
  const { data, error, reload } = useApi('/matches');
  const match = data?.matches[0];
  if (match) {
    const people = match.members.map((member, i) => ({
      name: i === 0 ? 'You' : member.name.split(' ')[0],
      teaches: match.links[i].skills[0].name,
    }));
    return <Circle title="Your best match" people={people} to="/matches" action="See your matches" />;
  }
  if (data) {
    return (
      <Circle
        title="Looking for your circle"
        text="No match yet. More skills and free hours help."
        people={drawnCircle({ teach: user.teaches[0].name, want: user.wants[0].name })}
        to="/profile"
        state={{ edit: true }}
        action="Add more skills"
      />
    );
  }
  return (
    <>
      <h2 className="mb-3 text-xl">Your best match</h2>
      {error && <p role="alert" className="text-danger">Your matches did not load. <button type="button" className="link" onClick={reload}>Try again</button></p>}
      {!error && !data && <Loading label="Finding your best match" shape="list" />}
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
  return <Circle title="Your circle" text="It starts once your profile is finished." people={drawnCircle()} to="/profile" action="Finish profile" />;
}
