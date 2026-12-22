// Tests physiques des parties « Découvrir » et « L'appareil » : npm test
import assert from 'node:assert/strict';
import { SHIMS, champBobine, carte, raie } from '../js/appareil/champ.js';
import { spectreExact, raiesMolecule } from '../js/decouvrir/physique.js';
import { MOL } from '../js/decouvrir/molecules.js';
import { EXP, somme, phaseScan, sinc, diffusion, tours, RC } from '../js/ch/phases.js';
let n = 0; const test = (t, f) => { f(); n++; console.log('✓', t); };
const S = Array.from({ length: 300 }, (_, i) => { const c = 1 - 2 * (i + 0.5) / 300, s = Math.sqrt(1 - c * c), f = i * 2.399963; return [0.25 * s * Math.cos(f), 0.25 * s * Math.sin(f), 0.25 * c]; });
for (const s of SHIMS) test(`bobine ${s.n} : le champ de Biot–Savart a la forme de l'harmonique ${s.n} (corrélation > 0,99)`, () => {
  const b = S.map(p => champBobine(s.id, ...p)), h = S.map(p => s.f(...p)), m = a => a.reduce((x, y) => x + y) / a.length, B = m(b), Hh = m(h);
  let c = 0, u = 0, v = 0; b.forEach((x, i) => { c += (x - B) * (h[i] - Hh); u += (x - B) ** 2; v += (h[i] - Hh) ** 2; }); assert.ok(c / Math.sqrt(u * v) > 0.99);
});
test('shims : champ uniforme → raie parfaite ; défaut → raie plus basse', () => { assert.ok(Math.max(...raie(carte([0, 0, 0]))) > 0.99); assert.ok(Math.max(...raie(carte([5, 3, 0]))) < 0.3); });
test('système AB : fréquences et intensités exactes', () => { const r = spectreExact([6, -6], [[0, 10], [10, 0]]), D = Math.hypot(12, 10); assert.ok(Math.abs(r[0][0] + (D + 10) / 2) < 1e-6 && Math.abs(r[0][1] - (1 - 10 / D) / 2) < 1e-6); });
test('chaque molécule : intensité totale = nombre d\'hydrogènes', () => { for (const m of Object.values(MOL)) { const t = raiesMolecule(m, 400).reduce((a, r) => a + r[1], 0); assert.ok(Math.abs(t - m.at.filter(a => a[0] === 'H').length) < 0.02, m.id); } });
for (const [k, e] of Object.entries(EXP)) test(`cycle ${e.n} : signal voulu gardé, artefacts annulés`, () => { const v = e.comps.map((_, i) => Math.hypot(...somme(e, e.ph, e.rec, i, e.rec.length))), w = k === 'dqf' ? 2 : 1; v.forEach((x, i) => assert.ok(Math.abs(x - (i < w ? 1 : 0)) < 1e-9, `${e.comps[i].n} : ${x}`)); assert.equal(phaseScan(e, e.ph, e.rec, 0, 1), 0); });
test('sans cyclage, tous les artefacts restent', () => { const e = EXP.exorcycle, z = [0, 0, 0, 0]; e.comps.forEach((_, i) => assert.ok(Math.abs(Math.hypot(...somme(e, [z, z], z, i, 4)) - 1) < 1e-9)); });
test('gradients : 30 G/cm × 1 ms ≈ 255 tours sur 2 cm ; rapport ¹H/¹³C ≈ 4', () => { assert.ok(Math.abs(tours(0.3, 0.001) - 255.5) < 0.5); assert.ok(Math.abs(1 / RC - 3.977) < 0.01); assert.equal(sinc(0), 1); assert.ok(sinc(3) < 1e-9); });
test('diffusion (Stejskal–Tanner) : eau à 20 G/cm, δ = 2 ms, Δ = 100 ms → 7 %', () => assert.ok(Math.abs(diffusion(2.3e-9, 0.2, 0.002, 0.1) - 0.0734) < 0.003));
console.log(`\n${n} tests réussis`);
