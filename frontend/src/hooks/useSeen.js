import { useEffect, useRef, useState } from 'react';

// True from the moment the element was on screen for the first time.
export function useSeen(threshold = 0.4) {
  const ref = useRef(null);
  const [isSeen, setSeen] = useState(false);
  useEffect(() => {
    const watcher = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setSeen(true);
      watcher.disconnect();
    }, { threshold });
    watcher.observe(ref.current);
    return () => watcher.disconnect();
  }, [threshold]);
  return [ref, isSeen];
}
