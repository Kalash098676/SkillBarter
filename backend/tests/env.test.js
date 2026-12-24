import assert from 'node:assert/strict';
import { test } from 'node:test';
import './helpers.js';

const { isSampleAccount, withHostDefaults } = await import('../src/config/env.js');

test('Render always runs in production mode, whatever was pasted there', () => {
  const pasted = { RENDER: 'true', NODE_ENV: 'development', TRUST_PROXY: '0' };
  assert.deepEqual(withHostDefaults(pasted), { RENDER: 'true', NODE_ENV: 'production', TRUST_PROXY: '1' });
  assert.equal(withHostDefaults({ RENDER: 'true', TRUST_PROXY: '3' }).TRUST_PROXY, '3');
  const local = { NODE_ENV: 'development', TRUST_PROXY: '0' };
  assert.deepEqual(withHostDefaults(local), local);
});

test('sample accounts are refused only in production', () => {
  assert.equal(isSampleAccount('admin@example.com', true), true);
  assert.equal(isSampleAccount('admin@example.com', false), false);
  assert.equal(isSampleAccount('asha@gmail.com', true), false);
});
