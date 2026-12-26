import { useState } from 'react';
import { CheckIcon, GraduationCapIcon, PlusIcon, ShareNetworkIcon } from '@phosphor-icons/react';
import { Link } from 'react-router';
import ChipPicker from './ChipPicker.jsx';
import RippleTree from './RippleTree.jsx';
import SkillIcon, { categoryClass } from './SkillIcon.jsx';

const person = (name, children = []) => ({ id: name, name, children });
const EXAMPLE = person('You', [
  person('Meera', [person('Kabir', [person('Zoya')]), person('Sana')]),
  person('Rohan', [person('Dev')]),
  person('Isha'),
]);

// The Ripple Tree before the first class: what it will look like, and how to
// get there. The people in it are examples, and the page says so.
export default function RippleStart({ user }) {
  const [chosen, setChosen] = useState('');
  const hasSkill = user.teaches.length > 0;
  const skill = user.teaches.find(({ _id }) => _id === chosen) ?? user.teaches[0] ?? { name: 'Guitar' };
  const steps = [
    { tone: 'coral', icon: PlusIcon, isDone: hasSkill, title: 'Choose a skill you can teach', text: hasSkill ? 'Done. You can always add more in your profile.' : 'Add it in your profile.' },
    { tone: 'sun', icon: GraduationCapIcon, title: 'Teach your first class', text: 'Your student becomes the first person in your tree.' },
    { tone: 'teal', icon: ShareNetworkIcon, title: 'Watch it travel', text: 'When they teach it to somebody, a new ring grows by itself.' },
  ];

  return (
    <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
      <section className="card tone-glow min-w-0 p-5 sm:p-6" aria-label="Example">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="tag bg-(--tone) text-white">Example</span>
          <h2 className="text-xl">How {skill.name} could spread from you</h2>
        </div>
        <p className="mt-1 text-ink-soft">These people are made up. Your own students will take their place.</p>
        {user.teaches.length > 1 && (
          <div className="mt-4">
            <ChipPicker
              label="Skill in the example"
              options={user.teaches.map(({ _id, name, category }) => ({ value: _id, label: name, icon: <SkillIcon name={name} className={`size-5 text-(--cat) ${categoryClass(name, category)}`} /> }))}
              selected={[skill._id]}
              onToggle={setChosen}
            />
          </div>
        )}
        <div className="mt-4"><RippleTree key={skill.name} data={EXAMPLE} skill={`${skill.name}, an example`} /></div>
      </section>

      <section className="card accent-line is-circle flex flex-col p-5 sm:p-6">
        <h2 className="text-xl">Your first ripple starts with one class</h2>
        <ol className="mt-5 grid flex-1 content-evenly gap-5">
          {steps.map(({ tone, icon: Icon, isDone, title, text }, i) => (
            <li key={title} className={`tone-${tone} rise flex gap-4`} style={{ '--delay': `${150 + i * 120}ms` }}>
              <span className={`grid size-11 shrink-0 place-items-center rounded-full ${isDone ? 'bg-(--tone) text-white' : 'bg-(--tone-soft) text-(--tone)'}`}>
                {isDone ? <CheckIcon weight="bold" className="size-6" aria-hidden="true" /> : <Icon weight="bold" className="size-6" aria-hidden="true" />}
              </span>
              <div className="min-w-0">
                <h3 className="text-base">{title}</h3>
                <p className="text-ink-soft">{text}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-6">
          <Link to={hasSkill ? '/matches' : '/profile'} className="btn btn-primary w-full">{hasSkill ? 'Find someone to teach' : 'Add a skill'}</Link>
        </div>
      </section>
    </div>
  );
}
