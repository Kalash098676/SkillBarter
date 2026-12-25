import { useEffect, useMemo, useRef, useState } from 'react';
import { CaretLeftIcon, CaretRightIcon, CirclesThreeIcon } from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext.jsx';
import { useMedia } from '../hooks/useMedia.js';
import { readStored, store } from '../utils/storage.js';
import { formatDate } from '../utils/time.js';
import SkillIcon from './SkillIcon.jsx';

const PER_PAGE = 4;
const LEANS = [-9, 6, -4, 11, -12, 3, 8, -6];

// Always the same angle for the same class, so stamps do not move.
const leanOf = (id) => LEANS[Number.parseInt(id.slice(-4), 16) % LEANS.length];

function Stamp({ session, isLanding, order }) {
  const isTeacher = session.role === 'teacher';
  return (
    <li className="grid min-w-0 place-items-center">
      <div
        style={{ '--stamp-lean': `${leanOf(session.id)}deg`, animationDelay: `${0.75 + order * 0.35}s` }}
        className={`stamp grid aspect-square w-full max-w-36 content-center justify-items-center rounded-full border-4 border-double p-2 text-center leading-tight ${isTeacher ? 'border-[#c43a22] text-[#c43a22]' : 'border-[#0b7265] text-[#0b7265]'} ${isLanding ? 'stamp-landing' : ''}`}
      >
        <SkillIcon name={session.skill} className="size-6 sm:size-8" />
        <span className="line-clamp-2 max-w-[88%] font-display text-[13px] leading-[1.2] font-semibold sm:text-base sm:leading-[1.15]">{session.skill}</span>
        <span className="text-[11px] sm:text-xs">{isTeacher ? 'taught' : 'learned'}</span>
        <span className="text-[11px] sm:text-xs">{formatDate(session.startTime)}</span>
      </div>
      <p className="mt-1 w-full truncate text-center text-xs text-ink-soft">{isTeacher ? 'to' : 'from'} {session.with.name}</p>
    </li>
  );
}

function Cover({ name }) {
  return (
    <div className="grid h-full content-between justify-items-center rounded-r-3xl bg-coral p-6 text-center text-ink">
      <p className="font-display text-lg font-semibold">SkillCircle</p>
      <CirclesThreeIcon weight="duotone" className="size-28" aria-hidden="true" />
      <div>
        <p className="font-display text-3xl leading-none font-semibold">Skill passport</p>
        <p className="mt-2 break-words">{name}</p>
      </div>
    </div>
  );
}

