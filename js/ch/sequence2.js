import { $, C, H, nf, nt, col, tex, sphere, dragView, plot, slider, coalesce, setup, dash, text } from '../core.js';
import { seqDiagram, pickable } from '../diagram.js';
import { hashParts, writeHash, queryString, shareURL, store, stored, parseQuery, encPhase, decPhase, num, undoStack, chipControls, blockOpsHTML, wireBlockOps, undoKeys, copyLink } from '../seqedit.js';
import { run, computeFID, spectrum, referenceSequence, observables, metric, compute2D, cycleLength, resolveStep, cycledFID, BASIS, IDX, FRAME_STRIDE, DEFAULT_PARAMS } from '../engine2.js';

// ---------------------------------------------------------------------
//  Constructeur à deux spins : ¹H–¹³C (CH, hétéronucléaire) ou ¹H–¹H (AX,
//  homonucléaire faiblement couplé). Matrice densité 4×4 exacte.
// ---------------------------------------------------------------------
const PH = { 0: 'x', 90: 'y', 180: '−x', 270: '−y' };
const phn = p => PH[((p % 360) + 360) % 360] ?? p + '°';
const pul = (ch, a, ph = 0, phS = 0) => ({ type: 'pulse', I: ch !== 'S' ? { angle: a, phase: ph } : null, S: ch !== 'I' ? { angle: a, phase: ch === 'IS' ? phS : ph } : null });
const del = ms => ({ type: 'delay', ms });
const grd = a => ({ type: 'grad', area: a });
const acq = (obs, dec) => ({ type: 'acq', obs, dec, phase: 0 });
const t1b = (frac = 1) => ({ type: 't1', frac });
// cyclage de phase (notation Bruker : 0 = x, 1 = y, 2 = −x, 3 = −y)
const cy = (e, l, ch = 'I') => { e[ch].cyc = l; return e; };
const rc = (e, l) => { e.rcyc = l; return e; };
const PHL = { x: 0, y: 1, '-x': 2, '-y': 3, '−x': 2, '−y': 3 };
/** « 0 2 », « 0,2 », « x -x » → [0, 2] ; '' → null ; invalide → undefined */
function parseCyc(str) {
  const t = String(str).trim(); if (!t) return null;
  const parts = t.split(/[\s,;]+/).filter(Boolean);
  const out = parts.map(p => /^[0-3]$/.test(p) ? +p : PHL[p.toLowerCase()]);
  return out.length <= 16 && out.every(v => v !== undefined) ? out : undefined;
}
const cycStr = l => l.join(' ');
const q = J => J > 0 ? +(250 / J).toFixed(3) : 1;
const PRESETS = {
  'INEPT': J => [pul('I', 90, 0), del(q(J)), pul('IS', 180, 0, 0), del(q(J)), pul('IS', 90, 90, 0), acq('S', false)],
  'INEPT refocalisé (découplé)': J => [pul('I', 90, 0), del(q(J)), pul('IS', 180, 0, 0), del(q(J)), pul('IS', 90, 90, 0), del(q(J)), pul('IS', 180, 0, 0), del(q(J)), acq('S', true)],
  '90° directe sur ¹³C': () => [pul('S', 90, 0), acq('S', false)],
  'INEPT puis retour (type HSQC, t₁ = 0)': J => [pul('I', 90, 0), del(q(J)), pul('IS', 180, 0, 0), del(q(J)), pul('IS', 90, 90, 0), pul('IS', 90, 0, 0), del(q(J)), pul('IS', 180, 0, 0), del(q(J)), acq('I', true)],
  'HSQC (carte 2D)': J => [pul('I', 90, 0), del(q(J)), pul('IS', 180, 0, 0), del(q(J)), pul('IS', 90, 90, 0), t1b(0.5), pul('I', 180, 0), t1b(0.5), pul('IS', 90, 0, 0), del(q(J)), pul('IS', 180, 0, 0), del(q(J)), acq('I', true)],
  'INEPT + cyclage de phase (¹³C naturel supprimé)': J => [cy(pul('I', 90, 0), [0, 2]), del(q(J)), pul('IS', 180, 0, 0), del(q(J)), pul('IS', 90, 90, 0), rc(acq('S', false), [0, 2])],
  'Filtre ¹³C par gradients': J => [pul('I', 90, 0), del(q(J)), pul('IS', 180, 0, 0), del(q(J)), pul('IS', 90, 90, 0), grd(1), pul('IS', 90, 0, 0), del(q(J)), pul('IS', 180, 0, 0), del(q(J)), acq('I', true)],
};
// AX : Δν = 120 Hz ≫ J = 10 Hz, le couplage faible du moteur est justifié
const PRESETS_HOMO = {
  'COSY': () => [pul('I', 90, 0), t1b(1), pul('I', 90, 0), acq('I', false)],
  'COSY + cyclage (pics axiaux supprimés)': () => [cy(pul('I', 90, 0), [0, 2]), t1b(1), pul('I', 90, 0), rc(acq('I', false), [0, 2])],
  'DQF-COSY par cyclage de phase': () => [cy(pul('I', 90, 0), [0, 1, 2, 3]), t1b(1), cy(pul('I', 90, 0), [0, 1, 2, 3]), pul('I', 90, 0), rc(acq('I', false), [0, 2, 0, 2])],
  'COSY-45': () => [pul('I', 90, 0), t1b(1), pul('I', 45, 0), acq('I', false)],
  'DQF-COSY (gradients)': () => [pul('I', 90, 0), t1b(1), pul('I', 90, 0), grd(0.5), pul('I', 90, 0), grd(1), acq('I', false)],
  'Impulsion-acquisition': () => [pul('I', 90, 0), acq('I', false)],
  'Écho homonucléaire : J non refocalisé': J => [pul('I', 90, 0), del(q(J)), pul('I', 180, 90), del(q(J)), acq('I', false)],
};
const SYS = {
  hetero: { nuI: 30, nuS: -20, J: 140, Jr: [100, 220], T2I: 0.3, T2S: 0.5, dmax: 8, preset: 'INEPT' },
  homo: { nuI: 60, nuS: -60, J: 10, Jr: [2, 20], T2I: 0.5, T2S: 0.5, dmax: 200, preset: 'COSY' },
};
const s = {
  scan: 0,
  p: { ...DEFAULT_PARAMS, mode: 'hetero', nucS: '13C', nuI: 30, nuS: -20, J: 140, inhom: 1, T1I: 2, T2I: 0.3, T1S: 3, T2S: 0.5, ds: 0 },
  blocks: null, sel: -1, fi: 0, play: false,
};
s.blocks = PRESETS.INEPT(140);
let R, res = null, spec = null, ref = 1;
const homo = () => s.p.mode === 'homo';
const presets = () => homo() ? PRESETS_HOMO : PRESETS;

