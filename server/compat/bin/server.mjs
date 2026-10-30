#!/usr/bin/env node
// Keep existing CLI and test entry points, but run the same Express application
// as the production Docker command. Build with npm --prefix server run build.
import { startServer } from "../../../dist/index.js";
await startServer();
