import { useId, useLayoutEffect, useRef } from 'react';
import { XIcon } from '@phosphor-icons/react';

// The one pop-up of the app, built on <dialog>. The browser keeps the focus
// inside, closes it with Escape and gives the focus back afterwards.
// Open it with usePopup(), not directly.
export default function Popup({ item, onDone }) {
  const { title, text, content, actions } = item;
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
      <div className="three-line" aria-hidden="true" />
      <div className="max-h-[86dvh] overflow-y-auto overscroll-contain p-6">
        <div className="flex items-start justify-between gap-4">
          <h2 id={`${id}-title`} className="min-w-0 text-xl break-words">{title}</h2>
          <button type="button" aria-label="Close" onClick={() => close()} className="-mt-2 -mr-2 grid size-11 shrink-0 place-items-center rounded-lg text-ink-soft transition-colors hover:bg-mist hover:text-ink">
            <XIcon className="size-5" aria-hidden="true" />
          </button>
        </div>
        {text && <p id={`${id}-text`} className="mt-2 break-words text-ink-soft">{text}</p>}
        {content && <div className="mt-4">{content}</div>}
        <div className="mt-6 flex flex-wrap gap-3">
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
    </dialog>
  );
}
