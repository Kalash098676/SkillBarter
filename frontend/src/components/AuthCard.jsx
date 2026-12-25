import Logo from './Logo.jsx';

// The centred card behind every login-type page.
export default function AuthCard({ title, intro, children, footer }) {
  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden bg-coral px-4 py-10">
      <div aria-hidden="true" className="absolute -top-40 -right-40 size-96 rounded-full border-[3rem] border-sun" />
      <div aria-hidden="true" className="absolute -bottom-48 -left-48 size-[28rem] rounded-full border-[3rem] border-teal" />

      <div className="relative w-full max-w-md">
        <Logo />
        <div className="mt-6 rounded-[2rem] bg-white p-6 sm:p-8">
          <h1 className="text-5xl">{title}</h1>
          <p className="mt-2 text-ink-soft">{intro}</p>
          {children}
        </div>
        {footer && <p className="mt-6 text-center">{footer}</p>}
      </div>
    </main>
  );
}
