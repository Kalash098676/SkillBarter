import { useLayoutEffect, useRef } from 'react';

// Moves a line under the active item of a list. Give `list` to a positioned
// element, `marker` to an element with the class "marker" inside it, and call
// this again with a new `active` whenever another item is chosen.
export function useSlidingMarker(active) {
  const list = useRef(null);
  const marker = useRef(null);
  const isPlaced = useRef(false);

  useLayoutEffect(() => {
    const { style } = marker.current;
    const item = list.current.querySelector('[aria-current="page"], [aria-pressed="true"]');
    if (!item) {
      style.opacity = 0;
      isPlaced.current = false;
      return;
    }
    const place = (slides) => {
      const width = item.offsetWidth;
      if (!slides) style.transition = 'none';
      style.transform = `translateX(${item.offsetLeft}px) scaleX(${width / 100})`;
      style.opacity = 1;
      if (!slides) {
        marker.current.getBoundingClientRect(); // apply it before transitions are back
        style.transition = '';
      }
      isPlaced.current = width > 0; // 0 while the list is hidden
    };
    // It slides to a newly chosen item. When only sizes change, it just follows.
    place(isPlaced.current);
    let width = item.offsetWidth;
    let left = item.offsetLeft;
    const watcher = new ResizeObserver(() => {
      if (item.offsetWidth === width && item.offsetLeft === left) return;
      width = item.offsetWidth;
      left = item.offsetLeft;
      place(false);
    });
    watcher.observe(list.current);
    watcher.observe(item);
    return () => watcher.disconnect();
  }, [active]);

  return { list, marker };
}
