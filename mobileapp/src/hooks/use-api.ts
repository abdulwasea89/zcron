import { useCallback, useEffect, useRef, useState } from "react";

import { ApiError } from "@/lib/api";
import { onRealtimeEvent } from "@/lib/realtime";
import { useAuthStore } from "@/stores/auth-store";
import { useOrgStore } from "@/stores/org-store";
import { userMessage } from "@/lib/errors";

interface UseGetResult<T> {
  data: T | null;
  loading: boolean;
  /** True when the request failed for a capability/authorization reason (403). */
  forbidden: boolean;
  error: string | null;
  refetch: () => void;
  /**
   * Optimistic update: change what's on screen right now (and in every other
   * screen showing the same data). Pair with the API call; on failure, call
   * `refetch()` to restore the server's truth.
   */
  mutate: (update: (current: T | null) => T | null) => void;
}

/* ── In-memory cache (stale-while-revalidate) ──────────────────────────────
   Keyed by user + organization + path, so switching gyms or accounts can
   never show another tenant's data. Cleared on sign-out. */
const cache = new Map<string, unknown>();
const listeners = new Map<string, Set<(value: unknown) => void>>();

function cacheKey(path: string) {
  const user = useAuthStore.getState().user?.user_id ?? "anon";
  const org = useOrgStore.getState().activeOrg?.id ?? "none";
  return `${user}|${org}|${path}`;
}

function publish(key: string, value: unknown) {
  cache.set(key, value);
  listeners.get(key)?.forEach((fn) => fn(value));
}

/** Forget every cached response (sign-out, gym switch). */
export function clearApiCache() {
  cache.clear();
}

// Signing out drops everything cached for the previous session.
useAuthStore.subscribe((state, prev) => {
  if (prev.accessToken && !state.accessToken) clearApiCache();
});

/**
 * GET wrapper for the tenant-scoped API client.
 *
 * - Screens you've seen open instantly from cache and refresh in the
 *   background; the skeleton only shows when there's nothing cached yet.
 * - `mutate` gives optimistic updates shared by every screen on that path.
 * - A `403` is surfaced as `forbidden` so optional sections can hide.
 * - `refreshOn` lists realtime event types that trigger a background refetch.
 */
export function useGet<T>(path: string | null, refreshOn?: string[]): UseGetResult<T> {
  const key = path ? cacheKey(path) : null;
  const cached = key ? (cache.get(key) as T | undefined) : undefined;

  const [data, setData] = useState<T | null>(cached ?? null);
  const [loading, setLoading] = useState(Boolean(path) && cached === undefined);
  const [forbidden, setForbidden] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const hasData = useRef(cached !== undefined);

  // Path changed (e.g. a different member id): show its cache, if any.
  const [prevKey, setPrevKey] = useState(key);
  if (key !== prevKey) {
    setPrevKey(key);
    const next = key ? (cache.get(key) as T | undefined) : undefined;
    setData(next ?? null);
    hasData.current = next !== undefined;
    setLoading(Boolean(key) && next === undefined);
  }

  // Stay in sync with other screens' updates to the same data.
  useEffect(() => {
    if (!key) return;
    const fn = (value: unknown) => {
      setData(value as T);
      hasData.current = true;
    };
    let set = listeners.get(key);
    if (!set) listeners.set(key, (set = new Set()));
    set.add(fn);
    return () => { set!.delete(fn); };
  }, [key]);

  useEffect(() => {
    if (!path || !key) return;
    let active = true;
    if (!hasData.current) setLoading(true);

    import("@/lib/api")
      .then(({ api }) => api.get<T>(path))
      .then((result) => {
        if (!active) return;
        publish(key, result);
        setData(result);
        hasData.current = true;
        setLoading(false);
        setError(null);
        setForbidden(false);
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiError && err.status === 403) {
          setForbidden(true);
        } else if (!hasData.current) {
          // Keep showing cached data on a failed background refresh.
          setError(userMessage(err, "Something went wrong loading this page."));
        }
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [path, key, tick]);

  const refetch = useCallback(() => setTick((t) => t + 1), []);

  const mutate = useCallback(
    (update: (current: T | null) => T | null) => {
      if (!key) return;
      const next = update((cache.get(key) as T | undefined) ?? null);
      publish(key, next);
    },
    [key],
  );

  const refreshKey = refreshOn ? refreshOn.join(",") : "";
  useEffect(() => {
    if (!path || !refreshKey) return;
    const wanted = refreshKey.split(",");
    return onRealtimeEvent((event) => {
      if (wanted.includes(event.type)) refetch();
    });
  }, [path, refreshKey, refetch]);

  return { data, loading, forbidden, error, refetch, mutate };
}
