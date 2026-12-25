import SwapCircle from './SwapCircle.jsx';

const LEG = 0.6; // seconds for one line
const START = 0.2;

const people = [
  { name: 'Asha', teaches: 'Guitar' },
  { name: 'Vikram', teaches: 'Excel' },
  { name: 'Leela', teaches: 'Hindi' },
];
const classes = [
  { skill: 'Guitar', text: 'Asha teaches Vikram', time: 'Tue, 6:00 pm', dot: 'bg-coral' },
  { skill: 'Excel', text: 'Vikram teaches Leela', time: 'Thu, 7:30 pm', dot: 'bg-sun' },
  { skill: 'Hindi', text: 'Leela teaches Asha', time: 'Sat, 11:00 am', dot: 'bg-teal' },
];

// The picture of the landing page. The line goes from person to person, and
// each class appears when the line reaches its student.
export default function ExampleCircle() {
  return (
    <section aria-labelledby="example-circle" className="card p-5 sm:p-6">
      <h2 id="example-circle" className="text-base">Example circle</h2>
      <SwapCircle people={people} drawing hasTraveller leg={LEG} delay={START} className="mx-auto mt-2 w-full max-w-80" />
      <ul className="mt-3">
        {classes.map(({ skill, text, time, dot }, i) => (
          <li key={skill} className="border-t border-line">
            <div className="rise flex items-center gap-3 py-2.5" style={{ '--delay': `${START + (i + 1) * LEG - 0.05}s` }}>
              <span className={`size-2.5 shrink-0 rounded-full ${dot}`} aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{skill}</p>
                <p className="text-sm text-ink-soft">{text}</p>
              </div>
              <p className="shrink-0 text-sm font-semibold tabular-nums">{time}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
