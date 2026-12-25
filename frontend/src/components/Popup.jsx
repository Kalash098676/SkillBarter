import { useId, useLayoutEffect, useRef } from 'react';
import { XIcon } from '@phosphor-icons/react';

const TONES = { coral: 'bg-coral', sun: 'bg-sun', teal: 'bg-teal', ink: 'bg-ink text-white' };

// The one pop-up of the app, built on <dialog>. The browser keeps the focus
// inside, closes it with Escape and gives the focus back afterwards.
// Open it with usePopup(), not directly.
export default function Popup({ item, onDone }) {
  const { title, text, content, visual, icon: Icon, tone = 'sun', actions } = item;
  const id = useId();
  const dialog = useRef(null);
  const answer = useRef(undefined);
  const pressedOutside = useRef(false);

  useLayoutEffect(() => {
    dialog.current.showModal();
    // Start on the marked button, so Enter never does something risky by accident.
    dialog.current.querySelector('[data-focus]')?.focus();
  }, []);

  const close = (value) => {
    answer.current = value;
    dialog.current.close();
  };
  const isOutside = (event) => event.target === dialog.current;

  return (
    <dialog
      ref={dialog}
      className="popup"
      aria-labelledby={`${id}-title`}
      aria-describedby={text ? `${id}-text` : undefined}
      onClose={() => onDone(answer.current)}
      // Both press and release must be outside, so selecting text and letting
      // go outside does not close it.
      onPointerDown={(event) => { pressedOutside.current = isOutside(event); }}
      onClick={(event) => { if (isOutside(event) && pressedOutside.current) close(); }}
    >
      <div className="grid max-h-[86dvh] grid-cols-1 overflow-y-auto overscroll-contain">
        <div className={`relative grid min-h-28 place-items-center ${visual ? '' : 'px-6 py-6'} ${TONES[tone]}`}>
          {/* visual fills the coloured top, an icon sits in the middle of it. */}
          {visual}
          {Icon && <Icon weight="duotone" className="size-16" aria-hidden="true" />}
          <button type="button" aria-label="Close" onClick={() => close()} className="absolute top-3 right-3 grid size-11 place-items-center rounded-full bg-white text-ink">
            <XIcon weight="bold" className="size-5" aria-hidden="true" />
          </button>
        </div>
        <div className="p-6 sm:p-8">
          <h2 id={`${id}-title`} className="text-3xl break-words sm:text-4xl">{title}</h2>
          {text && <p id={`${id}-text`} className="mt-3 text-lg break-words text-ink-soft">{text}</p>}
          {content && <div className="mt-5">{content}</div>}
          <div className="mt-7 flex flex-wrap gap-3">
            {actions.map(({ label, value, kind = 'quiet', focus }) => (
              <button
                key={label}
                type="button"
                data-focus={focus || undefined}
                data-answer={kind === 'quiet' ? 'no' : 'yes'}
                className={`btn btn-${kind}`}
                onClick={() => close(value)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </dialog>
  );
}
