// Régénère la liste des fichiers mis en cache par sw.js et sa version (empreinte du contenu).
// À lancer après tout ajout ou modification de fichier : npm run precache
// (un test vérifie que la liste est à jour).
import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, relative } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const SKIP = new Set(['.git', '.github', 'node_modules', 'tests', 'tools', 'docs', 'sw.js', 'README.md', 'package.json', 'package-lock.json', 'LICENSE', '.gitignore']);
const KEEP = /\.(html|js|css|webmanifest|png|svg|woff2)$/;

export function listFiles(dir = ROOT) {
  const out = [];
  for (const name of readdirSync(dir).sort()) {
    if (SKIP.has(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...listFiles(p));
    else if (KEEP.test(name)) out.push(relative(ROOT, p));
  }
  return out;
}
export function version(files) {
  const h = createHash('sha256');
  for (const f of files) { h.update(f); h.update(readFileSync(join(ROOT, f))); }
  return h.digest('hex').slice(0, 12);
}
export function render(files) {
  const list = ['./', ...files.map(f => './' + f)];
  return `// Généré par tools/precache.mjs : ne pas modifier à la main.\nconst VERSION = '${version(files)}';\nconst PRECACHE = ${JSON.stringify(list, null, 2)};\n`;
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const sw = readFileSync(join(ROOT, 'sw.js'), 'utf8');
  const head = render(listFiles());
  const body = sw.slice(sw.indexOf('// ---- fin de la partie générée ----'));
  writeFileSync(join(ROOT, 'sw.js'), head + body);
  console.log('sw.js à jour :', listFiles().length, 'fichiers');
}
