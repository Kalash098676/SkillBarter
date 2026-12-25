import { useEffect, useRef, useState } from 'react';
import { clips } from '../utils/clips.js';
import PauseButton from './PauseButton.jsx';

const wantsStill = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
  window.matchMedia('(prefers-reduced-data: reduce)').matches ||
  Boolean(navigator.connection?.saveData);

// A silent video that fills its parent, which sets the size. The picture below
// it always stays, so nothing is missing before the video runs or if it fails.
// name: one of clips.js. photo: { src, srcSet } if there is no video, or with
// isFixed: true always.
// isFirst: load at once, but after the picture. Others wait until they are near.
// player: a ref to the video element. onTime: gets the time in seconds while it
// runs. what: names the video for the pause button.
// children stand above the picture and below the pause button.
export default function Clip({ name, photo, sizes = '100vw', alt = '', isFirst = false, player: givenPlayer, onTime, what = 'background video', children }) {
  const { video, poster } = clips[name];
  const box = useRef(null);
  const ownPlayer = useRef(null);
  const player = givenPlayer ?? ownPlayer;
  const [isStill] = useState(wantsStill);
  const [isPictureDone, setPictureDone] = useState(false);
  const [isNear, setNear] = useState(false);
  const [isVisible, setVisible] = useState(false);
  const [isPaused, setPaused] = useState(false); // by the visitor, or by the browser
  const [isRunning, setRunning] = useState(false);
  const [hasFailed, setFailed] = useState(false);

  const canPlay = Boolean(video) && !isStill && !hasFailed;
  const isLoaded = canPlay && (isFirst ? isPictureDone : isNear);

  useEffect(() => {
    if (!canPlay) return undefined;
    const near = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setNear(true);
      near.disconnect();
    }, { rootMargin: '40px 0px' });
    const visible = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    near.observe(box.current);
    visible.observe(box.current);
    return () => {
      near.disconnect();
      visible.disconnect();
    };
  }, [canPlay]);

  useEffect(() => {
    if (!isLoaded) return;
    if (isPaused || !isVisible) {
      player.current.pause();
      return;
    }
    player.current.play().catch((err) => {
      if (err.name === 'NotAllowedError') setPaused(true); // the button then says "Play"
    });
  }, [isLoaded, isPaused, isVisible, player]);

  const picture = video && poster && !photo?.isFixed ? { src: poster } : { src: photo.src, srcSet: photo.srcSet };
  return (
    <div ref={box} className="absolute inset-0 overflow-hidden bg-night">
      <img
        {...picture}
        sizes={sizes}
        alt={alt}
        loading={isFirst ? 'eager' : 'lazy'}
        fetchPriority={isFirst ? 'high' : 'auto'}
        decoding="async"
        onLoad={() => setPictureDone(true)}
        onError={() => setPictureDone(true)}
        className="photo-image size-full object-cover"
      />
      {isLoaded && (
        <video
          ref={player}
          src={video}
          muted
          loop
          playsInline
          disablePictureInPicture
          preload="auto"
          aria-hidden="true"
          tabIndex={-1}
          onTimeUpdate={onTime && ((event) => onTime(event.currentTarget.currentTime))}
          onPlaying={() => setRunning(true)}
          onError={() => setFailed(true)}
          className={`absolute inset-0 size-full photo-image object-cover transition-[opacity,transform] duration-500 ${isRunning ? '' : 'opacity-0'}`}
        />
      )}
      {children}
      {canPlay && (
        <PauseButton
          what={what}
          isPaused={isPaused}
          onToggle={() => setPaused(!isPaused)}
          className="absolute right-3 bottom-3 z-10 bg-night/80 text-white outline-white hover:bg-night"
        />
      )}
    </div>
  );
}