const TERM = l => l.replace(/^2/, '2').replace(/I([xyz])/g, '\\hat I_$1').replace(/S([xyz])/g, '\\hat S_$1');
function poTex(c, thr = 0.02) {
  const t = BASIS.map((b, j) => [b, c[j]]).filter(([, v]) => Math.abs(v) > thr).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
  if (!t.length) return '0';
  return t.map(([b, v], k) => `${v < 0 ? '-' : k ? '+' : ''}${nf(Math.abs(v))}\\,${TERM(b.label)}`).join('');
}
function label(e) {
  const ph = p => p.cyc && p.cyc.length ? `{${cycStr(p.cyc)}}` : phn(p.phase);
  if (e.type === 'pulse' && homo()) return `${Math.round(e.I.angle)}°${ph(e.I)}`;
  if (e.type === 'pulse') {
    const a = e.I || e.S, ch = e.I && e.S ? 'H+C' : e.I ? 'H' : 'C';
    return `${Math.round(a.angle)}°${ph(a)}${e.I && e.S && ph(e.I) !== ph(e.S) ? '/' + ph(e.S) : ''} ${ch}`;
  }
  if (e.type === 'delay') return `τ ${nt(+e.ms)} ms`;
  if (e.type === 'grad') return `G ${nt(+e.area, 1)}`;
  if (e.type === 't1') return e.frac === 0.5 ? 't₁/2' : 't₁';
  const r = e.rcyc && e.rcyc.length ? ` ph31 {${cycStr(e.rcyc)}}` : '';
  if (homo()) return 'acq' + r;
  return `acq ${e.obs === 'S' ? 'C' : 'H'}${e.dec ? ' (déc.)' : ''}${r}`;
}
// sans gradient, l'échantillon est homogène : une seule tranche suffit (calcul ~50× plus rapide)
const P = () => s.blocks.some(b => b.type === 'grad') ? { ...s.p, nSlices: 64 } : { ...s.p, nSlices: 1, inhom: 0 };
let cyc = null, scanSpecs = [];
function simulate() {
  const full = { events: s.blocks }, p = P(), n = cycleLength(full);
  if (s.scan >= n) s.scan = 0;
  res = run(resolveStep(full, s.scan), p, { record: true }); // l'animation montre un scan
  spec = null; cyc = null; scanSpecs = [];
  if (res.acqIdx >= 0) {
    const a = s.blocks[res.acqIdx];
    if (n > 1) { // somme des scans, chacun reçu avec la phase du récepteur
      cyc = cycledFID(full, p, 512);
      spec = spectrum(cyc.fid, 0, 2); scanSpecs = cyc.scans.map(f => spectrum(f, 0, 2));
    } else spec = spectrum(computeFID(res.ens, p, a, 512), 0, 2);
    const rr = run(referenceSequence(p, a), p);
    const sr = spectrum(computeFID(rr.ens, p, a, 512), 0, 2);
    ref = Math.max(...sr.re.map((v, k) => Math.hypot(v, sr.im[k]))) || 1;
  }
  s.fi = Math.min(s.fi, res.frames.length - 1);
}
// ---------------------------------------------------------------------
//  Carte 2D : calculée seulement si la séquence contient t₁ avant l'acquisition
// ---------------------------------------------------------------------
const NI = 64;
let map = null, mapTok = 0, mapTimer = null;
const has2D = () => { const t = s.blocks.findIndex(b => b.type === 't1'), a = s.blocks.findIndex(b => b.type === 'acq'); return t >= 0 && a > t; };
function schedule2D() {
  clearTimeout(mapTimer);
  const box = $('#u_2dbox', R);
  if (!has2D()) { map = null; box.hidden = true; return; }
  box.hidden = false;
  $('#u_2dv', R).innerHTML = '<span class="note">calcul de la carte 2D…</span>';
  const tok = ++mapTok;
  mapTimer = setTimeout(() => {
    const r = compute2D({ events: s.blocks }, P(), { ni: NI, N2: 512, apod: true });
    if (tok !== mapTok) return;
    map = r; draw2D(); verdict2D();
  }, 120);
}
function rgb(str) { const m = str.match(/[\d.]+/g) || [80, 60, 200]; return m.slice(0, 3).map(Number); }
function draw2D() {
  const cv = $('#u_2d', R); if (!map || cv.offsetParent === null) return;
  const [g, w, h] = setup(cv), c = C();
  const L = 40, Rm = 10, T = 22, B = 30, W = w - L - Rm, Hh = h - T - B;
  const { data, n1, n2, f1, f2 } = map;
  let mx = 0; for (let k = 0; k < data.length; k++) if (data[k] > mx) mx = data[k];
  const img = new ImageData(n2, n1), [ar, ag, ab] = rgb(c.acc);
  for (let k = 0; k < n1; k++) for (let j = 0; j < n2; j++) {
    const v = mx > 0 ? data[k * n2 + j] / mx : 0, a = v < 0.04 ? 0 : Math.sqrt(v); // seuil de 4 %, échelle racine
    const o = (k * n2 + (n2 - 1 - j)) * 4;                                       // F2 décroissant vers la droite
    img.data[o] = ar; img.data[o + 1] = ag; img.data[o + 2] = ab; img.data[o + 3] = Math.round(255 * a);
  }
  const off = document.createElement('canvas'); off.width = n2; off.height = n1; off.getContext('2d').putImageData(img, 0, 0);
  g.imageSmoothingEnabled = true; g.drawImage(off, L, T, W, Hh);
  const f2a = f2[0], f2b = f2[n2 - 1], f1a = f1[0], f1b = f1[n1 - 1];
  const X = f => L + (f2b - f) / (f2b - f2a) * W, Y = f => T + (f - f1a) / (f1b - f1a) * Hh;
  g.strokeStyle = c.line; g.lineWidth = 1; g.strokeRect(L, T, W, Hh);
  // positions attendues : offsets ¹H (F2) et du noyau évolué en t₁ (F1)
  if (homo()) { // diagonale F1 = F2 et positions des deux ¹H
    const lo = Math.max(f1a, f2a), hi = Math.min(f1b, f2b);
    dash(g, X(lo), Y(lo), X(hi), Y(hi), c.mut);
    for (const nu of [s.p.nuI, s.p.nuS]) { dash(g, X(nu), T, X(nu), T + Hh, c.x); dash(g, L, Y(nu), L + W, Y(nu), c.z); }
  } else {
    const nuF1 = map.f1Spin === 'S' ? s.p.nuS : s.p.nuI;
    dash(g, X(s.p.nuI), T, X(s.p.nuI), T + Hh, c.x); dash(g, L, Y(nuF1), L + W, Y(nuF1), c.z);
  }
  const step = (a, b) => { const r = Math.abs(b - a); return r > 400 ? 100 : r > 160 ? 50 : 20; };
  for (let f = Math.ceil(f2a / step(f2a, f2b)) * step(f2a, f2b); f <= f2b; f += step(f2a, f2b)) text(g, String(f), X(f), h - 14, c.mut, '11px system-ui', 'center');
  for (let f = Math.ceil(f1a / step(f1a, f1b)) * step(f1a, f1b); f <= f1b; f += step(f1a, f1b)) text(g, String(f), L - 4, Y(f) + 4, c.mut, '11px system-ui', 'right');
  text(g, `← F₂ : ¹H (Hz)`, L + W, h - 2, c.x, '600 11px system-ui', 'right');
  text(g, `F₁ : ${map.f1Spin === 'S' ? '¹³C' : '¹H'} (Hz) ↓`, L, 14, c.z, '600 11px system-ui');
}
/** pics : maxima locaux > 25 % du maximum, regroupés par multiplet autour des offsets */
function homoVerdict2D() {
  const { data, n1, n2, f1, f2 } = map, nus = [s.p.nuI, s.p.nuS], tol = s.p.J / 2 + 2 * map.sw1 / n1 + 2;
  let mx = 0; for (let k = 0; k < data.length; k++) if (data[k] > mx) mx = data[k];
  const near = f => nus.findIndex(nu => Math.abs(f - nu) < tol);
  const found = new Map();
  for (let k = 1; k < n1 - 1; k++) for (let j = 1; j < n2 - 1; j++) {
    const v = data[k * n2 + j];
    if (v < 0.25 * mx || v < data[(k - 1) * n2 + j] || v < data[(k + 1) * n2 + j] || v < data[k * n2 + j - 1] || v < data[k * n2 + j + 1]) continue;
    const a = near(f1[k]), b = near(f2[j]);
    const key = a < 0 || b < 0 ? 'autre' : a === b ? 'diag' + a : 'croix' + a + b;
    found.set(key, Math.max(found.get(key) || 0, v / mx));
  }
  const nm = ['Hₐ', 'Hₓ'], diag = [0, 1].filter(i => found.has('diag' + i)), cross = [[0, 1], [1, 0]].filter(([a, b]) => found.has('croix' + a + b));
  let t = `Pics diagonaux : <b>${diag.length ? diag.map(i => `${nm[i]} (${nt(nus[i], 0)} Hz)`).join(', ') : 'aucun'}</b>. `;
  if (cross.length) t += `Pics croisés : <b>${cross.map(([a, b]) => `F₁ = ${nm[a]}, F₂ = ${nm[b]}`).join(' ; ')}</b>. Ils prouvent que Hₐ et Hₓ sont couplés : la cohérence de l'un, marquée par son déplacement chimique pendant t₁, a été transférée à l'autre par l'impulsion de mélange. Chaque pic est un petit carré de 4 raies espacées de J.`;
  else if (s.p.J < 0.5) t += 'Aucun pic croisé : J = 0, il n\'y a rien à transférer.';
  else t += 'Aucun pic croisé : sans impulsion de mélange après t₁ (ou avec un angle de 0° ou 180°), la cohérence ne passe pas d\'un spin à l\'autre.';
  if (found.has('autre')) t += ' <span class="note">D\'autres maxima apparaissent hors des positions attendues (artefacts ou repliement).</span>';
  return t;
}
function verdict2D() {
  if (!map) return;
  if (homo()) { $('#u_2dv', R).innerHTML = homoVerdict2D() + ` <span class="note">${NI} incréments de t₁ (Δt₁ = ${nt(1000 / map.sw1, 2)} ms), méthode States, apodisation cos², module.</span>`; return; }
  const { data, n1, n2, f1, f2 } = map;
  let mx = 0, mi = 0; for (let k = 0; k < data.length; k++) if (data[k] > mx) { mx = data[k]; mi = k; }
  const F1 = f1[Math.floor(mi / n2)], F2 = f2[mi % n2], who = map.f1Spin === 'S' ? '¹³C' : '¹H';
  const nu1 = map.f1Spin === 'S' ? s.p.nuS : s.p.nuI;
  let t = `Pic le plus intense en <b>F₂ = ${nt(F2, 0)} Hz</b> (¹H) et <b>F₁ = ${nt(F1, 0)} Hz</b> (${who}).`;
  const ok1 = Math.abs(F1 - nu1) < 2 * map.sw1 / n1, ok2 = Math.abs(F2 - s.p.nuI) < 4;
  if (map.f1Spin === 'S' && ok1 && ok2) t += ` C'est la corrélation attendue : le ¹H à ${nt(s.p.nuI, 0)} Hz est lié au ¹³C à ${nt(s.p.nuS, 0)} Hz (pointillés).`;
  else if (map.f1Spin === 'S' && ok2 && Math.abs(Math.abs(F1 - s.p.nuS) - s.p.J / 2) < 6) t += ' En F₁, la raie est dédoublée par J : le couplage agit pendant t₁. Il manque un 180° ¹H au milieu de t₁ (t₁/2 – 180° ¹H – t₁/2).';
  else if (map.f1Spin === 'S' && !ok1) t += ` En F₁, on attend ${nt(s.p.nuS, 0)} Hz : la modulation par le ¹³C n'est pas celle d'une HSQC. Vérifie que t₁ se trouve entre les deux transferts.`;
  if (mx < 0.05 * NI) t += ' <span class="note">(signal très faible : regarde le verdict 1D ci-dessus)</span>';
  $('#u_2dv', R).innerHTML = t + ` <span class="note">${NI} incréments de t₁ (Δt₁ = ${nt(1000 / map.sw1, 2)} ms), méthode States, apodisation cos², module.</span>`;
}
// --- diagramme de séquence ---
function jLabel(ms) {
  for (const [n, l] of [[4, '1/(4J)'], [2, '1/(2J)'], [1, '1/J']]) { const v = 1000 / (s.p.J * n); if (Math.abs(ms - v) < 0.02 * v) return l; }
  return nt(ms) + ' ms';
}
/** impulsions cyclées nommées φ1, φ2… comme dans les articles ; légende sous le diagramme */
function phaseNames() {
  const names = new Map(); let k = 0;
  s.blocks.forEach((b, i) => { if (b.type === 'pulse') for (const ch of ['I', 'S']) if (b[ch] && b[ch].cyc && b[ch].cyc.length) names.set(i + ch, 'φ' + ++k); });
  return names;
}
const items = () => { const nm = phaseNames(), lab = (b, i, ch) => b[ch] ? (nm.has(i + ch) ? { ...b[ch], label: nm.get(i + ch) } : b[ch]) : null;
  return s.blocks.map((b, i) => b.type === 'pulse' ? { type: 'pulse', ch: homo() ? { H: lab(b, i, 'I') } : { H: lab(b, i, 'I'), C: lab(b, i, 'S') } }
  : b.type === 'delay' ? { type: 'delay', label: jLabel(+b.ms) }
  : b.type === 'acq' ? (homo() ? { type: 'acq', obs: 'H', dec: false } : { type: 'acq', obs: b.obs === 'S' ? 'C' : 'H', dec: b.dec }) : b); };
