import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

// vite.config.js leaves out the weights that are not in its list.
test('every icon weight in the app is part of the build', () => {
  const root = new URL('../../', import.meta.url);
  const kept = readFileSync(new URL('vite.config.js', root), 'utf8').match(/WEIGHTS = \[([^\]]+)\]/)[1].match(/\w+/g);
  const used = globSync('src/**/*.jsx', { cwd: root }).flatMap((file) =>
    [...readFileSync(new URL(file.replaceAll('\\', '/'), root), 'utf8').matchAll(/weight=(?:"(\w+)"|\{([^}]+)\})/g)]
      .flatMap(([, name, code]) => (name ? [name] : [...code.matchAll(/'(thin|light|regular|bold|fill|duotone)'/g)].map((match) => match[1]))),
  );
  assert.ok(used.length > 10);
  assert.deepEqual([...new Set(used)].filter((name) => !kept.includes(name)), []);
});