function Holder({ user, stamps }) {
  const taught = stamps.filter((session) => session.role === 'teacher');
  const learned = stamps.filter((session) => session.role === 'student');
  const facts = [
    ['Classes taught', taught.length],
    ['Classes taken', learned.length],
    ['Skills in here', new Set(stamps.map((session) => session.skill)).size],
    ['People met', new Set(stamps.map((session) => session.with.id)).size],
  ];
  return (
    <div className="flex h-full flex-col p-5 sm:p-7">
      <p className="font-display text-3xl leading-none font-semibold break-words">{user.name}</p>
      <p className="mt-1 text-ink-soft">{user.city}</p>
      <dl className="mt-auto grid gap-2">
        {facts.map(([label, value]) => (
          <div key={label} className="flex items-baseline justify-between gap-3 border-b border-line">
            <dt>{label}</dt>
            <dd className="font-display text-3xl font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function StampPage({ stamps, landing }) {
  const free = PER_PAGE - stamps.length;
  return (
    <ul className="grid h-full grid-cols-2 content-evenly gap-x-2 p-4 sm:p-5">
      {stamps.map((session, i) => <Stamp key={session.id} session={session} order={i} isLanding={landing.has(session.id)} />)}
      {Array.from({ length: free }, (_, i) => (
        <li key={i} className="grid place-items-center">
          <span className="grid aspect-square w-full max-w-36 place-items-center rounded-full border-2 border-dashed border-line p-3 text-center text-sm text-ink-soft">
            {i === 0 && 'Your next stamp'}
          </span>
        </li>
      ))}
    </ul>
  );
}

// A booklet with one stamp for every completed class. On a wide screen two
// pages lie side by side, on a phone there is one page at a time.
export default function Passport({ sessions }) {
  const { user } = useAuth();
  const isWide = useMedia('(min-width: 700px)');
  const key = `skillcircle:stamps:${user.id}`;
  const [known, setKnown] = useState(() => new Set(readStored(key) ?? []));
  const [landing, setLanding] = useState(new Set()); // stamps that come down now
  const [isSeen, setSeen] = useState(false); // the booklet is on screen now
  const [turned, setTurned] = useState(0); // how many sheets lie on the left
  const box = useRef(null);

  // Oldest first, so a new stamp takes the next free place.
  const stamps = useMemo(
    () => sessions.filter((session) => session.status === 'completed').toSorted((a, b) => new Date(a.startTime) - new Date(b.startTime)),
    [sessions],
  );
  const pages = [<Cover key="cover" name={user.name} />, <Holder key="holder" user={user} stamps={stamps} />];
  for (let i = 0; i <= Math.floor(stamps.length / PER_PAGE); i += 1) {
    pages.push(<StampPage key={i} stamps={stamps.slice(i * PER_PAGE, (i + 1) * PER_PAGE)} landing={landing} />);
  }
  // Wide: the back of a sheet is the next page. Phone: only the fronts are used.
  const sheets = isWide
    ? Array.from({ length: Math.ceil(pages.length / 2) }, (_, i) => [pages[i * 2], pages[i * 2 + 1]])
    : pages.map((page) => [page, null]);
  const last = isWide ? Math.floor(pages.length / 2) : pages.length - 1;
  const at = Math.min(turned, last);
  const visible = isWide ? [at * 2 - 1, at * 2] : [at];
  const isShown = (page) => visible.includes(page);

  useEffect(() => {
    const watcher = new IntersectionObserver(([entry]) => setSeen(entry.isIntersecting), { threshold: 0.5 });
    watcher.observe(box.current);
    return () => watcher.disconnect();
  }, []);

  // Opens at the newest stamp that was not shown yet.
  const newest = stamps.findLastIndex((session) => !known.has(session.id));
  const newestId = stamps[newest]?.id;
  useEffect(() => {
    if (!isSeen || !newestId) return;
    const page = 2 + Math.floor(newest / PER_PAGE);
    const first = (page - 2) * PER_PAGE;
    setTurned(isWide ? Math.ceil(page / 2) : page);
    setLanding(new Set(stamps.slice(first, first + PER_PAGE).filter((session) => !known.has(session.id)).map((session) => session.id)));
    const all = stamps.map((session) => session.id);
    setKnown(new Set(all));
    store(key, all);
  }, [isSeen, newestId, newest, isWide, stamps, known, key]);

  const turn = (step) => {
    setLanding(new Set());
    setTurned(Math.max(0, Math.min(last, at + step)));
  };
  const pageNumbers = visible.filter((page) => page > 0 && page < pages.length);

  return (
    <section ref={box} id="passport" className="mt-8 scroll-mt-4 overflow-hidden rounded-[2rem] bg-sun px-4 py-8 sm:px-8">
      <div className="text-center">
        <h2 className="text-4xl sm:text-6xl">Your skill passport</h2>
        <p className="mt-2 text-lg">One stamp for every completed class, taught or taken.</p>
      </div>

      <div className="passport mx-auto mt-6" data-wide={isWide || undefined} data-closed={at === 0 || undefined} data-ended={(isWide && at === sheets.length) || undefined}>
        <div className="passport-book">
          {sheets.map(([front, back], i) => {
            const isTurned = i < at;
            const frontPage = isWide ? i * 2 : i;
            return (
              <div
                key={i}
                className="passport-sheet"
                data-turned={isTurned || undefined}
                style={{ '--level': isTurned ? i : -i, transitionDelay: `${isTurned ? i * 90 : (sheets.length - i) * 30}ms` }}
              >
                <div className="passport-face" inert={!isShown(frontPage)}>{front}</div>
                <div className="passport-face passport-back" inert={!isWide || !isShown(frontPage + 1)}>{back}</div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-6 flex items-center justify-center gap-4">
        <button type="button" aria-label="Turn back" className="btn btn-quiet size-12 px-0" disabled={at === 0} onClick={() => turn(-1)}>
          <CaretLeftIcon weight="bold" className="size-5" aria-hidden="true" />
        </button>
        <p role="status" className="min-w-32 text-center font-semibold tabular-nums">
          {at === 0 ? 'Cover' : `${pageNumbers.length > 1 ? 'Pages' : 'Page'} ${pageNumbers.join(' and ')} of ${pages.length - 1}`}
        </p>
        <button type="button" aria-label="Turn page" className="btn btn-quiet size-12 px-0" disabled={at === last} onClick={() => turn(1)}>
          <CaretRightIcon weight="bold" className="size-5" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
