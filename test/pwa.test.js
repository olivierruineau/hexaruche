import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';

const root = new URL('../', import.meta.url);

test('le cache hors ligne contient tous les fichiers du jeu', () => {
  const sw = readFileSync(new URL('sw.js', root), 'utf8');
  const listed = [...sw.matchAll(/^ {2}'(.+)',$/gm)].map((m) => m[1]).filter((f) => f !== './');
  for (const file of listed) assert.ok(existsSync(new URL(file, root)), file);
  for (const file of readdirSync(new URL('src', root))) assert.ok(listed.includes(`src/${file}`), file);
});
