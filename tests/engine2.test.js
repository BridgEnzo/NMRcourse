// Tests physiques du moteur à deux spins : `npm test` (Node ≥ 18, aucune dépendance)
import assert from 'node:assert/strict';
import { run, DEFAULT_PARAMS, IDX, metric } from '../js/engine2.js';

const close = (a, b, tol, msg) => assert.ok(Math.abs(a - b) < tol, `${msg}: ${a} ≠ ${b}`);
const P = { ...DEFAULT_PARAMS, mode: 'hetero', nucS: '13C', J: 140, T1I: 0, T2I: 0, T1S: 0, T2S: 0, inhom: 0 };
const pul = (ch, a, ph = 0, phS = ph) => ({ type: 'pulse', I: ch !== 'S' ? { angle: a, phase: ph } : null, S: ch !== 'I' ? { angle: a, phase: phS } : null });
const d = ms => ({ type: 'delay', ms });
const acq = (obs, dec = false) => ({ type: 'acq', obs, dec });
let n = 0; const test = (name, fn) => { fn(); n++; console.log('✓', name); };
const q = 250 / 140;

test('90°x : Iz → −Iy', () => {
  const r = run({ events: [pul('I', 90), acq('I')] }, P);
  close(r.after[r.acqIdx].c[IDX.Iy], -1, 1e-9, 'Iy');
});
test('INEPT : antiphase 2IzSy et gain ≈ γH/γC', () => {
  const seq = { events: [pul('I', 90), d(q), pul('IS', 180), d(q), pul('IS', 90, 90, 0), acq('S')] };
  const r = run(seq, P), c = r.after[r.acqIdx].c;
  close(Math.abs(c[IDX.IzSy]), 1, 1e-6, '2IzSy');
  close(metric(c, r.d, seq.events.at(-1)), Math.hypot(1, 0.25145) / 0.25145, 1e-3, 'gain');
});
test('INEPT refocalisé : signal en phase sous découplage', () => {
  const seq = { events: [pul('I', 90), d(q), pul('IS', 180), d(q), pul('IS', 90, 90, 0), d(q), pul('IS', 180), d(q), acq('S', true)] };
  const r = run(seq, P);
  assert.ok(metric(r.after[r.acqIdx].c, r.d, seq.events.at(-1)) > 3.9);
});
test('écho hétéronucléaire : 180° sur I seul refocalise J', () => {
  const seq = { events: [pul('I', 90), d(5), pul('I', 180), d(5), acq('I')] };
  const r = run(seq, P), c = r.after[r.acqIdx].c;
  close(Math.hypot(c[IDX.Ix], c[IDX.Iy]), 1, 1e-6, 'en phase');
});
test('gradient seul : détruit l\'aimantation transverse', () => {
  const seq = { events: [pul('I', 90), { type: 'grad', area: 1 }, acq('I')] };
  const r = run(seq, P);
  assert.ok(metric(r.after[r.acqIdx].c, r.d, seq.events.at(-1)) < 0.02);
});
console.log(`\n${n} tests réussis`);
