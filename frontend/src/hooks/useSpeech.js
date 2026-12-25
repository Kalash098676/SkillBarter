import { useCallback, useEffect, useRef, useState } from 'react';

const Recognition = window.SpeechRecognition ?? window.webkitSpeechRecognition;

const PROBLEMS = {
  'not-allowed': 'The microphone is blocked. Allow it in your browser settings, or type or choose instead.',
  'service-not-allowed': 'Speech is turned off in this browser. Type or choose instead.',
  'audio-capture': 'No microphone was found. Type or choose instead.',
  'no-speech': 'I did not hear anything. Try again, or type or choose instead.',
  network: 'Speech needs an internet connection. Try again, or type or choose instead.',
  'language-not-supported': 'This browser cannot listen in this language. Try the other one, or type or choose instead.',
};

// Turns one spoken sentence into text with the Web Speech API.
// onHeard gets the possible sentences, the most likely one first, and returns
// the one it used.
export function useSpeech(onHeard) {
  const [isListening, setListening] = useState(false);
  const [text, setText] = useState('');
  const [problem, setProblem] = useState('');
  const [isBlocked, setBlocked] = useState(false);
  const current = useRef(null);
  const handler = useRef(onHeard);
  useEffect(() => { handler.current = onHeard; });

  // abort() is silent: nothing that arrives later is used.
  const cancel = useCallback(() => {
    const old = current.current;
    current.current = null;
    old?.abort();
  }, []);
  useEffect(() => cancel, [cancel]);

  function start(language) {
    cancel();
    setText('');
    setProblem('');
    setBlocked(false);
    const recognition = new Recognition();
    current.current = recognition;
    recognition.lang = language;
    recognition.interimResults = true;
    recognition.maxAlternatives = 4;
    const isCurrent = () => current.current === recognition;

    let sentences = [];
    let failed = false;
    recognition.onresult = (event) => {
      if (!isCurrent()) return;
      const parts = [...event.results];
      const best = parts.map((part) => part[0].transcript).join(' ');
      setText(best);
      sentences = parts.length === 1 ? [...parts[0]].map((option) => option.transcript) : [best];
    };
    recognition.onerror = ({ error }) => {
      if (!isCurrent() || error === 'aborted') return;
      failed = true;
      setBlocked(error === 'not-allowed' || error === 'service-not-allowed');
      setProblem(PROBLEMS[error] ?? 'That did not work. Try again, or type or choose instead.');
    };
    recognition.onend = () => {
      if (!isCurrent()) return;
      current.current = null;
      setListening(false);
      if (sentences.length > 0) setText(handler.current(sentences));
      else if (!failed) setProblem(PROBLEMS['no-speech']);
    };
    try {
      recognition.start();
      setListening(true);
    } catch {
      current.current = null;
      setProblem(PROBLEMS['service-not-allowed']);
    }
  }

  return { isSupported: Boolean(Recognition), isListening, isBlocked, text, problem, start, stop: () => current.current?.stop() };
}
