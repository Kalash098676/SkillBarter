import { useCallback } from 'react';
import { ConfettiIcon } from '@phosphor-icons/react';
import SwapCircle from '../components/SwapCircle.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { usePopup } from '../context/PopupContext.jsx';
import { toPeople } from '../utils/people.js';
import { readStored, store } from '../utils/storage.js';

// Give it the answer of GET /swaps. It shows a pop-up once for each swap that
// was completed since last time. The first time on a device it only takes note,
// so nobody is congratulated for old swaps.
export function useCelebrate() {
  const { user } = useAuth();
  const { show } = usePopup();
  const userId = user.id;

  return useCallback(
    (swaps) => {
      const key = `skillcircle:celebrated:${userId}`;
      const known = readStored(key);
      const done = swaps.filter((swap) => swap.status === 'completed' && swap.type !== 'credit');
      store(key, done.map((swap) => swap.id));
      if (!Array.isArray(known)) return;

      const swap = done.find((item) => !known.includes(item.id));
      if (!swap) return;
      const isCircle = swap.type === 'circle';
      show({
        tone: 'teal',
        icon: ConfettiIcon,
        title: isCircle ? 'Your circle is complete' : 'Your swap is complete',
        text: isCircle ? 'All three of you taught, and all three of you learned.' : 'You both taught, and you both learned.',
        content: (
          <div className="mx-auto w-56 max-w-full rounded-full bg-ink p-3">
            <SwapCircle people={toPeople(swap, userId)} className="w-full" />
          </div>
        ),
        actions: [{ label: 'Find another match', value: '/matches', kind: 'primary', focus: true }, { label: 'Close' }],
      });
    },
    [userId, show],
  );
}