function phaseLegend() {
  const nm = phaseNames(), out = [];
  s.blocks.forEach((b, i) => {
    if (b.type === 'pulse') for (const ch of ['I', 'S']) if (nm.has(i + ch)) out.push(`${nm.get(i + ch)} = ${cycStr(b[ch].cyc)}`);
    if (b.type === 'acq' && b.rcyc && b.rcyc.length) out.push(`φ<sub>rec</sub> (ph31) = ${cycStr(b.rcyc)}`);
  });
  const n = cycleLength({ events: s.blocks });
  return out.length ? `Cyclage de phase, ${n} scan${n > 1 ? 's' : ''} : ${out.join(' ; ')} <span class="note">(0 = x, 1 = y, 2 = −x, 3 = −y)</span>` : '';
}
let dg = null;
function vec(f, sp, c) { const b = (sp * 2 + c) * FRAME_STRIDE; return [f.v[b], f.v[b + 1], f.v[b + 2]]; }
function draw() {
  const c = C(), f = res.frames[Math.min(s.fi, res.frames.length - 1)], e = s.blocks[f.ev];
  [0, 1].forEach(sp => {
    const a = vec(f, sp, 0), b = vec(f, sp, 1), net = a.map((v, k) => (v + b[k]) / 2);
    const p = e && e.type === 'pulse' && f.frac < 1 ? (sp === 0 || homo() ? e.I : e.S) : null;
    sphere($(sp ? '#u_c' : '#u_h', R), [{ v: net, color: c.m, w: 4.5 }, { v: a, color: c.a, w: 2.6 }, { v: b, color: c.b, w: 2.6 }], { b1: p ? p.phase : null });
  });
  const done = res.acqIdx >= 0 && f.ev === res.acqIdx;
  if (spec) {
    const tr = sp => { const pts = []; for (let k = 0; k < sp.f.length; k += 2) pts.push([sp.f[k], sp.re[k] / ref]); return pts; };
    const series = done ? scanSpecs.map(sp => ({ pts: tr(sp), color: c.line, w: 1 })) : [];
    series.push({ pts: done ? tr(spec) : [], color: c.acc, w: 2 });
    plot($('#u_s', R), series, { xmin: spec.f[0], xmax: spec.f[spec.f.length - 1], rev: true, ymin: -1.2, ymax: 4.4, title: (homo() ? 'spectre ¹H, Hₐ + Hₓ' : `spectre ${s.blocks[res.acqIdx].obs === 'S' ? '¹³C' : '¹H'}`) + (cyc ? ` : moyenne de ${cyc.n} scans (gris : chaque scan)` : ' (1 = 90° directe)'), xlabel: '← Hz' });
  } else plot($('#u_s', R), [], { xmin: 0, xmax: 1, ymin: 0, ymax: 1, title: 'pas d\'acquisition' });
  R.querySelectorAll('#u_tl .blk').forEach(el => { const i = +el.dataset.i; el.classList.toggle('cur', i === f.ev); el.classList.toggle('sel', i === s.sel); });
  const lanes = homo() ? ['H'] : ['H', 'C'];
  if (s.blocks.some(b => b.type === 'grad')) lanes.push('G');
  dg = seqDiagram($('#u_dg', R), items(), { lanes, cur: { i: f.ev, frac: f.frac }, sel: s.sel });
  R.querySelectorAll('#u_log li').forEach(el => el.classList.toggle('cur', +el.dataset.i === f.ev));
  const st = f.ev < 0 ? res.before[0] : (res.after[f.ev] || res.before[f.ev]);
  tex($('#u_l', R), String.raw`${f.ev < 0 ? '\\text{équilibre}' : '\\text{après }' + (f.ev + 1)}:\quad\sigma=${st ? poTex(st.c) : '0'}`);
}
function verdictHomo() {
  const a = s.blocks[res.acqIdx], st = res.after[res.acqIdx], os = observables(st.c, res.d, a), m = metric(st.c, res.d, a);
  const ip = (os[0].inPhase + os[1].inPhase) / 2, an = (os[0].anti + os[1].anti) / 2;
  let t = `Signal ¹H (moyenne de Hₐ et Hₓ) : <b>${nt(m)}</b> × une 90° directe (en phase ${nt(ip)}, antiphase ${nt(an)}).`;
  if (an > 0.3) t += ' La part <b>antiphase</b> donne des raies de signes opposés dans chaque doublet : en homonucléaire, un 180° touche les deux spins et ne refocalise donc pas J.';
  if (m < 0.05) {
    const c = st.c, mq = Math.hypot(c[4], c[5], c[8], c[9]);
    if (mq > 0.1 || Math.abs(c[IDX.IzSz]) > 0.1) t += ' L\'état est <b>non observable</b> (ordre à deux spins ou multiples quanta) : une impulsion supplémentaire peut le reconvertir.';
    else if (Math.hypot(c[IDX.Iz], c[IDX.Sz]) > 0.2) t += ' L\'aimantation est le long de <b>z</b> : il manque une impulsion de lecture.';
    else t += ' L\'aimantation a été perdue (gradient, relaxation).';
  }
  return t;
}
function verdict() {
  if (res.acqIdx < 0) return 'Ajoute une <b>acquisition</b>.';
  const v = homo() ? verdictHomo() : verdictHetero();
  if (!cyc) return v;
  const peak = sp => Math.max(...sp.re.map(Math.abs)) / ref;
  const one = peak(scanSpecs[s.scan]), sum = peak(spec);
  let t = `<b>Scan ${s.scan + 1}</b> (animé) : ${v}<br><b>Après les ${cyc.n} scans</b> : raie la plus haute ${nt(sum)} (un scan seul : ${nt(one)}).`;
  if (sum < 0.05 && one > 0.1) t += ' Les scans s\'annulent : la phase du récepteur ne suit pas celle du signal. Vérifie ph31.';
  else if (sum < 0.8 * one) t += ' Une partie du signal s\'annule d\'un scan à l\'autre : c\'est le rôle du cyclage, qui ne garde que le chemin de cohérence voulu.';
  return t;
}
function verdictHetero() {
  const a = s.blocks[res.acqIdx], st = res.after[res.acqIdx], o = observables(st.c, res.d, a)[0], m = metric(st.c, res.d, a);
  const who = a.obs === 'S' ? '¹³C' : '¹H';
  const rI = run(resolveStep({ events: s.blocks }, s.scan), P(), { source: 'I' }), oI = observables(rI.after[res.acqIdx].c, res.d, a)[0];
  const fromH = (a.dec ? oI.inPhase : Math.hypot(oI.inPhase, oI.anti));
  let t = `Signal ${who} : <b>${nt(m)}</b> × une 90° directe sur ${who}`;
  t += a.dec ? ` (en phase : ${nt(o.inPhase)}, antiphase perdue sous découplage : ${nt(o.anti)}).` : ` (en phase ${nt(o.inPhase)}, antiphase ${nt(o.anti)}).`;
  if (a.obs === 'S' && m > 0.05) t += ` Part venue du ¹H par transfert : <b>${Math.round(100 * Math.min(1, fromH / Math.max(m, 1e-9)))} %</b>.`;
  if (m < 0.05) {
    const c = st.c;
    const z = Math.hypot(c[IDX.Iz], c[IDX.Sz] / 0.25), mq = Math.hypot(c[5 * 0 + 4], c[5], c[8], c[9]);
    if (o.anti > 0.1 && a.dec) t += ' Le signal est <b>antiphase</b> : le découplage l\'annule. Ajoute un écho de refocalisation de 1/(2J).';
    else if (mq > 0.1 || Math.abs(c[IDX.IzSz]) > 0.1) t += ' L\'état est <b>non observable</b> (ordre à deux spins ou multiples quanta) : une impulsion supplémentaire peut le reconvertir.';
    else if (z > 0.2) t += ' L\'aimantation est le long de <b>z</b> : il manque une impulsion de lecture.';
    else t += ' L\'aimantation a été perdue (déphasage par gradient, relaxation, ou transverse sur l\'autre noyau).';
  }
  return t;
}
// ---------------------------------------------------------------------
//  Lien partageable : #sequence2?seq=H90x,d1.786,H180x+C180x,…,aC&J=140…
//  impulsion H|C + angle + phase (x, y, -x, -y, pNNN), simultanées reliées par +,
//  dNNN délai (ms), gNNN gradient (aire), t1 / t0.5, aH|aC (+ d = découplé)
// ---------------------------------------------------------------------
const ID = 'sequence2', KEY = 'rmnv.' + ID;
const PKEYS = { J: [0, 300], T2I: [0.01, 10], T2S: [0.01, 10], t1anim: [0, 50] };
const sliders = {};
function encBlock(b) {
  const ph = p => p.cyc && p.cyc.length ? ':' + p.cyc.join('') : encPhase(p.phase);
  if (b.type === 'pulse') return [b.I && `H${+b.I.angle}${ph(b.I)}`, b.S && `C${+b.S.angle}${ph(b.S)}`].filter(Boolean).join('+');
  if (b.type === 'delay') return 'd' + +(+b.ms).toFixed(3);
  if (b.type === 'grad') return 'g' + +(+b.area).toFixed(2);
  if (b.type === 't1') return b.frac === 0.5 ? 't0.5' : 't1';
  return 'a' + (b.obs === 'S' ? 'C' : 'H') + (b.dec ? 'd' : '') + (b.rcyc && b.rcyc.length ? ':' + b.rcyc.join('') : '');
}
function decBlock(t) {
  let m;
  if ((m = /^d(.+)$/.exec(t))) { const v = num(m[1], 0, 1000); return isNaN(v) ? null : del(v); }
  if ((m = /^g(.+)$/.exec(t))) { const v = num(m[1], -5, 5); return isNaN(v) ? null : grd(v); }
  if ((m = /^t(1|0\.5)$/.exec(t))) return t1b(+m[1]);
  if ((m = /^a([HC])(d?)(?::([0-3]{1,16}))?$/.exec(t))) {
    if (homo() && (m[1] === 'C' || m[2])) return null;
    const a = acq(m[1] === 'C' ? 'S' : 'I', !!m[2]); if (m[3]) a.rcyc = [...m[3]].map(Number); return a;
  }
  const out = { type: 'pulse', I: null, S: null };
  for (const p of t.split('+')) {
    m = /^([HC])(-?\d+(?:\.\d+)?)(.*)$/.exec(p); if (!m) return null;
    const angle = num(m[2], -720, 720), k = m[1] === 'H' ? 'I' : 'S';
    const cl = /^:([0-3]{1,16})$/.exec(m[3]), phase = cl ? 0 : decPhase(m[3]);
    if (isNaN(angle) || isNaN(phase) || out[k] || (k === 'S' && homo())) return null;
    out[k] = { angle, phase }; if (cl) out[k].cyc = [...cl[1]].map(Number);
  }
  return out;
}
function query() {
  const q = { sys: homo() ? 'AX' : 'CH', seq: s.blocks.map(encBlock).join(',') };
  for (const k in PKEYS) q[k] = +(+s.p[k]).toFixed(4);
  return q;
}
/** charge une séquence ; renvoie le nombre d'éléments ignorés */
function load(q) {
  let bad = 0;
  if (q.sys != null) { if (q.sys === 'AX' || q.sys === 'CH') applyMode(q.sys === 'AX' ? 'homo' : 'hetero'); else bad++; }
  if (q.seq != null) {
    const bl = [];
    q.seq.split(',').filter(Boolean).slice(0, 64).forEach(t => { const b = decBlock(t.trim()); if (b) bl.push(b); else bad++; });
    s.blocks = bl; s.sel = -1;
  }
  for (const k in PKEYS) if (q[k] != null) {
    const v = num(q[k], ...PKEYS[k]);
    if (isNaN(v)) bad++; else { s.p[k] = v; if (sliders[k]) sliders[k].set(v); }
  }
  return bad;
}
let lastQ = '';
function persist() {
  if (!R || !R.classList.contains('on')) return;
  const q = query(); lastQ = queryString(q);
  writeHash(ID, q); store(KEY, lastQ);
}
const msg = h => { $('#u_msg', R).innerHTML = h; };

