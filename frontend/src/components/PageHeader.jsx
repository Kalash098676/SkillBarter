const TONES = { coral: 'band-coral', sun: 'band-sun', teal: 'band-teal', ink: 'band-ink text-white' };

// The big coloured top of a page. The colour runs to both screen edges.
export default function PageHeader({ title, tone, icon: Icon, children }) {
  return (
    <header className={`band ${TONES[tone]} mb-8 flex items-center justify-between gap-6 py-8 sm:mb-10 sm:py-12`}>
      <div className="min-w-0">
        <h1 className="text-5xl break-words sm:text-6xl lg:text-7xl">{title}</h1>
        {children && <div className="mt-3 max-w-2xl text-lg">{children}</div>}
      </div>
      {Icon && <Icon weight="duotone" className="hidden size-28 shrink-0 sm:block lg:size-36" aria-hidden="true" />}
    </header>
  );
}
