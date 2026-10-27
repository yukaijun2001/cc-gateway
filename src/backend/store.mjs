import { chmod, copyFile, mkdir, open, readFile, rename, stat, unlink, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { randomBytes } from "node:crypto";
import { ensureState, migrateState, nowIso } from "./schema.mjs";
import { normalizeSettingRow } from "./settings-defaults.mjs";

const LOCAL_QUEUES = new Map();

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function queueFor(filePath, operation) {
  const previous = LOCAL_QUEUES.get(filePath) || Promise.resolve();
  const current = previous.then(operation, operation);
  const queued = current.catch(() => undefined);
  LOCAL_QUEUES.set(filePath, queued);
  return current.finally(() => {
    if (LOCAL_QUEUES.get(filePath) === queued) LOCAL_QUEUES.delete(filePath);
  });
}

export class StoreError extends Error {
  constructor(code, message, details = undefined) {
    super(message);
    this.name = "StoreError";
    this.code = code;
    this.details = details;
  }
}

/**
 * Atomic JSON repository with one public persistence interface.  It hides
 * schema migration, backup/recovery and inter-process locking from callers.
 */
export class JsonStore {
  constructor(filePath, {
    seed = null,
    mode = 0o600,
    backupPath = `${filePath}.bak`,
    lockPath = `${filePath}.lock`,
    lockTimeoutMs = 10_000,
    lockRetryMs = 25,
    staleLockMs = 30_000,
  } = {}) {
    this.filePath = filePath;
    this.seed = seed;
    this.mode = mode;
    this.backupPath = backupPath;
    this.lockPath = lockPath;
    this.lockTimeoutMs = lockTimeoutMs;
    this.lockRetryMs = lockRetryMs;
    this.staleLockMs = staleLockMs;
    this.state = null;
    this.loaded = false;
    this.initPromise = null;
    this.recoveredFrom = null;
  }

  async init() {
    if (this.loaded) return this;
    if (!this.initPromise) {
      this.initPromise = mkdir(dirname(this.filePath), { recursive: true })
        .then(() => mkdir(dirname(this.lockPath), { recursive: true }))
        .then(() => mkdir(dirname(this.backupPath), { recursive: true }))
        .then(() => queueFor(this.filePath, () => this.#withLock(async () => {
        if (this.loaded) return this;
        const loaded = await this.#loadRecoverableState();
        if (loaded) {
          this.state = loaded.state;
          this.recoveredFrom = loaded.source === "backup" ? this.backupPath : null;
          if (loaded.source === "backup" || loaded.migrated || loaded.repaired) {
            await this.#persist({ backup: loaded.source === "primary" && loaded.migrated });
          }
        } else {
          const seeded = typeof this.seed === "function" ? await this.seed() : this.seed;
          this.state = migrateState(seeded && typeof seeded === "object" ? seeded : {});
          await this.#persist({ backup: false });
        }
        this.loaded = true;
        return this;
        })))
        .catch((error) => {
          this.initPromise = null;
          throw error;
        });
    }
    return this.initPromise;
  }

  async #ready() {
    return this.loaded ? this : this.init();
  }

  async #parseFile(filePath) {
    try {
      const raw = await readFile(filePath, "utf8");
      const parsed = JSON.parse(raw);
      const originalVersion = parsed?.schema_version;
      const state = migrateState(parsed);
      // `ensureState` repairs scalar settings that were persisted as objects.
      // Persist the repair once so the file stops carrying unusable values.
      const repaired = Array.isArray(parsed?.settings)
        && parsed.settings.some((row) => normalizeSettingRow(row)?.value !== row?.value);
      return { state, migrated: originalVersion !== state.schema_version, repaired };
    } catch (error) {
      if (error?.code === "ENOENT") return null;
      throw error;
    }
  }

  async #loadRecoverableState() {
    let primaryError = null;
    try {
      const primary = await this.#parseFile(this.filePath);
      if (primary) return { ...primary, source: "primary" };
    } catch (error) {
      if (error?.code === "schema_too_new" || error?.code === "missing_migration") {
        throw new StoreError(error.code, error.message, error.details);
      }
      primaryError = error;
    }

    try {
      const backup = await this.#parseFile(this.backupPath);
      if (backup) return { ...backup, source: "backup" };
    } catch (backupError) {
      if (backupError?.code === "schema_too_new" || backupError?.code === "missing_migration") {
        throw new StoreError(backupError.code, backupError.message, backupError.details);
      }
      if (!primaryError) {
        throw new StoreError("corrupt_backup", "Backup state file is unreadable and primary state file is missing", {
          backup: backupError.message,
        });
      }
      throw new StoreError("corrupt_store", "Primary and backup state files are unreadable", {
        primary: primaryError?.message,
        backup: backupError.message,
      });
    }

    if (primaryError) {
      throw new StoreError("corrupt_store", "Primary state file is unreadable and no backup exists", {
        primary: primaryError.message,
      });
    }
    return null;
  }

  async #persist({ backup = true } = {}) {
    this.state = ensureState({ ...this.state, updated_at: nowIso() });
    const payload = JSON.stringify(this.state, null, 2) + "\n";
    const suffix = `${process.pid}.${Date.now()}.${randomBytes(4).toString("hex")}`;
    const temp = `${this.filePath}.${suffix}.tmp`;
    let backupTemp = null;
    try {
      if (backup) {
        try {
          backupTemp = `${this.backupPath}.${suffix}.tmp`;
          await copyFile(this.filePath, backupTemp);
          await chmod(backupTemp, this.mode);
          await rename(backupTemp, this.backupPath);
          backupTemp = null;
          await chmod(this.backupPath, this.mode);
        } catch (error) {
          const missingPrimary = error?.code === "ENOENT" && error?.path === this.filePath;
          if (!missingPrimary) throw error;
        }
      }
      await writeFile(temp, payload, { encoding: "utf8", mode: this.mode, flag: "wx" });
      await rename(temp, this.filePath);
    } finally {
      await unlink(temp).catch((error) => {
        if (error?.code !== "ENOENT") throw error;
      });
      if (backupTemp) {
        await unlink(backupTemp).catch((error) => {
          if (error?.code !== "ENOENT") throw error;
        });
      }
    }
  }

  async #acquireLock() {
    const startedAt = Date.now();
    for (;;) {
      try {
        const token = randomBytes(16).toString("hex");
        const handle = await open(this.lockPath, "wx", this.mode);
        try {
          await handle.writeFile(JSON.stringify({ pid: process.pid, token, created_at: nowIso() }) + "\n");
          return { handle, token };
        } catch (writeError) {
          await handle.close().catch(() => undefined);
          await unlink(this.lockPath).catch(() => undefined);
          throw writeError;
        }
      } catch (error) {
        if (error?.code !== "EEXIST") throw error;
        try {
          const info = await stat(this.lockPath);
          if (Date.now() - info.mtimeMs > this.staleLockMs) {
            let ownerPid = null;
            try {
              const metadata = JSON.parse(await readFile(this.lockPath, "utf8"));
              ownerPid = Number(metadata?.pid);
            } catch {
              // A truncated stale lock is recoverable.
            }
            let ownerAlive = false;
            if (Number.isSafeInteger(ownerPid) && ownerPid > 0) {
              try {
                process.kill(ownerPid, 0);
                ownerAlive = true;
              } catch (probeError) {
                ownerAlive = probeError?.code !== "ESRCH";
              }
            }
            if (!ownerAlive) {
              await unlink(this.lockPath);
              continue;
            }
          }
        } catch (statError) {
          if (statError?.code === "ENOENT") continue;
          throw statError;
        }
        if (Date.now() - startedAt >= this.lockTimeoutMs) {
          throw new StoreError("lock_timeout", `Timed out waiting for store lock: ${this.lockPath}`, {
            lock_path: this.lockPath,
            timeout_ms: this.lockTimeoutMs,
          });
        }
        await sleep(this.lockRetryMs);
      }
    }
  }

  async #withLock(operation) {
    const lock = await this.#acquireLock();
    try {
      return await operation();
    } finally {
      await lock.handle.close().catch(() => undefined);
      try {
        const current = JSON.parse(await readFile(this.lockPath, "utf8"));
        if (current?.token === lock.token) await unlink(this.lockPath);
      } catch (error) {
        if (error?.code !== "ENOENT") throw error;
      }
    }
  }

  async read() {
    await this.#ready();
    return queueFor(this.filePath, () => this.#withLock(async () => {
      const loaded = await this.#loadRecoverableState();
      if (!loaded) throw new StoreError("missing_store", `State file disappeared: ${this.filePath}`);
      this.state = loaded.state;
      if (loaded.source === "backup" || loaded.migrated || loaded.repaired) {
        this.recoveredFrom = loaded.source === "backup" ? this.backupPath : this.recoveredFrom;
        await this.#persist({ backup: loaded.source === "primary" && (loaded.migrated || loaded.repaired) });
      }
      return structuredClone(this.state);
    }));
  }

  async transact(mutator) {
    await this.#ready();
    return queueFor(this.filePath, () => this.#withLock(async () => {
      const loaded = await this.#loadRecoverableState();
      if (!loaded) throw new StoreError("missing_store", `State file disappeared: ${this.filePath}`);
      this.recoveredFrom = loaded.source === "backup" ? this.backupPath : this.recoveredFrom;
      const working = structuredClone(loaded.state);
      const result = await mutator(working);
      const nextState = migrateState(working);
      const previousState = this.state;
      this.state = nextState;
      try {
        await this.#persist();
      } catch (error) {
        this.state = previousState;
        throw error;
      }
      return result;
    }));
  }

  async collection(name) {
    const state = await this.read();
    if (!Array.isArray(state[name])) throw new StoreError("unknown_collection", `Unknown collection: ${name}`);
    return structuredClone(state[name]);
  }

  async find(name, predicate = () => true) {
    return (await this.collection(name)).filter(predicate);
  }

  async get(name, id) {
    return (await this.collection(name)).find((record) => record.id === id) || null;
  }

  async insert(name, record) {
    return this.transact((state) => {
      if (!Array.isArray(state[name])) throw new StoreError("unknown_collection", `Unknown collection: ${name}`);
      if (!record?.id) throw new StoreError("invalid_record", "A record id is required");
      if (state[name].some((item) => item.id === record.id)) throw new StoreError("duplicate_id", `Record already exists: ${record.id}`);
      state[name].push(structuredClone(record));
      return structuredClone(record);
    });
  }

  async update(name, id, updater) {
    return this.transact((state) => {
      if (!Array.isArray(state[name])) throw new StoreError("unknown_collection", `Unknown collection: ${name}`);
      const index = state[name].findIndex((item) => item.id === id);
      if (index < 0) throw new StoreError("not_found", `Record not found: ${id}`);
      const before = state[name][index];
      const next = typeof updater === "function" ? updater(structuredClone(before)) : { ...before, ...updater };
      if (!next || typeof next !== "object") throw new StoreError("invalid_record", "Updater must return a record");
      state[name][index] = structuredClone(next);
      return structuredClone(next);
    });
  }

  async remove(name, id) {
    return this.transact((state) => {
      if (!Array.isArray(state[name])) throw new StoreError("unknown_collection", `Unknown collection: ${name}`);
      const index = state[name].findIndex((item) => item.id === id);
      if (index < 0) throw new StoreError("not_found", `Record not found: ${id}`);
      const [removed] = state[name].splice(index, 1);
      return structuredClone(removed);
    });
  }
}
