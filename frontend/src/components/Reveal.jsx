import { useLayoutEffect, useRef } from 'react';

// Fades in when scrolled into view, once. Only content that is still below the
// screen is hidden, so nothing visible ever disappears.
export default function Reveal({ as: Tag = 'div', delay = 0, className = '', children }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const element = ref.current;
    const isCalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (isCalm || element.getBoundingClientRect().top < window.innerHeight) return undefined;
    element.dataset.waiting = '';
    const watcher = new IntersectionObserver(([entry]) => {
      // Also when somebody jumped past it.
      if (!entry.isIntersecting && entry.boundingClientRect.top > 0) return;
      delete element.dataset.waiting;
      watcher.disconnect();
    }, { rootMargin: '0px 0px -8% 0px' });
    watcher.observe(element);
    return () => {
      delete element.dataset.waiting;
      watcher.disconnect();
    };
  }, []);
  return <Tag ref={ref} className={`reveal ${className}`} style={{ '--delay': `${delay}ms` }}>{children}</Tag>;
}
