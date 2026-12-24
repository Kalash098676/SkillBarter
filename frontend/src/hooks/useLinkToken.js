import { useEffect, useState } from 'react';

// Reads the one-time token from an emailed link (/page#token=...), then removes
// it from the address bar so it does not stay in the browser history.
export function useLinkToken() {
  const [token] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get('token') ?? '');
  useEffect(() => {
    window.history.replaceState(window.history.state, '', window.location.pathname);
  }, []);
  return token;
}
