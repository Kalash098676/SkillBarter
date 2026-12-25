import { useEffect, useRef, useState } from 'react';
import { MicrophoneIcon, StopIcon } from '@phosphor-icons/react';
import { Link } from 'react-router';
import { useScene } from '../hooks/useScene.js';
import { useSpeech } from '../hooks/useSpeech.js';
import { hearSkills, sayName, spokenSkills } from '../utils/hearSkills.js';
import { exampleCircle, readMyCircle, saveMyCircle } from '../utils/myCircle.js';
import SkillIcon from './SkillIcon.jsx';
import SwapCircle from './SwapCircle.jsx';

const LEG = 1.1; // seconds for one arrow, the sentences appear at the same pace
const LANGUAGES = [
  { code: 'en-IN', label: 'English or Hinglish', example: '“I can teach guitar and I want to learn cooking”' },
  { code: 'hi-IN', label: 'हिन्दी', example: '“मुझे गिटार आता है, कुकिंग सीखनी है”' },
];
const WAITING = [{ name: 'You' }, { name: 'Dev', isExample: true }, { name: 'Riya', isExample: true }];
const LABEL_COLORS = ['bg-coral', 'bg-sun', 'bg-teal'];

// The first sentence that names both skills, or else the most likely one.
function understand(sentences) {
  const answers = sentences.map((sentence) => ({ sentence, ...hearSkills(sentence) }));
  return answers.find((answer) => answer.teach && answer.want) ?? answers.find((answer) => answer.teach || answer.want) ?? answers[0];
}

const joined = (names) => names.map(sayName).join(' and ');

