import { useRef, useState } from 'react';
import { MicrophoneIcon, StopIcon } from '@phosphor-icons/react';
import { Link } from 'react-router';
import { useSpeech } from '../hooks/useSpeech.js';
import { hearSkills, sayName, spokenSkills } from '../utils/hearSkills.js';
import { exampleCircle, readMyCircle, saveMyCircle } from '../utils/myCircle.js';
import SwapCircle from './SwapCircle.jsx';

const LEG = 0.5; // seconds for one line, the sentences appear at the same pace
const LANGUAGES = [
  { code: 'en-IN', label: 'English or Hinglish', example: '“I can teach guitar and I want to learn cooking”' },
  { code: 'hi-IN', label: 'हिन्दी', example: '“मुझे गिटार आता है, कुकिंग सीखनी है”' },
];
const WAITING = [{ name: 'You' }, { name: 'Dev' }, { name: 'Riya' }];

// The first sentence that names both skills, or else the most likely one.
function understand(sentences) {
  const answers = sentences.map((sentence) => ({ sentence, ...hearSkills(sentence) }));
  return answers.find((answer) => answer.teach && answer.want) ?? answers.find((answer) => answer.teach || answer.want) ?? answers[0];
}

const joined = (names) => names.map(sayName).join(' and ');

function SkillSelect({ label, value, taken, onChange }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold">{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)} className="input w-full">
        <option value="">Choose a skill</option>
        {spokenSkills.map(({ name }) => (
          <option key={name} value={name} disabled={name === taken}>{name}</option>
        ))}
      </select>
    </label>
  );
}

// The same two choices by voice, for browsers that can turn speech into text.
function VoiceInput({ speech, language, onLanguage, onStart }) {
  return (
    <div className="mt-6 border-t border-line pt-5">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <button
          type="button"
          onClick={() => (speech.isListening ? speech.stop() : onStart())}
          className={`btn btn-quiet ${speech.isListening ? 'border-brand bg-brand-soft' : ''}`}
        >
          {speech.isListening
            ? <StopIcon weight="fill" className="size-5" aria-hidden="true" />
            : <MicrophoneIcon className="size-5" aria-hidden="true" />}
          {speech.isListening ? 'Stop listening' : 'Say it instead'}
        </button>
        <div role="group" aria-label="Language you speak" className="flex gap-1">
          {LANGUAGES.map((option) => (
            <button
              key={option.code}
              type="button"
              lang={option.code}
              aria-pressed={option === language}
              disabled={speech.isListening}
              onClick={() => onLanguage(option)}
              className={`min-h-11 rounded-lg px-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed ${option === language ? 'text-brand underline underline-offset-4' : 'text-ink-soft hover:text-ink'}`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>
      <p className="mt-3 break-words" lang={language.code}>
        {speech.text ? `“${speech.text}”` : speech.isListening ? 'Listening…' : language.example}
      </p>
      <p className="mt-1 text-sm text-ink-soft">
        Your browser turns your voice into text, and may use its maker’s servers for that. SkillCircle never gets the recording.
      </p>
    </div>
  );
}

// The live demo of the landing page: choose or say two skills and see a circle.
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
          ? `I heard ${joined(heard)}, but not what you teach and what you want to learn. Say it once more, or choose above.`
          : 'I did not hear a skill I know. Say it once more, or choose above.',
      );
      return sentence;
    }
    // One skill at a time also works: the other one stays as it was.
    const next = { teach: teach ?? skills.teach, want: want ?? skills.want };
    if (next.teach === next.want) next[teach ? 'want' : 'teach'] = '';
    setSkills(next);
    if (next.teach && next.want) draw(next);
    else if (next.teach) setNote(`You teach ${sayName(next.teach)}. Now say what you want to learn, or choose it above.`);
    else setNote(`You want to learn ${sayName(next.want)}. Now say what you can teach, or choose it above.`);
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
    <section id="speak" className="scroll-mt-16 border-y border-line bg-white">
      <div className="mx-auto grid max-w-6xl gap-x-16 gap-y-10 px-4 py-14 sm:py-20 lg:grid-cols-2">
        <div className="min-w-0">
          <h2 className="text-2xl sm:text-3xl">Speak your circle</h2>
          <p className="mt-2 max-w-lg text-ink-soft">
            Choose what you can teach and what you want to learn, and see how three people close the loop.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 grid gap-4 sm:grid-cols-2">
            <SkillSelect label="I can teach" value={skills.teach} taken={skills.want} onChange={(value) => change('teach', value)} />
            <SkillSelect label="I want to learn" value={skills.want} taken={skills.teach} onChange={(value) => change('want', value)} />
            <button type="submit" className="btn btn-primary sm:col-span-2 sm:justify-self-start">Draw my circle</button>
          </form>
          <p role="status" className="mt-3 font-semibold empty:hidden">{speech.problem || note}</p>

          {speech.isSupported && (
            <VoiceInput
              speech={speech}
              language={language}
              onLanguage={setLanguage}
              onStart={() => {
                setNote('');
                speech.start(language.code);
              }}
            />
          )}
        </div>

        <div ref={picture} className="min-w-0 self-center text-center">
          <SwapCircle key={circle?.id} people={circle?.people ?? WAITING} drawing={Boolean(circle)} leg={LEG} className="mx-auto w-full max-w-80" />
          <div role="status" className="mx-auto mt-4 max-w-md sm:min-h-26">
            {circle ? (
              <div key={circle.id}>
                <p className="text-lg font-semibold text-balance">
                  {sentences.map((sentence, i) => (
                    <span key={sentence} className="rise" style={{ '--delay': `${(i + 0.6) * LEG}s` }}>{sentence} </span>
                  ))}
                </p>
                <p className="mt-1 text-sm text-ink-soft">Dev and Riya are examples, not real members.</p>
              </div>
            ) : (
              <p className="text-ink-soft">Your two skills go here. Dev and Riya are examples.</p>
            )}
          </div>
          {circle && (
            <>
              <Link to={!user ? '/register' : isNew ? '/profile' : '/matches'} className="btn btn-primary mt-4">
                {!user ? 'Find my real circle' : isNew ? 'Add these to my profile' : 'See my real matches'}
              </Link>
              {!user && <p className="mt-2 text-sm text-ink-soft">Both skills will be waiting in your new profile.</p>}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
