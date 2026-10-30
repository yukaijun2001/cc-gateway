#!/usr/bin/env node
import { JsonStore } from "../domain/store.js";

const [file, prefix = "worker", countRaw = "1"] = process.argv.slice(2);
const count = Number(countRaw);
if (!file || !Number.isSafeInteger(count) || count < 1) process.exitCode = 2;
else {
  const store = await new JsonStore(file).init();
  for (let index = 0; index < count; index += 1) {
    await store.insert("settings", { id: `${prefix}-${index}`, value: index });
  }
}
