import { configureStore, createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { ConsoleApiClient, TokenStorage } from '../api/client.ts';
import { ApiError } from '../api/client.ts';

export interface ConsoleUser {
  id?: string;
  username?: string;
  email?: string;
  created_at?: string;
  can_view_pool_accounts?: boolean;
  permissions?: readonly string[] | string | null;
  role?: string;
  vendor_role?: string;
  can_view_account_policy?: boolean;
  can_edit_account_policy?: boolean;
  account_policy_access?: string;
  [field: string]: unknown;
}
export interface AuthState { user: ConsoleUser | null | undefined; loading: boolean; authMethods: string[] }
export interface FeatureState { enabled: boolean }
export interface SidebarState { viewAs: string; sidebarOpen: boolean }
export interface ThemeState { theme: string }
export interface ConsoleState { auth: AuthState; features: FeatureState; sidebar: SidebarState; theme: ThemeState }
interface LoginResponse { access_token?: string; user?: ConsoleUser; needs_username?: boolean; verified_token?: string; two_factor_required?: boolean; two_factor_setup_required?: boolean; challenge_token?: string; expires_at?: string; secret?: string; otpauth_uri?: string; qr_code?: string }
export interface TwoFactorResult { access_token?: string; user?: ConsoleUser; two_factor_required?: boolean; two_factor_setup_required?: boolean; challenge_token?: string; expires_at?: string; secret?: string; otpauth_uri?: string; qr_code?: string }
export interface VerificationResult { user?: ConsoleUser; needsUsername?: boolean; verifiedToken?: string }
export interface UiEnvironment {
  storage(): TokenStorage | null;
  applyTheme(theme: string): void;
  watchSystemTheme(callback: () => void): () => void;
  initializeTheme(theme: string): void;
}
const defaultMethods = ['magic_code'];
const authSlice = createSlice({ name: 'auth', initialState: { user: null, loading: true, authMethods: defaultMethods } as AuthState, reducers: {
  patch(state, action: PayloadAction<Partial<AuthState>>) { Object.assign(state, action.payload); },
  hideAccountPolicy(state) {
    if (state.user && state.user.can_view_account_policy !== false) state.user = { ...state.user, can_view_account_policy: false, can_edit_account_policy: false, account_policy_access: 'hidden' };
  },
  viewAccountPolicy(state) {
    if (state.user && state.user.can_edit_account_policy !== false) state.user = { ...state.user, can_edit_account_policy: false, account_policy_access: 'view' };
  },
} });
const featureSlice = createSlice({ name: 'features', initialState: { enabled: false } as FeatureState, reducers: {
  loaded(state, action: PayloadAction<boolean>) { state.enabled = action.payload; },
} });
const sidebarSlice = createSlice({ name: 'sidebar', initialState: { viewAs: 'user', sidebarOpen: false } as SidebarState, reducers: {
  setViewAs(state, action: PayloadAction<string>) { state.viewAs = action.payload; },
  setSidebarOpen(state, action: PayloadAction<boolean>) { state.sidebarOpen = action.payload; },
  toggleSidebar(state) { state.sidebarOpen = !state.sidebarOpen; },
} });
const themeSlice = createSlice({ name: 'theme', initialState: { theme: 'system' } as ThemeState, reducers: {
  setTheme(state, action: PayloadAction<string>) { state.theme = action.payload; },
} });
export const consoleActions = { auth: authSlice.actions, features: featureSlice.actions, sidebar: sidebarSlice.actions, theme: themeSlice.actions };

/** Named RTK slices and typed async operations; the old views keep their API. */
export function createConsoleState(api: ConsoleApiClient, environment: UiEnvironment) {
  const theme = environment.storage()?.getItem('cc.theme') || 'system';
  const store = configureStore({
    reducer: { auth: authSlice.reducer, features: featureSlice.reducer, sidebar: sidebarSlice.reducer, theme: themeSlice.reducer },
    preloadedState: {
      auth: { user: null, loading: true, authMethods: defaultMethods }, features: { enabled: false },
      sidebar: { viewAs: environment.storage()?.getItem('cc.viewAs') || 'user', sidebarOpen: false }, theme: { theme },
    },
  });
  const asyncAction = createAsyncThunk.withTypes<{ state: ConsoleState; dispatch: typeof store.dispatch; rejectValue: number }>();
  let errorSequence = 0;
  const originalErrors = new Map<number, unknown>();
  // Rejected Redux actions contain only an opaque numeric handle. The original
  // API error returns to old components without losing status/code/detail.
  async function guarded<T, Rejected>(run: () => Promise<T>, reject: (value: number) => Rejected): Promise<T | Rejected> {
    try { return await run(); }
    catch (error) { const id = ++errorSequence; originalErrors.set(id, error); return reject(id); }
  }
  const requestJson = asyncAction<unknown, { path: string; options?: Parameters<ConsoleApiClient['requestJson']>[1] }>('request/json', async ({ path, options }, { rejectWithValue }) =>
    guarded(() => api.requestJson(path, options), rejectWithValue));
  const requestText = asyncAction<string, { path: string; options?: Parameters<ConsoleApiClient['requestText']>[1] }>('request/text', async ({ path, options }, { rejectWithValue }) =>
    guarded(() => api.requestText(path, options), rejectWithValue));
  const fetchAuthMethods = asyncAction<string[], void>('auth/methods', async (_, { dispatch, rejectWithValue }) => guarded(async () => {
    const value = await api.requestJson<{ methods?: string[] }>('/auth/methods');
    const methods = Array.isArray(value.methods) && value.methods.length > 0 ? value.methods : defaultMethods;
    dispatch(authSlice.actions.patch({ authMethods: methods }));
    return methods;
  }, rejectWithValue));
  const sendCode = asyncAction<{ isNewUser: boolean | undefined }, string>('auth/sendCode', async (email, { rejectWithValue }) => guarded(async () => ({
    isNewUser: (await api.requestJson<{ is_new_user?: boolean }>('/auth/send-code', { method: 'POST', body: JSON.stringify({ email }) })).is_new_user,
  }), rejectWithValue));
  const verifyCode = asyncAction<VerificationResult, { email: string; code: string }>('auth/verifyCode', async (body, { dispatch, rejectWithValue }) => guarded(async () => {
    const value = await api.requestJson<LoginResponse>('/auth/verify-code', { method: 'POST', body: JSON.stringify(body) });
    if (value.access_token) {
      api.setToken(value.access_token); await loadMe(); dispatch(authSlice.actions.patch({ user: value.user }));
      return { user: value.user };
    }
    return { needsUsername: value.needs_username, verifiedToken: value.verified_token };
  }, rejectWithValue));
  async function login(path: string, body: Record<string, string | undefined>): Promise<LoginResponse> {
    const value = await api.requestJson<LoginResponse>(path, { method: 'POST', body: JSON.stringify(body) });
    if (value.access_token) { api.setToken(value.access_token); await loadMe(); store.dispatch(authSlice.actions.patch({ user: value.user })); }
    return value;
  }
  const completeRegister = asyncAction<void, { email: string; username: string; verifiedToken: string; inviteCode?: string }>('auth/completeRegister', async (args, { rejectWithValue }) => guarded(async () => { await login('/auth/complete-register', { email: args.email, username: args.username, verified_token: args.verifiedToken, invite_code: args.inviteCode || undefined }); }, rejectWithValue));
  const passwordLogin = asyncAction<LoginResponse, { email: string; password: string }>('auth/passwordLogin', async (args, { rejectWithValue }) => guarded(() =>
    login('/auth/login', { email: args.email, password: args.password }), rejectWithValue));
  const passwordRegister = asyncAction<void, { email: string; username: string; password: string; inviteCode?: string }>('auth/passwordRegister', async (args, { rejectWithValue }) => guarded(async () => { await login('/auth/register-password', { email: args.email, username: args.username, password: args.password, invite_code: args.inviteCode || undefined }); }, rejectWithValue));
  const logout = asyncAction<void, void>('auth/logout', async (_, { dispatch }) => {
    await api.requestJson('/auth/logout', { method: 'POST' }).catch(() => undefined);
    api.setToken(null); dispatch(authSlice.actions.patch({ user: null }));
  });
  async function loadMe() {
    try {
      // Warm-up starts alongside the session check; it is applied only for the verified principal.
      const bootstrap = api.startConsoleBootstrap();
      const user = await api.requestJson<ConsoleUser>('/auth/me');
      // Use the bootstrap if it is (nearly) there; otherwise show the console now and
      // let it fill the cache when it arrives (newer page reads always win).
      await Promise.race([bootstrap.apply(), new Promise(resolve => setTimeout(resolve, 300))]);
      store.dispatch(authSlice.actions.patch({ user, loading: false }));
    }
    catch (error) {
      const previous = store.getState().auth.user;
      const preserve = previous?.id && api.isPrincipalVerified(previous.id) && !(error instanceof ApiError && [401,403].includes(error.status));
      store.dispatch(authSlice.actions.patch({ ...(preserve ? {} : {user:null}), loading: false }));
    }
  }
  const fetchMe = asyncAction<void, void>('auth/me', loadMe);
  const setUserFromToken = asyncAction<void, string>('auth/fromToken', async token => { api.setToken(token); await loadMe(); });
  const loadFeatures = asyncAction<void, void>('features/load', async (_, { dispatch }) => {
    try { dispatch(featureSlice.actions.loaded((await api.requestJson<{ openai_features_enabled?: boolean }>('/auth/features')).openai_features_enabled === true)); }
    catch { dispatch(featureSlice.actions.loaded(false)); }
  });
  async function unwrap<T>(promise: { unwrap(): Promise<T> }): Promise<T> {
    try { return await promise.unwrap(); }
    catch (error) {
      if (typeof error === 'number' && originalErrors.has(error)) {
        const original = originalErrors.get(error); originalErrors.delete(error); throw original;
      }
      throw error;
    }
  }
  const auth = {
    fetchAuthMethods: () => unwrap(store.dispatch(fetchAuthMethods())),
    sendCode: (email: string) => unwrap(store.dispatch(sendCode(email))),
    verifyCode: (email: string, code: string) => unwrap(store.dispatch(verifyCode({ email, code }))),
    completeRegister: (email: string, username: string, verifiedToken: string, inviteCode?: string) => unwrap(store.dispatch(completeRegister({ email, username, verifiedToken, inviteCode }))),
    passwordLogin: (email: string, password: string) => unwrap(store.dispatch(passwordLogin({ email, password }))),
    passwordRegister: (email: string, username: string, password: string, inviteCode?: string) => unwrap(store.dispatch(passwordRegister({ email, username, password, inviteCode }))),
    logout: () => unwrap(store.dispatch(logout())), fetchMe: () => unwrap(store.dispatch(fetchMe())),
    setUserFromToken: (token: string) => unwrap(store.dispatch(setUserFromToken(token))),
  };
  const features = { load: () => unwrap(store.dispatch(loadFeatures())) };
  const sidebar = {
    setViewAs: (value: string) => { environment.storage()?.setItem('cc.viewAs', value); store.dispatch(sidebarSlice.actions.setViewAs(value)); },
    setSidebarOpen: (value: boolean) => { store.dispatch(sidebarSlice.actions.setSidebarOpen(value)); },
    toggleSidebar: () => { store.dispatch(sidebarSlice.actions.toggleSidebar()); },
  };
  const themeActions = { setTheme: (value: string) => {
    environment.storage()?.setItem('cc.theme', value); environment.applyTheme(value); store.dispatch(themeSlice.actions.setTheme(value));
  } };
  const unwatch = environment.watchSystemTheme(() => { if ((environment.storage()?.getItem('cc.theme') || 'system') === 'system') environment.applyTheme('system'); });
  environment.initializeTheme(theme);
  return {
    store, auth, features, sidebar, theme: themeActions,
    thunks: { requestJson, requestText, fetchAuthMethods, sendCode, verifyCode, completeRegister, passwordLogin, passwordRegister, logout, fetchMe, setUserFromToken, loadFeatures },
    // Resource data is local to each page. Dispatching pending/fulfilled actions
    // for every poll notifies all Redux subscribers without changing a slice.
    requestJson: api.requestJson,
    requestText: api.requestText,
    dispose: unwatch,
  };
}
export type ConsoleRuntime = ReturnType<typeof createConsoleState>;
