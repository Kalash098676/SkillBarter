import { useEffect, useRef, useState } from 'react';

function untilNear(element) {
  let resolve;
  const promise = new Promise((done) => { resolve = done; });
  const watcher = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    watcher.disconnect();
    resolve();
  }, { rootMargin: '80px' });
  watcher.observe(element);
  return { promise, cancel: () => watcher.disconnect() };
}

// 3D may wait until the page itself is there and the browser has a free moment.
const whenFree = () =>
  new Promise((resolve) => {
    if (window.requestIdleCallback) window.requestIdleCallback(resolve, { timeout: 2000 });
    else setTimeout(resolve, 300);
  });

// Loads a 3D scene and mounts it in the element that gets `container`.
// load() must return a promise of a function (element, onLost) => scene.
// The scene's `ready` promise resolves once its first picture is drawn.
// While isReady is false, show the 2D version: 3D is still loading, or this
// browser cannot show it.
// whenNear waits until the element is almost on screen.
export function useScene(load, { whenNear = false } = {}) {
  const container = useRef(null);
  const scene = useRef(null);
  const loader = useRef(load);
  const [status, setStatus] = useState('loading'); // loading | ready | failed

  useEffect(() => {
    let isGone = false;
    const close = () => {
      scene.current?.dispose();
      scene.current = null;
    };
    const near = whenNear ? untilNear(container.current) : null;
    Promise.resolve(near?.promise)
      .then(whenFree)
      .then(() => (isGone ? null : loader.current()))
      .then((mount) => {
        if (isGone) return;
        scene.current = mount(container.current, () => {
          close();
          setStatus('failed');
        });
        return scene.current.ready.then(() => {
          if (!isGone) setStatus('ready');
        });
      })
      .catch((error) => {
        console.warn('3D is not available, showing the 2D version.', error.message);
        if (!isGone) setStatus('failed');
      });
    return () => {
      isGone = true;
      near?.cancel();
      close();
    };
  }, [whenNear]);

  return { container, scene, isReady: status === 'ready', hasFailed: status === 'failed' };
}
