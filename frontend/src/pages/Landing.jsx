import { Link } from 'react-router';
import Logo from '../components/Logo.jsx';
import SwapCircle from '../components/SwapCircle.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const examplePeople = [
  { name: 'Rohan', teaches: 'Cooking' },
  { name: 'Meera', teaches: 'Yoga' },
  { name: 'Kabir', teaches: 'Photography' },
];

const steps = [
  { title: 'List your skills', text: 'Choose what you can teach, what you want to learn and when you are free.', color: 'bg-coral' },
  { title: 'Find your circle', text: 'We look for two-way swaps and three-way circles, then rank the best fits.', color: 'bg-sun' },
  { title: 'Meet and learn', text: 'Once everyone accepts, book one-hour classes on Google Meet.', color: 'bg-teal' },
];

export default function Landing() {
  const { user } = useAuth();

  return (
    <>
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4">
        <Logo />
        {user ? (
          <Link to="/dashboard" className="btn btn-quiet">Dashboard</Link>
        ) : (
          <Link to="/login" className="btn btn-quiet">Log in</Link>
        )}
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-6 px-4 pt-6 pb-16 md:grid-cols-2 md:pt-12 md:pb-24">
          <div>
            <h1 className="text-4xl leading-[1.08] sm:text-5xl lg:text-6xl">
              Teach what you know. Learn what you don’t.
            </h1>
            <p className="mt-5 max-w-lg text-lg text-ink-soft">
              No money changes hands. If two people don’t match, SkillCircle finds the third person who completes the loop.
            </p>
            <Link to={user ? '/dashboard' : '/register'} className="btn btn-primary mt-8 text-lg">
              {user ? 'Go to your dashboard' : 'Start your circle'}
            </Link>
          </div>
          <figure className="mx-auto w-full max-w-md">
            <SwapCircle people={examplePeople} animated className="w-full" />
            <figcaption className="text-center text-balance text-ink-soft">
              An example: Kabir wants yoga. Rohan can’t teach it, but Meera can.
            </figcaption>
          </figure>
        </section>

        <section className="bg-mist py-16 md:py-24">
          <div className="mx-auto max-w-6xl px-4">
            <h2 className="text-3xl sm:text-4xl">How it works</h2>
            <ol className="mt-10 grid gap-10 md:grid-cols-3">
              {steps.map((step, i) => (
                <li key={step.title}>
                  <span className={`grid size-14 place-items-center rounded-full font-display text-2xl font-semibold ${step.color}`}>
                    {i + 1}
                  </span>
                  <h3 className="mt-4 text-xl">{step.title}</h3>
                  <p className="mt-1 max-w-sm text-ink-soft">{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-16 md:py-24">
          <h2 className="text-3xl sm:text-4xl">No match yet? Use a credit.</h2>
          <p className="mt-4 max-w-2xl text-lg text-ink-soft">
            Everyone starts with 2 credits. One credit is one hour with any teacher, and you earn one back for every hour you teach.
          </p>
        </section>
      </main>
    </>
  );
}
