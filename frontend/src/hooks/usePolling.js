import { useEffect } from 'react';

// Calls `load` again and again while the tab is visible. A failed try is
// skipped, because the next one follows soon.
export function usePolling(load, interval) {
  useEffect(() => {
    const tick = () => {
      if (document.visibilityState === 'visible') load().catch(() => {});
    };
    const timer = setInterval(tick, interval);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [load, interval]);
}
