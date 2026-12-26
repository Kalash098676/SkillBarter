import { useState } from 'react';
import { useSpeech } from '../hooks/useSpeech.js';
import { hearProfile } from '../utils/hearSkills.js';
import { hearTimes } from '../utils/hearTimes.js';
import VoiceInput from './VoiceInput.jsx';

const EXAMPLES = [
  'I can teach guitar and Python, I want to learn yoga, I speak Hindi and English, free on weekends in the evening',
  'मैं गिटार सिखा सकता हूँ, योग सीखना है, सोमवार शाम 6 से 8 बजे',
];
const list = new Intl.ListFormat('en');
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const listen = (sentence) => ({ sentence, ...hearProfile(sentence), ...hearTimes(sentence) });
const amount = (heard) => heard.teaches.length + heard.wants.length + heard.languages.length + (heard.slots.length > 0 ? 1 : 0);

// Fills in the profile form from a sentence. It only selects options: the
// member checks them and presses Save.
// onHeard(heard) changes the form and returns { added, skipped }.
// isSetup: the form is split into steps, so new choices may be on another one.
export default function VoiceProfile({ onHeard, onUndo, canUndo, isSetup = false }) {
  const [result, setResult] = useState(null);
  const [answer, setAnswer] = useState(null);

  const speech = useSpeech((sentences) => {
    // The recogniser gives several guesses. Use the one that says the most.
    const heard = sentences.map(listen).reduce((best, next) => (amount(next) > amount(best) ? next : best));
    const { added, skipped } = onHeard(heard);
    const days = [...new Set(added.slots.map((slot) => slot.day))].map((day) => DAY_NAMES[day]);
    const lines = [
      added.teaches.length > 0 && `You teach ${list.format(added.teaches)}.`,
      added.wants.length > 0 && `You want to learn ${list.format(added.wants)}.`,
      added.languages.length > 0 && `You speak ${list.format(added.languages)}.`,
      days.length > 0 && `You are free on ${list.format(days)}, ${added.slots.length} ${added.slots.length === 1 ? 'hour' : 'hours'} in all.`,
    ].filter(Boolean);
    const questions = [
      ...skipped,
      heard.unclear.length > 0 && `Do you teach ${list.format(heard.unclear)}, or want to learn it? Say it once more.`,
      heard.needs === 'time' && 'I heard a day but no time. Say both, for example “Saturday morning”.',
      heard.needs === 'day' && 'I heard a time but no day. Say both, for example “Monday 6 to 8 pm”.',
      amount(heard) === 0 && !heard.needs && heard.unclear.length === 0 && 'I did not hear a skill, a language or a free time. Say it once more, or choose below.',
      amount(heard) > 0 && lines.length === 0 && skipped.length === 0 && 'Everything you said is already chosen below.',
    ].filter(Boolean);
    setAnswer({ lines, questions });
    setResult(amount(heard) > 0 ? 'understood' : 'unclear');
    return heard.sentence;
  }, { isLong: true });
  if (!speech.isSupported) return null;

  return (
    <section className="card p-5 sm:p-6">
      <h2 className="text-xl">Fill in by voice</h2>
      <p className="mt-1 mb-4 text-ink-soft">Say your skills, languages and free times, all at once or one by one.</p>
      <VoiceInput speech={speech} label="Fill in by voice" examples={EXAMPLES} result={result} onStart={() => { setAnswer(null); setResult(null); }}>
        <div role="status">
          {answer && (
            <div className="rise mt-3 grid gap-1 rounded-lg bg-brand-soft px-4 py-3">
              {answer.lines.map((line) => <p key={line} className="font-semibold">{line}</p>)}
              {answer.questions.map((line) => <p key={line}>{line}</p>)}
              {answer.lines.length > 0 && <p className="text-sm">New choices are marked “New” {isSetup ? 'in the steps above' : 'below'}. Check them, then press Save profile.</p>}
              {answer.lines.length > 0 && canUndo && (
                <button type="button" className="link min-h-11 justify-self-start" onClick={() => { onUndo(); setAnswer(null); setResult(null); }}>Undo this</button>
              )}
            </div>
          )}
        </div>
      </VoiceInput>
    </section>
  );
}
