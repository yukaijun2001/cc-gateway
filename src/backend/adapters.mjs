import { migrateState } from "./schema.mjs";
import { JsonStore, StoreError } from "./store.mjs";

function clone(value) {
  return value == null ? value : structuredClone(value);
}

function validateTableName(name) {
  const value = String(name || "backend_state");
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(value)) {
    throw new StoreError("invalid_table", `Invalid PostgreSQL table name: ${value}`);
  }
  return value;
}

async function loadPg() {
  try {
    return await import("pg");
  } catch (error) {
    throw new StoreError(
      "missing_dependency",
      "PostgreSQL persistence requires the optional 'pg' package; install dependencies before enabling PERSISTENCE_BACKEND=postgres",
      { cause: error?.message },
    );
  }
}

/**
 * Transactional PostgreSQL implementation of the same repository seam exposed
 * by JsonStore. State is stored as one JSONB document so the domain layer can
 * migrate from the local adapter without a schema rewrite. Row locking keeps
 * read-modify-write operations atomic across multiple app replicas.
 */
export class PostgresStore {
  constructor(connectionString, {
    seed = null,
    tableName = "backend_state",
    pool = null,
    poolOptions = {},
  } = {}) {
    if (!connectionString && !pool) throw new StoreError("missing_database_url", "DATABASE_URL is required for PostgreSQL persistence");
    this.connectionString = connectionString;
    this.seed = seed;
    this.tableName = validateTableName(tableName);
    this.pool = pool;
    this.poolOptions = poolOptions;
    this.loaded = false;
    this.initPromise = null;
  }

  async init() {
    if (this.loaded) return this;
    if (!this.initPromise) {
      this.initPromise = this.#initialize().catch((error) => {
        this.initPromise = null;
        throw error;
      });
    }
    return this.initPromise;
  }

  async #initialize() {
    if (!this.pool) {
      const { Pool } = await loadPg();
      this.pool = new Pool({ connectionString: this.connectionString, ...this.poolOptions });
    }
    const table = this.tableName;
    const client = await this.pool.connect();
    try {
      await client.query(`CREATE TABLE IF NOT EXISTS "${table}" (id SMALLINT PRIMARY KEY, state JSONB NOT NULL, updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW())`);
      await client.query("BEGIN");
      const current = await client.query(`SELECT state FROM "${table}" WHERE id = 1 FOR UPDATE`);
      if (current.rowCount === 0) {
        const raw = typeof this.seed === "function" ? await this.seed() : this.seed;
        const state = migrateState(raw && typeof raw === "object" ? raw : {});
        await client.query(`INSERT INTO "${table}" (id, state) VALUES (1, $1::jsonb)`, [JSON.stringify(state)]);
      } else {
        const parsed = current.rows[0].state;
        const originalVersion = parsed?.schema_version;
        const state = migrateState(parsed);
        if (originalVersion !== state.schema_version) {
          await client.query(`UPDATE "${table}" SET state = $1::jsonb, updated_at = NOW() WHERE id = 1`, [JSON.stringify(state)]);
        }
      }
      await client.query("COMMIT");
      this.loaded = true;
      return this;
    } catch (error) {
      await client.query("ROLLBACK").catch(() => undefined);
      throw this.#normalizeError(error);
    } finally {
      client.release();
    }
  }

  #normalizeError(error) {
    if (error instanceof StoreError) return error;
    if (error?.code === "42P01") return new StoreError("missing_table", error.message);
    if (error?.code === "28P01" || error?.code === "3D000") return new StoreError("database_auth", "PostgreSQL authentication or database selection failed", { cause: error.message });
    if (error?.code === "ECONNREFUSED" || error?.code === "ENOTFOUND") return new StoreError("database_unavailable", "PostgreSQL is unavailable", { cause: error.message });
    return error;
  }

  async #ready() {
    return this.loaded ? this : this.init();
  }

  async #readWithClient(client, { forUpdate = false } = {}) {
    const lock = forUpdate ? " FOR UPDATE" : "";
    const result = await client.query(`SELECT state FROM "${this.tableName}" WHERE id = 1${lock}`);
    if (result.rowCount === 0) throw new StoreError("missing_store", "PostgreSQL state row is missing");
    return migrateState(result.rows[0].state);
  }

  async read() {
    await this.#ready();
    const client = await this.pool.connect();
    try {
      return clone(await this.#readWithClient(client));
    } catch (error) {
      throw this.#normalizeError(error);
    } finally {
      client.release();
    }
  }

  async transact(mutator) {
    await this.#ready();
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      const working = await this.#readWithClient(client, { forUpdate: true });
      const result = await mutator(working);
      const nextState = migrateState(working);
      await client.query(`UPDATE "${this.tableName}" SET state = $1::jsonb, updated_at = NOW() WHERE id = 1`, [JSON.stringify(nextState)]);
      await client.query("COMMIT");
      return clone(result);
    } catch (error) {
      await client.query("ROLLBACK").catch(() => undefined);
      throw this.#normalizeError(error);
    } finally {
      client.release();
    }
  }

  async collection(name) {
    const state = await this.read();
    if (!Array.isArray(state[name])) throw new StoreError("unknown_collection", `Unknown collection: ${name}`);
    return clone(state[name]);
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
      state[name].push(clone(record));
      return clone(record);
    });
  }

  async update(name, id, updater) {
    return this.transact((state) => {
      if (!Array.isArray(state[name])) throw new StoreError("unknown_collection", `Unknown collection: ${name}`);
      const index = state[name].findIndex((item) => item.id === id);
      if (index < 0) throw new StoreError("not_found", `Record not found: ${id}`);
      const before = state[name][index];
      const next = typeof updater === "function" ? updater(clone(before)) : { ...before, ...updater };
      if (!next || typeof next !== "object") throw new StoreError("invalid_record", "Updater must return a record");
      state[name][index] = clone(next);
      return clone(next);
    });
  }

  async remove(name, id) {
    return this.transact((state) => {
      if (!Array.isArray(state[name])) throw new StoreError("unknown_collection", `Unknown collection: ${name}`);
      const index = state[name].findIndex((item) => item.id === id);
      if (index < 0) throw new StoreError("not_found", `Record not found: ${id}`);
      const [removed] = state[name].splice(index, 1);
      return clone(removed);
    });
  }

  async close() {
    if (this.pool && typeof this.pool.end === "function") await this.pool.end();
    this.loaded = false;
  }
}

