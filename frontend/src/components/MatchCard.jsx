import { useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api/client.js';
import { usePopup } from '../context/PopupContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useAction } from '../hooks/useAction.js';
import { useCountUp } from '../hooks/useCountUp.js';
import { requestPopup } from '../utils/requestPopup.jsx';
import { pointAt } from '../utils/pointAt.js';
import Avatar from './Avatar.jsx';
import Reviews from './Reviews.jsx';
import SwapCircle from './SwapCircle.jsx';

const DOTS = ['bg-coral', 'bg-sun', 'bg-teal'];

const PARTS = [
  { key: 'availability', label: 'Shared free time' },
  { key: 'language', label: 'Common language' },
  { key: 'rating', label: 'Ratings' },
  { key: 'direct', label: 'Direct swap' },
];

function ScoreRing({ score }) {
  const shown = useCountUp(score);
  return (
    <div className="shrink-0 text-center">
    <svg viewBox="0 0 64 64" role="img" aria-label={`Match score ${score} out of 100`} className="mx-auto size-16">
      <circle cx="32" cy="32" r="28" fill="none" className="stroke-line" strokeWidth="4" />
      <circle
        cx="32"
        cy="32"
        r="28"
        fill="none"
        className="score-arc stroke-brand"
        strokeWidth="4"
        pathLength="100"
        strokeDasharray={`${score} 100`}
        style={{ '--score': score }}
        transform="rotate(-90 32 32)"
      />
      <text x="32" y="38" textAnchor="middle" className="fill-ink text-lg font-semibold tabular-nums">{shown}</text>
    </svg>
    <p className="text-xs text-ink-soft" aria-hidden="true">out of 100</p>
    </div>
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
  const { refreshUser } = useAuth();

  if (sent) {
    return (
      <p role="status">
        This swap is open. <Link to="/swaps" className="link">See it in Swaps</Link>
      </p>
    );
  }

  async function send() {
    const body = { members: members.slice(1).map((member) => member.id), skills };
    let result;
    if (await run(async () => { result = await api.post('/swaps', body); })) {
      setSent(true);
      show(requestPopup(result.status, members.slice(1).map((member) => member.name)));
      if (result.status === 'active') refreshUser(); // a credit may be held now
    }
  }

  return (
    <div className="grid justify-items-start gap-3">
      {links.map(
        (link, i) =>
          link.skills.length > 1 && (
            <label key={link.teacher} className="grid gap-1.5">
              <span className="text-sm font-semibold">{i === 0 ? 'You teach' : `${members[i].name} teaches`}</span>
              <select
                className="input"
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
  const [active, setActive] = useState(null); // the teacher pointed at
  const others = members.slice(1);
  const people = members.map((member, i) => ({
    name: i === 0 ? 'You' : firstName(member.name),
    teaches: links[i].skills[0].name,
  }));

  return (
    <article className={`card card-lift accent-line ${match.type === 'direct' ? 'is-pair' : 'is-circle'} grid md:grid-cols-[18rem_1fr]`}>
      <div className="rounded-t-xl border-b border-line tone-glow grid content-center p-4 md:rounded-tr-none md:rounded-l-xl md:border-r md:border-b-0">
        <SwapCircle people={people} active={active} onActive={setActive} className="mx-auto w-full max-w-72" />
      </div>
      <div className="min-w-0 p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-xl break-words">{andList.format(others.map((member) => member.name))}</h2>
            <p className="text-sm text-ink-soft">
              {match.type === 'direct' ? 'Two-way swap' : 'Three-person circle'}, {others.map((member) => member.city).join(' and ')}
            </p>
            {others.length === 1 && <Reviews userId={others[0].id} avgRating={others[0].avgRating} />}
          </div>
          <ScoreRing score={match.score} />
        </div>

        <ol className="mt-3 -ml-3 grid gap-1">
          {links.map((link, i) => (
            <li key={link.teacher} {...pointAt(i, active, setActive)}>
              <span className={`mt-2 size-2.5 shrink-0 rounded-full ${DOTS[i]}`} aria-hidden="true" />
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

        {others.length > 1 && <ul className="mt-5 grid gap-x-6 gap-y-2 sm:grid-cols-2">
          {others.map((member) => (
            <li key={member.id} className="flex gap-3">
              <Avatar name={member.name} className="size-10" />
              <div className="min-w-0">
                <span className="font-semibold">{member.name}</span>
                <Reviews userId={member.id} avgRating={member.avgRating} />
              </div>
            </li>
          ))}
        </ul>}

        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-1">
        <RequestSwap match={match} />
        <details>
          <summary className="flex min-h-11 w-fit cursor-pointer items-center text-sm font-semibold underline underline-offset-4 hover:text-brand">
            Why this score?
          </summary>
          <dl className="mt-2 grid w-72 max-w-full gap-2">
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
      </div>
    </article>
  );
}
