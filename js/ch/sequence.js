import { seqDiagram, pickable } from '../diagram.js';
import { hashParts, writeHash, queryString, shareURL, store, stored, parseQuery, encPhase, decPhase, num, undoStack, chipControls, blockOpsHTML, wireBlockOps, undoKeys, copyLink } from '../seqedit.js';
import { $, C, H, nf, nt, col, tex, sphere, dragView, plot, slider, lorentz, coalesce, DEG, TAU, nuance } from '../core.js';

// ---------------------------------------------------------------------
//  Constructeur de séquences : un spin, des isochromats (inhomogénéité),
//  relaxation T1/T2. Chaque bloc montre son équation et son effet.
// ---------------------------------------------------------------------
function qn(p) {
  const a = [-3.969683028665376e+01, 2.209460984245205e+02, -2.759285104469687e+02, 1.383577518672690e+02, -3.066479806614716e+01, 2.506628277459239e+00];
  const b = [-5.447609879822406e+01, 1.615858368580409e+02, -1.556989798598866e+02, 6.680131188771972e+01, -1.328068155288572e+01];
  const r0 = p - 0.5, r = r0 * r0;
  if (Math.abs(r0) < 0.475) return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * r0 / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  return Math.sign(r0) * Math.sqrt(-2 * Math.log(Math.min(p, 1 - p))) * 0.92;
}
const P = (a, ph) => ({ t: 'p', a, ph });
const D = sec => ({ t: 'd', s: sec });
const A = () => ({ t: 'acq' });
const PRESETS = {
  'Impulsion-acquisition': [P(90, 0), A()],
  'Écho de Hahn': [P(90, 0), D(0.6), P(180, 90), D(0.6), A()],
  'Inversion-récupération': [P(180, 0), D(1), P(90, 0), A()],
  'CPMG (2 échos)': [P(90, 0), D(0.3), P(180, 90), D(0.3), D(0.3), P(180, 90), D(0.3), A()],
  'Deux 90° (stockage)': [P(90, 0), D(0.3), P(90, 0), A()],
};
const PH = { 0: 'x', 90: 'y', 180: '−x', 270: '−y' };
const phn = p => PH[((p % 360) + 360) % 360] ?? p + '°';
const s = { blocks: PRESETS['Écho de Hahn'].map(b => ({ ...b })), sel: -1, nu: 0.5, dnu: 2, T1: 2, T2: 1.5, iso: true, fi: 0, play: false };
let R, sim = null;
const NA = 41, NBIG = 301, ACQT = 1.4;

function rot(v, a, ph) { // rotation d'angle a (rad) autour de (cos ph, sin ph, 0)
  const n = [Math.cos(ph), Math.sin(ph), 0], c = Math.cos(a), si = Math.sin(a), d = n[0] * v[0] + n[1] * v[1];
  const cr = [n[1] * v[2], -n[0] * v[2], n[0] * v[1] - n[1] * v[0]];
  return [v[0] * c + cr[0] * si + n[0] * d * (1 - c), v[1] * c + cr[1] * si + n[1] * d * (1 - c), v[2] * c + cr[2] * si];
}
function free(v, off, t) {
  const p = TAU * off * t, c = Math.cos(p), si = Math.sin(p), e2 = Math.exp(-t / s.T2), e1 = Math.exp(-t / s.T1);
  return [(v[0] * c - v[1] * si) * e2, (v[0] * si + v[1] * c) * e2, 1 + (v[2] - 1) * e1];
}
const offs = N => Array.from({ length: N }, (_, k) => s.nu + s.dnu / 2.3548 * qn((k + 0.5) / N));
const mean = E => E.reduce((m, v) => [m[0] + v[0] / E.length, m[1] + v[1] / E.length, m[2] + v[2] / E.length], [0, 0, 0]);

