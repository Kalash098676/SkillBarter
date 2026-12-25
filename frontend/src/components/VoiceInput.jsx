import { useState } from 'react';
import { CheckCircleIcon, MicrophoneIcon, MicrophoneSlashIcon, QuestionIcon, StopIcon } from '@phosphor-icons/react';

const LANGUAGES = [
  { code: 'en-IN', label: 'English or Hinglish' },
  { code: 'hi-IN', label: 'हिन्दी' },
];

const STATES = {
  ready: { icon: MicrophoneIcon, text: 'Ready when you are', color: 'text-ink-soft' },
  listening: { icon: MicrophoneIcon, text: 'Listening…', color: 'text-brand' },
  understood: { icon: CheckCircleIcon, text: 'Understood', color: 'text-brand' },
  unclear: { icon: QuestionIcon, text: 'Not understood yet', color: 'text-sun' },
  failed: { icon: QuestionIcon, text: 'Nothing heard', color: 'text-sun' },
  blocked: { icon: MicrophoneSlashIcon, text: 'Microphone blocked', color: 'text-danger' },
};

// The microphone of useSpeech(). Shows nothing in browsers that cannot turn
// speech into text, so always offer another way next to it.
// result: null, "understood" or "unclear", for the last sentence.
// examples: a sentence for English and one for Hindi.
export default function VoiceInput({ speech, label, examples, result = null, onStart, isLarge = false, children }) {
  const [language, setLanguage] = useState(LANGUAGES[0]);
  if (!speech.isSupported) return null;

  const { isListening } = speech;
  const state = isListening ? 'listening' : speech.isBlocked ? 'blocked' : speech.problem ? 'failed' : (result ?? 'ready');
  const { icon: StateIcon, text: stateText, color } = STATES[state];

  function toggle() {
    if (isListening) return speech.stop();
    onStart?.();
    return speech.start(language.code);
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <button
          type="button"
          onClick={toggle}
          aria-label={isListening ? 'Stop listening' : label}
          className={`btn btn-primary relative ${isLarge ? 'min-h-14 px-6 text-lg' : ''}`}
        >
          {isListening && <span className="listen-ring" aria-hidden="true" />}
          {isListening && <span className="listen-ring is-late" aria-hidden="true" />}
          {isListening
            ? <StopIcon weight="fill" className={isLarge ? 'size-6' : 'size-5'} aria-hidden="true" />
            : <MicrophoneIcon weight="fill" className={isLarge ? 'size-6' : 'size-5'} aria-hidden="true" />}
          {isListening ? 'Stop' : label}
        </button>
        <p role="status" className={`inline-flex items-center gap-1.5 font-semibold ${color}`}>
          <StateIcon className="size-5 shrink-0" aria-hidden="true" />
          {stateText}
        </p>
      </div>

      <div role="group" aria-label="Language you speak" className="mt-2 -ml-2.5 flex flex-wrap gap-1">
        {LANGUAGES.map((option) => (
          <button
            key={option.code}
            type="button"
            lang={option.code}
            aria-pressed={option === language}
            disabled={isListening}
            onClick={() => setLanguage(option)}
            className={`min-h-11 rounded-lg px-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed ${option === language ? 'text-brand underline underline-offset-4' : 'text-ink-soft hover:text-ink'}`}
          >
            {option.label}
          </button>
        ))}
      </div>

      <p className="mt-1 break-words" lang={language.code}>
        {speech.text ? `“${speech.text}”` : `Say: “${examples[LANGUAGES.indexOf(language)]}”`}
      </p>
      {speech.problem && <p role="alert" className="mt-2 text-danger">{speech.problem}</p>}
      {children}
      <p className="mt-2 text-sm text-ink-soft">
        Your browser turns your voice into text, and may use its maker’s servers for that. SkillCircle never gets the recording, and does not keep the text.
      </p>
    </div>
  );
}
