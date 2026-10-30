import { pathToFileURL } from "node:url";
import path from "node:path";
export * from "../../server/dist/runtime/log-indexer.js";
import { runLogIndexer } from "../../server/dist/runtime/log-indexer.js";
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) await runLogIndexer();
