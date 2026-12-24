import { useState } from 'react';

// For buttons that change something: keeps them disabled while busy and holds
// the error to show. run() returns true if the action worked.
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function run(action) {
    setBusy(true);
    setError('');
    try {
      await action();
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  return { busy, error, run };
}
