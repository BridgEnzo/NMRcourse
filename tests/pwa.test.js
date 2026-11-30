// L'application installable : manifeste valide, icônes présentes, cache du service worker à jour.
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { listFiles, render } from '../tools/precache.mjs';

const root = new URL('..', import.meta.url).pathname;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('✓', name); };

test('manifeste : champs requis et icônes existantes', () => {
  const m = JSON.parse(readFileSync(root + 'manifest.webmanifest', 'utf8'));
  for (const k of ['name', 'short_name', 'start_url', 'display', 'icons']) assert.ok(m[k], k);
  assert.ok(m.icons.some(i => i.sizes === '192x192') && m.icons.some(i => i.sizes === '512x512'), 'icônes 192 et 512');
  for (const i of m.icons) assert.ok(existsSync(root + i.src), i.src);
});
test('sw.js : liste et version à jour (sinon : npm run precache)', () => {
  const sw = readFileSync(root + 'sw.js', 'utf8');
  assert.ok(sw.startsWith(render(listFiles())), 'sw.js est périmé : lance « npm run precache »');
});
test('index.html : manifeste, icône Apple et module d\'installation', () => {
  const h = readFileSync(root + 'index.html', 'utf8');
  assert.match(h, /rel="manifest" href="manifest.webmanifest"/);
  assert.match(h, /apple-touch-icon/);
  assert.ok(existsSync(root + 'js/pwa.js'));
});
console.log(`\n${n} tests réussis`);
