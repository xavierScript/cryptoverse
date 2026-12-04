interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const globalForCache = globalThis as unknown as {
  __cryptoverseCache?: Map<string, CacheEntry<unknown>>;
  __cryptoverseInflight?: Map<string, Promise<unknown>>;
};

const cacheStore = (globalForCache.__cryptoverseCache ??= new Map());
const inflightStore = (globalForCache.__cryptoverseInflight ??= new Map());

/**
 * In-memory TTL cache with inflight request coalescing to keep CoinGecko RPM clean
 * and make quest transitions feel instantaneous.
 */
export async function cachedFetch<T>(
  key: string,
  ttlMs: number,
  fetcher: () => Promise<T>
): Promise<T> {
  const now = Date.now();
  const hit = cacheStore.get(key) as CacheEntry<T> | undefined;
  if (hit && hit.expiresAt > now) {
    return hit.value;
  }

  const existing = inflightStore.get(key) as Promise<T> | undefined;
  if (existing) {
    return existing;
  }

  const promise = fetcher()
    .then((value) => {
      cacheStore.set(key, { value, expiresAt: Date.now() + ttlMs });
      inflightStore.delete(key);
      return value;
    })
    .catch((err) => {
      inflightStore.delete(key);
      throw err;
    });

  inflightStore.set(key, promise);
  return promise;
}
