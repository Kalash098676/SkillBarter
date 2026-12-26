import { useEffect, useMemo, useState } from 'react';
import { StackIcon, StepsIcon, TreeStructureIcon, UsersThreeIcon } from '@phosphor-icons/react';
import CountUp from '../components/CountUp.jsx';
import PageHeader from '../components/PageHeader.jsx';
import ChipPicker from '../components/ChipPicker.jsx';
import RippleStart from '../components/RippleStart.jsx';
import RippleTree from '../components/RippleTree.jsx';
import SkillIcon, { categoryClass } from '../components/SkillIcon.jsx';
import { ErrorState, Loading } from '../components/States.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { usePopup } from '../context/PopupContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { readStored, store } from '../utils/storage.js';
import { formatDate, formatDay } from '../utils/time.js';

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
// visit nobody is called new.
function useNewPeople(skillId, people) {
  const { user } = useAuth();
  const key = `skillcircle:ripple:${user.id}:${skillId}`;
  const [before] = useState(() => readStored(key));
  useEffect(() => { store(key, people.map(({ id }) => id)); }, [key, people]);
  return Array.isArray(before) ? people.filter(({ id }) => !before.includes(id)) : [];
}

function SkillTree({ skill }) {
  const { show } = usePopup();
  const steps = useMemo(() => toSteps(skill.tree), [skill]);
  const people = useMemo(() => steps.flat(), [steps]);
  const arrivals = useNewPeople(skill.id, people);
  const [chosen, setChosen] = useState(null);

  // Who, what and when of one person.
  function openPerson(id) {
    const { name, taughtBy, learnedAt, children } = people.find((person) => person.id === id);
    show({
      title: name,
      text: `Learned ${skill.name} from ${taughtBy} on ${formatDate(learnedAt)}.`,
      content: (
        <p>
          {children.length > 0 ? `Passed it on to ${list.format(children.map((child) => child.name))}.` : 'Has not passed it on yet.'}
        </p>
      ),
    });
  }

  return (
    <section className="card overflow-hidden">
      <div className="tone-glow border-b border-line p-5 sm:p-6">
        <h2 className="text-xl">{skill.name}</h2>
        <p className="text-ink-soft">Each ring is one step further away from you.</p>
        {arrivals.length > 0 && <p className="mt-1 font-semibold">New since your last visit: {list.format(arrivals.map(({ name }) => name))}</p>}
        <div className="mt-4"><RippleTree data={skill.tree} skill={skill.name} chosen={chosen} onPick={openPerson} /></div>
      </div>

      <ol className="grid gap-6 p-5 sm:p-6 md:grid-cols-3">
        {steps.map((step, i) => (
          <li key={i}>
            <h3 className="text-base">{i === 0 ? 'Taught by you' : `Step ${i + 1}`}</h3>
            <ul className="mt-2 grid gap-1">
              {step.map((person) => (
                <li key={person.id}>
                  <button
                    type="button"
                    aria-haspopup="dialog"
                    className="flex w-full items-center gap-3 -ml-2 rounded-lg p-2 text-left transition-colors hover:bg-mist"
                    onClick={() => openPerson(person.id)}
                    onFocus={() => setChosen(person.id)}
                    onBlur={() => setChosen(null)}
                    onPointerEnter={() => setChosen(person.id)}
                    onPointerLeave={() => setChosen(null)}
                  >
                    <span className={`size-2.5 shrink-0 rounded-full ${CIRCLES[i % 3]}`} aria-hidden="true" />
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

function Fact({ icon: Icon, tone, value, label, delay }) {
  return (
    <li className={`tone-${tone} tone-panel rise`} style={{ '--delay': `${delay}ms` }}>
      <Icon weight="fill" className="size-7 text-(--tone)" aria-hidden="true" />
      <p className="mt-2 text-3xl leading-none font-semibold text-(--tone) tabular-nums"><CountUp value={value} /></p>
      <p className="mt-1.5 text-sm font-semibold sm:text-base">{label}</p>
    </li>
  );
}

export default function Ripple() {
  const { data, error, reload } = useApi('/ripple');
  const { user } = useAuth();
  const [chosen, setChosen] = useState('');

  const header = (
    <PageHeader title="Your Ripple Tree" icon={TreeStructureIcon} tone="career">
      {data && data.skills.length > 0
        ? `Your teaching has reached ${data.totalPeople} ${data.totalPeople === 1 ? 'person' : 'people'}.`
        : 'Everyone your teaching has reached.'}
    </PageHeader>
  );
  if (error) return <>{header}<ErrorState title="Your Ripple Tree did not load" message={error} onRetry={reload} /></>;
  if (!data) return <>{header}<Loading label="Loading your Ripple Tree" /></>;
  if (data.skills.length === 0) {
    return (
      <>
        {header}
        <RippleStart user={user} />
      </>
    );
  }

  const deepest = Math.max(...data.skills.map((item) => toSteps(item.tree).length));
  const skill = data.skills.find((item) => item.id === chosen) ?? data.skills[0];
  return (
    <>
      {header}
      <ul className="mb-4 grid grid-cols-3 gap-3 sm:gap-4" aria-label="Your numbers">
        <Fact icon={UsersThreeIcon} tone="coral" value={data.totalPeople} label={data.totalPeople === 1 ? 'person reached' : 'people reached'} delay={0} />
        <Fact icon={StackIcon} tone="sun" value={data.skills.length} label={data.skills.length === 1 ? 'skill passed on' : 'skills passed on'} delay={60} />
        <Fact icon={StepsIcon} tone="teal" value={deepest} label={deepest === 1 ? 'step from you' : 'steps from you'} delay={120} />
      </ul>
      {data.skills.length > 1 && (
        <div className="mb-4">
          <ChipPicker
            label="Skill"
            options={data.skills.map((item) => ({ value: item.id, icon: <SkillIcon name={item.name} className={`size-5 text-(--cat) ${categoryClass(item.name)}`} />, label: `${item.name} (${item.people})` }))}
            selected={[skill.id]}
            onToggle={setChosen}
          />
        </div>
      )}
      <SkillTree key={skill.id} skill={skill} />
    </>
  );
}
