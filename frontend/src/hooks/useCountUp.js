import { useLayoutEffect, useRef, useState } from 'react';

const TIME = 700;

// Counts from the last value (0 at first) to this one.
export function useCountUp(value) {
  const [shown, setShown] = useState(value);
  const last = useRef(0);
  useLayoutEffect(() => {
    const from = last.current;
    const isCalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (isCalm || from === value) {
      last.current = value;
      setShown(value);
      return undefined;
    }
    setShown(from);
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const part = Math.min(1, Math.max(0, now - start) / TIME);
      setShown(Math.round(from + (value - from) * (1 - (1 - part) ** 3)));
      if (part < 1) frame = requestAnimationFrame(step);
      else last.current = value;
    });
    // Hidden tabs get no frames, but the right number must still appear.
    const timer = setTimeout(() => setShown(value), TIME + 100);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [value]);
  return shown;
}
