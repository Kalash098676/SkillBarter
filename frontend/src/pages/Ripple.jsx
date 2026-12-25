import { useEffect, useMemo, useState } from 'react';
import { TreeStructureIcon } from '@phosphor-icons/react';
import { Link } from 'react-router';
import PageHeader from '../components/PageHeader.jsx';
import ChipPicker from '../components/ChipPicker.jsx';
import LivingTree from '../components/LivingTree.jsx';
import RippleTree from '../components/RippleTree.jsx';
import SkillIcon from '../components/SkillIcon.jsx';
import { ErrorState, Loading } from '../components/States.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { usePopup } from '../context/PopupContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { readStored, store } from '../utils/storage.js';
import { formatDate, formatDay } from '../utils/time.js';

const BIG = 150; // more people than this are drawn in 2D
const TONES = ['coral', 'sun', 'teal'];
const CIRCLES = ['bg-coral', 'bg-sun', 'bg-teal'];
const list = new Intl.ListFormat('en');

// The same tree as text: people grouped by how many steps away they are.
function toSteps(tree) {
  const steps = [];
  const visit = (teacher, depth) => {
    for (const person of teacher.children) {
      (steps[depth] ??= []).push({ ...person, depth, taughtBy: depth === 0 ? 'you' : teacher.name });
      visit(person, depth + 1);
    }
  };
  visit(tree, 0);
  return steps;
}

// Who joined this tree since the last visit on this device. On the very first
// visit everybody grows, but nobody is called new.
function useNewPeople(skillId, people) {
  const { user } = useAuth();
  const key = `skillcircle:ripple:${user.id}:${skillId}`;
  const [before] = useState(() => readStored(key));
  const isFirst = !Array.isArray(before);
  const newIds = useMemo(
    () => new Set(people.filter(({ id }) => isFirst || !before.includes(id)).map(({ id }) => id)),
    [people, before, isFirst],
  );
  useEffect(() => store(key, people.map(({ id }) => id)), [key, people]);
  return { newIds, isFirst };
}

function SkillTree({ skill }) {
  const { show } = usePopup();
  const steps = useMemo(() => toSteps(skill.tree), [skill]);
  const people = useMemo(() => steps.flat(), [steps]);
  const { newIds, isFirst } = useNewPeople(skill.id, people);
  const [chosen, setChosen] = useState(null);
  const arrivals = isFirst ? [] : people.filter(({ id }) => newIds.has(id));

  // Who, what and when of one person.
  function openPerson(id) {
    const { name, depth, taughtBy, learnedAt, children } = people.find((person) => person.id === id);
    show({
      tone: TONES[depth % 3],
      visual: <SkillIcon name={skill.name} className="my-8 size-24" />,
      title: name,
      text: `Learned ${skill.name} from ${taughtBy} on ${formatDate(learnedAt)}.`,
      content: (
        <p className="text-lg">
          {children.length > 0 ? `Passed it on to ${list.format(children.map((child) => child.name))}.` : 'Has not passed it on yet.'}
        </p>
      ),
    });
  }

  return (
    <section className="mt-5 overflow-hidden rounded-[2rem] border border-line bg-white">
      <div className="bg-ink p-4 text-white sm:p-8">
        <h2 className="text-4xl sm:text-5xl">{skill.name}</h2>
        <p className="mt-2 text-white/80">
          {steps.length > 1
            ? 'Glowing branches grew when somebody you taught, or their students, taught another person.'
            : 'A glowing branch grows here when somebody you taught teaches another person.'}
        </p>
        {arrivals.length > 0 && (
          <p className="mt-2 font-semibold text-sun">New since your last visit: {list.format(arrivals.map(({ name }) => name))}</p>
        )}
        {people.length > BIG ? (
          <div className="mt-4 rounded-3xl bg-white p-4 text-ink"><RippleTree data={skill.tree} skill={skill.name} /></div>
        ) : (
          <LivingTree tree={skill.tree} skill={skill.name} people={people} newIds={newIds} arrivals={new Set(arrivals.map(({ id }) => id))} chosen={chosen} onPick={openPerson} />
        )}
      </div>

      <ol className="grid gap-6 p-4 sm:p-8 md:grid-cols-3">
        {steps.map((step, i) => (
          <li key={i}>
            <h3 className="text-xl">{i === 0 ? 'Taught by you' : `Step ${i + 1}`}</h3>
            <ul className="mt-2 grid gap-1">
              {step.map((person) => (
                <li key={person.id}>
                  <button
                    type="button"
                    aria-haspopup="dialog"
                    className="flex w-full items-center gap-3 rounded-2xl p-2 text-left hover:bg-mist"
                    onClick={() => openPerson(person.id)}
                    onFocus={() => setChosen(person.id)}
                    onBlur={() => setChosen(null)}
                    onPointerEnter={() => setChosen(person.id)}
                    onPointerLeave={() => setChosen(null)}
                  >
                    <span className={`size-4 shrink-0 rounded-full ${CIRCLES[i % 3]}`} aria-hidden="true" />
                    <span className="min-w-0">
                      <span className="block font-semibold break-words">{person.name}</span>
                      <span className="block text-sm text-ink-soft">
                        {i > 0 && `Learned from ${person.taughtBy}, `}{formatDay(person.learnedAt)}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </section>
  );
}

export default function Ripple() {
  const { data, error, reload } = useApi('/ripple');
  const [chosen, setChosen] = useState('');

  if (error) return <ErrorState title="Your Ripple Tree did not load" message={error} onRetry={reload} />;
  if (!data) return <Loading label="Growing your Ripple Tree" />;

  if (data.skills.length === 0) {
    return (
      <>
        <PageHeader title="Your Ripple Tree" tone="ink" icon={TreeStructureIcon} />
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
      <PageHeader title="Your Ripple Tree" tone="ink" icon={TreeStructureIcon}>
        Your teaching has reached {data.totalPeople} {data.totalPeople === 1 ? 'person' : 'people'}.
      </PageHeader>

      {data.skills.length > 1 && (
        <div className="mt-5">
          <ChipPicker
            label="Skill"
            options={data.skills.map((item) => ({ value: item.id, icon: <SkillIcon name={item.name} className="size-6" />, label: `${item.name} (${item.people})` }))}
            selected={[skill.id]}
            onToggle={setChosen}
            color="teal"
          />
        </div>
      )}

      <SkillTree key={skill.id} skill={skill} />
    </>
  );
}
