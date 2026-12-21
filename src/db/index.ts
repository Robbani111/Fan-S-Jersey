import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: Pool | undefined;
}

export const createPool = () => {
  if (!global._postgresPool) {
    const host = (process.env['SQL_HOST'] || '').trim();
    const user = (process.env['SQL_USER'] || '').trim();
    const password = (process.env['SQL_PASSWORD'] || '').trim();
    const database = (process.env['SQL_DB_NAME'] || '').trim();
    const isUnixSocket = host.startsWith('/');
    const useSsl = Boolean(host && !isUnixSocket && host !== 'localhost' && host !== '127.0.0.1');

    global._postgresPool = new Pool({
      host,
      user,
      password,
      database,
      max: process.env['VERCEL'] ? 5 : 10,
      idleTimeoutMillis: process.env['VERCEL'] ? 10000 : 30000,
      connectionTimeoutMillis: 15000,
      ...(useSsl ? { ssl: { rejectUnauthorized: true } } : {}),
    });

    global._postgresPool.on('error', (err) => {
      console.error('Unexpected error on idle SQL pool client:', err);
    });
  }
  return global._postgresPool;
};

const pool = createPool();
export const db = drizzle(pool, { schema });