function simulate() {
  const off = offs(NA), offB = offs(NBIG);
  let E = off.map(() => [0, 0, 1]), EB = offB.map(() => [0, 0, 1]);
  const frames = [], before = [], after = [];
  const snap = (bi, f) => frames.push({ bi, f, net: mean(E), iso: E.filter((_, k) => k % 3 === 0).map(v => v.slice()) });
  snap(-1, 1);
  let acqIdx = -1;
  for (let i = 0; i < s.blocks.length; i++) {
    const b = s.blocks[i];
    before[i] = mean(E);
    if (b.t === 'acq') { acqIdx = i; break; }
    if (b.t === 'p') {
      const n = Math.max(8, Math.round(Math.abs(b.a) / 4));
      for (let f = 1; f <= n; f++) { E = E.map(v => rot(v, b.a * DEG / n, b.ph * DEG)); snap(i, f / n); }
      EB = EB.map(v => rot(v, b.a * DEG, b.ph * DEG));
    } else {
      const n = Math.max(16, Math.min(140, Math.ceil(b.s * 60)));
      for (let f = 1; f <= n; f++) { E = E.map((v, k) => free(v, off[k], b.s / n)); snap(i, f / n); }
      EB = EB.map((v, k) => free(v, offB[k], b.s));
    }
    after[i] = mean(E);
  }
  let fid = [], spec = [];
  if (acqIdx >= 0) {
    after[acqIdx] = before[acqIdx];
    const n = 120;
    for (let f = 1; f <= n; f++) { E = E.map((v, k) => free(v, off[k], ACQT / n)); snap(acqIdx, f / n); }
    for (let j = 0; j <= 300; j++) {
      const t = j / 300 * 4; let x = 0;
      EB.forEach((v, k) => { const p = TAU * offB[k] * t; x += (v[0] * Math.cos(p) - v[1] * Math.sin(p)); });
      fid.push([t, x / NBIG * Math.exp(-t / s.T2)]);
    }
    for (let j = 0; j <= 300; j++) {
      const f = -6 + j / 25; let y = 0;
      EB.forEach((v, k) => { const [lr, li] = lorentz(f, offB[k], s.T2); y += v[0] * lr - v[1] * li; });
      spec.push([f, y / NBIG]);
    }
  }
  return { frames, before, after, acqIdx, fid, spec, mxy: acqIdx >= 0 ? Math.hypot(EB.reduce((a, v) => a + v[0], 0) / NBIG, EB.reduce((a, v) => a + v[1], 0) / NBIG) : 0, perIso: acqIdx >= 0 ? EB.reduce((a, v) => a + Math.hypot(v[0], v[1]), 0) / NBIG : 0, zAcq: acqIdx >= 0 ? EB.reduce((a, v) => a + v[2], 0) / NBIG : 0 };
}

// --- description de chaque bloc ---
function label(b) { return b.t === 'p' ? `${Math.round(b.a)}°${phn(b.ph)}` : b.t === 'd' ? `τ ${nt(b.s)} s` : 'acq'; }
function echoOf(i) {
  const B = s.blocks, b = B[i];
  if (!b || b.t !== 'd') return null;
  const is180 = x => x && x.t === 'p' && Math.abs(Math.abs(x.a) - 180) < 3;
  if (is180(B[i + 1]) && B[i + 2] && B[i + 2].t === 'd' && Math.abs(B[i + 2].s - b.s) < 1e-3) return 'first';
  if (is180(B[i - 1]) && B[i - 2] && B[i - 2].t === 'd' && Math.abs(B[i - 2].s - b.s) < 1e-3) return 'second';
  return null;
}
const v3 = m => `(${nt(m[0])} ; ${nt(m[1])} ; ${nt(m[2])})`;
function describe(i) {
  const b = s.blocks[i], m0 = sim.before[i], m1 = sim.after[i];
  if (!m0) return '<span class="note">ignoré : après l\'acquisition</span>';
  if (b.t === 'p') {
    const a = ((Math.round(b.a) % 360) + 360) % 360;
    const kind = a === 90 || a === 270 ? 'bascule z ↔ plan' : a === 180 ? 'inversion / retournement' : a === 0 ? 'tour complet' : 'rotation partielle';
    return `<b>${label(b)}</b> — ${kind} autour de ${phn(b.ph)} : M ${v3(m0)} → ${v3(m1)}`;
  }
  if (b.t === 'd') {
    const e = echoOf(i);
    let t = `<b>${label(b)}</b> — précession de ${nf(360 * s.nu * b.s, 0).replace('{,}', ',')}°, relaxation : M ${v3(m0)} → ${v3(m1)}`;
    if (e === 'first') t += ' · <span class="o">début d\'un écho</span> : les isochromats s\'étalent';
    if (e === 'second') t += ' · <span class="o">écho à la fin de ce délai</span> : les isochromats se réalignent';
    return t;
  }
  return `<b>acquisition</b> — signal ∝ |M<sub>xy</sub>| = ${nt(sim.mxy)} M₀`;
}
function verdict() {
  if (sim.acqIdx < 0) return 'Ajoute une <b>acquisition</b> à la fin pour obtenir un signal.';
  if (sim.mxy > 0.1) {
    const last = s.blocks.slice(0, sim.acqIdx).filter(b => b.t === 'p').length;
    return `Signal détecté : <b>${nt(sim.mxy)} M₀</b>${last ? '' : ''}. ${sim.perIso > sim.mxy * 1.3 ? 'Une partie est perdue par dispersion des isochromats (inhomogénéité) : un écho la récupérerait.' : ''}`;
  }
  if (sim.perIso > 0.2) return `Signal quasi nul : chaque isochromat a encore une aimantation transverse (≈ ${nt(sim.perIso)}), mais leurs phases sont <b>dispersées</b>. Un écho (τ – 180° – τ, délais égaux) les réalignerait.`;
  if (Math.abs(sim.zAcq) > 0.2) return `Signal quasi nul : l'aimantation est <b>le long de z</b> (M<sub>z</sub> ≈ ${nt(sim.zAcq)}). Il manque une impulsion de lecture, ou l'angle total vaut 180°/360°.`;
  return 'Signal quasi nul : l\'aimantation a disparu (relaxation).';
}

