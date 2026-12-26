import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api/client.js';
import { useSpeech } from '../hooks/useSpeech.js';
import { hearSkills, sayName, spokenSkills } from '../utils/hearSkills.js';
import { drawnCircle, readMyCircle, saveMyCircle } from '../utils/myCircle.js';
import SwapCircle from './SwapCircle.jsx';
import VoiceInput from './VoiceInput.jsx';

const LEG = 0.3; // seconds for one line
const EXAMPLES = ['I can teach guitar and I want to learn cooking', 'मुझे गिटार आता है, कुकिंग सीखनी है'];
// 'looking', 'found' or 'none', for the circle.
const circleState = ({ state, counts }) => (state === 'loading' ? 'looking' : state === 'done' && counts.swaps + counts.circles > 0 ? 'found' : 'none');
const joined = (names) => names.map(sayName).join(' and ');

// The first sentence that names both skills, or else the most likely one.
function understand(sentences) {
  const answers = sentences.map((sentence) => ({ sentence, ...hearSkills(sentence) }));
  return answers.find((answer) => answer.teach && answer.want) ?? answers.find((answer) => answer.teach || answer.want) ?? answers[0];
}

function SkillSelect({ label, value, taken, onChange, ref }) {
  return (
    <label className="block min-w-0">
      <span className="mb-1.5 block text-sm font-semibold">{label}</span>
      <select ref={ref} value={value} onChange={(event) => onChange(event.target.value)} className="input w-full">
        <option value="">Choose a skill</option>
        {spokenSkills.map(({ name }) => (
          <option key={name} value={name} disabled={name === taken}>{name}</option>
        ))}
      </select>
    </label>
  );
}

const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;

// Only what the server counted. Zero is said as zero.
function resultLines({ teachers, swaps, circles }, { teach, want }) {
  if (teachers === 0) return [`No member teaches ${sayName(want)} yet.`];
  return [
    `${count(teachers, 'member teaches', 'members teach')} ${want}.`,
    swaps > 0
      ? `${swaps === teachers ? (swaps === 1 ? 'This member also wants' : 'All of them want') : count(swaps, 'of them wants', 'of them want')} to learn ${teach}.`
      : `${teachers === 1 ? 'This member does not want' : 'None of them wants'} to learn ${teach} right now.`,
    circles > 0
      ? `${count(circles, 'three-person circle is', 'three-person circles are')} possible.`
      : 'No three-person circle is possible yet.',
  ];
}

function Result({ search, user, isNew, onRetry }) {
  const { state, counts, skills, message } = search;
  if (state === 'loading') return <p className="text-lg font-semibold">Looking through real profiles…</p>;
  if (state === 'error') {
    return (
      <>
        <p className="font-semibold">{message}</p>
        <button type="button" className="btn btn-quiet mt-3" onClick={onRetry}>Try again</button>
      </>
    );
  }
  const hasMatch = counts.swaps + counts.circles > 0;
  let hint = 'Counted just now from real members.';
  if (!hasMatch) {
    hint = counts.teachers > 0
      ? 'There is no swap for you today, but a credit pays for a class with any teacher. New members get 2.'
      : 'There is no match for you today. With an account, members who want what you teach can find you.';
  }
  return (
    <>
      <p className="text-lg font-semibold text-balance">
        {resultLines(counts, skills).map((line, i) => (
          <span key={line} className="rise inline-block" style={{ '--delay': `${i * 0.15}s` }}>{line}&nbsp;</span>
        ))}
      </p>
      <p className="mt-1 text-sm text-ink-soft">{hint}</p>
      <Link to={!user ? '/register' : isNew ? '/profile' : '/matches'} className="btn btn-primary mt-4">
        {!user ? (hasMatch ? 'Create account and meet them' : 'Create account') : isNew ? 'Add these to my profile' : 'See my matches'}
      </Link>
      {!user && <p className="mt-2 text-sm text-ink-soft">Both skills will be filled in for you.</p>}
    </>
  );
}