/** A tiny optional Redis cache seam. It is deliberately not required by domain logic. */
export class RedisCache {
  constructor(url, { client = null, keyPrefix = "claude-console:", socket = {} } = {}) {
    if (!url && !client) throw new StoreError("missing_redis_url", "REDIS_URL is required for Redis caching");
    this.url = url;
    this.client = client;
    this.keyPrefix = keyPrefix;
    this.socket = socket;
    this.ready = false;
  }

  async init() {
    if (this.ready) return this;
    if (!this.client) {
      let redis;
      try { redis = await import("redis"); } catch (error) {
        throw new StoreError("missing_dependency", "Redis caching requires the optional 'redis' package; install dependencies before enabling REDIS_URL", { cause: error?.message });
      }
      this.client = redis.createClient({ url: this.url, socket: this.socket });
      this.client.on?.("error", () => undefined);
    }
    if (!this.client.isOpen) await this.client.connect();
    this.ready = true;
    return this;
  }

  #key(key) { return `${this.keyPrefix}${String(key)}`; }

  async get(key) {
    await this.init();
    const value = await this.client.get(this.#key(key));
    if (value == null) return null;
    try { return JSON.parse(value); } catch { return value; }
  }

  async set(key, value, ttlMs = 0) {
    await this.init();
    const encoded = typeof value === "string" ? value : JSON.stringify(value);
    const options = ttlMs > 0 ? { PX: Math.max(1, Math.floor(ttlMs)) } : undefined;
    await this.client.set(this.#key(key), encoded, options);
    return value;
  }

  async del(key) {
    await this.init();
    return this.client.del(this.#key(key));
  }

  async ping() {
    await this.init();
    return this.client.ping();
  }

  async close() {
    if (this.client?.isOpen) await this.client.quit();
    this.ready = false;
  }
}

export class NullCache {
  async init() { return this; }
  async get() { return null; }
  async set(_key, value) { return value; }
  async del() { return 0; }
  async ping() { return "PONG"; }
  async close() {}
}

export function createConfiguredStore({ dataFile, seed = null, env = process.env } = {}) {
  // STORAGE_BACKEND is the deployment-facing knob. Keep the explicit `json`
  // choice authoritative if DATABASE_URL is also present for another service.
  const backend = String(env.STORAGE_BACKEND || env.PERSISTENCE_BACKEND || (env.DATABASE_URL ? "postgres" : "json")).toLowerCase();
  if (["postgres", "postgresql", "pg"].includes(backend)) {
    return new PostgresStore(env.DATABASE_URL || env.POSTGRES_URL, {
      seed,
      tableName: env.POSTGRES_STATE_TABLE || "backend_state",
      poolOptions: {
        max: Number(env.POSTGRES_POOL_MAX || 10),
        idleTimeoutMillis: Number(env.POSTGRES_IDLE_TIMEOUT_MS || 30_000),
        connectionTimeoutMillis: Number(env.POSTGRES_CONNECT_TIMEOUT_MS || 5_000),
      },
    });
  }
  return new JsonStore(dataFile, { seed });
}

export function createConfiguredCache({ env = process.env } = {}) {
  if (!env.REDIS_URL) return new NullCache();
  return new RedisCache(env.REDIS_URL, {
    keyPrefix: env.REDIS_KEY_PREFIX || "claude-console:",
  });
}