// --- dessin ---
const items = () => s.blocks.map(b => b.t === 'p' ? { type: 'pulse', ch: { H: { angle: b.a, phase: b.ph } } }
  : b.t === 'd' ? { type: 'delay', label: `${nt(b.s)} s` } : { type: 'acq', obs: 'H' });
let dg = null;
function curBlock() { const f = sim.frames[Math.min(s.fi, sim.frames.length - 1)]; return f ? f.bi : -1; }
function draw() {
  const c = C(), fr = sim.frames[Math.min(s.fi, sim.frames.length - 1)];
  const bi = fr.bi, b = s.blocks[bi];
  const arrows = [{ v: fr.net, color: c.m, w: 4.5 }];
  if (s.iso) fr.iso.forEach((v, k) => arrows.push({ v, color: nuance(k / (fr.iso.length - 1)), w: 1.4, alpha: 0.6 }));
  const trail = [];
  for (let k = s.fi; k >= 0 && sim.frames[k].bi === bi && trail.length < 160; k--) trail.unshift(sim.frames[k].net);
  sphere($('#q_s', R), arrows, { b1: b && b.t === 'p' && fr.f < 1 ? b.ph : null, trail, shadow: true });
  const acqDone = sim.acqIdx >= 0 && bi === sim.acqIdx;
  plot($('#q_f', R), [{ pts: acqDone ? sim.fid.filter(p => p[0] <= fr.f * 4) : [], color: c.x, w: 1.8 }], { xmin: 0, xmax: 4, ymin: -1, ymax: 1, title: 'FID (Mₓ)', xlabel: 't →' });
  plot($('#q_p', R), [{ pts: acqDone && fr.f >= 1 ? sim.spec : [], color: c.acc, w: 2 }], { xmin: -6, xmax: 6, rev: true, ymin: -s.T2 * 0.5, ymax: s.T2 * 1.05, title: 'spectre', xlabel: '← f (Hz)' });
  // timeline
  R.querySelectorAll('#q_tl .blk').forEach(el => { const i = +el.dataset.i; el.classList.toggle('cur', i === bi); el.classList.toggle('sel', i === s.sel); });
  R.querySelectorAll('#q_log li').forEach(el => el.classList.toggle('cur', +el.dataset.i === bi));
  dg = seqDiagram($('#q_dg', R), items(), { lanes: ['H'], cur: { i: bi, frac: fr.f }, sel: s.sel });
  eq(bi, fr);
}
function eq(bi, fr) {
  const b = s.blocks[bi], m0 = bi >= 0 ? sim.before[bi] : [0, 0, 1];
  if (bi < 0 || !b) { tex($('#q_l', R), String.raw`\text{équilibre : }\ \mathbf M=(0,\,0,\,M_0)`); return; }
  if (b.t === 'p') {
    const a = b.a * DEG, ph = b.ph * DEG, M = [0, 1, 2].map(k => rot([k === 0 ? 1 : 0, k === 1 ? 1 : 0, k === 2 ? 1 : 0], a, ph));
    const m1 = rot(m0, a, ph);
    const mat = [0, 1, 2].map(r => [0, 1, 2].map(k => nf(M[k][r])).join('&')).join('\\\\');
    tex($('#q_l', R), String.raw`R_{${phn(b.ph).replace('−', '-')}}(${Math.round(b.a)}^\circ)\,\mathbf M=\begin{pmatrix}${mat}\end{pmatrix}\begin{pmatrix}${nf(m0[0])}\\${nf(m0[1])}\\${nf(m0[2])}\end{pmatrix}=\begin{pmatrix}${col(H.x, nf(m1[0]))}\\${col(H.y, nf(m1[1]))}\\${col(H.z, nf(m1[2]))}\end{pmatrix}`);
  } else if (b.t === 'd') {
    const p = TAU * s.nu * b.s, e2 = Math.exp(-b.s / s.T2), e1 = Math.exp(-b.s / s.T1);
    tex($('#q_l', R), String.raw`\varphi=2\pi\nu\tau=${nf(p / DEG, 0)}^\circ:\ \begin{aligned}${col(H.x, "M_x'")}&=(M_x\cos\varphi-M_y\sin\varphi)\,e^{-\tau/T_2}\\ ${col(H.y, "M_y'")}&=(M_x\sin\varphi+M_y\cos\varphi)\,e^{-\tau/T_2}\\ ${col(H.z, "M_z'")}&=M_0+(M_z-M_0)\,e^{-\tau/T_1}=1+(${nf(m0[2])}-1)\times${nf(e1)}\end{aligned}`);
  } else {
    tex($('#q_l', R), String.raw`s(t)=\frac1N\sum_k\big(M_{x,k}+iM_{y,k}\big)\,e^{i2\pi\delta_kt}\,e^{-t/T_2}\ \xrightarrow{\ \mathcal F\ }\ S(f),\qquad |M_{xy}|=${col(H.o, nf(sim.mxy))}`);
  }
}

