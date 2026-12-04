import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';

export const projectRoot = fileURLToPath(new URL('../', import.meta.url));

export function getTestEnvironment(overrides = process.env) {
  const envFile = new URL('../.env.test.local', import.meta.url);
  const local = existsSync(envFile) ? parseEnv(readFileSync(envFile, 'utf8')) : {};
  const env = { ...local, ...overrides };
  if (!env.TEST_DATABASE_URL) {
    throw new Error('Set TEST_DATABASE_URL in .env.test.local or the environment. Development DATABASE_URL is never used.');
  }

  let database;
  try {
    database = new URL(env.TEST_DATABASE_URL);
  } catch {
    throw new Error('TEST_DATABASE_URL must be a valid local PostgreSQL URL.');
  }
  const databaseName = database.pathname.slice(1);
  if (!['postgres:', 'postgresql:'].includes(database.protocol)
      || !['localhost', '127.0.0.1', '[::1]'].includes(database.hostname)
      || database.searchParams.has('host')
      || !/^[a-zA-Z0-9_-]+_test$/.test(databaseName)) {
    throw new Error('Tests require PostgreSQL on localhost, no host query override, and a dedicated database name ending in _test.');
  }
  const portValue = env.TEST_API_PORT ?? '3101';
  if (!/^\d+$/.test(portValue) || Number(portValue) < 1024 || Number(portValue) > 65535) {
    throw new Error('TEST_API_PORT must be an integer between 1024 and 65535.');
  }

  return {
    databaseURL: env.TEST_DATABASE_URL,
    port: Number(portValue),
    baseURL: `http://127.0.0.1:${Number(portValue)}`,
    serverEnv: {
      ...process.env,
      DATABASE_URL: env.TEST_DATABASE_URL,
      HOST: '127.0.0.1',
      PORT: portValue,
      NODE_ENV: 'test',
    },
  };
}
