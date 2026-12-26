import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { CaretDownIcon, DotsThreeIcon } from '@phosphor-icons/react';
import { Link } from 'react-router';

// A button that opens a short list of actions.
// items: [{ label, to }] for links, or [{ label, onSelect, isRisky }].
// The arrow keys move through the list. Escape closes it, and the focus goes
// back to the button. ref: that button, to give the focus back later as well.
export default function ActionMenu({ text = 'More', hint = 'actions', isMain = false, items, disabled, ref }) {
  const id = useId();
  const own = useRef(null);
  const button = ref ?? own;
  const list = useRef(null);
  const [start, setStart] = useState(null); // the item to begin with, null while closed
  const [isRight, setRight] = useState(false);
  const isOpen = start !== null;
  const options = () => [...list.current.querySelectorAll('[role=menuitem]')];

  function close(hasFocus = true) {
    setStart(null);
    if (hasFocus) button.current?.focus();
  }

  useLayoutEffect(() => {
    if (!isOpen) return;
    // To the left of the button where the right side has no room.
    setRight(button.current.getBoundingClientRect().left + list.current.offsetWidth > document.documentElement.clientWidth - 16);
    options().at(start)?.focus({ preventScroll: true });
    list.current.scrollIntoView({ block: 'nearest' });
  }, [isOpen, start, button]);

  useEffect(() => {
    if (!isOpen) return;
    const outside = (event) => {
      if (!list.current.contains(event.target) && !button.current.contains(event.target)) setStart(null);
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [isOpen, button]);

  function handleKey(event) {
    const all = options();
    const at = all.indexOf(document.activeElement);
    const next = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: -1 }[event.key];
    if (next !== undefined) {
      event.preventDefault();
      all.at(next % all.length).focus();
    } else if (event.key === 'Escape') {
      event.stopPropagation();
      close();
    } else if (event.key === 'Tab') {
      close(); // the browser goes on from the button
    }
  }

  return (
    <div className={`relative ${isOpen ? 'z-20' : ''}`}>
      <button
        ref={button}
        type="button"
        className={`btn ${isMain ? 'btn-quiet' : 'btn-plain'}`}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={isOpen ? id : undefined}
        disabled={disabled}
        onClick={() => setStart(isOpen ? null : 0)}
        onKeyDown={(event) => {
          if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
          event.preventDefault();
          setStart(event.key === 'ArrowDown' ? 0 : -1);
        }}
      >
        {!isMain && <DotsThreeIcon weight="bold" className="size-6" aria-hidden="true" />}
        <span>{text}{hint && <span className="sr-only"> {hint}</span>}</span>
        {isMain && <CaretDownIcon weight="bold" className="size-4" aria-hidden="true" />}
      </button>
      {isOpen && (
        <div ref={list} id={id} role="menu" aria-label={`${text} ${hint}`} className={`menu ${isRight ? 'right-0 origin-top-right' : 'left-0 origin-top-left'}`} onKeyDown={handleKey}>
          {items.map(({ label, to, onSelect, isRisky }, i) => (to
            ? <Link key={label} to={to} role="menuitem" tabIndex={-1} className="menu-item" style={{ '--delay': `${i * 30}ms` }}>{label}</Link>
            : <button key={label} type="button" role="menuitem" tabIndex={-1} className={`menu-item ${isRisky ? 'text-danger' : ''}`} style={{ '--delay': `${i * 30}ms` }} onClick={() => { close(); onSelect(); }}>{label}</button>
          ))}
        </div>
      )}
    </div>
  );
}