// --- lien partageable : #sequence?seq=90x,d0.6,180y,d0.6,a&nu=0.5&dnu=2&T1=2&T2=1.5 ---
// impulsion = angle + phase (x, y, -x, -y, pNNN) ; dNNN = délai (s) ; a = acquisition
const ID = 'sequence', KEY = 'rmnv.' + ID;
const PKEYS = { nu: [-10, 10], dnu: [0, 10], T1: [0.05, 20], T2: [0.05, 20] };
const sliders = {};
const encBlock = b => b.t === 'p' ? `${+b.a}${encPhase(b.ph)}` : b.t === 'd' ? 'd' + +(+b.s).toFixed(3) : 'a';
function decBlock(t) {
  let m;
  if (t === 'a') return A();
  if ((m = /^d(.+)$/.exec(t))) { const v = num(m[1], 0, 60); return isNaN(v) ? null : D(v); }
  if ((m = /^(-?\d+(?:\.\d+)?)(.*)$/.exec(t))) { const a = num(m[1], -720, 720), ph = decPhase(m[2]); return isNaN(a) || isNaN(ph) ? null : P(a, ph); }
  return null;
}
function query() { const q = { seq: s.blocks.map(encBlock).join(',') }; for (const k in PKEYS) q[k] = +(+s[k]).toFixed(4); return q; }
function load(q) {
  let bad = 0;
  if (q.seq != null) {
    const bl = [];
    q.seq.split(',').filter(Boolean).slice(0, 64).forEach(t => { const b = decBlock(t.trim()); if (b) bl.push(b); else bad++; });
    s.blocks = bl; s.sel = -1;
  }
  for (const k in PKEYS) if (q[k] != null) { const v = num(q[k], ...PKEYS[k]); if (isNaN(v)) bad++; else { s[k] = v; if (sliders[k]) sliders[k].set(v); } }
  return bad;
}
let lastQ = '';
function persist() {
  if (!R || !R.classList.contains('on')) return;
  const q = query(); lastQ = queryString(q);
  writeHash(ID, q); store(KEY, lastQ);
}
const msg = h => { $('#q_msg', R).innerHTML = h; };
const hist = undoStack(() => JSON.stringify(s.blocks), v => { s.blocks = JSON.parse(v); s.sel = -1; renderTimeline(); update(); }, () => {
  $('#q_un', R).disabled = !hist.canUndo; $('#q_re', R).disabled = !hist.canRedo;
});
function mutate(fn) { hist.push(); fn(); renderTimeline(); update(); }
const ops = {
  pick: i => pick(i),
  del: i => mutate(() => { s.blocks.splice(i, 1); s.sel = -1; }),
  move: (i, j) => { if (j < 0 || j >= s.blocks.length || i === j) return; mutate(() => { const [b] = s.blocks.splice(i, 1); s.blocks.splice(j, 0, b); s.sel = j; }); },
  dup: i => { if (!s.blocks[i] || s.blocks[i].t === 'acq') return; mutate(() => { s.blocks.splice(i + 1, 0, { ...s.blocks[i] }); s.sel = i + 1; }); },
};
let snap = false;
const touch = () => { if (!snap) { hist.push(); snap = true; } };

