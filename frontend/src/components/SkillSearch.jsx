import { useId, useState } from 'react';
import { MagnifyingGlassIcon, MicrophoneIcon, XIcon } from '@phosphor-icons/react';
import { useApi } from '../hooks/useApi.js';
import { useSpeech } from '../hooks/useSpeech.js';
import { findSkills } from '../utils/findSkills.js';
import SkillIcon, { categoryClass } from './SkillIcon.jsx';
import VoiceInput from './VoiceInput.jsx';

const EXAMPLES = ['Find someone who teaches Python', 'कोई गिटार सिखाने वाला'];

// Type or say a skill. skill: { _id, name } or null.
export default function SkillSearch({ skill, onChange }) {
  const id = useId();
  const { data, error, reload } = useApi('/profile/options');
  const [text, setText] = useState('');
  const [result, setResult] = useState(null);
  const [hasVoice, setHasVoice] = useState(false); // the microphone was opened
  const skills = data?.skills ?? [];
  const found = findSkills(text, skills);

  function search(value) {
    setText(value);
    const next = findSkills(value, skills);
    onChange(next.length === 1 ? next[0] : null);
    return next;
  }

  const speech = useSpeech((sentences) => {
    const sentence = sentences.find((option) => findSkills(option, skills).length > 0) ?? sentences[0];
    setResult(search(sentence).length > 0 ? 'understood' : 'unclear');
    return sentence;
  });

  let note = '';
  if (skill) note = `Showing people who teach ${skill.name}.`;
  else if (found.length > 1) note = 'Which one do you mean?';
  else if (data && text.trim().length > 1) note = 'No skill fits that. Try another word, for example “yoga”.';

  return (
    <section className="card mb-4 p-4 sm:p-5" aria-label="Find a teacher">
      <label htmlFor={id} className="mb-1.5 block font-semibold">Find someone who teaches</label>
      <div className="relative">
        <MagnifyingGlassIcon className="pointer-events-none absolute top-3 left-3 size-5 text-ink-soft" aria-hidden="true" />
        <input
          id={id}
          type="text"
          autoComplete="off"
          enterKeyHint="search"
          placeholder="Python, yoga, guitar"
          className="input w-full pr-24 pl-10"
          value={text}
          onChange={(event) => { search(event.target.value); setResult(null); }}
        />
        {text && (
          <button type="button" aria-label="Clear search" onClick={() => { search(''); setResult(null); }} className={`absolute top-0 grid size-11 place-items-center rounded-lg text-ink-soft transition-colors hover:text-ink ${speech.isSupported ? 'right-11' : 'right-0'}`}>
            <XIcon className="size-5" aria-hidden="true" />
          </button>
        )}
        {speech.isSupported && (
          <button
            type="button"
            aria-label="Search by voice"
            aria-expanded={hasVoice}
            onClick={() => {
              if (hasVoice) speech.stop();
              else speech.start('en-IN');
              setHasVoice(!hasVoice);
            }}
            className="absolute top-0 right-0 grid size-11 place-items-center rounded-lg text-brand transition-colors hover:bg-brand-soft"
          >
            <MicrophoneIcon weight="fill" className="size-5" aria-hidden="true" />
          </button>
        )}
      </div>
      <p role="status" className="mt-2 font-semibold empty:hidden">{note}</p>
      {error && <p role="alert" className="mt-2 text-danger">{error} <button type="button" className="link" onClick={reload}>Try again</button></p>}
      {!skill && found.length > 1 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {found.slice(0, 8).map((item) => (
            <button key={item._id} type="button" className={`btn btn-quiet ${categoryClass(item.name, item.category)}`} onClick={() => search(item.name)}>
              <SkillIcon name={item.name} className="size-5 text-(--cat)" />
              {item.name}
            </button>
          ))}
        </div>
      )}
      {hasVoice && (
        <div className="mt-4 border-t border-line pt-4">
          <VoiceInput speech={speech} label="Say a skill" examples={EXAMPLES} result={result} onStart={() => setResult(null)} />
        </div>
      )}
    </section>
  );
}
