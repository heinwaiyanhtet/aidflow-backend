import { expect, test } from '@playwright/test';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { getTestEnvironment, projectRoot } from '../../scripts/test-env.mjs';

test('environment overrides select the independent frontend test database and port', () => {
  const env = getTestEnvironment({
    TEST_DATABASE_URL: 'postgresql://postgres:example@127.0.0.1:55432/impact_tracker_ui_test',
    TEST_API_PORT: '3102',
  });
  expect(env.port).toBe(3102);
  expect(env.baseURL).toBe('http://127.0.0.1:3102');
  expect(env.serverEnv.HOST).toBe('127.0.0.1');
  expect(env.serverEnv.PORT).toBe('3102');
  expect(env.serverEnv.DATABASE_URL).toBe('postgresql://postgres:example@127.0.0.1:55432/impact_tracker_ui_test');
});

for (const url of [
  'postgresql://postgres:example@remote.example/impact_tracker_api_test',
  'postgresql://postgres:example@127.0.0.1/impact_tracker_api_test?host=remote.example',
  'postgresql://postgres:example@127.0.0.1/impact_tracker_api_test?%68ost=remote.example',
  'postgresql://postgres:example@127.0.0.1/impact_tracker_api%5Ftest',
  'postgresql://postgres:example@127.0.0.1:55432/impact_tracker',
  'postgresql://postgres:example@127.0.0.1:55432/test_impact_tracker',
  'mysql://postgres:example@127.0.0.1:55432/impact_tracker_api_test',
  'invalid-url',
  '',
]) {
  test(`refuses unsafe test database configuration ${url.replace(/example/g, 'redacted')}`, () => {
    expect(() => getTestEnvironment({ TEST_DATABASE_URL: url })).toThrow();
  });
}

for (const port of ['3000oops', '0', '-1', '65536', '3101.5']) {
  test(`refuses invalid test API port ${port}`, () => {
    expect(() => getTestEnvironment({
      TEST_DATABASE_URL: 'postgresql://postgres:example@localhost/impact_tracker_api_test',
      TEST_API_PORT: port,
    })).toThrow('TEST_API_PORT must be an integer');
  });
}

test('launcher refuses an occupied port before trying to sync the database', async () => {
  const occupied = createServer();
  await new Promise<void>(resolve => occupied.listen(0, '127.0.0.1', resolve));
  const address = occupied.address();
  if (!address || typeof address === 'string') throw new Error('Expected a TCP test port');
  const child = spawn(process.execPath, ['scripts/test-server.mjs'], {
    cwd: projectRoot,
    env: {
      ...process.env,
      TEST_API_PORT: String(address.port),
      TEST_DATABASE_URL: 'postgresql://postgres:example@127.0.0.1:1/unreachable_test',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '';
  child.stdout.on('data', chunk => { output += chunk; });
  child.stderr.on('data', chunk => { output += chunk; });
  try {
    const code = await new Promise<number | null>((resolve, reject) => {
      child.once('error', reject);
      child.once('exit', resolve);
    });
    expect(code).not.toBe(0);
    expect(output).toContain(`Test API port ${address.port} is already occupied`);
    expect(output).not.toContain('schema sync failed');
  } finally {
    child.kill('SIGTERM');
    await new Promise<void>((resolve, reject) => occupied.close(error => error ? reject(error) : resolve()));
  }
});
