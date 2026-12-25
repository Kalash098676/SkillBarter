import { useEffect, useRef, useState } from 'react';
import { PauseIcon, PlayIcon } from '@phosphor-icons/react';
import poster from '../assets/guitar-poster.webp';
import small from '../assets/guitar-small.mp4';
import wide from '../assets/guitar-wide.mp4';

// Some people do not want moving pictures or large downloads: they get the
// still picture and a play button.
const wantsStill = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches || Boolean(navigator.connection?.saveData);

// A silent loop with words on top. It downloads when it is almost on screen
// and stops when it is off screen.
export default function HandsVideo({ children }) {
  const video = useRef(null);
  const [isWanted, setWanted] = useState(() => !wantsStill());
  const [isNear, setNear] = useState(false);
  const [isPlaying, setPlaying] = useState(false);

  useEffect(() => {
    const watcher = new IntersectionObserver(([entry]) => setNear(entry.isIntersecting), { rootMargin: '200px' });
    watcher.observe(video.current);
    return () => watcher.disconnect();
  }, []);

  useEffect(() => {
    const element = video.current;
    if (!isNear || !isWanted) {
      element.pause();
      return;
    }
    if (!element.src) element.src = window.innerWidth < 700 ? small : wide;
    // A browser may refuse to start it. Then the button shows "play".
    element.play().catch((error) => {
      if (error.name === 'NotAllowedError') setWanted(false);
    });
  }, [isNear, isWanted]);

  return (
    <section className="relative isolate grid min-h-[34rem] content-end overflow-hidden bg-ink text-white md:min-h-[44rem]">
      <video
        ref={video}
        className="absolute inset-0 -z-2 size-full object-cover"
        poster={poster}
        muted
        loop
        playsInline
        preload="none"
        aria-label="Hands playing an acoustic guitar"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      <div className="absolute inset-0 -z-1 bg-linear-to-t from-ink via-ink/55 to-transparent" />
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-end justify-between gap-6 px-4 pt-40 pb-12 md:pb-16">
        <div className="max-w-3xl">{children}</div>
        <button type="button" className="btn btn-quiet" onClick={() => setWanted(!isPlaying)}>
          {isPlaying ? <PauseIcon weight="fill" className="size-5" aria-hidden="true" /> : <PlayIcon weight="fill" className="size-5" aria-hidden="true" />}
          {isPlaying ? 'Pause video' : 'Play video'}
        </button>
      </div>
    </section>
  );
}
