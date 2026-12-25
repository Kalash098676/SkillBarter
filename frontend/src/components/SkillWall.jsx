import { ArrowRightIcon } from '@phosphor-icons/react';
import { Link } from 'react-router';
import { spokenSkills } from '../utils/hearSkills.js';
import Reveal from './Reveal.jsx';
import SkillIcon, { categoryClass } from './SkillIcon.jsx';

const CATEGORIES = ['Music', 'Tech', 'Creative', 'Languages', 'Fitness', 'Lifestyle', 'Career'];
const groups = CATEGORIES.map((name) => ({
  name,
  color: categoryClass('', name),
  skills: spokenSkills.filter((skill) => categoryClass(skill.name) === categoryClass('', name)),
}));

// Every skill in the colour of its category. Choosing one fills in the search below.
export default function SkillWall({ user, onPick }) {
  return (
    <section className="bg-white">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:py-20">
        <Reveal>
          <h2 className="heading-line text-2xl sm:text-3xl">What do you want to learn?</h2>
          <p className="mt-4 max-w-lg text-ink-soft">Pick a skill, and we look for people who teach it.</p>
        </Reveal>
        <ul className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {groups.map(({ name, color, skills }, i) => (
            <Reveal as="li" key={name} delay={(i % 4) * 80}>
              <div className={`wall-card ${color}`}>
                <h3 className="flex flex-wrap items-center gap-x-3 gap-y-2 text-lg">
                  <span className="wall-icon"><SkillIcon name={skills[0].name} className="size-6" /></span>
                  {name}
                </h3>
                <ul className="mt-3 grid gap-1">
                  {skills.map((skill) => (
                    <li key={skill.name}>
                      <button type="button" className="wall-skill" onClick={() => onPick(skill.name)}>
                        {skill.name}
                        <ArrowRightIcon className="size-4 shrink-0 max-sm:hidden" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          ))}
          <Reveal as="li" delay={240}>
            <div className="flex h-full flex-col justify-between gap-6 rounded-xl bg-night p-3 text-white sm:p-5">
              <div>
                <h3 className="text-lg">Good at one of these?</h3>
                <p className="mt-2 text-night-soft">Teach it for an hour, and learn something for an hour.</p>
              </div>
              <Link to={user ? '/profile' : '/register'} className="btn btn-light self-start max-sm:px-3 max-sm:text-sm">{user ? 'Edit your skills' : 'Start teaching'}</Link>
            </div>
          </Reveal>
        </ul>
      </div>
    </section>
  );
}