// --- interface ---
function renderTimeline() {
  $('#q_tl', R).innerHTML = s.blocks.map((b, i) => `<span class="blk" data-i="${i}" role="button" tabindex="0" aria-label="bloc ${i + 1} : ${label(b)} (Entrée : régler, Maj+flèches : déplacer, Suppr : supprimer)">${label(b)}<span class="x" data-del="${i}" aria-hidden="true">✕</span></span>`).join('') || '<span class="empty">Ajoute des blocs avec les boutons ci-dessus.</span>';
  renderEditor();
}
function renderEditor() {
  const b = s.blocks[s.sel], el = $('#q_ed', R);
  snap = false;
  if (!b) { el.innerHTML = '<p class="note">Touche un bloc de la séquence pour le régler, ou fais-le glisser pour le déplacer.</p>'; return; }
  if (b.t === 'acq') el.innerHTML = '<p class="note">Acquisition : toujours la dernière opération utile ; les blocs placés après sont ignorés.</p>';
  else if (b.t === 'p') {
    el.innerHTML = `<div class="sl"><label for="q_ea">angle</label><input id="q_ea" type="range" min="0" max="360" step="1" value="${b.a}"><output id="q_eao">${Math.round(b.a)}°</output></div>
      <div class="seg" id="q_eph">${[0, 90, 180, 270].map(p => `<button data-ph="${p}"${p === b.ph ? ' class="sel"' : ''}>phase ${phn(p)}</button>`).join('')}</div>`;
    const ua = coalesce(() => update(false));
    $('#q_ea', R).addEventListener('change', () => { snap = false; });
    $('#q_ea', R).addEventListener('input', e => { touch(); b.a = +e.target.value; $('#q_eao', R).textContent = b.a + '°'; ua(); });
    $('#q_eph', R).addEventListener('click', e => { const t = e.target.closest('[data-ph]'); if (!t) return; touch(); b.ph = +t.dataset.ph; renderEditor(); update(false); });
  } else {
    el.innerHTML = `<div class="sl"><label for="q_ed2">durée τ</label><input id="q_ed2" type="range" min="0" max="2.5" step="0.01" value="${b.s}"><output id="q_ed2o">${nt(b.s)} s</output></div>`;
    const ud = coalesce(() => update(false));
    $('#q_ed2', R).addEventListener('change', () => { snap = false; });
    $('#q_ed2', R).addEventListener('input', e => { touch(); b.s = +e.target.value; $('#q_ed2o', R).textContent = nt(b.s) + ' s'; ud(); });
  }
  el.insertAdjacentHTML('beforeend', blockOpsHTML(s.sel, s.blocks.length, b.t !== 'acq'));
  wireBlockOps(el, s.sel, ops);
}
function update(resetFrame = true) {
  sim = simulate();
  if (resetFrame) s.fi = sim.frames.length - 1;
  s.fi = Math.min(s.fi, sim.frames.length - 1);
  if (!resetFrame) s.fi = sim.frames.length - 1;
  R.querySelectorAll('#q_tl .blk').forEach((el, i) => { el.firstChild.textContent = label(s.blocks[i]); });
  $('#q_log', R).innerHTML = s.blocks.map((b, i) => `<li data-i="${i}">${describe(i)}</li>`).join('');
  $('#q_v', R).innerHTML = verdict();
  draw();
  persist();
}
function pick(i) {
  s.sel = i; renderEditor();
  let k = sim.frames.findIndex(f => f.bi === i); if (k < 0) k = sim.frames.length - 1;
  s.fi = k; s.play = true; btn(); draw();
}
const btn = () => { $('#q_an', R).textContent = s.play ? '❚❚ Pause' : '▶ Jouer la séquence'; };

