import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { ApiError, consoleApi } from './client.ts';
import { consoleUpdateRevision, subscribeConsoleUpdates } from './console-updates.ts';

export function useConsoleRead<T>(path: string): T | null {
  return useSyncExternalStore(consoleApi.subscribeData, () => consoleApi.getCached<T>(path), () => null);
}

export function useConsoleRefresh(refresh: () => void | Promise<unknown>, enabled = true): void {
  const revision = useSyncExternalStore(subscribeConsoleUpdates, consoleUpdateRevision, consoleUpdateRevision);
  const callback = useRef(refresh), previous = useRef(revision);
  callback.current = refresh;
  useEffect(() => {
    if (previous.current === revision) return;
    previous.current = revision;
    if (enabled) void Promise.resolve(callback.current()).catch(() => undefined);
  }, [revision, enabled]);
}

export function useConsoleHydration(paths: string[], accept: (values: unknown[]) => void): void {
  const revision = useSyncExternalStore(consoleApi.subscribeData, consoleApi.getDataRevision, consoleApi.getDataRevision);
  const callback = useRef(accept), previous = useRef<unknown[]>([]);
  callback.current = accept;
  const key = paths.join('\n');
  useLayoutEffect(() => {
    if (!key) return;
    const values = key.split('\n').map(path => consoleApi.getCached(path));
    if (values.some(value => value === null) || values.every((value, index) => value === previous.current[index])) return;
    previous.current = values;
    callback.current(values);
  }, [revision, key]);
}

export function useConsoleResource<T>(path: string) {
  const cached = useConsoleRead<T>(path);
  const identity = useSyncExternalStore(consoleApi.subscribeIdentity, consoleApi.getIdentityRevision, consoleApi.getIdentityRevision);
  const [state, setState] = useState<{ path: string; identity: number; value: T | null; error: string; loading: boolean }>({ path, identity, value: cached, error: '', loading: !cached });
  const active = useRef(0);
  const load = useCallback(async (force = false) => {
    const sequence = ++active.current;
    setState(previous => ({ path, identity, value: previous.path === path && previous.identity === identity ? previous.value : null, error: '', loading: true }));
    try {
      const value = await consoleApi.requestJson<T>(path, force ? { cache: 'reload' } : {});
      if (active.current === sequence) setState({ path, identity, value, error: '', loading: false });
    } catch (error) {
      if (active.current === sequence && error instanceof Error && error.name === 'AbortError') setState(previous => ({ ...previous, loading: false }));
      if (active.current === sequence && !(error instanceof Error && error.name === 'AbortError')) setState(previous => ({ ...previous,
        ...(error instanceof ApiError && [401,403,404].includes(error.status) ? {value:null} : {}), loading: false, error: error instanceof Error ? error.message : '数据加载失败' }));
    }
  }, [path, identity]);
  useEffect(() => { void load(); return () => { active.current++; }; }, [load]);
  useConsoleRefresh(() => load());
  return { data: cached ?? (state.path === path && state.identity === identity ? state.value : null), loading: state.path === path && state.loading,
    error: state.path === path ? state.error : '', reload: () => load(true) };
}
