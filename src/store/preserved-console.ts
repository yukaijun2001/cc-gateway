import { useSelector } from 'react-redux';
import { consoleApi } from '../api/client.ts';
import { createConsoleState, consoleActions } from './console-state.ts';
import type { AuthState, ConsoleState, UiEnvironment } from './console-state.ts';

const uiEnvironment: UiEnvironment = {
  storage: () => typeof globalThis.localStorage === 'undefined' ? null : globalThis.localStorage,
  applyTheme(theme) {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    document.documentElement.classList.toggle('dark', theme === 'dark' || theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  },
  watchSystemTheme(callback) {
    if (typeof window === 'undefined') return () => undefined;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    media.addEventListener('change', callback);
    return () => media.removeEventListener('change', callback);
  },
  initializeTheme(theme) {
    if (typeof window !== 'undefined' && typeof document !== 'undefined'
      && (theme === 'dark' || theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)) document.documentElement.classList.add('dark');
  },
};
export const consoleRuntime = createConsoleState(consoleApi, uiEnvironment);
export const preservedStore = consoleRuntime.store;

/** Selector facade only: every state/action has a named typed Redux slice. */
function bindView<State, Actions>(select: (state: ConsoleState) => State, actions: Actions) {
  let previous = select(preservedStore.getState());
  let snapshot = Object.assign({}, previous, actions);
  function getState() {
    const current = select(preservedStore.getState());
    if (previous !== current) { previous = current; snapshot = Object.assign({}, current, actions); }
    return snapshot;
  }
  function useView(): State & Actions;
  function useView<Selected>(selector: (state: State & Actions) => Selected): Selected;
  function useView<Selected>(selector?: (state: State & Actions) => Selected): Selected | (State & Actions) {
    return useSelector(() => selector ? selector(getState()) : getState());
  }
  return Object.assign(useView, { getState });
}
const authView = bindView(state => state.auth, consoleRuntime.auth);
export const useAuth = Object.assign(authView, {
  setState(patch: Partial<AuthState> | ((state: ReturnType<typeof authView.getState>) => Partial<AuthState>)) {
    const state = authView.getState();
    const value = typeof patch === 'function' ? patch(state) : patch;
    if (value !== state) preservedStore.dispatch(consoleActions.auth.patch(value));
  },
});
export const useFeatures = bindView(state => state.features, consoleRuntime.features);
export const useSidebar = bindView(state => state.sidebar, consoleRuntime.sidebar);
export const useTheme = bindView(state => state.theme, consoleRuntime.theme);
export const hideAccountPolicy = () => { preservedStore.dispatch(consoleActions.auth.hideAccountPolicy()); };
export const viewAccountPolicy = () => { preservedStore.dispatch(consoleActions.auth.viewAccountPolicy()); };
export const requestJson = consoleRuntime.requestJson;
export const requestText = consoleRuntime.requestText;
