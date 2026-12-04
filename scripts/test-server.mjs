import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { getTestEnvironment, projectRoot } from './test-env.mjs';

const { port, serverEnv } = getTestEnvironment();

// Refuse an occupied port before doing any schema work; never reuse a development API.
await new Promise((resolve, reject) => {
  const probe = createServer();
  probe.once('error', () => reject(new Error(`Test API port ${port} is already occupied. Choose another TEST_API_PORT.`)));
  probe.listen(port, '127.0.0.1', () => probe.close(resolve));
});

const sync = spawn(process.execPath, ['node_modules/prisma/build/index.js', 'db', 'push', '--skip-generate'], {
  cwd: projectRoot,
  env: serverEnv,
  // Prisma errors can echo connection details. Keep credentials out of test output.
  stdio: 'ignore',
});
const syncCode = await new Promise((resolve, reject) => {
  sync.once('error', reject);
  sync.once('exit', resolve);
});
if (syncCode !== 0) {
  throw new Error('Test database schema sync failed. Check that the dedicated test database exists and PostgreSQL is running.');
}

const server = spawn(process.execPath, ['--import', 'tsx', 'index.ts'], {
  cwd: projectRoot,
  env: serverEnv,
  stdio: 'inherit',
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => server.kill(signal));
}
server.once('error', () => {
  console.error('Failed to launch the test API.');
  process.exitCode = 1;
});
server.once('exit', (code, signal) => {
  process.exitCode = code ?? (signal === 'SIGTERM' || signal === 'SIGINT' ? 0 : 1);
});
