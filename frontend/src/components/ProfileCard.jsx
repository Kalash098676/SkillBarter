import { BookOpenIcon, ClockIcon, GraduationCapIcon, MapPinIcon, PencilSimpleIcon, TranslateIcon } from '@phosphor-icons/react';
import { DAYS } from '../utils/week.js';
import Avatar from './Avatar.jsx';
import Rings from './Rings.jsx';
import SkillTag from './SkillTag.jsx';

function Panel({ icon: Icon, tone, title, delay, children }) {
  return (
    <section className={`tone-${tone} tone-panel rise`} style={{ '--delay': `${delay}ms` }}>
      <h2 className="flex items-center gap-3 text-lg">
        <span className="stat-icon"><Icon weight="fill" className="size-6" aria-hidden="true" /></span>
        {title}
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

const Tags = ({ skills }) => (
  <ul className="flex flex-wrap gap-2">
    {skills.map((skill, i) => (
      <li key={skill._id} className="rise" style={{ '--delay': `${200 + i * 50}ms` }}><SkillTag name={skill.name} category={skill.category} /></li>
    ))}
  </ul>
);

// The free hours as one bar for each day.
function Week({ slots }) {
  const hours = DAYS.map(({ day }) => slots.filter((slot) => slot.day === day).length);
  const most = Math.max(...hours);
  return (
    <ul className="grid grid-cols-7 gap-1.5 sm:gap-2">
      {DAYS.map(({ day, short, name }, i) => (
        <li key={day} className="grid min-w-0 justify-items-center gap-1 text-sm">
          <span className="sr-only">{name}, {hours[i]} {hours[i] === 1 ? 'hour' : 'hours'} free</span>
          <span className="flex h-20 w-full items-end overflow-hidden rounded-lg bg-white" aria-hidden="true">
            {hours[i] > 0 && <span className="day-bar" style={{ height: `${Math.max(18, (hours[i] / most) * 100)}%`, '--delay': `${i * 60}ms` }} />}
          </span>
          <span className="font-semibold" aria-hidden="true">{short}</span>
          <span className="text-ink-soft tabular-nums" aria-hidden="true">{hours[i]} h</span>
        </li>
      ))}
    </ul>
  );
}

// A finished profile, the way it is saved. The form only opens to change it.
export default function ProfileCard({ user, onEdit }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <section className="card accent-line is-circle relative isolate flex flex-wrap items-center gap-4 overflow-hidden p-5 sm:p-6 md:col-span-2">
        <Rings className="drift absolute -right-10 -bottom-16 -z-10 size-48 opacity-20" />
        <Avatar name={user.name} className="badge-in size-16 text-2xl" />
        <div className="min-w-0 flex-1 basis-40">
          <h2 className="text-2xl break-words">{user.name}</h2>
          <p className="mt-1 flex items-center gap-1.5 text-ink-soft"><MapPinIcon className="size-5 shrink-0" aria-hidden="true" /><span className="min-w-0 break-words">{user.city}</span></p>
        </div>
        <button type="button" className="btn btn-primary" onClick={onEdit}><PencilSimpleIcon className="size-5" aria-hidden="true" />Edit profile</button>
      </section>
      <Panel icon={GraduationCapIcon} tone="coral" title="You teach" delay={60}><Tags skills={user.teaches} /></Panel>
      <Panel icon={BookOpenIcon} tone="teal" title="You want to learn" delay={120}><Tags skills={user.wants} /></Panel>
      <Panel icon={TranslateIcon} tone="sun" title="Your languages" delay={180}>
        <ul className="flex flex-wrap gap-2">
          {user.languages.map((name) => <li key={name} className="tag bg-white text-(--tone)">{name}</li>)}
        </ul>
      </Panel>
      <Panel icon={ClockIcon} tone="brand" title="Your free hours" delay={240}><Week slots={user.availability} /></Panel>
    </div>
  );
}