// --- annuler / rétablir, opérations sur les blocs ---
const hist = undoStack(() => JSON.stringify(s.blocks), v => { s.blocks = JSON.parse(v); s.sel = -1; renderTL(); upd(); }, () => {
  $('#u_un', R).disabled = !hist.canUndo; $('#u_re', R).disabled = !hist.canRedo;
});
function mutate(fn) { hist.push(); fn(); renderTL(); upd(); }
const ops = {
  pick: i => pick(i),
  del: i => mutate(() => { s.blocks.splice(i, 1); s.sel = -1; }),
  move: (i, j) => { if (j < 0 || j >= s.blocks.length || i === j) return; mutate(() => { const [b] = s.blocks.splice(i, 1); s.blocks.splice(j, 0, b); s.sel = j; }); },
  dup: i => { if (!s.blocks[i] || s.blocks[i].type === 'acq') return; mutate(() => { s.blocks.splice(i + 1, 0, JSON.parse(JSON.stringify(s.blocks[i]))); s.sel = i + 1; }); },
};
let snap = false; // un seul instantané d'annulation par réglage continu d'un bloc
const touch = () => { if (!snap) { hist.push(); snap = true; } };

// --- système : ¹H–¹³C (CH) ou ¹H–¹H (AX) ---
/** règle les paramètres et l'interface du système, sans recalculer */
function applyMode(m) {
  const S0 = SYS[m];
  s.p.mode = m; s.p.nuI = S0.nuI; s.p.nuS = S0.nuS; s.p.T2I = S0.T2I; s.p.T2S = S0.T2S;
  if (!R) { s.p.J = S0.J; return; }
  const jIn = $('#u_J', R); jIn.min = S0.Jr[0]; jIn.max = S0.Jr[1];
  sliders.J.set(S0.J); sliders.T2I.set(S0.T2I); sliders.T2S.set(S0.T2S);
  $('#u_Jl', R).textContent = m === 'homo' ? 'J (Hₐ–Hₓ)' : 'J (¹H–¹³C)';
  $('#u_T2Il', R).textContent = m === 'homo' ? 'T₂ (Hₐ)' : 'T₂ (¹H)';
  $('#u_T2Sl', R).textContent = m === 'homo' ? 'T₂ (Hₓ)' : 'T₂ (¹³C)';
  R.querySelectorAll('#u_pal [data-a^="S"], #u_pal [data-a^="IS"]').forEach(b => { b.hidden = m === 'homo'; });
  $('#u_hc', R).innerHTML = m === 'homo' ? '<b>Hₐ</b> (I) : composantes selon l\'état de Hₓ' : '<b>¹H</b> (I) : composantes selon l\'état du ¹³C';
  $('#u_cc', R).innerHTML = m === 'homo' ? '<b>Hₓ</b> (S) : composantes selon l\'état de Hₐ' : '<b>¹³C</b> (S) : même échelle que ¹H';
  $('#u_eqn', R).innerHTML = m === 'homo'
    ? 'Système AX : deux ¹H, offsets Hₐ = 60 Hz et Hₓ = −60 Hz, J = 10 Hz (couplage faible : Δν ≫ J). À l\'équilibre σ = I<sub>z</sub> + S<sub>z</sub>. Une impulsion agit sur les deux ¹H à la fois.'
    : 'Système CH : I = ¹H, S = ¹³C. À l\'équilibre σ = I<sub>z</sub> + 0,25 S<sub>z</sub>. Offsets ¹H 30 Hz, ¹³C −20 Hz. Délais en ms, valeurs réelles (J = 140 Hz → 1/(4J) = 1,79 ms).';
  R.querySelectorAll('#u_sys [data-v]').forEach(b => b.classList.toggle('sel', b.dataset.v === m));
  R.querySelectorAll('[data-sys]').forEach(el => { el.hidden = el.dataset.sys !== m; });
  const pre = $('#u_pre', R);
  pre.innerHTML = '<option value="">Séquences types…</option>' + Object.keys(presets()).map(k => `<option>${k}</option>`).join('');
}
function setMode(m) {
  if (m === s.p.mode) return;
  applyMode(m);
  s.blocks = presets()[SYS[m].preset](s.p.J); s.sel = -1;
  hist.clear(); map = null;
  renderTL(); upd(true);
}
function renderTL() {
  $('#u_tl', R).innerHTML = s.blocks.map((b, i) => `<span class="blk" data-i="${i}" role="button" tabindex="0" aria-label="bloc ${i + 1} : ${label(b)} (Entrée : régler, Maj+flèches : déplacer, Suppr : supprimer)">${label(b)}<span class="x" data-del="${i}" aria-hidden="true">✕</span></span>`).join('') || '<span class="empty">Ajoute des blocs.</span>';
  renderEd();
}
function seg(id, opts, cur, cb) {
  const el = $(id, R);
  el.innerHTML = opts.map(([v, l]) => `<button data-v="${v}"${String(v) === String(cur) ? ' class="sel"' : ''}>${l}</button>`).join('');
  el.onclick = e => { const b = e.target.closest('[data-v]'); if (b) cb(b.dataset.v); };
}
function renderEd() {
  const e = s.blocks[s.sel], el = $('#u_ed', R);
  snap = false;
  if (!e) { el.innerHTML = '<p class="note">Touche un bloc pour le régler, ou fais-le glisser pour le déplacer.</p>'; return; }
  if (e.type === 'pulse') {
    const ch = e.I && e.S ? 'IS' : e.I ? 'I' : 'S', a = (e.I || e.S).angle;
    el.innerHTML = `<div class="seg" id="u_ech"></div><div class="sl"><label for="u_ea">angle</label><input id="u_ea" type="range" min="0" max="360" step="1" value="${a}"><output id="u_eao">${Math.round(a)}°</output></div><div class="seg" id="u_ep1"></div><div class="seg" id="u_ep2" style="margin-top:6px"></div>`;
    if (homo()) $('#u_ech', R).hidden = true;
    seg('#u_ech', [['I', '¹H'], ['S', '¹³C'], ['IS', '¹H + ¹³C']], ch, v => {
      touch();
      const ang = (e.I || e.S).angle, p1 = (e.I || e.S).phase;
      e.I = v.includes('I') ? { angle: ang, phase: e.I ? e.I.phase : p1 } : null;
      e.S = v.includes('S') ? { angle: ang, phase: e.S ? e.S.phase : p1 } : null;
      renderTL(); upd();
    });
    const ua = coalesce(() => upd());
    $('#u_ea', R).onchange = () => { snap = false; };
    $('#u_ea', R).oninput = ev => { touch(); const v = +ev.target.value; if (e.I) e.I.angle = v; if (e.S) e.S.angle = v; $('#u_eao', R).textContent = v + '°'; ua(); };
    if (e.I) seg('#u_ep1', [0, 90, 180, 270].map(p => [p, '¹H ' + phn(p)]), e.I.phase, v => { touch(); e.I.phase = +v; renderEd(); upd(); });
    if (e.S) seg('#u_ep2', [0, 90, 180, 270].map(p => [p, '¹³C ' + phn(p)]), e.S.phase, v => { touch(); e.S.phase = +v; renderEd(); upd(); });
    const chans = [['I', homo() ? '¹H' : '¹H'], ['S', '¹³C']].filter(([k]) => e[k]);
    el.insertAdjacentHTML('beforeend', chans.map(([k, nm]) => `<div class="sl cycl"><label for="u_cy${k}">cyclage ${nm}</label><input id="u_cy${k}" type="text" inputmode="numeric" placeholder="ex. 0 2 (vide = phase fixe)" value="${e[k].cyc ? cycStr(e[k].cyc) : ''}" aria-describedby="u_cyh"><output id="u_cy${k}o"></output></div>`).join('')
      + '<p class="note" id="u_cyh">Liste de phases, une par scan : 0 = x, 1 = y, 2 = −x, 3 = −y. Elle remplace la phase fixe.</p>');
    for (const [k] of chans) {
      if (e[k].cyc) $(k === 'I' ? '#u_ep1' : '#u_ep2', R).classList.add('off');
      cycInput(`#u_cy${k}`, l => { if (l) e[k].cyc = l; else delete e[k].cyc; });
    }
  } else if (e.type === 'delay') {
    el.innerHTML = `<div class="sl"><label for="u_ed">durée</label><input id="u_ed" type="range" min="0" max="${SYS[s.p.mode].dmax}" step="0.01" value="${e.ms}"><output id="u_edo">${nt(+e.ms)} ms</output></div>
      <div class="btns"><button data-j="4">1/(4J)</button><button data-j="2">1/(2J)</button><button data-j="1">1/J</button></div>`;
    const ud = coalesce(() => upd());
    $('#u_ed', R).onchange = () => { snap = false; };
    const set = v => { touch(); e.ms = v; $('#u_ed', R).value = v; $('#u_edo', R).textContent = nt(v) + ' ms'; ud(); };
    $('#u_ed', R).oninput = ev => set(+ev.target.value);
    el.querySelectorAll('[data-j]').forEach(b => { b.onclick = () => (snap = false, set(+(1000 / (s.p.J * +b.dataset.j)).toFixed(3))); });
  } else if (e.type === 't1') {
    el.innerHTML = `<div class="seg" id="u_et"></div><div class="sl"><label for="u_t1a">t₁ animé</label><input id="u_t1a" type="range" min="0" max="12" step="0.1" value="${s.p.t1anim}"><output id="u_t1ao">${nt(s.p.t1anim, 1)} ms</output></div>
      <p class="note">t₁ est la durée incrémentée : la carte 2D répète la séquence pour ${NI} valeurs de t₁. Le curseur ne règle que la valeur montrée pendant l'animation.</p>`;
    seg('#u_et', [['1', 't₁ entier'], ['0.5', 't₁/2']], e.frac === 0.5 ? '0.5' : '1', v => { touch(); e.frac = +v; renderTL(); upd(); });
    const ut = coalesce(() => { simulate(); s.fi = res.frames.length - 1; draw(); });
    $('#u_t1a', R).oninput = ev => { s.p.t1anim = +ev.target.value; $('#u_t1ao', R).textContent = nt(s.p.t1anim, 1) + ' ms'; ut(); };
  } else if (e.type === 'grad') {
    el.innerHTML = `<div class="sl"><label for="u_eg">aire</label><input id="u_eg" type="range" min="-2" max="2" step="0.05" value="${e.area}"><output id="u_ego">${nt(+e.area)}</output></div>`;
    const ug = coalesce(() => upd());
    $('#u_eg', R).onchange = () => { snap = false; };
    $('#u_eg', R).oninput = ev => { touch(); e.area = +ev.target.value; $('#u_ego', R).textContent = nt(e.area); ug(); };
  } else {
    if (homo()) el.innerHTML = '<p class="note">Acquisition ¹H : Hₐ et Hₓ sont détectés ensemble (même canal).</p>';
    else {
      el.innerHTML = `<div class="seg" id="u_eo"></div><div class="seg" id="u_edc" style="margin-top:6px"></div>`;
      seg('#u_eo', [['I', 'détecter ¹H'], ['S', 'détecter ¹³C']], e.obs, v => { touch(); e.obs = v; renderTL(); upd(); });
      seg('#u_edc', [['0', 'sans découplage'], ['1', 'avec découplage']], e.dec ? 1 : 0, v => { touch(); e.dec = v === '1'; renderTL(); upd(); });
    }
    el.insertAdjacentHTML('beforeend', `<div class="sl cycl"><label for="u_cyR">récepteur (ph31)</label><input id="u_cyR" type="text" inputmode="numeric" placeholder="ex. 0 2 (vide = x)" value="${e.rcyc ? cycStr(e.rcyc) : ''}"><output id="u_cyRo"></output></div>
      <p class="note">La phase du récepteur tourne chaque scan avant la somme. Pour garder un signal, elle doit suivre sa phase ; pour supprimer un artefact, elle s'oppose à la sienne.</p>`);
    cycInput('#u_cyR', l => { if (l) e.rcyc = l; else delete e.rcyc; });
  }
  el.insertAdjacentHTML('beforeend', blockOpsHTML(s.sel, s.blocks.length, e.type !== 'acq'));
  wireBlockOps(el, s.sel, ops);
}
/** champ de liste de phases : valide à la frappe, applique dès que c'est correct */
function cycInput(sel, apply) {
  const inp = $(sel, R), out = $(sel + 'o', R), u = coalesce(() => { renderTL(); upd(); });
  inp.onchange = () => { snap = false; };
  inp.oninput = () => {
    const l = parseCyc(inp.value);
    inp.classList.toggle('bad', l === undefined);
    out.textContent = l === undefined ? '0 à 3' : l ? l.length + ' val.' : '';
    if (l === undefined) return;
    touch(); apply(l); u();
  };
  const l0 = parseCyc(inp.value); out.textContent = l0 ? l0.length + ' val.' : '';
}
function upd(reset = false) {
  simulate();
  if (reset) s.fi = 0; else s.fi = res.frames.length - 1;
  R.querySelectorAll('#u_tl .blk').forEach((el, i) => { el.firstChild.textContent = label(s.blocks[i]); });
  $('#u_log', R).innerHTML = s.blocks.map((b, i) => {
    const a = res.after[i], bb = res.before[i];
    if (!bb) return `<li data-i="${i}"><b>${label(b)}</b> — ignoré (après l'acquisition)</li>`;
    return `<li data-i="${i}"><b>${label(b)}</b> → <span class="im" data-t="${poTex((a || bb).c)}"></span></li>`;
  }).join('');
  R.querySelectorAll('#u_log [data-t]').forEach(el => tex(el, '\\sigma=' + el.dataset.t, false));
  $('#u_v', R).innerHTML = verdict();
  $('#u_phl', R).innerHTML = phaseLegend();
  const sc = $('#u_scan', R);
  sc.hidden = !cyc;
  if (cyc) {
    sc.innerHTML = '<span class="note" style="align-self:center">scan animé :</span>' + cyc.rec.map((r, k) => `<button data-k="${k}" class="${k === s.scan ? 'sel' : ''}" title="phase du récepteur ${phn(r)}">${k + 1}</button>`).join('');
    sc.querySelectorAll('[data-k]').forEach(b => { b.onclick = () => { s.scan = +b.dataset.k; upd(true); s.play = true; btn(); }; });
  }
  draw();
  schedule2D();
  persist();
}
/** sélectionne un bloc et rejoue la séquence à partir de lui */
function pick(i) {
  s.sel = i; renderEd();
  let k = res.frames.findIndex(f => f.ev === i); if (k < 0) k = res.frames.length - 1;
  s.fi = Math.max(0, k - 1); s.play = true; btn(); draw();
}
const btn = () => { $('#u_an', R).textContent = s.play ? '❚❚ Pause' : '▶ Jouer la séquence'; };

