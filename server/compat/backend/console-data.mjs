// Compatibility entry kept for the legacy backend graph. The canonical
// implementation lives in the strict TypeScript domain module; production
// starts after `server` has been built, so this follows the same dist-shim
// convention as the migrated services.
export * from '../../dist/domain/console-data.js';
