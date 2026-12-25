// Draws who teaches whom, as a ring of 2 or 3 people.
// people[i] teaches people[i].teaches to people[i + 1], and the last one
// teaches the first.

import SkillIcon from './SkillIcon.jsx';

const SIZE = 400;
const CENTER = SIZE / 2;
const PADDING = 18; // empty edge that is cropped away
const RING = 125;
const NODE = 52;

const COLORS = [
  { fill: 'fill-coral', stroke: 'stroke-coral' },
  { fill: 'fill-sun', stroke: 'stroke-sun' },
  { fill: 'fill-teal', stroke: 'stroke-teal' },
];

const shorten = (text, max) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

// Splits a skill over at most two short lines, so it fits inside its circle.
function skillLines(skill) {
  const [first, ...rest] = skill.split(' ');
  return [first, rest.join(' ')].filter(Boolean).map((line) => shorten(line, 12));
}

const pointAt = (angle, radius = RING) => ({
  x: CENTER + radius * Math.cos(angle),
  y: CENTER + radius * Math.sin(angle),
});

export default function SwapCircle({ people, animated = false, className = '' }) {
  const step = (2 * Math.PI) / people.length;
  const start = people.length === 2 ? -Math.PI : -Math.PI / 2;
  const gap = (NODE + 9) / RING; // leave room so arrows stop outside each person

  const description = people
    .map((person, i) => {
      const student = people[(i + 1) % people.length].name;
      return `${person.name} ${person.name === 'You' ? 'teach' : 'teaches'} ${person.teaches} to ${student === 'You' ? 'you' : student}`;
    })
    .join('. ');

  return (
    <svg viewBox={`${PADDING} ${PADDING} ${SIZE - 2 * PADDING} ${SIZE - 2 * PADDING}`} role="img" aria-label={description} className={className}>
      {people.map((person, i) => {
        const angle = start + i * step;
        const from = pointAt(angle + gap);
        const to = pointAt(angle + step - gap);
        const path = `M ${from.x} ${from.y} A ${RING} ${RING} 0 0 1 ${to.x} ${to.y}`;
        const color = COLORS[i];
        // The arrow head points along the ring at the end of the arc.
        const heading = ((angle + step - gap + Math.PI / 2) * 180) / Math.PI;

        return (
          <g key={i}>
            <path d={path} fill="none" className={color.stroke} strokeWidth="5" strokeLinecap="round" />
            <path
              d="M -9 -8 L 4 0 L -9 8"
              transform={`translate(${to.x} ${to.y}) rotate(${heading})`}
              fill="none"
              className={color.stroke}
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* A negative begin starts the dot mid-way, so it never waits in the corner. */}
            {animated && (
              <circle r="7" className={`motion-dot ${color.fill}`}>
                <animateMotion dur="3s" begin={`${-i}s`} repeatCount="indefinite" path={path} />
              </circle>
            )}
          </g>
        );
      })}

      {people.map((person, i) => {
        const { x, y } = pointAt(start + i * step);
        return (
          <g key={i} textAnchor="middle" className="fill-ink">
            <circle cx={x} cy={y} r={NODE} className={COLORS[i].fill} />
            <SkillIcon name={person.teaches} x={x - 14} y={y - 43} width="28" height="28" />
            <text x={x} y={y + 3} className="font-display text-[19px] font-semibold">
              {shorten(person.name, 9)}
            </text>
            {skillLines(person.teaches).map((line, n) => (
              <text key={n} x={x} y={y + 20 + n * 14} className="text-[14px] font-medium">
                {line}
              </text>
            ))}
          </g>
        );
      })}
    </svg>
  );
}
