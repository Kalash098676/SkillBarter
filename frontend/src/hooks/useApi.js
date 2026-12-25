import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client.js';

// Loads one API path for a page. While data is null and error is empty, it is loading.
export function useApi(path) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  // refresh() keeps the current data on screen, reload() shows loading again.
  const refresh = useCallback(async () => {
    const next = await api.get(path);
    setData(next);
    return next;
  }, [path]);

  const reload = useCallback(async () => {
    setData(null);
    setError('');
    try {
      await refresh();
    } catch (err) {
      setError(err.message);
    }
  }, [refresh]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { data, error, reload, refresh };
}
