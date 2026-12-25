import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { WarningIcon } from '@phosphor-icons/react';
import { useNavigate } from 'react-router';
import Popup from '../components/Popup.jsx';

const PopupContext = createContext(null);
const EXIT_TIME = 260; // matches the closing animation in index.css

const isTyping = () =>
  Boolean(document.activeElement?.matches('textarea, select, [contenteditable], input:not([type=radio], [type=checkbox])'));

// One pop-up at a time. News, such as "request sent", waits in line and never
// opens while somebody is typing. A question the user just caused goes first.
export function PopupProvider({ children }) {
  const [item, setItem] = useState(null);
  const queue = useRef([]);
  const busy = useRef(false);
  const lastId = useRef(0);
  const navigate = useNavigate();

  const openNext = useCallback(() => {
    if (busy.current) return;
    const at = queue.current.findIndex((waiting) => waiting.isQuestion || !isTyping());
    if (at === -1) return;
    busy.current = true;
    setItem(queue.current.splice(at, 1)[0]);
  }, []);

  // Look again when a text field is left. The delay skips a jump from one field to the next.
  useEffect(() => {
    let timer;
    const later = () => {
      clearTimeout(timer);
      timer = setTimeout(openNext, 400);
    };
    document.addEventListener('focusout', later);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('focusout', later);
    };
  }, [openNext]);

  const add = useCallback(
    (options) =>
      new Promise((resolve) => {
        lastId.current += 1;
        const next = { ...options, id: lastId.current, resolve };
        if (options.isQuestion) queue.current.unshift(next);
        else queue.current.push(next);
        openNext();
      }),
    [openNext],
  );

  function handleDone(answer) {
    item.resolve(answer);
    if (typeof answer === 'string') navigate(answer);
    setTimeout(() => {
      busy.current = false;
      setItem(null);
      openNext();
    }, EXIT_TIME);
  }

  const value = useMemo(
    () => ({
      // News. An action whose value is a path, such as '/swaps', opens that page.
      show: (options) => add({ actions: [{ label: 'Close', focus: true }], ...options }),
      // A yes or no question, in place of window.confirm. Resolves to true or false.
      ask: ({ yes, no = 'Go back', isRisky = true, ...options }) =>
        add({
          tone: 'coral',
          icon: WarningIcon,
          ...options,
          isQuestion: true,
          actions: [
            { label: yes, value: true, kind: isRisky ? 'danger' : 'primary', focus: !isRisky },
            { label: no, focus: isRisky },
          ],
        }).then(Boolean),
    }),
    [add],
  );

  return (
    <PopupContext value={value}>
      {children}
      {item && <Popup key={item.id} item={item} onDone={handleDone} />}
    </PopupContext>
  );
}

export const usePopup = () => useContext(PopupContext);
