import { useEffect, useRef } from 'react';
import { useMotionPaused } from '../utils/motion.js';

const FIRST = 900; // milliseconds from one person to the next, in the first round
const SLOW = 1800; // and in all later ones
const REST = 3200; // between two rounds
const STEPS = 20;

// The way along a line of the drawing. In percent of the drawing, so it stays
// right when the size changes. The icon fades in at the start and out at the end.
function travelFrames(svg, line) {
  const box = svg.viewBox.baseVal;
  const length = line.getTotalLength();
  return Array.from({ length: STEPS + 1 }, (_, i) => {
    const { x, y } = line.getPointAtLength((length * i) / STEPS);
    return {
      transform: `translate(${((x - box.x) / box.width) * 100}%, ${((y - box.y) / box.height) * 100}%)`,
      opacity: i === 0 || i === STEPS ? 0 : 1,
    };
  });
}

// Lets the skills of an example circle travel: icon after icon goes along its
// line, and lights up the person and the class it arrives at. Looks for
// [data-line], [data-icon], [data-node], [data-ring] and [data-row] inside the
// box it returns a ref for. start: milliseconds until the circle is drawn.
export function useSkillRound(start) {
  const box = useRef(null);
  const round = useRef(null);
  const isPaused = useMotionPaused();

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const all = (name) => [...box.current.querySelectorAll(`[data-${name}]`)];
    const [lines, icons, nodes, rings, rows] = ['line', 'icon', 'node', 'ring', 'row'].map(all);
    const live = new Set();
    let isStopped = false;
    const state = { isPaused: true, isVisible: false };
    const isHeld = () => state.isPaused || !state.isVisible;

    // Resolves at the end. A pause also holds back everything that comes after.
    const play = (element, frames, options) => new Promise((resolve) => {
      const animation = element.animate(frames, options);
      live.add(animation);
      if (isHeld()) animation.pause();
      animation.onfinish = () => { live.delete(animation); resolve(); };
    });
    const wait = (duration) => play(icons[0], [{ opacity: 0 }, { opacity: 0 }], { duration });

    function arrive(i) {
      const student = (i + 1) % nodes.length;
      play(nodes[student], [{ transform: 'scale(1)' }, { transform: 'scale(1.16)', offset: 0.35 }, { transform: 'scale(0.97)', offset: 0.7 }, { transform: 'scale(1)' }], { duration: 480, easing: 'ease-out' });
      play(rings[student], [{ opacity: 0.8, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.6)' }], { duration: 750, easing: 'ease-out' });
      play(rows[i], [{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.55 }, { opacity: 0 }], { duration: 1300 });
    }
    async function run() {
      await wait(start);
      for (let speed = FIRST; !isStopped; speed = SLOW) {
        for (let i = 0; i < icons.length; i += 1) {
          await play(icons[i], travelFrames(lines[i].ownerSVGElement, lines[i]), { duration: speed, easing: 'cubic-bezier(0.4, 0, 0.5, 1)' });
          arrive(i);
        }
        await wait(REST);
      }
    }

    round.current = (change) => {
      Object.assign(state, change);
      live.forEach((animation) => (isHeld() ? animation.pause() : animation.play()));
    };
    // Nothing moves where nobody sees it.
    const watcher = new IntersectionObserver(([entry]) => round.current({ isVisible: entry.isIntersecting }));
    watcher.observe(box.current);
    run();
    return () => {
      isStopped = true;
      watcher.disconnect();
      live.forEach((animation) => animation.cancel());
      round.current = null;
    };
  }, [start]);

  useEffect(() => { round.current?.({ isPaused }); }, [isPaused, start]);
  return box;
}