// Choose or say two skills, and see how many real members fit.
// pick: { want } when a skill was chosen elsewhere on the page.
export default function FindByVoice({ user, pick }) {
  const [skills, setSkills] = useState(() => readMyCircle() ?? { teach: '', want: '' });
  const [search, setSearch] = useState(null); // { id, state, skills, counts, message }
  const [note, setNote] = useState('');
  const [result, setResult] = useState(null);
  const lastId = useRef(0);
  const answer = useRef(null);
  const speech = useSpeech(handleHeard);
  // Somebody who already filled in a profile only looks around here.
  const isNew = !user || (user.teaches.length === 0 && user.wants.length === 0);

  // A skill chosen above: fill it in, and go on with what is still missing.
  const teachField = useRef(null);
  useEffect(() => {
    if (!pick) return;
    setSkills((old) => ({ teach: old.teach === pick.want ? '' : old.teach, want: pick.want }));
    setResult(null);
    setNote(`You want to learn ${sayName(pick.want)}. Now choose what you can teach.`);
    const isCalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    teachField.current.focus({ preventScroll: true });
    teachField.current.scrollIntoView({ block: 'center', behavior: isCalm ? 'auto' : 'smooth' });
  }, [pick]);

  async function find(next) {
    lastId.current += 1;
    const id = lastId.current;
    setSearch({ id, state: 'loading', skills: next });
    if (isNew) saveMyCircle(next);
    // On a phone the answer is below the form.
    const { top, bottom } = answer.current.getBoundingClientRect();
    if (top < 0 || bottom > window.innerHeight) {
      const isCalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      answer.current.scrollIntoView({ block: 'center', behavior: isCalm ? 'auto' : 'smooth' });
    }
    let done;
    try {
      done = { state: 'done', counts: await api.get(`/explore?${new URLSearchParams(next)}`) };
    } catch (err) {
      done = { state: 'error', message: err.message };
    }
    if (id === lastId.current) setSearch({ id, skills: next, ...done }); // not an older question
  }

  function handleHeard(sentences) {
    const { sentence, teach, want, heard } = understand(sentences);
    if (!teach && !want) {
      setResult('unclear');
      setNote(
        heard.length > 0
          ? `I heard ${joined(heard)}, but not what you teach and what you want to learn. Say it once more, or choose above.`
          : 'I did not hear a skill I know. Say it once more, or choose above.',
      );
      return sentence;
    }
    // One skill at a time also works: the other one stays as it was.
    const next = { teach: teach ?? skills.teach, want: want ?? skills.want };
    if (next.teach === next.want) next[teach ? 'want' : 'teach'] = '';
    setSkills(next);
    setResult('understood');
    if (next.teach && next.want) {
      setNote(`You teach ${sayName(next.teach)} and want to learn ${sayName(next.want)}. Not right? Change it above.`);
      find(next);
    } else if (next.teach) {
      setNote(`You teach ${sayName(next.teach)}. Now say what you want to learn, or choose it above.`);
    } else {
      setNote(`You want to learn ${sayName(next.want)}. Now say what you can teach, or choose it above.`);
    }
    return sentence;
  }

  function change(field, value) {
    setSkills((old) => ({ ...old, [field]: value }));
    setNote('');
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (skills.teach && skills.want) {
      setNote('');
      find(skills);
    } else {
      setNote(skills.teach ? 'Choose what you want to learn.' : 'Choose what you can teach.');
    }
  }

  return (
    <section id="speak" className="aurora is-warm scroll-mt-16 bg-tint-blue">
      <div className="mx-auto grid max-w-6xl gap-x-16 gap-y-10 px-4 py-14 sm:py-20 lg:grid-cols-2">
        <div className="min-w-0">
          <h2 className="heading-line text-2xl sm:text-3xl">See who matches you</h2>
          <p className="mt-4 mb-6 max-w-lg text-ink-soft">Choose two skills, and see how many real members fit.</p>

          <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
            <SkillSelect ref={teachField} label="I can teach" value={skills.teach} taken={skills.want} onChange={(value) => change('teach', value)} />
            <SkillSelect label="I want to learn" value={skills.want} taken={skills.teach} onChange={(value) => change('want', value)} />
            <button type="submit" className="btn btn-primary sm:col-span-2 sm:justify-self-start">Find matches</button>
          </form>
          <p role="status" className="mt-4 font-semibold empty:hidden">{note}</p>

          {speech.isSupported && (
            <div className="mt-6 border-t border-line pt-6">
              <h3 className="mb-3 text-lg">Or just say it</h3>
              <VoiceInput speech={speech} label="Speak your skills" examples={EXAMPLES} result={result} isQuiet onStart={() => { setNote(''); setResult(null); }} />
            </div>
          )}
        </div>

        <div ref={answer} className="card accent-line is-circle min-w-0 self-center overflow-hidden p-6 text-center">
          <SwapCircle key={search?.id} people={drawnCircle(search?.skills)} search={search ? circleState(search) : undefined} drawing={Boolean(search)} leg={LEG} delay={0.2} className="mx-auto w-full max-w-80 overflow-visible" />
          <div role="status" className="mx-auto mt-4 max-w-md">
            {search
              ? <Result search={search} user={user} isNew={isNew} onRetry={() => find(search.skills)} />
              : <p className="text-ink-soft">You teach a third member, they teach your teacher, and your teacher teaches you.</p>}
          </div>
        </div>
      </div>
    </section>
  );
}
