/** The application and legacy selector facade share exactly one Redux store. */
export { preservedStore as store } from './preserved-console.ts';
export type { ConsoleState as RootState } from './console-state.ts';
export type AppDispatch = (typeof import('./preserved-console.ts').preservedStore)['dispatch'];
