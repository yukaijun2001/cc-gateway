import pg, { type Pool, type PoolConfig } from 'pg';

/** No credentials are embedded in source; production fails without DATABASE_URL. */
export function createDatabasePool(connectionString = process.env.DATABASE_URL, options: PoolConfig = {}): Pool {
  if (!connectionString) throw new Error('DATABASE_URL is required');
  return new pg.Pool({ connectionString, max: 10, idleTimeoutMillis: 30_000, connectionTimeoutMillis: 5_000, ...options });
}