function CirclePicture({ circle }) {
  const labels = useRef([]);
  const { container, scene, isReady } = useScene(
    async () => {
      const { mountCircle } = await import('../three/circleScene.js');
      return (element, onLost) => mountCircle(element, { labels: labels.current, leg: LEG, onLost });
    },
    { whenNear: true },
  );

  useEffect(() => {
    if (isReady && circle) scene.current?.play();
  }, [isReady, circle, scene]);

  return (
    <div ref={container} aria-hidden="true" className="relative aspect-square w-full lg:aspect-6/5">
      {!isReady && (
        <SwapCircle key={circle?.id} people={circle?.people ?? exampleCircle({ teach: 'Guitar', want: 'Indian Cooking' })} animated className="absolute inset-0 size-full" />
      )}
      {(circle?.people ?? WAITING).map(({ name, teaches, isExample }, i) => (
        <div
          key={name}
          ref={(element) => { labels.current[i] = element; }}
          className={`pointer-events-none absolute top-0 left-0 z-10 w-max rounded-2xl px-3 py-1.5 text-center leading-tight text-ink opacity-0 transition-opacity ${LABEL_COLORS[i]} ${isReady ? '' : 'hidden'}`}
        >
          <span className="font-display text-lg font-semibold">{name}</span>
          {isExample && <span className="text-sm"> (example)</span>}
          {teaches && (
            <span className="flex max-w-36 items-center justify-center gap-1 text-sm font-medium">
              <SkillIcon name={teaches} className="size-4 shrink-0" />
              {teaches}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

function SkillSelect({ label, value, taken, onChange }) {
  return (
    <label className="block">
      <span className="mb-1.5 block font-semibold">{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)} className="min-h-12 w-full rounded-2xl bg-white px-4 text-base text-ink">
        <option value="">Choose a skill</option>
        {spokenSkills.map(({ name }) => (
          <option key={name} value={name} disabled={name === taken}>{name}</option>
        ))}
      </select>
    </label>
  );
}

// The live demo of the landing page: say or choose two skills and see a circle.
export default function SpeakCircle({ user }) {
  const [skills, setSkills] = useState(() => readMyCircle() ?? { teach: '', want: '' });
  const [circle, setCircle] = useState(null);
  const [language, setLanguage] = useState(LANGUAGES[0]);
  const [note, setNote] = useState('');
  const picture = useRef(null);
  const speech = useSpeech(handleHeard);
  // Somebody who already filled in a profile only plays with this.
  const isNew = !user || (user.teaches.length === 0 && user.wants.length === 0);

  function draw(next) {
    setNote('');
    setCircle((old) => ({ id: (old?.id ?? 0) + 1, people: exampleCircle(next) }));
    if (isNew) saveMyCircle(next);
    // On a phone the picture is below the form.
    const { top, bottom } = picture.current.getBoundingClientRect();
    if (top < 0 || bottom > window.innerHeight) {
      const isCalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      picture.current.scrollIntoView({ block: 'center', behavior: isCalm ? 'auto' : 'smooth' });
    }
  }

  function handleHeard(sentences) {
    const { sentence, teach, want, heard } = understand(sentences);
    if (!teach && !want) {
      setNote(
        heard.length > 0
          ? `I heard ${joined(heard)}, but not what you teach and what you want to learn. Say it once more, or choose below.`
          : 'I did not hear a skill I know. Say it once more, or choose below.',
      );
      return sentence;
    }
    // One skill at a time also works: the other one stays as it was.
    const next = { teach: teach ?? skills.teach, want: want ?? skills.want };
    if (next.teach === next.want) next[teach ? 'want' : 'teach'] = '';
    setSkills(next);
    if (next.teach && next.want) draw(next);
    else if (next.teach) setNote(`You teach ${sayName(next.teach)}. Now say what you want to learn, or choose it below.`);
    else setNote(`You want to learn ${sayName(next.want)}. Now say what you can teach, or choose it below.`);
    return sentence;
  }

  function change(field, value) {
    setSkills((old) => ({ ...old, [field]: value }));
    setNote('');
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (skills.teach && skills.want) draw(skills);
    else setNote(skills.teach ? 'Choose what you want to learn.' : 'Choose what you can teach.');
  }

  const [you, dev, riya] = circle?.people ?? [];
  const sentences = circle && [
    `You teach ${dev.name} ${sayName(you.teaches)}.`,
    `${dev.name} teaches ${riya.name} ${sayName(dev.teaches)}.`,
    `${riya.name} teaches you ${sayName(riya.teaches)}.`,
  ];

  return (
    <section id="speak" className="scroll-mt-4 bg-ink text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 md:py-24 lg:grid-cols-[1fr_1.1fr]">
        <div className="min-w-0">
          <h2 className="text-6xl sm:text-8xl">Speak your circle</h2>
          <p className="mt-5 max-w-lg text-xl">
            {speech.isSupported
              ? 'Say what you can teach and what you want to learn. Watch three people close the loop.'
              : 'Choose what you can teach and what you want to learn. Watch three people close the loop.'}
          </p>

          {speech.isSupported && (
            <div className="mt-8">
              <div role="group" aria-label="Language you speak" className="flex flex-wrap gap-2">
                {LANGUAGES.map((option) => (
                  <button
                    key={option.code}
                    type="button"
                    lang={option.code}
                    aria-pressed={option === language}
                    disabled={speech.isListening}
                    onClick={() => setLanguage(option)}
                    className={`min-h-11 rounded-full border-2 px-4 font-semibold disabled:cursor-not-allowed ${option === language ? 'border-white bg-white text-ink' : 'border-white/40'}`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
              <div className="mt-6 flex items-center gap-5">
                <button
                  type="button"
                  aria-label={speech.isListening ? 'Stop listening' : 'Start speaking'}
                  onClick={() => {
                    if (speech.isListening) return speech.stop();
                    setNote('');
                    return speech.start(language.code);
                  }}
                  className={`grid size-24 shrink-0 place-items-center rounded-full text-ink ${speech.isListening ? 'mic-live bg-sun' : 'bg-coral hover:bg-sun'}`}
                >
                  {speech.isListening
                    ? <StopIcon weight="fill" className="size-10" aria-hidden="true" />
                    : <MicrophoneIcon weight="duotone" className="size-12" aria-hidden="true" />}
                </button>
                <p className="min-w-0 text-lg break-words" lang={language.code}>
                  {speech.text ? `“${speech.text}”` : speech.isListening ? 'Listening…' : language.example}
                </p>
              </div>
              <p className="mt-4 text-sm text-white/75">
                Your browser turns your voice into text, and may use its maker’s servers for that. SkillCircle never gets the recording.
              </p>
            </div>
          )}

          <p role="status" className="mt-5 font-semibold text-sun empty:hidden">{speech.problem || note}</p>

          <form onSubmit={handleSubmit} className="mt-6 grid gap-4 sm:grid-cols-2">
            <SkillSelect label="I can teach" value={skills.teach} taken={skills.want} onChange={(value) => change('teach', value)} />
            <SkillSelect label="I want to learn" value={skills.want} taken={skills.teach} onChange={(value) => change('want', value)} />
            <button type="submit" className="btn btn-quiet sm:col-span-2 sm:justify-self-start">Draw my circle</button>
          </form>
        </div>

        <div ref={picture} className="min-w-0 self-center">
          <CirclePicture circle={circle} />
          <div role="status">
            {circle && (
              <div key={circle.id} className="mt-4 text-center">
                <p className="font-display text-2xl font-semibold sm:text-3xl">
                  {sentences.map((sentence, i) => (
                    <span key={sentence} className="spoken-line" style={{ animationDelay: `${(i + 0.6) * LEG}s` }}>{sentence} </span>
                  ))}
                </p>
                <p className="mt-3 text-white/75">Dev and Riya are examples, not real members.</p>
              </div>
            )}
          </div>
          {circle && (
            <div className="mt-5 text-center">
              <Link to={!user ? '/register' : isNew ? '/profile' : '/matches'} className="btn bg-sun text-ink hover:bg-white">
                {!user ? 'Find my real circle' : isNew ? 'Add these to my profile' : 'See my real matches'}
              </Link>
              {!user && <p className="mt-3 text-sm text-white/75">Both skills will be waiting in your new profile.</p>}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