export default {
  id: 'sequence2', nav: 'Concevoir : deux spins',
  html: String.raw`
<div class="viz">
  <div class="row2">
    <div><canvas id="u_h" class="sq"></canvas><p class="cap" id="u_hc"><b>¹H</b> (I) : composantes selon l'état du ¹³C</p></div>
    <div><canvas id="u_c" class="sq"></canvas><p class="cap" id="u_cc"><b>¹³C</b> (S) : même échelle que ¹H</p></div>
  </div>
  <canvas id="u_s" style="height:120px;margin-top:4px"></canvas>
  <div class="live" id="u_l"></div>
  <canvas id="u_dg" class="dg" aria-label="diagramme de la séquence (cliquer un bloc pour le régler)"></canvas>
  <p class="cap" id="u_phl"></p>
  <div class="seg" id="u_scan" hidden role="group" aria-label="scan animé"></div>
  <div class="ctrl">
    <div class="seg" id="u_sys" role="group" aria-label="système de spins"><span class="note" style="align-self:center">système :</span><button data-v="hetero" class="sel">¹H–¹³C (CH)</button><button data-v="homo">¹H–¹H (AX)</button></div>
    <div class="pal" id="u_pal">
      <button class="p90" data-a="I,90">90° ¹H</button><button class="p180" data-a="I,180">180° ¹H</button>
      <button class="p90" data-a="S,90">90° ¹³C</button><button class="p180" data-a="S,180">180° ¹³C</button>
      <button class="p90" data-a="IS,90">90° ¹H+¹³C</button><button class="p180" data-a="IS,180">180° ¹H+¹³C</button>
      <button class="pd" data-a="d">délai</button><button class="pd" data-a="g">gradient</button><button class="pd" data-a="t1">t₁ (2D)</button><button class="pa" data-a="acq">acquisition</button>
    </div>
    <div class="tl" id="u_tl"></div>
    <div id="u_ed"></div>
    <div class="btns"><button class="pri" id="u_an">▶ Jouer la séquence</button><select id="u_pre" aria-label="séquences types"><option value="">Séquences types…</option></select></div>
    <div class="btns"><button id="u_un" disabled title="Ctrl+Z">↶ Annuler</button><button id="u_re" disabled title="Ctrl+Maj+Z">↷ Rétablir</button><button id="u_sh">Partager le lien</button></div>
    <p class="note" id="u_msg" aria-live="polite"></p>
    <details><summary>Paramètres du système</summary>
      <div class="ctrl">
        <div class="sl"><label for="u_J" id="u_Jl">J (¹H–¹³C)</label><input id="u_J" type="range" min="100" max="220" step="1"><output id="u_Jo"></output></div>
        <div class="sl"><label for="u_T2I" id="u_T2Il">T₂ (¹H)</label><input id="u_T2I" type="range" min="0.02" max="2" step="0.01"><output id="u_T2Io"></output></div>
        <div class="sl"><label for="u_T2S" id="u_T2Sl">T₂ (¹³C)</label><input id="u_T2S" type="range" min="0.02" max="2" step="0.01"><output id="u_T2So"></output></div>
      </div>
    </details>
  </div>
</div>
<div class="txt">
  <h2>Concevoir une séquence à deux spins</h2>
  <p>Deux systèmes au choix. <b>¹H–¹³C (CH)</b> : un groupe CH, deux canaux, impulsions sur l'un, l'autre ou les deux. <b>¹H–¹H (AX)</b> : deux protons couplés, un seul canal, chaque impulsion agit sur les deux. Le calcul est exact : matrice densité 4×4, délais avec déplacements chimiques, couplage et relaxation, gradients sur 64 tranches de l'échantillon.</p>
  <p>Chaque sphère montre l'aimantation d'un noyau et ses deux composantes selon l'état du partenaire (bleu : α, rouge : β), exactement comme aux chapitres {{ch:couplage}} et {{ch:inept}}. L'équation vivante donne la matrice densité en <b>opérateurs produits</b> (chapitre {{ch:operateurs}}) après le bloc en cours.</p>
  <p>Le <b>diagramme</b> a une ligne par canal (¹H, ¹³C, et G<sub>z</sub> dès qu'il y a un gradient), comme dans les articles : 90° = rectangle fin plein, 180° = rectangle large vide, bande grise = découplage pendant l'acquisition, zone bleue = période t₁. Les délais égaux à 1/(4J), 1/(2J) ou 1/J sont nommés ainsi : c'est la façon dont on lit une séquence publiée.</p>
  <p id="u_v" class="try"></p>
  <div id="u_2dbox" hidden>
    <h3>Carte 2D</h3>
    <canvas id="u_2d" style="aspect-ratio:1.5/1"></canvas>
    <p id="u_2dv"></p>
  </div>
  <h3>Bloc par bloc, en opérateurs produits</h3>
  <ol class="log" id="u_log"></ol>
  <h3>Défis</h3>
  <ul data-sys="homo" hidden>
    <li><b>Lire une COSY</b> : avec le préréglage « COSY », repère les pics diagonaux (F₁ = F₂) et les pics croisés. Lesquels disent que Hₐ et Hₓ sont couplés ?</li>
    <li><b>Supprimer le mélange</b> : enlève la seconde 90°. Que reste-t-il de la carte ? Puis remplace-la par une 180° : pourquoi n'y a-t-il plus de pic croisé ?</li>
    <li><b>Couplage nul</b> : passe J à sa plus petite valeur, puis réfléchis : que deviendrait la carte avec J = 0 ?</li>
    <li><b>COSY-45</b> : compare les intensités diagonale/croisés avec la COSY à 90°. Le petit angle de mélange allège la diagonale.</li>
    <li><b>Filtre double quanta</b> : dans « DQF-COSY (gradients) », le second gradient vaut deux fois le premier. Change-le en 1,5 ou −1 : le signal disparaît. Quel ordre de cohérence p est sélectionné (chapitre {{ch:coherences}}) ?</li>
    <li><b>Cyclage de phase</b> : charge « COSY + cyclage ». La première impulsion alterne x/−x et le récepteur la suit : les pics axiaux (F₁ = 0) disparaissent, car l'aimantation revenue par T₁ ne change pas de signe avec φ1. Puis « DQF-COSY par cyclage de phase » : passe J au minimum et compare. Que garde un filtre double quanta ?</li>
    <li><b>Pics axiaux</b> : les petites taches en F₁ = 0 viennent de l'aimantation revenue par T₁ pendant t₁, qui n'a pas été modulée. Allonge T₂… elles restent ; un cyclage de phase de la première impulsion les élimine sur un vrai spectromètre.</li>
    <li><b>Écho homonucléaire</b> : avec 2τ = 1/(2J), le signal est antiphase. Pourquoi une 180° ne refocalise-t-elle pas J quand les deux spins sont des ¹H ?</li>
  </ul>
  <ul data-sys="hetero">
    <li><b>Cyclage de phase</b> : charge « INEPT + cyclage ». Sans cyclage, les raies ¹³C valent +5 et −3 (transfert ±4 plus le ¹³C naturel +1). φ1 = 0 2 inverse la part venue du ¹H ; le récepteur ph31 = 0 2 la suit, et le ¹³C naturel s'annule : ±4. Passe ph31 à « 0 0 » : que reste-t-il ? Utilise les boutons « scan » pour voir chaque passage.</li>
    <li><b>Battre la 90° directe</b> : obtenir un signal ¹³C supérieur à 1 (l'INEPT donne ≈ 4).</li>
    <li><b>Découpler sans tout perdre</b> : partir de l'INEPT, cocher le découplage (le signal s'effondre : antiphase), puis ajouter ce qu'il faut pour revenir en phase.</li>
    <li><b>Aller-retour</b> : transférer ¹H → ¹³C puis ¹³C → ¹H et détecter le ¹H découplé : c'est le cœur de la HSQC.</li>
    <li><b>Construire la HSQC</b> : dans l'aller-retour, insère un bloc <b>t₁</b> entre les deux transferts. La carte 2D apparaît : un pic par paire ¹H–¹³C liée. Puis coupe t₁ en deux (t₁/2 – 180° ¹H – t₁/2) : que devient le dédoublement en F₁ ? Compare avec le préréglage « HSQC (carte 2D) ».</li>
    <li><b>Délais faux</b> : garder l'INEPT et passer J à 200 Hz sans changer les délais : quelle fraction du transfert reste-t-il ? Compare à sin(2πJτ).</li>
    <li><b>Gradient piège</b> : dans « Filtre ¹³C par gradients », le gradient détruit-il le signal ? Pourquoi (quel terme est présent à ce moment-là) ?</li>
  </ul>
  <p class="note" id="u_eqn">Système CH : I = ¹H, S = ¹³C. À l'équilibre σ = I<sub>z</sub> + 0,25 S<sub>z</sub>. Offsets ¹H 30 Hz, ¹³C −20 Hz. Délais en ms, valeurs réelles (J = 140 Hz → 1/(4J) = 1,79 ms).</p>
</div>`,
  init(root) {
    R = root;
    const pre = $('#u_pre', R);
    pre.innerHTML += Object.keys(PRESETS).map(k => `<option>${k}</option>`).join('');
    pre.onchange = () => { if (!pre.value) return; hist.push(); s.blocks = presets()[pre.value](s.p.J); s.sel = -1; pre.value = ''; renderTL(); upd(true); s.play = true; btn(); };
    $('#u_pal', R).onclick = e => {
      const t = e.target.closest('[data-a]'); if (!t) return;
      const v = t.dataset.a, ai = s.blocks.findIndex(b => b.type === 'acq');
      hist.push();
      if (v === 'acq') { if (ai < 0) s.blocks.push(acq(homo() ? 'I' : 'S', false)); s.sel = s.blocks.length - 1; }
      else {
        const b = v === 'd' ? del(q(s.p.J)) : v === 'g' ? grd(1) : v === 't1' ? t1b(1) : pul(v.split(',')[0], +v.split(',')[1]);
        s.blocks.splice(ai >= 0 ? ai : s.blocks.length, 0, b); s.sel = s.blocks.indexOf(b);
      }
      renderTL(); upd();
    };
    chipControls($('#u_tl', R), ops);
    $('#u_sys', R).onclick = e => { const b = e.target.closest('[data-v]'); if (b) setMode(b.dataset.v); };
    $('#u_un', R).onclick = () => hist.undo();
    $('#u_re', R).onclick = () => hist.redo();
    undoKeys(R, hist);
    $('#u_sh', R).onclick = () => { persist(); copyLink(shareURL(ID, query()), $('#u_msg', R)); };
    pickable($('#u_dg', R), () => dg, pick);
    $('#u_an', R).onclick = () => { s.play = !s.play; if (s.play && s.fi >= res.frames.length - 1) s.fi = 0; btn(); };
    const u = coalesce(() => upd());
    sliders.J = slider(R, 'u_J', s.p, 'J', v => Math.round(v) + ' Hz', u);
    sliders.T2I = slider(R, 'u_T2I', s.p, 'T2I', v => nt(v) + ' s', u);
    sliders.T2S = slider(R, 'u_T2S', s.p, 'T2S', v => nt(v) + ' s', u);
    // séquence de départ : le lien s'il y en a un, sinon la dernière séquence de ce navigateur
    const hp = hashParts();
    const ignored = n => n ? ` ${n} élément${n > 1 ? 's' : ''} non reconnu${n > 1 ? 's' : ''}, ignoré${n > 1 ? 's' : ''}.` : '';
    if (hp.id === ID && hp.q.seq != null) msg('Séquence chargée depuis le lien.' + ignored(load(hp.q)));
    else { const st = stored(KEY); if (st) msg('Ta dernière séquence a été restaurée.' + ignored(load(parseQuery(st)))); }
    window.addEventListener('hashchange', () => {
      const h = hashParts();
      if (h.id !== ID || h.q.seq == null || queryString(h.q) === lastQ) return;
      const was = s.p.mode;
      hist.push(); const n = load(h.q); if (s.p.mode !== was) hist.clear();
      renderTL(); upd(true);
      msg('Séquence chargée depuis le lien.' + ignored(n));
    });
    [$('#u_h', R), $('#u_c', R)].forEach(cv => dragView(cv, () => res && draw()));
    renderTL();
    simulate(); s.fi = 0;
    this._first = true;
  },
  draw() { if (this._first) { this._first = false; upd(true); } else { draw(); draw2D(); persist(); } },
  tick(dt) {
    if (!s.play || !res) return;
    s.reste = (s.reste || 0) + dt * 45; const pas = Math.floor(s.reste); if (!pas) return; s.reste -= pas; s.fi = Math.min(res.frames.length - 1, s.fi + pas);
    if (s.fi >= res.frames.length - 1) { s.play = false; btn(); }
    draw();
  },
};
