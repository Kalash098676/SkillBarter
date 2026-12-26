import { PlusIcon } from '@phosphor-icons/react';
import { Link } from 'react-router';
import Reveal from './Reveal.jsx';

const questions = [
  ['Is it really free?', 'Yes. You pay with an hour of teaching, not with money. Credits cannot be bought or sold.'],
  ['What if nobody wants to learn my skill?', 'SkillCircle looks for a third person who closes the loop. If nobody fits, use one of the 2 credits you get when you join.'],
  ['How does a class happen?', 'Every class is one hour by video call. When everyone has accepted the swap, the class gets a time and a link on your classes page.'],
  ['Can other members see my email address?', 'No. They see your name, city, languages, skills and rating. You talk to each other in the chat.'],
  ['What if something goes wrong in a class?', 'Report the problem on your classes page. An admin looks at it and decides about the credit.'],
];

// The answers open without any script, so they work with every keyboard and reader.
export default function Questions() {
  return (
    <section className="dotted bg-white">
      <div className="mx-auto grid max-w-6xl gap-x-16 gap-y-8 px-4 py-14 sm:py-20 lg:grid-cols-[1fr_1.7fr]">
        <Reveal>
          <h2 className="heading-line text-2xl sm:text-3xl">Good to know</h2>
          <p className="mt-4 max-w-sm text-ink-soft">Something else on your mind? <Link to="/contact" className="link">Write to us</Link>.</p>
        </Reveal>
        <Reveal delay={90} className="border-t border-line">
          {questions.map(([question, answer]) => (
            <details key={question} name="questions" className="question">
              <summary>{question}<PlusIcon className="size-5 shrink-0 text-brand" aria-hidden="true" /></summary>
              <p>{answer}</p>
            </details>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
