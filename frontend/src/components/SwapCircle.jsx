import { useState } from 'react';

// Draws who teaches whom, as a ring of 2 or 3 people.
// people[i] teaches people[i].teaches to people[i + 1], and the last one
// teaches the first.
// With `drawing` the lines are drawn once, one after another. `leg` is the
// time for one line and `delay` the time before the first, both in seconds.
// With `hasTraveller` a dot then keeps going around a circle of three.
// With `closing` (the number of a line) only that line is drawn. It closes the
// circle, and then a light goes around once.
// With `search` it shows a search by the first person: 'looking' sends out rings,
// 'none' leaves the lines dashed, and 'found' lets the others slide in.
// With `isLiving` the people pop in first, and useSkillRound.js can move them.
// Pointing at a person, or tapping them, highlights the skill they teach and its
// arrow. Everything is also written next to the circle.

const NODE = 24;
const COLORS = [
  { line: 'stroke-coral', node: 'fill-coral-soft stroke-coral', letter: 'fill-coral' },
  { line: 'stroke-sun', node: 'fill-sun-soft stroke-sun', letter: 'fill-sun' },
  { line: 'stroke-teal', node: 'fill-teal-soft stroke-teal', letter: 'fill-teal' },
];

// nodes: the middle of each person. lines: where line i starts and ends, the
// path between them, and the direction of its arrow in degrees.
const SHAPES = {
  2: {
    viewBox: '0 26 300 106',
    loop: 'M98 54Q150 32 202 54L232 66L202 78Q150 100 98 78L68 66Z',
    nodes: [[68, 66], [232, 66]],
    lines: [
      { path: 'M98 54Q150 32 202 54', end: [202, 54], turn: 23 },
      { path: 'M202 78Q150 100 98 78', end: [98, 78], turn: 203 },
    ],
  },
  3: {
    viewBox: '0 12 300 234',
    // Once around, behind the people.
    loop: 'M181.4 43.4A94 94 0 0 1 242.8 146.5L231 179L200 188Q150 206 100 188L69 179L57.2 146.5A94 94 0 0 1 118.6 43.4L150 38Z',
    nodes: [[150, 38], [231, 179], [69, 179]],
    lines: [
      { path: 'M181.4 43.4A94 94 0 0 1 242.8 146.5', end: [242.8, 146.5], turn: 99 },
      { path: 'M200 188Q150 206 100 188', end: [100, 188], turn: 200 },
      { path: 'M57.2 146.5A94 94 0 0 1 118.6 43.4', end: [118.6, 43.4], turn: -20 },
    ],
  },
};

const shorten = (text, max) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

function describe(people) {
  return people
    .filter((person) => person.teaches)
    .map((person) => {
      const student = people[(people.indexOf(person) + 1) % people.length].name;
      return `${person.name} ${person.name === 'You' ? 'teach' : 'teaches'} ${person.teaches} to ${student === 'You' ? 'you' : student}`;
    })
    .join('. ');
}

export default function SwapCircle({ people, drawing = false, hasTraveller = false, isLiving = false, search, closing, leg = 0.45, delay = 0, active, onActive, className = '' }) {
  const { viewBox, nodes, lines, loop } = SHAPES[people.length];
  const [own, setOwn] = useState(null);
  // The person pointed at. A card can share it with the list next to the circle.
  const shown = active === undefined ? own : active;
  const setShown = onActive ?? setOwn;
  const isDrawn = (i) => (closing === undefined ? drawing : closing === i);
  const isOpen = search === 'looking' || search === 'none';
  return (
    <svg viewBox={viewBox} role="img" aria-label={describe(people) || 'Three people in a circle'} className={className}>
      {search === 'looking' && [0, 1, 2].map((i) => (
        <circle key={i} cx={nodes[0][0]} cy={nodes[0][1]} r={NODE} className="radar" style={{ transformOrigin: `${nodes[0][0]}px ${nodes[0][1]}px`, '--delay': `${i * 600}ms` }} />
      ))}
      {lines.map(({ path, end, turn }, i) => (
        <g
          key={i}
          fill="none"
          strokeWidth="2.25"
          strokeLinejoin="round"
          className={`circle-part ${COLORS[i].line} ${shown !== null && shown !== i ? 'opacity-25' : ''}`}
          style={{ '--leg': `${leg}s`, '--delay': `${delay + (closing === undefined ? i * leg : 0)}s` }}
        >
          <path data-line d={path} pathLength="1" className={isOpen ? 'open-line' : isDrawn(i) ? 'draw-line' : ''} />
          <path d="M-7-5 0 0-7 5" strokeLinecap="round" transform={`translate(${end}) rotate(${turn})`} className={isOpen ? 'opacity-40' : isDrawn(i) ? 'draw-head' : ''} />
        </g>
      ))}
      {closing !== undefined && <circle r="7" className="circle-light" style={{ offsetPath: `path('${loop}')`, '--delay': `${delay + leg}s` }} />}
      {hasTraveller && loop && (
        <circle r="5" className="traveller fill-brand" style={{ offsetPath: `path('${loop}')`, '--delay': `${delay + lines.length * leg + 0.3}s` }} />
      )}
      {people.map((person, i) => {
        const [x, y] = nodes[i];
        return (
          <g
            key={i}
            textAnchor="middle"
            className={i > 0 && search === 'looking' ? 'shimmer' : i > 0 && search === 'found' ? 'slide-person' : undefined}
            style={{ '--from': i === 1 ? '36px' : '-36px', '--delay': `${(i - 1) * 90}ms` }}
            onPointerEnter={(event) => event.pointerType === 'mouse' && setShown(i)}
            onPointerLeave={(event) => event.pointerType === 'mouse' && setShown(null)}
            onPointerUp={(event) => event.pointerType !== 'mouse' && setShown(shown === i ? null : i)}
          >
            {/* The skill of the person before arrives here, so the ring has that colour. */}
            {isLiving && <circle data-ring cx={x} cy={y} r={NODE} fill="none" strokeWidth="3" opacity="0" className={COLORS[(i + people.length - 1) % people.length].line} style={{ transformOrigin: `${x}px ${y}px` }} />}
            <g data-node className={isLiving ? 'pop-node' : undefined} style={{ transformOrigin: `${x}px ${y}px`, '--delay': `${i * 130}ms` }}>
              <circle cx={x} cy={y} r={NODE} strokeWidth={shown === i ? 3 : 1.5} className={COLORS[i].node} />
              <text x={x} y={y + 6} className={`text-[17px] font-semibold ${COLORS[i].letter}`}>{person.name[0].toUpperCase()}</text>
            </g>
            <text x={x} y={y + NODE + 18} className="fill-ink text-[15px] font-semibold">{shorten(person.name, 14)}</text>
            {person.teaches && <text x={x} y={y + NODE + 34} className={`text-[13px] ${shown === i ? `font-semibold ${COLORS[i].letter}` : 'fill-ink-soft'}`}>{shorten(person.teaches, 17)}</text>}
          </g>
        );
      })}
    </svg>
  );
}
