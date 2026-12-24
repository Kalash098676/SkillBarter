export class ApiError extends Error {
  constructor(status, message, fields = {}) {
    super(message);
    this.status = status; // 0 = the server could not be reached
    this.fields = fields;
  }
}

const OFFLINE = 'Cannot reach the server. Check your connection and try again.';

async function request(method, path, body) {
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, OFFLINE);
  }

  if (res.status === 204) return null;

  // A proxy error page is not JSON, so do not assume it is.
  const data = await res.json().catch(() => null);
  if (!res.ok || data === null) {
    throw new ApiError(data ? res.status : 0, data?.error?.message ?? OFFLINE, data?.error?.fields);
  }
  return data;
}

export const api = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body),
  put: (path, body) => request('PUT', path, body),
  del: (path) => request('DELETE', path),
};
