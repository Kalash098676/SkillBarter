// Props for one line of the list next to a circle. Pointing at it lights up its
// arrow, and pointing at the person in the circle lights up the line.
const COLORS = ['line-coral', 'line-sun', 'line-teal'];

export const pointAt = (i, active, setActive) => ({
  className: `circle-line ${COLORS[i]} ${active === i ? 'is-on' : ''}`,
  onPointerEnter: (event) => event.pointerType === 'mouse' && setActive(i),
  onPointerLeave: (event) => event.pointerType === 'mouse' && setActive(null),
});
