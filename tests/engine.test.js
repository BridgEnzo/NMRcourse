// Tests physiques du moteur : `npm test` (Node ≥ 18, aucune dépendance)
import assert from 'node:assert/strict';
import { run, DEFAULT_PARAMS, IDX, metric, compute2D, computeFID, spectrum, evalMs } from '../js/engine.js';
import { PRESETS } from '../js/sequences.js';

const P = id => PRESETS.find(p => p.id === id);
const params = id => ({ ...DEFAULT_PARAMS, ...P(id).params });
const close = (a, b, tol, msg) => assert.ok(Math.abs(a - b) < tol, `${msg}: ${a} ≠ ${b}`);
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('✓', name); };

test('90°x : Iz → −Iy', () => {
  const r = run(P('zg'), { ...params('zg'), T2I: 0, T1I: 0 });
  close(r.after[r.acqIdx].c[IDX.Iy], -1, 1e-6, 'Iy');
});

test('expressions de délai en J', () => {
  close(evalMs('1/(4J)', 125), 2, 1e-9, '1/(4J)');
  close(evalMs('12.5', 125), 12.5, 1e-9, 'ms');
  assert.ok(Number.isNaN(evalMs('alert(1)', 1)));
});

test('écho de Hahn : refocalisation de l\'inhomogénéité', () => {
  const p = { ...params('hahn'), T2I: 0, T1I: 0 };
  const r = run(P('hahn'), p);
  close(metric(r.after[r.acqIdx].c, r.d, P('hahn').events.at(-1)), 1, 0.02, 'écho');
});

test('INEPT : gain ≈ γH/γC et antiphase 2IzSy', () => {
  const p = { ...params('inept'), T1I: 0, T2I: 0, T1S: 0, T2S: 0, inhom: 0 };
  const r = run(P('inept'), p);
  const c = r.after[r.acqIdx].c;
  close(Math.abs(c[IDX.IzSy]), 1, 1e-6, '2IzSy');
  close(metric(c, r.d, P('inept').events.at(-1)), Math.hypot(1, 0.25145) / 0.25145, 1e-3, 'gain');
});

test('gradients autour d\'une 180° : refocalisation ; sans 180° : destruction', () => {
  const p = { ...params('gecho'), T1I: 0, T2I: 0 };
  const seq = P('gecho');
  const r = run(seq, p);
  close(metric(r.after[r.acqIdx].c, r.d, seq.events.at(-1)), 1, 1e-6, 'refocalisé');
  const seq2 = { events: seq.events.filter((e, i) => i !== 2) };
  const r2 = run(seq2, p);
  assert.ok(metric(r2.after[r2.acqIdx].c, r2.d, seq2.events.at(-1)) < 0.02, 'détruit');
});

test('t1ir : nul à T1·ln2', () => {
  const seq = P('t1ir'), p = { ...params('t1ir'), T2I: 0 };
  const s = { events: seq.events.map((e, i) => i === 2 ? { ...e, ms: String(p.T1I * Math.LN2 * 1000) } : e) };
  const r = run(s, p);
  assert.ok(metric(r.after[r.acqIdx].c, r.d, s.events.at(-1)) < 0.01);
});

test('spectre zg : raie positive à l\'offset', () => {
  const seq = P('zg'), p = params('zg');
  const r = run(seq, p);
  const sp = spectrum(computeFID(r.ens, p, seq.events.at(-1)), 0);
  let k = 0; sp.re.forEach((v, i) => { if (v > sp.re[k]) k = i; });
  close(sp.f[k], p.nuI, 1, 'fréquence');
  assert.ok(sp.re[k] > 0);
});

test('COSY 2D : diagonale et pics croisés', () => {
  const seq = P('cosy'), p = params('cosy');
  const r = compute2D(seq, p);
  const at = (f1, f2) => {
    const i = r.f1.reduce((b, v, k) => Math.abs(v - f1) < Math.abs(r.f1[b] - f1) ? k : b, 0);
    const j = r.f2.reduce((b, v, k) => Math.abs(v - f2) < Math.abs(r.f2[b] - f2) ? k : b, 0);
    let m = 0; for (let a = -3; a <= 3; a++) for (let b = -6; b <= 6; b++) m = Math.max(m, r.data[(i + a) * r.n2 + j + b] || 0);
    return m;
  };
  const mx = Math.max(...r.data);
  assert.ok(at(p.nuI, p.nuI) > 0.3 * mx, 'diagonale');
  assert.ok(at(p.nuS, p.nuI) > 0.3 * mx, 'pic croisé');
  assert.ok(at(p.nuI + 60, p.nuI) < 0.1 * mx, 'pas de pic parasite');
});

test('HSQC 2D : pic en (νC, νH)', () => {
  const seq = P('hsqc'), p = params('hsqc');
  const r = compute2D(seq, p);
  let best = 0, bi = 0, bj = 0;
  for (let i = 0; i < r.n1; i++) for (let j = 0; j < r.n2; j++) if (r.data[i * r.n2 + j] > best) { best = r.data[i * r.n2 + j]; bi = i; bj = j; }
  close(r.f1[bi], p.nuS, 5, 'F1');
  close(r.f2[bj], p.nuI, 3, 'F2');
});

test('toutes les séquences de la bibliothèque s\'exécutent', () => {
  for (const s of PRESETS) {
    const r = run(s, { ...DEFAULT_PARAMS, ...s.params }, { record: true });
    assert.ok(r.frames.length > 0, s.id);
  }
});

console.log(`\n${n} tests réussis`);
