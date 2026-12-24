import { useState } from 'react';
import { Link } from 'react-router';
import ChipPicker from '../components/ChipPicker.jsx';
import RippleTree from '../components/RippleTree.jsx';
import { ErrorState, Loading } from '../components/States.jsx';
import { useApi } from '../hooks/useApi.js';
import { formatDay } from '../utils/time.js';

// The same tree as text: people grouped by how many steps away they are.
function toSteps(tree) {
  const steps = [];
  const visit = (teacher, depth) => {
    for (const person of teacher.children) {
      (steps[depth] ??= []).push({ ...person, taughtBy: depth === 0 ? 'you' : teacher.name });
      visit(person, depth + 1);
    }
  };
  visit(tree, 0);
  return steps;
}

export default function Ripple() {
  const { data, error, reload } = useApi('/ripple');
  const [chosen, setChosen] = useState('');

  if (error) return <ErrorState title="Your Ripple Tree did not load" message={error} onRetry={reload} />;
  if (!data) return <Loading label="Growing your Ripple Tree" />;

  if (data.skills.length === 0) {
    return (
      <>
        <h1 className="text-3xl sm:text-4xl">Your Ripple Tree</h1>
        <section className="mt-6 grid justify-items-center gap-4 rounded-3xl border border-line bg-white px-6 py-14 text-center">
          <svg viewBox="0 0 120 120" className="size-32" aria-hidden="true">
            {[54, 38, 22].map((r) => <circle key={r} cx="60" cy="60" r={r} fill="none" className="stroke-line" strokeWidth="2" strokeDasharray="4 6" />)}
            <circle cx="60" cy="60" r="11" className="fill-coral" />
          </svg>
          <h2 className="text-2xl">Your first ripple starts with one class</h2>
          <p className="max-w-md text-ink-soft">When someone you taught passes the skill on, they and their students appear here.</p>
          <Link to="/matches" className="btn btn-primary">Find someone to teach</Link>
        </section>
      </>
    );
  }

  const skill = data.skills.find((item) => item.id === chosen) ?? data.skills[0];
  return (
    <>
      <h1 className="text-3xl sm:text-4xl">Your Ripple Tree</h1>
      <p className="mt-2 text-ink-soft">
        Your teaching has reached {data.totalPeople} {data.totalPeople === 1 ? 'person' : 'people'}.
      </p>

      {data.skills.length > 1 && (
        <div className="mt-5">
          <ChipPicker
            label="Skill"
            options={data.skills.map((item) => ({ value: item.id, label: `${item.name} (${item.people})` }))}
            selected={[skill.id]}
            onToggle={setChosen}
            color="teal"
          />
        </div>
      )}

      <section className="mt-5 rounded-3xl border border-line bg-white p-4 sm:p-8">
        <h2 className="text-2xl">{skill.name}</h2>
        <RippleTree data={skill.tree} skill={skill.name} />

        <ol className="mt-6 grid gap-6 border-t border-line pt-6 md:grid-cols-3">
          {toSteps(skill.tree).map((people, i) => (
            <li key={i}>
              <h3 className="text-lg">{i === 0 ? 'Taught by you' : `Step ${i + 1}`}</h3>
              <ul className="mt-2 grid gap-2">
                {people.map((person) => (
                  <li key={person.id}>
                    <p className="font-semibold">{person.name}</p>
                    <p className="text-sm text-ink-soft">
                      {i > 0 && `Learned from ${person.taughtBy}, `}{formatDay(person.learnedAt)}
                    </p>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
