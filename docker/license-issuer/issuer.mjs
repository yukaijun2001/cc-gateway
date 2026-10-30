// Compatibility CLI/module entry; implementation is built from src/issuer.ts.
export * from './dist/issuer.js';
import { runIssuerCli } from './dist/issuer.js';
if (import.meta.url === `file://${process.argv[1]}`) runIssuerCli();
