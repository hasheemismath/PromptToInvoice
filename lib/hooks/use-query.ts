"use client";

import { useCallback, useEffect, useState } from "react";

interface QueryState<T> {
  key: string | null;
  data: T | undefined;
  error: unknown;
}

export interface QueryResult<T> {
  data: T | undefined;
  error: unknown;
  isLoading: boolean;
  /** Refetch the current key. */
  reload: () => void;
  /** Replace the cached data locally (e.g. after a mutation). */
  setData: (updater: (prev: T | undefined) => T | undefined) => void;
}

/**
 * Minimal data-fetching hook. `key` identifies the request; pass null to skip.
 * Results for a stale key are ignored, so fast navigation can't show old data.
 */
export function useQuery<T>(key: string | null, fetcher: () => Promise<T>): QueryResult<T> {
  const [state, setState] = useState<QueryState<T>>({ key: null, data: undefined, error: null });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (key === null) return;
    let active = true;
    fetcher().then(
      (data) => active && setState({ key, data, error: null }),
      (error: unknown) => active && setState({ key, data: undefined, error })
    );
    return () => {
      active = false;
    };
    // `fetcher` is intentionally excluded: the key fully describes the request.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const setData = useCallback(
    (updater: (prev: T | undefined) => T | undefined) =>
      setState((prev) => ({ ...prev, data: updater(prev.data) })),
    []
  );

  const current = state.key === key;
  return {
    data: current ? state.data : undefined,
    error: current ? state.error : null,
    isLoading: key !== null && !current,
    reload,
    setData,
  };
}
