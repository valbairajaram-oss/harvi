const TOKEN_KEY = 'harvi_vms_token';

type Listener = (count: number) => void;
let activeCount = 0;
const listeners = new Set<Listener>();

function notify() {
  listeners.forEach((cb) => cb(activeCount));
}

export function beginApiRequest() {
  activeCount++;
  notify();
}

export function endApiRequest() {
  activeCount = Math.max(0, activeCount - 1);
  notify();
}

export function subscribeApiLoading(cb: Listener): () => void {
  listeners.add(cb);
  cb(activeCount);
  return () => {
    listeners.delete(cb);
  };
}

export function getAuthToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token: string | null) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { silent?: boolean } = {}
): Promise<T> {
  const { silent, ...fetchOpts } = options;
  const token = getAuthToken();
  const headers = new Headers(fetchOpts.headers);
  if (!headers.has('Content-Type') && !(fetchOpts.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  if (!silent) beginApiRequest();
  try {
    const res = await fetch(`/api${path}`, { ...fetchOpts, headers });
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data as T;
  } finally {
    if (!silent) endApiRequest();
  }
}
