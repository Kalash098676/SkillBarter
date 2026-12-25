import { useState } from 'react';
import { PaperPlaneTiltIcon } from '@phosphor-icons/react';
import { Link } from 'react-router';
import { api } from '../api/client.js';
import { usePopup } from '../context/PopupContext.jsx';
import { useAction } from '../hooks/useAction.js';
import Reviews from './Reviews.jsx';
import SwapCircle from './SwapCircle.jsx';
import Tilt from './Tilt.jsx';

const DOTS = ['bg-coral', 'bg-sun', 'bg-teal'];
const RADIUS = 34;
const LENGTH = 2 * Math.PI * RADIUS;

const PARTS = [
  { key: 'availability', label: 'Shared free time' },
  { key: 'language', label: 'Common language' },
  { key: 'rating', label: 'Ratings' },
  { key: 'direct', label: 'Direct swap' },
];

function ScoreRing({ score }) {
  return (
    <svg viewBox="0 0 80 80" role="img" aria-label={`Match score ${score} out of 100`} className="size-20 shrink-0">
      <circle cx="40" cy="40" r={RADIUS} fill="none" className="stroke-line" strokeWidth="7" />
      <circle
        cx="40"
        cy="40"
        r={RADIUS}
        fill="none"
        className="score-arc stroke-ink"
        strokeWidth="7"
        strokeDasharray={`${(score / 100) * LENGTH} ${LENGTH}`}
        transform="rotate(-90 40 40)"
      />
      <text x="40" y="48" textAnchor="middle" className="fill-ink font-display text-2xl font-semibold">
        {score}
      </text>
    </svg>
  );
}

const orList = new Intl.ListFormat('en', { type: 'disjunction' });
const andList = new Intl.ListFormat('en');
const firstName = (name) => name.split(' ')[0];

function LinkText({ link, teacher, student, isMine, isToMe }) {
  const skills = <strong>{orList.format(link.skills.map((skill) => skill.name))}</strong>;
  const notes = [
    link.sharedHours === 0 ? 'no shared free time yet' : `${link.sharedHours} shared ${link.sharedHours === 1 ? 'hour' : 'hours'} a week`,
    !link.hasCommonLanguage && 'no common language',
  ].filter(Boolean);
  return (
    <div>
      <p>
        {isMine ? 'You teach' : `${teacher.name} teaches`} {skills} to {isToMe ? 'you' : student.name}
      </p>
      <p className="text-sm text-ink-soft">{notes.join(', ')}</p>
    </div>
  );
}

// Sends the request. When a link has several skills, the sender picks one.
function RequestSwap({ match }) {
  const { members, links } = match;
  const [skills, setSkills] = useState(() => links.map((link) => link.skills[0].id));
  const [sent, setSent] = useState(match.isOpen);
  const { busy, error, run } = useAction();
  const { show } = usePopup();

  if (sent) {
    return (
      <p className="mt-5" role="status">
        This swap is open. <Link to="/swaps" className="link">See it in Swaps</Link>
      </p>
    );
  }

  async function send() {
    const body = { members: members.slice(1).map((member) => member.id), skills };
    if (await run(() => api.post('/swaps', body))) {
      setSent(true);
      show({
        tone: 'sun',
        icon: PaperPlaneTiltIcon,
        title: 'Request sent',
        text: `Now it is up to ${andList.format(members.slice(1).map((member) => member.name))}. The swap starts when everyone accepts.`,
        actions: [{ label: 'Keep looking', kind: 'primary', focus: true }, { label: 'See it in Swaps', value: '/swaps' }],
      });
    }
  }

  return (
    <div className="mt-5 grid justify-items-start gap-3">
      {links.map(
        (link, i) =>
          link.skills.length > 1 && (
            <label key={link.teacher} className="grid gap-1.5">
              <span className="font-semibold">{i === 0 ? 'You teach' : `${members[i].name} teaches`}</span>
              <select
                className="min-h-12 rounded-2xl border border-line bg-white px-4"
                value={skills[i]}
                onChange={(event) => setSkills(skills.with(i, event.target.value))}
              >
                {link.skills.map((skill) => (
                  <option key={skill.id} value={skill.id}>{skill.name}</option>
                ))}
              </select>
            </label>
          ),
      )}
      <button type="button" className="btn btn-primary" onClick={send} disabled={busy}>
        {busy ? 'Sending' : 'Request this swap'}
      </button>
      {error && <p role="alert" className="text-danger">{error}</p>}
    </div>
  );
}

// members[0] is always the logged-in user, and members[i] teaches members[i + 1].
export default function MatchCard({ match, maxPoints }) {
  const { members, links } = match;
  const others = members.slice(1);
  const people = members.map((member, i) => ({
    name: i === 0 ? 'You' : firstName(member.name),
    teaches: links[i].skills[0].name,
  }));

  return (
    <article>
      <Tilt max={4} className="grid rounded-[2rem] border border-line bg-white md:grid-cols-[minmax(0,21rem)_1fr]">
        {/* No overflow-hidden on the card: it would flatten the depth. */}
        <div className="transform-3d grid place-items-center rounded-t-[calc(2rem-1px)] bg-ink p-5 md:rounded-l-[calc(2rem-1px)] md:rounded-tr-none">
          <SwapCircle people={people} className="lift w-full max-w-xs [--lift:60px]" />
        </div>

        <div className="min-w-0 p-5 transform-3d sm:p-8">
          <div className="flex items-center justify-between gap-4 transform-3d">
            <div className="min-w-0">
              <h2 className="text-3xl break-words">{andList.format(others.map((member) => member.name))}</h2>
              <p className="mt-1 text-ink-soft">
                {match.type === 'direct' ? 'Two-way swap' : 'Three-person circle'}, {others.map((member) => member.city).join(' and ')}
              </p>
            </div>
            <div className="lift [--lift:45px]"><ScoreRing score={match.score} /></div>
          </div>

          <ol className="mt-5 grid gap-3">
            {links.map((link, i) => (
              <li key={link.teacher} className="flex gap-3">
                <span className={`mt-1.5 size-3.5 shrink-0 rounded-full ${DOTS[i]}`} aria-hidden="true" />
                <LinkText
                  link={link}
                  teacher={members[i]}
                  student={members[(i + 1) % members.length]}
                  isMine={i === 0}
                  isToMe={i === members.length - 1}
                />
              </li>
            ))}
          </ol>

          <ul className="mt-5 grid gap-2">
            {others.map((member) => (
              <li key={member.id}>
                <span className="font-semibold">{member.name}</span>
                <Reviews userId={member.id} avgRating={member.avgRating} />
              </li>
            ))}
          </ul>

          <RequestSwap match={match} />

          <details className="mt-3">
            <summary className="flex min-h-11 w-fit cursor-pointer items-center font-semibold underline decoration-line decoration-2 underline-offset-4">
              Why {match.score}?
            </summary>
            <dl className="mt-2 grid max-w-sm gap-2">
              {PARTS.map(({ key, label }) => (
                <div key={key} className="flex justify-between gap-4">
                  <dt className="text-ink-soft">{label}</dt>
                  <dd className="tabular-nums">
                    {match.breakdown[key]} of {maxPoints[key]}
                  </dd>
                </div>
              ))}
            </dl>
          </details>
        </div>
      </Tilt>
    </article>
  );
}
