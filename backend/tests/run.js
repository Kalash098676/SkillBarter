// npm test: starts one temporary MongoDB and runs every test file against it in
// parallel. Each file uses its own database, so they cannot disturb each other.
import { spawn } from 'node:child_process';
import { createReplSet } from './helpers.js';

const replSet = await createReplSet();
const child = spawn(process.execPath, ['--test', 'tests/**/*.test.js'], {
  stdio: 'inherit',
  env: { ...process.env, TEST_MONGO_URI: replSet.getUri() },
});
child.on('exit', async (code) => {
  await replSet.stop();
  process.exit(code ?? 1);
});
