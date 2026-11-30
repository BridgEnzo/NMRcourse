// Tests physiques du moteur à deux spins : `npm test` (Node ≥ 18, aucune dépendance)
import assert from 'node:assert/strict';
import { run, DEFAULT_PARAMS, IDX, metric, compute2D, cycledFID, cycleLength, spectrum } from '../js/engine2.js';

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
// HSQC : un pic à (F1 = ν(¹³C), F2 = ν(¹H)) ; sans 180° ¹H au milieu de t₁, doublet J en F1
const P2 = { ...P, nuI: 30, nuS: -20, nSlices: 1 };
const t1 = f => ({ type: 't1', frac: f });
const hsqc = mid => ({ events: [pul('I', 90), d(q), pul('IS', 180), d(q), pul('IS', 90, 90, 0),
  ...(mid ? [t1(0.5), pul('I', 180), t1(0.5)] : [t1(1)]), pul('IS', 90), d(q), pul('IS', 180), d(q), acq('I', true)] });
const peaks = r => { // maxima locaux au-dessus de 30 % du maximum, triés par F1
  const { data, n1, n2, f1, f2 } = r; let mx = 0; data.forEach(v => { if (v > mx) mx = v; });
  const out = [];
  for (let k = 1; k < n1 - 1; k++) for (let j = 1; j < n2 - 1; j++) {
    const v = data[k * n2 + j];
    if (v > 0.3 * mx && v >= data[(k - 1) * n2 + j] && v >= data[(k + 1) * n2 + j] && v >= data[k * n2 + j - 1] && v >= data[k * n2 + j + 1]) out.push([f1[k], f2[j]]);
  }
  out.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return out.filter((p, i) => !i || Math.abs(p[0] - out[i - 1][0]) > 5 || Math.abs(p[1] - out[i - 1][1]) > 3); // sommets plats : un seul pic
};
test('HSQC 2D : corrélation à (ν¹³C, ν¹H)', () => {
  const r = compute2D(hsqc(true), P2, { ni: 64, N2: 512, apod: true });
  assert.equal(r.f1Spin, 'S');
  const pk = peaks(r);
  assert.equal(pk.length, 1, 'un seul pic');
  close(pk[0][0], -20, r.sw1 / 128 + 0.5, 'F1'); close(pk[0][1], 30, 2, 'F2');
});
test('HSQC 2D sans 180° ¹H en t₁ : doublet ±J/2 en F1', () => {
  const r = compute2D(hsqc(false), P2, { ni: 64, N2: 512, apod: true });
  const pk = peaks(r);
  assert.equal(pk.length, 2, 'deux pics');
  close(pk[0][0], -20 - 70, r.sw1 / 128 + 0.5, 'F1 bas'); close(pk[1][0], -20 + 70, r.sw1 / 128 + 0.5, 'F1 haut');
});
test('COSY (AX) : diagonale et pics croisés ; sans mélange, diagonale seule', () => {
  const PA = { ...P, mode: 'homo', nuI: 60, nuS: -60, J: 10, T1I: 0, T2I: 0.5, T1S: 0, T2S: 0.5, nSlices: 1 };
  const p90 = { type: 'pulse', I: { angle: 90, phase: 0 }, S: null }, a = { type: 'acq', obs: 'I', dec: false };
  const quad = (r, F1, F2) => { // max dans la zone ±8 Hz autour de (F1, F2), relatif au max global
    let m = 0, g = 0; for (let k = 0; k < r.n1; k++) for (let j = 0; j < r.n2; j++) {
      const v = r.data[k * r.n2 + j]; g = Math.max(g, v);
      if (Math.abs(r.f1[k] - F1) < 8 && Math.abs(r.f2[j] - F2) < 8) m = Math.max(m, v);
    } return m / g;
  };
  const cosy = compute2D({ events: [p90, t1(1), p90, a] }, PA, { apod: true });
  assert.equal(cosy.f1Spin, 'I');
  for (const [f1, f2] of [[60, 60], [-60, -60], [60, -60], [-60, 60]]) assert.ok(quad(cosy, f1, f2) > 0.3, `pic en (${f1}, ${f2})`);
  const diag = compute2D({ events: [p90, t1(1), a] }, PA, { apod: true });
  assert.ok(quad(diag, 60, -60) < 0.05 && quad(diag, -60, 60) < 0.05, 'pas de pic croisé sans mélange');
});
test('cyclage : CYCLOPS additionne, récepteur opposé annule, PPCM des listes', () => {
  const PH = { ...P, nSlices: 1, inhom: 0 };
  const seq = (pc, rc) => ({ events: [{ type: 'pulse', I: { angle: 90, phase: 0, cyc: pc }, S: null }, { type: 'acq', obs: 'I', dec: true, phase: 0, rcyc: rc }] });
  const peak = sq => Math.max(...spectrum(cycledFID(sq, PH, 512).fid, 0, 2).re.map(Math.abs));
  const ref = peak(seq());
  close(peak(seq([0, 1, 2, 3], [0, 1, 2, 3])) / ref, 1, 1e-6, 'CYCLOPS');
  assert.ok(peak(seq([0, 1, 2, 3], [0, 3, 2, 1])) / ref < 1e-6, 'récepteur à contresens');
  assert.equal(cycleLength(seq([0, 2], [0, 1, 2])), 6);
});
test('INEPT cyclé (φ1 = 0 2, ph31 = 0 2) : raies ¹³C symétriques', () => {
  const PI = { ...P, nSlices: 1, inhom: 0 };
  const sq = c => ({ events: [{ type: 'pulse', I: { angle: 90, phase: 0, cyc: c }, S: null }, d(q), pul('IS', 180), d(q), pul('IS', 90, 90, 0), { type: 'acq', obs: 'S', dec: false, phase: 0, rcyc: c }] });
  const lines = s => { const sp = spectrum(cycledFID(s, PI, 512).fid, 0, 2); let lo = 0, hi = 0; sp.re.forEach((v, k) => { if (sp.f[k] < -20) { if (Math.abs(v) > Math.abs(lo)) lo = v; } else if (Math.abs(v) > Math.abs(hi)) hi = v; }); return [lo, hi]; };
  const [a, b] = lines(sq()), [c, e] = lines(sq([0, 2]));
  assert.ok(Math.abs(Math.abs(a) - Math.abs(b)) > 0.2 * Math.abs(a), 'sans cyclage : asymétrique (¹³C naturel)');
  close(Math.abs(c) / Math.abs(e), 1, 0.02, 'avec cyclage : symétrique');
  assert.ok(c * e < 0, 'antiphase');
});
console.log(`\n${n} tests réussis`);
