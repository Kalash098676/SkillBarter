import { useEffect, useRef } from 'react';
import { hierarchy, tree } from 'd3-hierarchy';

const NODE = 26;
const GROW = 0.35; // seconds until the next ring appears
const MIN_RING_GAP = 100;
const LABEL_SPACE = 100; // room each person needs along their ring
const COLORS = [
  { node: 'fill-coral-soft stroke-coral', letter: 'fill-coral', line: 'stroke-coral' },
  { node: 'fill-sun-soft stroke-sun', letter: 'fill-sun', line: 'stroke-sun' },
  { node: 'fill-teal-soft stroke-teal', letter: 'fill-teal', line: 'stroke-teal' },
];
const YOU = { node: 'fill-brand stroke-brand', letter: 'fill-white' };

const initials = (name) => name.split(' ').map((word) => word[0]).slice(0, 2).join('').toUpperCase();
const shorten = (text) => (text.length > 11 ? `${text.slice(0, 10)}…` : text);

// D3 works out the positions, React draws them. The user is in the middle and
// each ring is one step further away, like ripples in water. chosen is the
// person to mark, onPick(id) runs when somebody is clicked; an example has none. The list below the
// picture does the same for keyboards and screen readers.
export default function RippleTree({ data, skill, chosen, onPick }) {
  const root = hierarchy(data);

  const perRing = [];
  root.each((node) => { perRing[node.depth] = (perRing[node.depth] ?? 0) + 1; });
  // Rings grow until the busiest one has room for everybody's name.
  const gap = Math.max(MIN_RING_GAP, ...perRing.map((count, depth) => (depth ? (count * LABEL_SPACE) / (2 * Math.PI * depth) : 0)));

  tree()
    .size([2 * Math.PI, root.height * gap])
    .separation((a, b) => (a.parent === b.parent ? 1 : 2) / a.depth)(root);

  // D3 gives an angle (x) and a distance from the middle (y).
  root.each((node) => {
    node.px = node.y * Math.cos(node.x - Math.PI / 2);
    node.py = node.y * Math.sin(node.x - Math.PI / 2);
  });
  const people = root.descendants();

  // Crop to where the people are, so phones do not waste space on empty rings.
  const pad = NODE + 24;
  const left = Math.min(...people.map((node) => node.px)) - pad;
  const top = Math.min(...people.map((node) => node.py)) - pad;
  const width = Math.max(...people.map((node) => node.px)) + pad - left;
  const height = Math.max(...people.map((node) => node.py)) + pad - top;

  // A tree too wide for the screen scrolls. Start in the middle, not at the left.
  const box = useRef(null);
  useEffect(() => {
    box.current.scrollLeft = (box.current.scrollWidth - box.current.clientWidth) / 2;
  }, [data]);

  return (
    <div ref={box} className="overflow-x-auto">
      <svg
        viewBox={`${left} ${top} ${width} ${height}`}
        role="img"
        aria-label={`Ripple Tree for ${skill}. The same people are listed below.`}
        className="mx-auto block w-full"
        // Never shrink so far that names become unreadable; scroll instead.
        style={{ maxWidth: width * 1.2, minWidth: width * 0.65 }}
      >
        {/* Waves that leave the middle, one after another. */}
        {root.height > 0 && [0, 1, 2].map((i) => (
          <circle key={`wave-${i}`} r={root.height * gap + NODE} className="wave fill-none stroke-(--tone,var(--color-brand))" strokeWidth="2" style={{ '--delay': `${i * 2}s` }} aria-hidden="true" />
        ))}
        {perRing.map((_, depth) => depth > 0 && (
          <circle key={depth} r={depth * gap} className="fill-none stroke-line" strokeWidth="1.5" strokeDasharray="3 6" />
        ))}
        {root.links().map((link) => (
          <path key={link.target.data.id} d={`M${link.source.px} ${link.source.py}L${link.target.px} ${link.target.py}`} pathLength="1" className={`draw-line ${COLORS[(link.target.depth - 1) % 3].line}`} strokeWidth="2" style={{ '--leg': `${GROW}s`, '--delay': `${(link.target.depth - 1) * GROW}s` }} />
        ))}
        {people.map((node) => {
          const { id, name } = node.data;
          const isYou = node.depth === 0;
          const { node: nodeColor, letter } = isYou ? YOU : COLORS[(node.depth - 1) % 3];
          return (
            <g
              key={id}
              transform={`translate(${node.px} ${node.py})`}
              textAnchor="middle"
              className={`fill-ink ${isYou || !onPick ? '' : 'cursor-pointer'}`}
              onClick={isYou || !onPick ? undefined : () => onPick(id)}
            >
              <title>{name}</title>
              <g className="tree-person" style={{ '--delay': `${node.depth * GROW}s` }}>
              <circle r={NODE} className={nodeColor} strokeWidth={id === chosen ? 4 : 1.5} />
              <text y="6" className={`text-[16px] font-semibold ${letter}`}>{isYou ? 'You' : initials(name)}</text>
              {node.depth > 0 && (
                // The white outline keeps the name readable on top of lines.
                <text y={NODE + 17} className="stroke-white text-[14px] font-semibold" strokeWidth="4" paintOrder="stroke">
                  {shorten(name.split(' ')[0])}
                </text>
              )}
              </g>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
