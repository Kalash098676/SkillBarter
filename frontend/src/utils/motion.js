import { useSyncExternalStore } from 'react';

// One switch for everything on the page that moves without end: the videos, the
// skill strip and the decoration. The choice is kept for the next visit.
// index.css stops the animations through the attribute on <html>.
const KEY = 'skillcircle-paused';
const root = typeof document === 'undefined' ? null : document.documentElement;
const listeners = new Set();
// Some browsers block storage. Then the choice holds until the page is left.
const stored = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };

let isPaused = Boolean(root) && stored();
root?.toggleAttribute('data-paused', isPaused);

export function toggleMotion() {
  isPaused = !isPaused;
  root.toggleAttribute('data-paused', isPaused);
  try { if (isPaused) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY); } catch { /* see above */ }
  listeners.forEach((listener) => listener());
}

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
export const useMotionPaused = () => useSyncExternalStore(subscribe, () => isPaused);
