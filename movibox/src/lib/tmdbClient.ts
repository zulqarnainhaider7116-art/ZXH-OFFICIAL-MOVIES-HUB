import { resolveFallbackTmdb } from '../data/fallbackCatalog';

let usingFallbackCatalog = false;
const fallbackListeners = new Set<(active: boolean) => void>();

export function isUsingFallbackCatalog(): boolean {
  return usingFallbackCatalog;
}

export function subscribeFallbackStatus(listener: (active: boolean) => void): () => void {
  fallbackListeners.add(listener);
  return () => {
    fallbackListeners.delete(listener);
  };
}

function setFallbackActive(active: boolean) {
  if (usingFallbackCatalog !== active) {
    usingFallbackCatalog = active;
    fallbackListeners.forEach((fn) => fn(active));
  }
}

let tmdbConfiguredPromise: Promise<boolean> | null = null;

async function isTmdbServerConfigured(): Promise<boolean> {
  if (!tmdbConfiguredPromise) {
    tmdbConfiguredPromise = fetch('/api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { tmdbConfigured?: boolean } | null) =>
        typeof data?.tmdbConfigured === 'boolean' ? data.tmdbConfigured : true,
      )
      .catch(() => true);
  }
  return tmdbConfiguredPromise;
}

export async function tmdbFetch<T = Record<string, unknown>>(
  path: string,
  params: Record<string, string> = {},
): Promise<T> {
  const qs = new URLSearchParams({ language: 'en-US', ...params });
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;

  const configured = await isTmdbServerConfigured();
  if (!configured) {
    setFallbackActive(true);
    return resolveFallbackTmdb(normalizedPath, params) as T;
  }

  const res = await fetch(`/api/tmdb${normalizedPath}?${qs.toString()}`);

  const contentType = res.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');

  if (res.ok) {
    if (!isJson) {
      throw new Error('Unexpected non-JSON response from media proxy.');
    }
    setFallbackActive(false);
    return res.json() as Promise<T>;
  }

  const body = isJson
    ? ((await res.json().catch(() => null)) as {
        error?: { code?: string; message?: string };
      } | null)
    : null;

  if (res.status === 503 && body?.error?.code === 'tmdb_credentials_missing') {
    setFallbackActive(true);
    return resolveFallbackTmdb(normalizedPath, params) as T;
  }

  throw new Error(body?.error?.message || `TMDB request failed (${res.status})`);
}
