import { ArrowRightIcon, CheckIcon } from '@phosphor-icons/react';
import { Link } from 'react-router';
import Burst from './Burst.jsx';
import SkillTag from './SkillTag.jsx';

const FEW = 3;

function Side({ title, skills }) {
  return (
    <div className="min-w-0">
      <p className="mb-2 text-sm font-semibold text-night-soft">{title}</p>
      <ul className="flex flex-wrap gap-2">
        {skills.slice(0, FEW).map((skill, i) => (
          <li key={skill._id} className="rise" style={{ '--delay': `${250 + i * 80}ms` }}><SkillTag name={skill.name} category={skill.category} /></li>
        ))}
        {skills.length > FEW && <li className="py-1 text-sm font-semibold">+{skills.length - FEW} more</li>}
      </ul>
    </div>
  );
}

// Shown once above the matches, right after the profile was saved.
export default function SavedProfile({ user }) {
  return (
    <section role="status" className="night-glow rise mb-4 rounded-xl p-5 text-white sm:p-6">
      <div className="flex items-center gap-4">
        <Burst className="shrink-0"><span className="badge-in grid size-12 place-items-center rounded-full bg-night-sun text-night"><CheckIcon weight="bold" className="size-6" aria-hidden="true" /></span></Burst>
        <div>
          <h2 className="text-xl">Profile saved, {user.name.split(' ')[0]}</h2>
          <p className="text-night-soft">Here is who fits you now. <Link to="/profile" className="font-semibold text-white underline underline-offset-4">See your profile</Link></p>
        </div>
      </div>
      <div className="mt-5 grid gap-4 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
        <Side title="You teach" skills={user.teaches} />
        <ArrowRightIcon weight="bold" className="nudge size-6 text-night-sun max-sm:hidden" aria-hidden="true" />
        <Side title="You want to learn" skills={user.wants} />
      </div>
    </section>
  );
}