export default {
  id: 'sequence', nav: 'Concevoir : un spin',
  html: String.raw`
<div class="viz">
  <canvas id="q_s" style="aspect-ratio:1.5/1"></canvas><p class="cap">violet : aimantation nette · couleurs : isochromats (oriente la sphère au doigt)</p>
  <div class="row2"><canvas id="q_f" style="height:110px"></canvas><canvas id="q_p" style="height:110px"></canvas></div>
  <div class="live" id="q_l"></div>
  <canvas id="q_dg" class="dg" aria-label="diagramme de la séquence (cliquer un bloc pour le régler)"></canvas>
  <div class="ctrl">
    <div class="pal" id="q_pal">
      <button class="p90" data-add="90,0">90°ₓ</button><button class="p90" data-add="90,90">90°ᵧ</button>
      <button class="p180" data-add="180,0">180°ₓ</button><button class="p180" data-add="180,90">180°ᵧ</button>
      <button class="p90" data-add="45,0">θ (réglable)</button>
      <button class="pd" data-add="d">délai τ</button><button class="pa" data-add="acq">acquisition</button>
    </div>
    <div class="tl" id="q_tl"></div>
    <div id="q_ed"></div>
    <div class="btns"><button class="pri" id="q_an">▶ Jouer la séquence</button><select id="q_pre" aria-label="séquences types"><option value="">Séquences types…</option></select><button id="q_iso" class="sel">isochromats</button></div>
    <div class="btns"><button id="q_un" disabled title="Ctrl+Z">↶ Annuler</button><button id="q_re" disabled title="Ctrl+Maj+Z">↷ Rétablir</button><button id="q_sh">Partager le lien</button></div>
    <p class="note" id="q_msg" aria-live="polite"></p>
    <details><summary>Paramètres de l'échantillon</summary>
      <div class="ctrl">
        <div class="sl"><label for="q_nu">offset ν</label><input id="q_nu" type="range" min="-3" max="3" step="0.05"><output id="q_nuo"></output></div>
        <div class="sl"><label for="q_dnu">inhomogénéité</label><input id="q_dnu" type="range" min="0" max="5" step="0.1"><output id="q_dnuo"></output></div>
        <div class="sl"><label for="q_T1">T₁</label><input id="q_T1" type="range" min="0.2" max="5" step="0.05"><output id="q_T1o"></output></div>
        <div class="sl"><label for="q_T2">T₂</label><input id="q_T2" type="range" min="0.2" max="5" step="0.05"><output id="q_T2o"></output></div>
      </div>
    </details>
  </div>
</div>
<div class="txt">
  <h2>Construire sa séquence, et voir ce qu'elle fait</h2>
  <p>Assemble des blocs : impulsions, délais, acquisition. Chaque bloc est une des opérations des chapitres précédents. Pendant la lecture, l'équation sous le dessin est celle du bloc en cours, avec ses vraies valeurs : la <b>matrice de rotation</b> pour une impulsion (chapitre {{ch:impulsion}}), la <b>précession et la relaxation</b> pour un délai (chapitres {{ch:fid}} et {{ch:relaxation}}), la <b>transformée de Fourier</b> pour l'acquisition (chapitre {{ch:fourier}}).</p>
  <p>Sous l'équation, le <b>diagramme de séquence</b> utilise la notation des articles et des manuels : une ligne par canal, le temps de gauche à droite, un rectangle fin et plein pour une 90°, un rectangle large et vide pour une 180°, la phase écrite au-dessus, la FID à la fin. Le trait orange suit la lecture ; un clic sur un bloc le sélectionne. L'échelle est schématique : une impulsion dure quelques µs, un délai bien plus.</p>
  <p id="q_v" class="try"></p>
  <h3>Ce que fait ta séquence, bloc par bloc</h3>
  <ol class="log" id="q_log"></ol>
  <h3>Idées d'expériences</h3>
  <ul>
    <li><b>Calibrer</b> : remplace la 90° par θ réglable et cherche l'angle qui annule le signal.</li>
    <li><b>Écho imparfait</b> : dans l'écho de Hahn, rends les deux délais inégaux. Le signal diminue : l'écho se forme avant ou après l'acquisition.</li>
    <li><b>Mesurer T₁</b> : avec l'inversion-récupération, cherche le délai qui annule le signal, puis compare à T₁·ln 2.</li>
    <li><b>CP contre CPMG</b> : dans le CPMG, passe les 180° en phase x et mets un angle de 170° : l'erreur s'accumule.</li>
    <li><b>Stockage</b> : avec deux 90° séparées par un délai, la seconde ramène vers z la composante perpendiculaire à son axe : le signal dépend de cos(2πντ).</li>
  </ul>
  <p class="note">Les fréquences sont exprimées en Hz « réduits » (quelques Hz, délais de l'ordre de la seconde) pour que les rotations restent visibles. La physique est identique à l'échelle réelle (centaines de Hz, millisecondes). Modèle : un spin ½, impulsions idéales et instantanées, 301 isochromats pour le signal.</p>
</div>`,
  init(root) {
    R = root;
    const pre = $('#q_pre', R);
    pre.innerHTML += Object.keys(PRESETS).map(k => `<option>${k}</option>`).join('');
    pre.addEventListener('change', () => { if (!pre.value) return; hist.push(); s.blocks = PRESETS[pre.value].map(b => ({ ...b })); s.sel = -1; pre.value = ''; renderTimeline(); update(); s.fi = 0; s.play = true; btn(); });
    $('#q_pal', R).addEventListener('click', e => {
      const t = e.target.closest('[data-add]'); if (!t) return;
      const v = t.dataset.add, acqI = s.blocks.findIndex(b => b.t === 'acq');
      if (v === 'acq' && acqI >= 0) return;
      hist.push();
      if (v === 'acq') s.blocks.push(A());
      else {
        const blk = v === 'd' ? D(0.5) : P(+v.split(',')[0], +v.split(',')[1]);
        s.blocks.splice(acqI >= 0 ? acqI : s.blocks.length, 0, blk);
        s.sel = s.blocks.indexOf(blk);
      }
      renderTimeline(); update();
    });
    chipControls($('#q_tl', R), ops);
    $('#q_un', R).onclick = () => hist.undo();
    $('#q_re', R).onclick = () => hist.redo();
    undoKeys(R, hist);
    $('#q_sh', R).onclick = () => { persist(); copyLink(shareURL(ID, query()), $('#q_msg', R)); };
    pickable($('#q_dg', R), () => dg, pick);
    $('#q_an', R).addEventListener('click', () => { s.play = !s.play; if (s.play && s.fi >= sim.frames.length - 1) s.fi = 0; btn(); });
    $('#q_iso', R).addEventListener('click', e => { s.iso = !s.iso; e.target.classList.toggle('sel', s.iso); draw(); });
    const u = coalesce(() => update(false));
    sliders.nu = slider(R, 'q_nu', s, 'nu', v => nt(v) + ' Hz', u);
    sliders.dnu = slider(R, 'q_dnu', s, 'dnu', v => nt(v, 1) + ' Hz', u);
    sliders.T1 = slider(R, 'q_T1', s, 'T1', v => nt(v) + ' s', u);
    sliders.T2 = slider(R, 'q_T2', s, 'T2', v => nt(v) + ' s', u);
    const hp = hashParts();
    const ignored = n => n ? ` ${n} élément${n > 1 ? 's' : ''} non reconnu${n > 1 ? 's' : ''}, ignoré${n > 1 ? 's' : ''}.` : '';
    if (hp.id === ID && hp.q.seq != null) msg('Séquence chargée depuis le lien.' + ignored(load(hp.q)));
    else { const st = stored(KEY); if (st) msg('Ta dernière séquence a été restaurée.' + ignored(load(parseQuery(st)))); }
    window.addEventListener('hashchange', () => {
      const h = hashParts();
      if (h.id !== ID || h.q.seq == null || queryString(h.q) === lastQ) return;
      hist.push(); const n = load(h.q); renderTimeline(); update(); s.fi = 0;
      msg('Séquence chargée depuis le lien.' + ignored(n));
    });
    dragView($('#q_s', R), () => draw());
    renderTimeline();
    sim = simulate(); s.fi = 0;
    $('#q_log', R).innerHTML = s.blocks.map((b, i) => `<li data-i="${i}">${describe(i)}</li>`).join('');
    $('#q_v', R).innerHTML = verdict();
  },
  draw() { draw(); persist(); },
  tick(dt) {
    if (!s.play || !sim) return;
    s.reste = (s.reste || 0) + dt * 45; const pas = Math.floor(s.reste); if (!pas) return; s.reste -= pas; s.fi = Math.min(sim.frames.length - 1, s.fi + pas);
    if (s.fi >= sim.frames.length - 1) { s.play = false; btn(); }
    draw();
  },
};
