import { useEffect, useRef } from 'react';
import { hierarchy, tree } from 'd3-hierarchy';

const NODE = 26;
const MIN_RING_GAP = 100;
const LABEL_SPACE = 100; // room each person needs along their ring
const COLORS = ['fill-coral', 'fill-sun', 'fill-teal'];

const initials = (name) => name.split(' ').map((word) => word[0]).slice(0, 2).join('').toUpperCase();
const shorten = (text) => (text.length > 11 ? `${text.slice(0, 10)}…` : text);

// D3 works out the positions, React draws them. The user is in the middle and
// each ring is one step further away, like ripples in water.
export default function RippleTree({ data, skill }) {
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
        {perRing.map((_, depth) => depth > 0 && (
          <circle key={depth} r={depth * gap} className="fill-none stroke-line" strokeWidth="1.5" strokeDasharray="3 6" />
        ))}
        {root.links().map((link) => (
          <line key={link.target.data.id} x1={link.source.px} y1={link.source.py} x2={link.target.px} y2={link.target.py} className="stroke-ink/40" strokeWidth="2.5" />
        ))}
        {people.map((node) => (
          <g key={node.data.id} transform={`translate(${node.px} ${node.py})`} textAnchor="middle" className="fill-ink">
            <title>{node.data.name}</title>
            <circle r={NODE} className={node.depth === 0 ? 'fill-ink' : COLORS[(node.depth - 1) % 3]} />
            <text y="6" className={`font-display text-[17px] font-semibold ${node.depth === 0 ? 'fill-white' : ''}`}>
              {node.depth === 0 ? 'You' : initials(node.data.name)}
            </text>
            {node.depth > 0 && (
              // The white outline keeps the name readable on top of lines.
              <text y={NODE + 17} className="stroke-white text-[14px] font-semibold" strokeWidth="4" paintOrder="stroke">
                {shorten(node.data.name.split(' ')[0])}
              </text>
            )}
          </g>
        ))}
      </svg>
    </div>
  );
}
