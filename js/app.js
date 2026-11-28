// =====================================================================
//  RMN Visuelle — interface
// =====================================================================
import {
  DEFAULT_PARAMS, NUCLEI, run, derive, spinNames, evalMs, eventMs, computeFID, spectrum,
  referenceSequence, scanDelay, compute2D, FRAME_STRIDE, observedSpins,
} from './engine.js';
import { PRESETS, LEARN } from './sequences.js';
import { BlochView, COLORS } from './bloch.js';
import { diagramSVG, phaseName, fmtMs, esc } from './diagram.js';
import { explainEvent, analyze, autoCaption } from './explain.js';
import { toBruker } from './bruker.js';
import { CHAPTERS } from './theory.js';

const $ = s => document.querySelector(s);
const clone = o => JSON.parse(JSON.stringify(o));

const state = {
  seq: null, params: null, res: null, fi: 0, playing: false, speed: 1,
  curEv: -2, specMode: 're', show2D: false, presetId: null, about: '', edited: false,
};
let bloch;

// ---------------------------------------------------------------------
//  Démarrage
// ---------------------------------------------------------------------
function init() {
  bloch = new BlochView($('#bloch'));
  // bibliothèque
  const sel = $('#preset');
  const cats = [...new Set(PRESETS.map(p => p.category))];
  sel.innerHTML = cats.map(c => `<optgroup label="${c}">${PRESETS.filter(p => p.category === c).map(p => `<option value="${p.id}">${p.name}${p.bruker ? ' — ' + p.bruker : ''}</option>`).join('')}</optgroup>`).join('');
  sel.addEventListener('change', () => loadPreset(sel.value));

  // onglets
  document.querySelectorAll('nav [data-tab]').forEach(b => b.addEventListener('click', () => showTab(b.dataset.tab)));

  // barre d'ajout
  document.querySelectorAll('[data-add]').forEach(b => b.addEventListener('click', () => addEvent(b.dataset.add)));

  // sphère
  $('#bl-spin').addEventListener('change', e => { bloch.opts.spin = +e.target.value; updateScale(); drawFrame(); });
  $('#bl-comps').addEventListener('change', e => { bloch.opts.comps = e.target.checked; drawFrame(); });
  $('#bl-iso').addEventListener('change', e => { bloch.opts.iso = e.target.checked; drawFrame(); });
  $('#bl-trail').addEventListener('change', e => { bloch.opts.trail = e.target.checked; drawFrame(); });
  $('#bl-reset').addEventListener('click', () => bloch.resetView());

  // timeline
  $('#play').addEventListener('click', togglePlay);
  $('#slider').addEventListener('input', e => { state.fi = +e.target.value; state.playing = false; updPlay(); drawFrame(); });
  $('#speed').addEventListener('change', e => { state.speed = +e.target.value; });
  $('#prev-ev').addEventListener('click', () => jumpEvent(-1));
  $('#next-ev').addEventListener('click', () => jumpEvent(1));
  document.addEventListener('keydown', e => {
    if (e.target.matches('input, textarea, select')) return;
    if (e.code === 'Space') { e.preventDefault(); togglePlay(); }
    if (e.code === 'ArrowRight') jumpEvent(1);
    if (e.code === 'ArrowLeft') jumpEvent(-1);
  });

  // diagramme cliquable
  $('#diagram').addEventListener('click', e => {
    const g = e.target.closest('[data-ev]');
    if (!g) return;
    gotoEvent(+g.dataset.ev);
    const card = document.querySelector(`.evc[data-i="${g.dataset.ev}"]`);
    if (card) { card.classList.add('flash'); card.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); setTimeout(() => card.classList.remove('flash'), 900); }
  });

  // spectre
  $('#spec-mode').addEventListener('change', e => { state.specMode = e.target.value; drawSpectrum(); });
  $('#btn-2d').addEventListener('click', run2D);
  $('#btn-1d').addEventListener('click', () => { state.show2D = false; $('#spec2d').hidden = true; $('#spectrum').hidden = false; $('#btn-1d').hidden = true; });
  new ResizeObserver(() => drawSpectrum()).observe($('#spectrum'));

  // analyse
  $('#btn-opt').addEventListener('click', optimize);
  $('#btn-bruker').addEventListener('click', () => { $('#bruker-out').textContent = toBruker(state.seq, state.params); $('#btn-copy').hidden = false; });
  $('#btn-copy').addEventListener('click', () => navigator.clipboard && navigator.clipboard.writeText($('#bruker-out').textContent));

  // méta
  $('#seq-name').addEventListener('input', e => { state.seq.name = e.target.value; });
  $('#seq-bruker').addEventListener('input', e => { state.seq.bruker = e.target.value; });

  // stockage
  $('#btn-save').addEventListener('click', saveLocal);
  $('#my-seqs').addEventListener('change', e => { if (e.target.value) loadLocal(e.target.value); });
  $('#btn-del').addEventListener('click', delLocal);
  $('#btn-export').addEventListener('click', exportJSON);
  $('#btn-import').addEventListener('click', () => $('#file-import').click());
  $('#file-import').addEventListener('change', importJSON);
  $('#btn-share').addEventListener('click', shareLink);
  refreshLocalList();

  // éditeur (délégation)
  $('#events').addEventListener('input', onEditorInput);
  $('#events').addEventListener('change', onEditorInput);
  $('#events').addEventListener('click', onEditorClick);
  $('#params').addEventListener('input', onParamInput);
  $('#params').addEventListener('change', onParamInput);

  // liens théorie → simulateur
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-preset]');
    if (!a) return;
    e.preventDefault();
    loadPreset(a.dataset.preset); showTab('sim');
  });

  // séquence partagée ?
  learnInit();
  if (!loadFromHash()) loadPreset('zg');
  requestAnimationFrame(tick);
}

function showTab(t) {
  document.querySelectorAll('nav [data-tab]').forEach(b => b.classList.toggle('active', b.dataset.tab === t));
  document.querySelectorAll('.tab').forEach(s => s.classList.toggle('active', s.id === 'tab-' + t));
  if (t === 'theory') renderTheory();
  if (t === 'sim') { state.curEv = -2; drawFrame(); drawSpectrum(); }
  if (t === 'learn') learnDraw(true);
  window.scrollTo({ top: 0 });
}

// ---------------------------------------------------------------------
//  Chargement
// ---------------------------------------------------------------------
function loadPreset(id) {
  const p = PRESETS.find(x => x.id === id) || PRESETS[0];
  state.presetId = p.id;
  $('#preset').value = p.id;
  setSequence({ name: p.name, bruker: p.bruker, events: clone(p.events) }, { ...DEFAULT_PARAMS, ...p.params }, p.about);
}

function setSequence(seq, params, about = '') {
  state.seq = seq; state.params = params; state.about = about; state.edited = false;
  $('#about-seq').innerHTML = about ? `<details><summary>À propos de cette séquence</summary>${about}</details>` : '';
  $('#about-seq').hidden = !about;
  $('#seq-name').value = seq.name || '';
  $('#seq-bruker').value = seq.bruker || '';
  $('#optim-out').innerHTML = '';
  $('#bruker-out').textContent = ''; $('#btn-copy').hidden = true;
  state.fi = 0; state.curEv = -2; state.playing = false; updPlay();
  renderParams(); renderEditor(); recompute(true);
}

// ---------------------------------------------------------------------
//  Calcul
// ---------------------------------------------------------------------
let recTimer = null;
function scheduleRecompute() {
  state.edited = true;
  clearTimeout(recTimer);
  recTimer = setTimeout(() => recompute(false), 120);
}

function recompute(resetFrame) {
  const s = state;
  try {
    s.res = run(s.seq, s.params, { record: true });
  } catch (err) { console.error(err); return; }
  const nFr = s.res.frames.length;
  const sl = $('#slider');
  sl.max = Math.max(0, nFr - 1);
  if (resetFrame || s.fi >= nFr) s.fi = 0;
  sl.value = s.fi;
  s.curEv = -2;
  // sphère : sélecteur de spin
  const d = s.res.d, n = spinNames(s.params);
  const spSel = $('#bl-spin');
  const opts = d.hasS ? [[0, n.I], [1, n.S]] : [[0, n.I]];
  const prev = bloch.opts.spin;
  spSel.innerHTML = opts.map(([v, l]) => `<option value="${v}">${l}</option>`).join('');
  bloch.opts.spin = d.hasS ? Math.min(prev, 1) : 0;
  if (d.mode === 'hetero' && s.seq.events.some(e => e.type === 'acq' && e.obs === 'S') && resetFrame) bloch.opts.spin = 0;
  spSel.value = bloch.opts.spin;
  $('#bl-comps-wrap').hidden = !d.hasS;
  if (!d.hasS) bloch.opts.comps = false; else bloch.opts.comps = $('#bl-comps').checked;
  updateScale();
  $('#diagram').innerHTML = diagramSVG(s.seq, s.params, -1);
  $('#summary').innerHTML = analyze(s.seq, s.params, s.res).html;
  renderDelayHints();
  state.show2D = false; $('#spec2d').hidden = true; $('#spectrum').hidden = false; $('#btn-1d').hidden = true;
  $('#btn-2d').hidden = !(s.seq.events.some(e => e.type === 't1') && s.res.acqIdx >= 0);
  computeSpectrum();
  drawFrame();
  learnReset();
}

function updateScale() {
  const fr = state.res ? state.res.frames : [];
  const sp = bloch.opts.spin;
  let mx = 0;
  for (const f of fr) for (let c = 0; c < 2; c++) {
    const b = (sp * 2 + c) * FRAME_STRIDE;
    mx = Math.max(mx, Math.hypot(f.v[b], f.v[b + 1], f.v[b + 2]));
  }
  bloch.opts.scale = mx > 1e-6 ? 1 / (sp === 0 ? Math.max(1, mx) : mx) : 1;
  const n = spinNames(state.params), d = state.res ? state.res.d : null;
  const partner = sp === 0 ? n.S : n.I;
  let leg = `<span style="color:${COLORS.net}">■</span> aimantation nette`;
  if (d && d.hasS && bloch.opts.comps) leg += ` · <span style="color:${COLORS.a}">■</span> composante ${partner}=α · <span style="color:${COLORS.b}">■</span> ${partner}=β`;
  leg += ` · <span style="color:${COLORS.axis}">■</span> axe B₁`;
  if (Math.abs(bloch.opts.scale - 1) > 0.01) leg += ` · échelle ×${bloch.opts.scale.toFixed(2).replace('.', ',')} (rel. à M₀ de ¹H)`;
  $('#bloch-legend').innerHTML = leg.replace('Hₓ', 'H<sub>b</sub>');
}

// ---------------------------------------------------------------------
//  Animation
// ---------------------------------------------------------------------
let lastT = 0, acc = 0;
function tick(t) {
  const dt = Math.min(100, t - lastT); lastT = t;
  learnTick(dt);
  if (state.playing && state.res) {
    acc += dt / 16.7 * state.speed;
    const step = Math.floor(acc); acc -= step;
    if (step > 0) {
      state.fi += step;
      if (state.fi >= state.res.frames.length - 1) { state.fi = state.res.frames.length - 1; state.playing = false; updPlay(); }
      $('#slider').value = state.fi;
      drawFrame();
    }
  }
  requestAnimationFrame(tick);
}
function togglePlay() {
  if (!state.res) return;
  if (!state.playing && state.fi >= state.res.frames.length - 1) state.fi = 0;
  state.playing = !state.playing; updPlay();
}
function updPlay() { $('#play').textContent = state.playing ? '⏸' : '▶'; }

function jumpEvent(dir) {
  const fr = state.res.frames; if (!fr.length) return;
  const cur = fr[state.fi].ev;
  let target = cur + dir;
  target = Math.max(-1, Math.min(state.seq.events.length - 1, target));
  gotoEvent(target, dir > 0);
}
function gotoEvent(i, toEnd = true) {
  const fr = state.res.frames;
  let idx = -1;
  if (i < 0) idx = 0;
  else {
    for (let k = 0; k < fr.length; k++) if (fr[k].ev === i) { idx = k; if (!toEnd) break; }
    if (idx < 0) return;
  }
  state.fi = idx; state.playing = false; updPlay();
  $('#slider').value = idx; drawFrame();
}

function drawFrame() {
  const s = state;
  if (!s.res || !s.res.frames.length) return;
  const fr = s.res.frames[Math.min(s.fi, s.res.frames.length - 1)];
  const ev = fr.ev >= 0 ? s.seq.events[fr.ev] : null;
  // trajectoire de l'événement courant
  const trail = [];
  const sp = bloch.opts.spin;
  for (let k = s.fi; k >= 0 && s.res.frames[k].ev === fr.ev; k--) {
    const v = s.res.frames[k].v, b0 = (sp * 2) * FRAME_STRIDE, b1 = (sp * 2 + 1) * FRAME_STRIDE;
    trail.unshift([(v[b0] + v[b1]) / 2, (v[b0 + 1] + v[b1 + 1]) / 2, (v[b0 + 2] + v[b1 + 2]) / 2]);
  }
  let pulse = null;
  if (ev && ev.type === 'pulse' && fr.frac < 1) {
    const d = s.res.d;
    const p = d.mode === 'hetero' ? (sp === 0 ? ev.I : ev.S) : ev.I;
    if (p) pulse = { phase: p.phase };
  }
  bloch.draw(fr, trail, pulse);
  // libellé
  const nEv = s.seq.events.length;
  const lab = fr.ev < 0 ? 'équilibre' : describeShort(ev, fr.ev);
  $('#tl-label').innerHTML = `${fr.ev < 0 ? '' : `<b>${fr.ev + 1}/${nEv}</b> · `}${lab} · t = ${fmtMs(fr.time * 1000)}`;
  if (fr.ev !== s.curEv) {
    s.curEv = fr.ev;
    $('#diagram').innerHTML = diagramSVG(s.seq, s.params, fr.ev);
    $('#explain').innerHTML = explainEvent(s.seq, s.params, s.res, fr.ev);
    document.querySelectorAll('.evc').forEach(c => c.classList.toggle('cur', +c.dataset.i === fr.ev));
  }
}

function describeShort(e, i) {
  if (!e) return '';
  const d = state.res.d, n = spinNames(state.params);
  if (e.type === 'pulse') {
    const p = [];
    if (e.I) p.push(`${Math.round(e.I.angle)}°${phaseName(e.I.phase)} ${d.mode === 'hetero' ? n.chI : '¹H'}`);
    if (e.S && d.mode === 'hetero') p.push(`${Math.round(e.S.angle)}°${phaseName(e.S.phase)} ${n.chS}`);
    return 'impulsion ' + p.join(' + ');
  }
  if (e.type === 'delay') return `délai ${esc(e.label || '')} ${fmtMs(eventMs(e, i, state.params, d))}`;
  if (e.type === 't1') return `t₁ ${fmtMs(eventMs(e, i, state.params, d))}`;
  if (e.type === 'grad') return `gradient ${(+e.area).toFixed(2)}`;
  if (e.type === 'acq') return `acquisition ${d.mode === 'hetero' ? (e.obs === 'S' ? n.chS : n.chI) : ''}${e.dec ? ' (découplée)' : ''}`;
  return e.type;
}

// ---------------------------------------------------------------------
//  Spectre
// ---------------------------------------------------------------------
let spec = null;
function computeSpectrum() {
  const s = state;
  spec = null;
  if (!s.res || s.res.acqIdx < 0) { drawSpectrum(); return; }
  const acq = s.seq.events[s.res.acqIdx];
  const fid = computeFID(s.res.ens, s.params, acq);
  const sp = spectrum(fid, acq.phase || 0);
  const pr = { ...s.params, ds: 0 };
  const ref = referenceSequence(pr, acq);
  const rr = run(ref, pr);
  const sr = spectrum(computeFID(rr.ens, pr, acq), 0);
  let mx = 0; for (let k = 0; k < sr.re.length; k++) mx = Math.max(mx, Math.hypot(sr.re[k], sr.im[k]));
  spec = { ...sp, norm: mx || 1, fid };
  drawSpectrum();
}

function drawSpectrum() {
  const cv = $('#spectrum');
  if (cv.hidden) return;
  const dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
  if (!w) return;
  cv.width = w * dpr; cv.height = h * dpr;
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
  g.font = '12px system-ui'; g.fillStyle = '#4a5468';
  if (!spec) { g.fillText('Pas d\'acquisition dans la séquence.', 12, 24); return; }
  const L = 44, Rm = 10, T = 12, B = 30;
  const N = spec.f.length;
  const val = k => state.specMode === 're' ? spec.re[k] / spec.norm : state.specMode === 'im' ? spec.im[k] / spec.norm : Math.hypot(spec.re[k], spec.im[k]) / spec.norm;
  let lo = 0, hi = 0;
  for (let k = 0; k < N; k++) { const v = val(k); lo = Math.min(lo, v); hi = Math.max(hi, v); }
  const top = Math.max(1.05, hi * 1.08), bot = Math.min(state.specMode === 'abs' ? 0 : -0.15, lo * 1.08);
  const fmin = spec.f[0], fmax = spec.f[N - 1];
  const X = f => L + (fmax - f) / (fmax - fmin) * (w - L - Rm); // hautes fréquences à gauche
  const Y = v => T + (top - v) / (top - bot) * (h - T - B);
  // grille
  g.strokeStyle = '#e3e7ef'; g.lineWidth = 1;
  [0, 1].forEach(v => { if (v <= top && v >= bot) { g.beginPath(); g.setLineDash(v ? [4, 4] : []); g.moveTo(L, Y(v)); g.lineTo(w - Rm, Y(v)); g.stroke(); } });
  g.setLineDash([]);
  g.fillText('1', 30, Y(1) + 4); g.fillText('0', 30, Y(0) + 4);
  const stepF = niceStep((fmax - fmin) / 6);
  for (let f = Math.ceil(fmin / stepF) * stepF; f <= fmax; f += stepF) {
    g.fillText(Math.round(f), X(f) - 10, h - 12);
    g.beginPath(); g.moveTo(X(f), h - B); g.lineTo(X(f), h - B + 4); g.stroke();
  }
  g.fillText('offset (Hz)', w - 80, h - 1);
  g.save(); g.translate(11, h / 2 + 30); g.rotate(-Math.PI / 2); g.fillText('intensité / réf. 90°', 0, 0); g.restore();
  g.strokeStyle = '#5b3fd6'; g.lineWidth = 1.6; g.beginPath();
  for (let k = 0; k < N; k++) { const x = X(spec.f[k]), y = Y(val(k)); k ? g.lineTo(x, y) : g.moveTo(x, y); }
  g.stroke();
}
function niceStep(x) {
  const p = Math.pow(10, Math.floor(Math.log10(x)));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= x) return m * p;
  return 10 * p;
}

function run2D() {
  const btn = $('#btn-2d');
  btn.disabled = true; btn.textContent = 'Calcul…';
  setTimeout(() => {
    try {
      const r = compute2D(state.seq, state.params);
      if (r) draw2D(r);
    } catch (e) { console.error(e); }
    btn.disabled = false; btn.textContent = 'Spectre 2D';
  }, 30);
}
function draw2D(r) {
  state.show2D = true;
  const cv = $('#spec2d');
  cv.hidden = false; $('#spectrum').hidden = true; $('#btn-1d').hidden = false;
  const dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
  cv.width = w * dpr; cv.height = h * dpr;
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
  const L = 48, Rm = 10, T = 10, B = 32;
  let mx = 0; for (const v of r.data) mx = Math.max(mx, v);
  const img = g.createImageData(Math.round((w - L - Rm) * dpr), Math.round((h - T - B) * dpr));
  const iw = img.width, ih = img.height;
  for (let y = 0; y < ih; y++) {
    const k1 = r.n1 - 1 - Math.floor(y / ih * r.n1); // F1 : hautes fréquences en haut
    for (let x = 0; x < iw; x++) {
      const j = r.n2 - 1 - Math.floor(x / iw * r.n2);   // F2 : hautes fréquences à gauche
      const v = Math.sqrt(r.data[k1 * r.n2 + j] / mx);
      const o = (y * iw + x) * 4;
      const c = colormap(v);
      img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 255;
    }
  }
  g.putImageData(img, L * dpr, T * dpr);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.font = '12px system-ui'; g.fillStyle = '#4a5468';
  const f2min = r.f2[0], f2max = r.f2[r.n2 - 1], f1min = r.f1[0], f1max = r.f1[r.n1 - 1];
  const X = f => L + (f2max - f) / (f2max - f2min) * (w - L - Rm);
  const Y = f => T + (f1max - f) / (f1max - f1min) * (h - T - B);
  const s2 = niceStep((f2max - f2min) / 6), s1 = niceStep((f1max - f1min) / 5);
  for (let f = Math.ceil(f2min / s2) * s2; f <= f2max; f += s2) g.fillText(Math.round(f), X(f) - 10, h - 16);
  for (let f = Math.ceil(f1min / s1) * s1; f <= f1max; f += s1) g.fillText(Math.round(f), 4, Y(f) + 4);
  const n = spinNames(state.params);
  g.fillText(`F2 (Hz) — ${state.res.d.mode === 'hetero' ? (state.seq.events[state.res.acqIdx].obs === 'S' ? n.chS : n.chI) : '¹H'}`, w - 140, h - 2);
  g.fillText(`F1 (Hz) — ${r.f1Spin === 'S' && state.res.d.mode === 'hetero' ? n.chS : '¹H'}  · module`, L + 4, T + 12);
  if (state.res.d.mode !== 'hetero') { // diagonale
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.setLineDash([4, 4]); g.beginPath();
    const a = Math.max(f1min, f2min), b = Math.min(f1max, f2max);
    g.moveTo(X(a), Y(a)); g.lineTo(X(b), Y(b)); g.stroke(); g.setLineDash([]);
  }
}
function colormap(v) {
  const stops = [[0, [20, 18, 40]], [0.25, [60, 40, 140]], [0.5, [120, 70, 210]], [0.75, [235, 120, 90]], [1, [255, 240, 170]]];
  for (let k = 1; k < stops.length; k++) if (v <= stops[k][0]) {
    const [a, ca] = stops[k - 1], [b, cb] = stops[k], t = (v - a) / (b - a);
    return ca.map((c, i) => Math.round(c + (cb[i] - c) * t));
  }
  return stops[stops.length - 1][1];
}

// ---------------------------------------------------------------------
//  Éditeur de séquence
// ---------------------------------------------------------------------
const PHASES = [0, 45, 90, 135, 180, 225, 270, 315];
const phSel = (field, val) => `<select data-f="${field}">${PHASES.map(p => `<option value="${p}"${p === (((val % 360) + 360) % 360) ? ' selected' : ''}>${phaseName(p)}</option>`).join('')}</select>`;

function renderEditor() {
  const d = derive(state.params), n = spinNames(state.params);
  const evs = state.seq.events;
  $('#events').innerHTML = evs.map((e, i) => {
    let body = '', title = '', cls = e.type;
    if (e.type === 'pulse') {
      title = 'Impulsion';
      const ch = e.I && e.S ? 'IS' : e.S ? 'S' : 'I';
      if (d.mode === 'hetero') body += `<label>Canal <select data-f="ch"><option value="I"${ch === 'I' ? ' selected' : ''}>${n.chI}</option><option value="S"${ch === 'S' ? ' selected' : ''}>${n.chS}</option><option value="IS"${ch === 'IS' ? ' selected' : ''}>${n.chI} + ${n.chS}</option></select></label>`;
      const fields = (key, lab) => {
        const p = e[key];
        return `<div class="row"><span class="chn">${lab}</span><label>angle <input type="number" step="5" data-f="${key}.angle" value="${p.angle}">°</label><label>phase ${phSel(key + '.phase', p.phase)}</label><span class="quick">${[30, 90, 180].map(a => `<button data-q="${key}.angle" data-v="${a}">${a}</button>`).join('')}</span></div>`;
      };
      if (e.I) body += fields('I', d.mode === 'hetero' ? n.chI : '¹H');
      if (e.S && d.mode === 'hetero') body += fields('S', n.chS);
      if (!e.I && d.mode !== 'hetero') body += `<p class="warn small">Impulsion sur un 2e canal inexistant dans ce mode. <button data-act="fixS">Basculer sur ¹H</button></p>`;
    } else if (e.type === 'delay') {
      title = 'Délai';
      body = `<div class="row"><label>nom <input type="text" data-f="label" value="${esc(e.label || '')}" size="5" placeholder="d2"></label><label>durée <input type="text" data-f="ms" value="${esc(e.ms)}" size="9"></label><span class="hint" data-hint="${i}"></span></div>
<div class="row small muted">ms, ou expression en J (en s) : <button data-q="ms" data-v="1/(4J)">1/(4J)</button><button data-q="ms" data-v="1/(2J)">1/(2J)</button><button data-q="ms" data-v="1/J">1/J</button></div>`;
    } else if (e.type === 't1') {
      title = 'Évolution t₁ (2D)';
      body = `<div class="row"><label>fraction de t₁ <input type="number" step="0.5" min="0" data-f="frac" value="${e.frac ?? 1}"></label><span class="small muted">t₁ animé = <input type="number" step="1" min="0" data-p="t1anim" value="${state.params.t1anim}" class="mini"> ms</span></div>`;
    } else if (e.type === 'grad') {
      title = 'Gradient';
      body = `<div class="row"><label>nom <input type="text" data-f="label" value="${esc(e.label || '')}" size="5"></label><label>aire relative <input type="number" step="0.1" data-f="area" value="${e.area}"></label></div>`;
    } else if (e.type === 'acq') {
      title = 'Acquisition';
      if (d.mode === 'hetero') body += `<div class="row"><label>noyau <select data-f="obs"><option value="I"${e.obs !== 'S' ? ' selected' : ''}>${n.chI}</option><option value="S"${e.obs === 'S' ? ' selected' : ''}>${n.chS}</option></select></label><label><input type="checkbox" data-f="dec"${e.dec ? ' checked' : ''}> découplage ${e.obs === 'S' ? n.chI : n.chS}</label></div>`;
      body += `<div class="row"><label>phase récepteur <select data-f="phase">${[0, 90, 180, 270].map(p => `<option value="${p}"${p === (e.phase || 0) ? ' selected' : ''}>${p}°</option>`).join('')}</select></label></div>`;
    }
    return `<div class="evc t-${cls}" data-i="${i}"><div class="evh"><span class="num">${i + 1}</span><span class="badge">${title}</span><span class="sp"></span>
<button data-act="up" title="monter">↑</button><button data-act="down" title="descendre">↓</button><button data-act="dup" title="dupliquer">⧉</button><button data-act="del" title="supprimer">✕</button></div><div class="evb">${body}</div></div>`;
  }).join('') || '<p class="muted">Séquence vide : ajoute des éléments ci-dessous.</p>';
  renderDelayHints();
}

function renderDelayHints() {
  const d = derive(state.params);
  document.querySelectorAll('[data-hint]').forEach(el => {
    const i = +el.dataset.hint, e = state.seq.events[i];
    if (!e) return;
    const v = evalMs(e.ms, d.J);
    el.textContent = isFinite(v) ? '= ' + fmtMs(v) : 'expression invalide';
    el.classList.toggle('bad', !isFinite(v));
  });
}

function setPath(obj, path, val) {
  const ks = path.split('.'); let o = obj;
  for (let k = 0; k < ks.length - 1; k++) o = o[ks[k]];
  o[ks[ks.length - 1]] = val;
}

function onEditorInput(e) {
  const t = e.target;
  if (t.dataset.p) { state.params[t.dataset.p] = +t.value; renderParams(); scheduleRecompute(); return; }
  const f = t.dataset.f; if (!f) return;
  const card = t.closest('.evc'); const i = +card.dataset.i;
  const ev = state.seq.events[i];
  if (f === 'ch') {
    const ch = t.value;
    const keep = ev.I || ev.S || { angle: 90, phase: 0 };
    ev.I = ch.includes('I') ? (ev.I || { ...keep }) : null;
    ev.S = ch.includes('S') ? (ev.S || { ...keep }) : null;
    renderEditor(); scheduleRecompute(); return;
  }
  let val = t.type === 'checkbox' ? t.checked : t.value;
  if (/angle|phase|area|frac/.test(f)) val = +val || 0;
  if (f === 'obs') { setPath(ev, f, val); renderEditor(); scheduleRecompute(); return; }
  if (e.type === 'input' && t.tagName === 'SELECT') return;
  setPath(ev, f, val);
  if (f === 'ms') renderDelayHints();
  scheduleRecompute();
}

function onEditorClick(e) {
  const b = e.target.closest('button'); if (!b) return;
  const card = b.closest('.evc'); if (!card) return;
  const i = +card.dataset.i, evs = state.seq.events;
  if (b.dataset.q) {
    setPath(evs[i], b.dataset.q, b.dataset.q === 'ms' ? b.dataset.v : +b.dataset.v);
    renderEditor(); scheduleRecompute(); return;
  }
  const act = b.dataset.act;
  if (act === 'up' && i > 0) [evs[i - 1], evs[i]] = [evs[i], evs[i - 1]];
  else if (act === 'down' && i < evs.length - 1) [evs[i + 1], evs[i]] = [evs[i], evs[i + 1]];
  else if (act === 'dup') evs.splice(i + 1, 0, clone(evs[i]));
  else if (act === 'del') evs.splice(i, 1);
  else if (act === 'fixS') { evs[i].I = evs[i].S; evs[i].S = null; }
  else return;
  renderEditor(); scheduleRecompute();
}

function addEvent(type) {
  const evs = state.seq.events;
  const acqI = evs.findIndex(e => e.type === 'acq');
  const at = type === 'acq' ? evs.length : (acqI >= 0 ? acqI : evs.length);
  const make = {
    pulse: { type: 'pulse', I: { angle: 90, phase: 0 }, S: null },
    pulseS: { type: 'pulse', I: null, S: { angle: 90, phase: 0 } },
    delay: { type: 'delay', ms: '10', label: '' },
    t1: { type: 't1', frac: 1, label: 'd0' },
    grad: { type: 'grad', area: 1, label: 'gp' + (evs.filter(e => e.type === 'grad').length + 1) },
    acq: { type: 'acq', obs: 'I', dec: false, phase: 0 },
  }[type];
  if (type === 'pulseS' && derive(state.params).mode !== 'hetero') { make.I = make.S; make.S = null; }
  if (type === 'acq' && acqI >= 0) return flashMsg('Il y a déjà une acquisition.');
  evs.splice(at, 0, clone(make));
  renderEditor(); scheduleRecompute();
}
function flashMsg(m) { const el = $('#flash'); el.textContent = m; el.classList.add('on'); setTimeout(() => el.classList.remove('on'), 2200); }

// ---------------------------------------------------------------------
//  Paramètres du système
// ---------------------------------------------------------------------
const PARAM_DEFS = [
  { k: 'mode', l: 'Système de spins', type: 'select', opts: [['single', '¹H isolé'], ['homo', 'deux ¹H couplés (système AX : Hₐ, Hₓ)'], ['hetero', '¹H couplé à un hétéronoyau']] },
  { k: 'nucS', l: 'Hétéronoyau S', type: 'select', opts: Object.entries(NUCLEI).map(([k, v]) => [k, v.label]), show: m => m === 'hetero' },
  { k: 'nuI', l: 'Offset ν<sub>I</sub>', u: 'Hz', step: 5 },
  { k: 'nuS', l: 'Offset ν<sub>S</sub>', u: 'Hz', step: 5, show: m => m !== 'single' },
  { k: 'J', l: 'Couplage J', u: 'Hz', step: 1, show: m => m !== 'single' },
  { k: 'T1I', l: 'T1 (I)', u: 's', step: 0.1 },
  { k: 'T2I', l: 'T2 (I)', u: 's', step: 0.05 },
  { k: 'T1S', l: 'T1 (S)', u: 's', step: 0.1, show: m => m !== 'single' },
  { k: 'T2S', l: 'T2 (S)', u: 's', step: 0.05, show: m => m !== 'single' },
  { k: 'sigma', l: 'Relaxation croisée σ (NOE)', u: 's⁻¹', step: 0.1, show: m => m !== 'single' },
  { k: 'inhom', l: 'Inhomogénéité B₀', u: 'Hz', step: 1 },
  { k: 'b1err', l: 'Erreur de calibration B₁', u: '%', step: 1 },
  { k: 'b1inhom', l: 'Inhomogénéité B₁ (±)', u: '%', step: 1 },
  { k: 'ds', l: 'Scans préalables (DS)', u: '', step: 1 },
  { k: 't1anim', l: 't₁ pour l\'animation', u: 'ms', step: 1 },
];
function renderParams() {
  const p = state.params, m = p.mode;
  $('#params').innerHTML = PARAM_DEFS.filter(x => !x.show || x.show(m)).map(x => {
    if (x.type === 'select') return `<label class="prm"><span>${x.l}</span><select data-k="${x.k}">${x.opts.map(([v, l]) => `<option value="${v}"${p[x.k] === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>`;
    return `<label class="prm"><span>${x.l}</span><span><input type="number" step="${x.step}" data-k="${x.k}" value="${p[x.k]}"> ${x.u}</span></label>`;
  }).join('') + `<p class="small muted">T1/T2 vides ou 0 = pas de relaxation. Inhomogénéité donnée pour ¹H (×γ<sub>S</sub>/γ<sub>H</sub> pour S).</p>`;
}
function onParamInput(e) {
  const k = e.target.dataset.k; if (!k) return;
  if (e.type === 'input' && e.target.tagName === 'SELECT') return;
  state.params[k] = e.target.tagName === 'SELECT' ? e.target.value : (e.target.value === '' ? 0 : +e.target.value);
  if (k === 'mode' || k === 'nucS') { renderParams(); renderEditor(); }
  scheduleRecompute();
}

// ---------------------------------------------------------------------
//  Optimisation des délais
// ---------------------------------------------------------------------
function optimize() {
  const out = $('#optim-out');
  const s = state, evs = s.seq.events, d = derive(s.params);
  const acqI = evs.findIndex(e => e.type === 'acq');
  if (acqI < 0) { out.innerHTML = '<p class="warn">Pas d\'acquisition.</p>'; return; }
  // les délais de même nom (ex. deux « d4 ») partagent une valeur, comme dans un pulprog Bruker
  const groups = [];
  evs.forEach((e, i) => {
    if (i >= acqI || e.type !== 'delay') return;
    const lab = (e.label || '').trim();
    const g = lab && groups.find(x => x.label === lab && String(evs[x.idx[0]].ms) === String(e.ms));
    if (g) g.idx.push(i); else groups.push({ label: lab, idx: [i] });
  });
  if (!groups.length) { out.innerHTML = '<p class="muted">Aucun délai à optimiser.</p>'; return; }
  out.innerHTML = '<p class="muted">Calcul…</p>';
  const results = [];
  let k = 0;
  const T1max = Math.max(+s.params.T1I || 0, d.hasS ? +s.params.T1S || 0 : 0);
  const step = () => {
    if (k >= groups.length) return renderOpt(results);
    const g = groups[k++], i = g.idx[0], e = evs[i];
    const cur = eventMs(e, i, s.params, d);
    let hi = Math.max(2.5 * cur, d.J ? 750 / Math.abs(d.J) : 0, 1);
    if (cur > 200 || /d1|vd|d8/.test(e.label || '')) hi = Math.max(hi, 5000 * T1max);
    const vals = Array.from({ length: 49 }, (_, j) => hi * j / 48);
    const curve = scanDelay(s.seq, s.params, g.idx, vals);
    const curM = scanDelay(s.seq, s.params, g.idx, [cur])[0];
    let best = curve[0]; curve.forEach(c => { if (c.m > best.m + 1e-9) best = c; });
    const mmin = Math.min(...curve.map(c => c.m)), mmax = Math.max(...curve.map(c => c.m));
    results.push({ i, idx: g.idx, e, cur, curM, best, curve, flat: mmax - mmin < 0.02 * Math.max(mmax, 1e-6) });
    setTimeout(step, 0);
  };
  setTimeout(step, 10);
}

function renderOpt(results) {
  const out = $('#optim-out');
  out.innerHTML = results.map((r, k) => {
    const gain = r.curM.m > 1e-6 ? r.best.m / r.curM.m - 1 : (r.best.m > 0.02 ? Infinity : 0);
    let verdict;
    if (r.flat) verdict = '<span class="muted">sans effet sur le signal (dans ces conditions)</span>';
    else if (gain > 0.05) verdict = `<b>${fmtMs(r.best.ms)}</b> donnerait ${isFinite(gain) ? '+' + Math.round(gain * 100) + ' %' : 'un signal'} (${r.best.m.toFixed(2).replace('.', ',')} au lieu de ${r.curM.m.toFixed(2).replace('.', ',')}) <button data-apply="${k}">Appliquer</button>`;
    else verdict = '<span class="ok-inline">déjà proche de l\'optimum ✓</span>';
    const nm = esc(r.e.label || 'délai ' + (r.i + 1)) + (r.idx.length > 1 ? ` <span class="muted small">(×${r.idx.length})</span>` : '');
    const expr = /J/.test(String(r.e.ms)) ? ` <span class="muted small">(${esc(r.e.ms)})</span>` : '';
    return `<div class="opt"><div><b>${nm}</b> = ${fmtMs(r.cur)}${expr} → ${verdict}</div>${r.flat ? '' : curveSVG(r)}</div>`;
  }).join('') + '<p class="small muted">Courbe pleine : intensité détectable (en phase + antiphase, ou en phase seule si découplé). Pointillés : composante signée selon −y (utile pour T1). Chaque délai (ou groupe de délais de même nom) est varié seul, les autres restant fixes.</p>';
  out.querySelectorAll('[data-apply]').forEach(b => b.addEventListener('click', () => {
    const r = results[+b.dataset.apply];
    r.idx.forEach(i => { state.seq.events[i].ms = String(+r.best.ms.toFixed(3)); });
    renderEditor(); recompute(false); optimize();
  }));
}
function curveSVG(r) {
  const W = 300, H = 90, P = 6;
  const xs = r.curve.map(c => c.ms), mx = Math.max(...xs) || 1;
  const ys = r.curve.flatMap(c => [c.m, c.s]);
  const ymax = Math.max(0.05, ...ys), ymin = Math.min(0, ...ys);
  const X = v => P + v / mx * (W - 2 * P), Y = v => H - P - (v - ymin) / (ymax - ymin) * (H - 2 * P);
  const pl = key => r.curve.map(c => `${X(c.ms).toFixed(1)},${Y(c[key]).toFixed(1)}`).join(' ');
  return `<svg viewBox="0 0 ${W} ${H}" class="curve"><line x1="${P}" x2="${W - P}" y1="${Y(0)}" y2="${Y(0)}" class="ax"/>
<polyline points="${pl('s')}" class="cs"/><polyline points="${pl('m')}" class="cm"/>
<line x1="${X(r.cur)}" x2="${X(r.cur)}" y1="${P}" y2="${H - P}" class="cur"/><circle cx="${X(r.best.ms)}" cy="${Y(r.best.m)}" r="3.5" class="best"/>
<text x="${W - P}" y="${H - 1}" text-anchor="end">${fmtMs(mx)}</text><text x="${P}" y="${H - 1}">0</text></svg>`;
}

// ---------------------------------------------------------------------
//  Sauvegarde / partage
// ---------------------------------------------------------------------
const LS = 'rmnv.sequences';
function lsGet() { try { return JSON.parse(localStorage.getItem(LS) || '{}'); } catch (e) { return {}; } }
function lsSet(o) { try { localStorage.setItem(LS, JSON.stringify(o)); return true; } catch (e) { return false; } }
function refreshLocalList() {
  const o = lsGet(), names = Object.keys(o).sort();
  $('#my-seqs').innerHTML = `<option value="">Mes séquences (${names.length})…</option>` + names.map(n => `<option>${esc(n)}</option>`).join('');
}
function saveLocal() {
  const name = (state.seq.name || 'sans nom').trim();
  const o = lsGet(); o[name] = { seq: state.seq, params: state.params };
  flashMsg(lsSet(o) ? `« ${name} » enregistrée dans ce navigateur.` : 'Stockage local indisponible : utilise Exporter.');
  refreshLocalList();
}
function loadLocal(name) { const o = lsGet()[name]; if (o) { $('#preset').value = 'blank'; setSequence(clone(o.seq), { ...DEFAULT_PARAMS, ...o.params }, ''); } }
function delLocal() {
  const n = $('#my-seqs').value; if (!n) return flashMsg('Choisis d\'abord une séquence enregistrée.');
  const o = lsGet(); delete o[n]; lsSet(o); refreshLocalList(); flashMsg(`« ${n} » supprimée.`);
}
function exportJSON() {
  const blob = new Blob([JSON.stringify({ format: 'rmn-visuelle/1', seq: state.seq, params: state.params }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
  a.download = (state.seq.name || 'sequence').replace(/[^\w.-]+/g, '_') + '.json'; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function importJSON(e) {
  const f = e.target.files[0]; if (!f) return;
  f.text().then(t => {
    try { const o = JSON.parse(t); setSequence(o.seq, { ...DEFAULT_PARAMS, ...o.params }, ''); flashMsg('Séquence importée.'); }
    catch (err) { flashMsg('Fichier invalide.'); }
  });
  e.target.value = '';
}
function b64e(s) { return btoa(unescape(encodeURIComponent(s))); }
function b64d(s) { return decodeURIComponent(escape(atob(s))); }
function shareLink() {
  const url = location.href.split('#')[0] + '#s=' + b64e(JSON.stringify({ seq: state.seq, params: state.params }));
  history.replaceState(null, '', url);
  if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => flashMsg('Lien copié : il contient toute la séquence.'), () => flashMsg('Lien placé dans la barre d\'adresse.'));
  else flashMsg('Lien placé dans la barre d\'adresse.');
}
function loadFromHash() {
  const m = location.hash.match(/#s=(.+)$/);
  if (m) {
    try { const o = JSON.parse(b64d(m[1])); $('#preset').value = 'blank'; setSequence(o.seq, { ...DEFAULT_PARAMS, ...o.params }, ''); return true; } catch (e) { /* ignore */ }
  }
  const p = location.hash.match(/#preset=([\w-]+)/);
  if (p && PRESETS.some(x => x.id === p[1])) { loadPreset(p[1]); return true; }
  return false;
}

// ---------------------------------------------------------------------
//  Théorie
// ---------------------------------------------------------------------
let theoryDone = false;
function renderTheory() {
  if (theoryDone) return;
  $('#toc').innerHTML = CHAPTERS.map(c => `<a href="#th-${c.id}" data-th="${c.id}">${c.title}</a>`).join('');
  $('#theory-body').innerHTML = CHAPTERS.map(c => `<section id="th-${c.id}" class="chap"><h2>${c.title}</h2>${c.html}</section>`).join('');
  $('#toc').addEventListener('click', e => {
    const a = e.target.closest('[data-th]'); if (!a) return;
    e.preventDefault(); document.getElementById('th-' + a.dataset.th).scrollIntoView({ behavior: 'smooth' });
  });
  const tryMath = (n = 0) => {
    if (window.renderMathInElement) {
      window.renderMathInElement($('#theory-body'), { delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }], throwOnError: false, strict: false });
    } else if (n < 40) setTimeout(() => tryMath(n + 1), 150);
  };
  tryMath();
  theoryDone = true;
}


// =====================================================================
//  Mode « Apprendre » : une étape à la fois
// =====================================================================
const L = { step: -1, fi: 0, end: 0, playing: false, acc: 0, speed: 0.8, views: [], scale: [1, 1] };
const LEARN_CHIPS = ['zg', 'zg30', 'hahn', 't1ir', 'gecho', 'inept', 'cosy', 'cpmg', 'cp', 'ineptrd', 'hsqc', 'noesy'];

function learnInit() {
  L.views = [new BlochView($('#lb0')), new BlochView($('#lb1'))];
  L.views.forEach(v => { v.opts.trail = true; v.opts.shadow = true; v.opts.light = true; });
  $('#lchips').innerHTML = LEARN_CHIPS.map(id => {
    const p = PRESETS.find(x => x.id === id);
    return `<button class="chip" data-chip="${id}" role="tab">${esc(shortName(p))}</button>`;
  }).join('');
  $('#lchips').addEventListener('click', e => {
    const b = e.target.closest('[data-chip]'); if (!b) return;
    loadPreset(b.dataset.chip);
    b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  });
  $('#lnext').addEventListener('click', () => learnGo(L.step + 1, true));
  $('#lprev').addEventListener('click', () => learnGo(L.step - 1, false));
  $('#lplay').addEventListener('click', () => learnGo(L.step, true));
  $('#lspeed').addEventListener('change', e => { L.speed = +e.target.value; });
  $('#ldiagram').addEventListener('click', e => {
    const g = e.target.closest('[data-ev]'); if (g) learnGo(+g.dataset.ev, true);
  });
  new ResizeObserver(() => learnDraw(false)).observe($('#lfid'));
}
function shortName(p) {
  return ({ zg: 'Impulsion 90°', zg30: 'Impulsion 30°', hahn: 'Écho de spin', t1ir: 'Mesure de T1', gecho: 'Gradients', inept: 'INEPT', cosy: 'COSY', cpmg: 'CPMG', cp: 'CP (erreurs)', ineptrd: 'INEPT refocalisé', hsqc: 'HSQC', noesy: 'NOESY' })[p.id] || p.name;
}
function learnSteps() {
  const n = state.seq.events.length, a = state.res ? state.res.acqIdx : -1;
  return a >= 0 ? a + 1 : n;
}
function evRange(i) {
  const fr = state.res.frames;
  if (i < 0) return [0, 0];
  let a = -1, b = -1;
  for (let k = 0; k < fr.length; k++) if (fr[k].ev === i) { if (a < 0) a = k; b = k; }
  return a < 0 ? [0, 0] : [Math.max(0, a - 1), b];
}
function learnReset() {
  if (!state.res) return;
  document.querySelectorAll('[data-chip]').forEach(b => b.classList.toggle('on', b.dataset.chip === state.presetId && !state.edited));
  // échelle d'affichage par spin
  for (let sp = 0; sp < 2; sp++) {
    let mx = 0;
    for (const f of state.res.frames) for (let c = 0; c < 2; c++) {
      const b = (sp * 2 + c) * FRAME_STRIDE; mx = Math.max(mx, Math.hypot(f.v[b], f.v[b + 1], f.v[b + 2]));
    }
    L.scale[sp] = 1 / Math.max(1, mx);
  }
  const d = state.res.d, n = spinNames(state.params);
  const two = d.hasS;
  $('#lspheres').classList.toggle('two', two);
  $('#lfig1').hidden = !two;
  $('#lcap0').textContent = two ? n.I : 'Aimantation ' + n.I;
  $('#lcap1').textContent = n.S || '';
  const cfg = (!state.edited && LEARN[state.presetId]) || {};
  L.views.forEach((v, k) => { v.opts.spin = k; v.opts.comps = two; v.opts.iso = !!cfg.iso; v.opts.scale = L.scale[k]; });
  const dot = c => `<span style="color:${c}">●</span>`;
  let leg = `${dot(COLORS.net)} aimantation`;
  if (two) leg += ` · ${dot(COLORS.a)}${dot(COLORS.b)} composantes (voisin α / β)`;
  if (cfg.iso) leg += ` · ${dot(COLORS.iso)} régions de l'échantillon`;
  leg += ` · ${dot(COLORS.axis)} axe B₁`;
  if (d.mode === 'hetero') leg += ` · même échelle pour ${n.I} et ${n.S}`;
  $('#lleg').innerHTML = leg;
  L.step = -1; L.fi = 0; L.end = 0; L.playing = false;
  learnDraw(true);
}
function learnGo(step, play) {
  if (!state.res) return;
  const N = learnSteps();
  step = Math.max(-1, Math.min(N - 1, step));
  L.step = step;
  const [a, b] = evRange(step);
  if (play) { L.fi = a; L.end = b; L.playing = b > a; L.acc = 0; }
  else { L.fi = b; L.end = b; L.playing = false; }
  learnDraw(true);
}
function learnTick(dt) {
  if (!L.playing || !state.res) return;
  L.acc += dt / 16.7 * L.speed;
  const st = Math.floor(L.acc); if (!st) return;
  L.acc -= st;
  L.fi = Math.min(L.end, L.fi + st);
  if (L.fi >= L.end) L.playing = false;
  learnDraw(false);
}
function learnDraw(full) {
  if (!state.res || !$('#tab-learn').classList.contains('active')) return;
  const fr = state.res.frames, f = fr[Math.min(L.fi, fr.length - 1)];
  if (!f) return;
  const ev = L.step >= 0 ? state.seq.events[L.step] : null;
  const d = state.res.d;
  const [a] = evRange(L.step);
  L.views.forEach((v, k) => {
    if (k === 1 && !d.hasS) return;
    const trail = [];
    const tStart = ev && ev.type === 'pulse' ? a : Math.max(a, L.fi - (ev && ev.type === 'acq' ? 12 : 45));
    if (L.step >= 0) for (let j = tStart; j <= L.fi; j++) {
      const w = fr[j].v, b0 = (k * 2) * FRAME_STRIDE, b1 = b0 + FRAME_STRIDE;
      trail.push([(w[b0] + w[b1]) / 2, (w[b0 + 1] + w[b1 + 1]) / 2, (w[b0 + 2] + w[b1 + 2]) / 2]);
    }
    let pulse = null;
    if (ev && ev.type === 'pulse' && L.playing) {
      const p = d.mode === 'hetero' ? (k === 0 ? ev.I : ev.S) : ev.I;
      if (p) pulse = { phase: p.phase };
    }
    v.draw(f, trail, pulse);
  });
  learnSignal();
  if (!full) return;
  const N = learnSteps();
  $('#lstep-n').textContent = L.step < 0 ? `Départ · ${N} étape${N > 1 ? 's' : ''}` : `Étape ${L.step + 1} / ${N}`;
  const cfg = !state.edited && LEARN[state.presetId];
  let txt;
  if (L.step < 0) {
    const first = (state.about || '').match(/<p>[\s\S]*?<\/p>/);
    txt = autoCaption(state.seq, state.params, state.res, -1) + (first && !state.edited ? first[0] : '');
  } else txt = (cfg && cfg.steps && cfg.steps[L.step]) || autoCaption(state.seq, state.params, state.res, L.step);
  $('#lstep-text').innerHTML = txt;
  $('#lprev').disabled = L.step < 0;
  $('#lnext').disabled = L.step >= N - 1;
  $('#lnext').textContent = L.step < 0 ? 'Commencer ▶' : 'Suivant ▶';
  $('#lplay').hidden = L.step < 0;
  $('#ldiagram').innerHTML = diagramSVG(state.seq, state.params, L.step);
  const cur = document.querySelector('#ldiagram .ev.cur');
  if (cur) { const box = $('#ldiagram'), x = cur.getBBox ? cur.getBBox().x : 0; box.scrollTo({ left: Math.max(0, x - box.clientWidth / 3), behavior: 'smooth' }); }
  $('#lpo').innerHTML = explainEvent(state.seq, state.params, state.res, L.step);
}

function learnSignal() {
  const res = state.res, acqI = res.acqIdx;
  const cf = $('#lfid'), cs = $('#lspec');
  const atAcq = acqI >= 0 && L.step === acqI;
  const done = atAcq && !L.playing;
  $('#lsig-note').textContent = acqI < 0 ? '— aucune acquisition' : atAcq ? '' : '— apparaîtra à l\'étape d\'acquisition';
  // FID construit à partir des images d'animation (projection sur −y)
  const d = res.d, obsS = d.mode === 'hetero' && state.seq.events[acqI]?.obs === 'S' ? 1 : 0;
  const pts = [];
  if (atAcq) {
    const [a] = evRange(acqI);
    for (let j = a + 1; j <= L.fi; j++) {
      const w = res.frames[j].v;
      let re = 0;
      const spins = d.mode === 'homo' ? [0, 1] : [obsS];
      for (const sp of spins) { const b0 = sp * 2 * FRAME_STRIDE, b1 = b0 + FRAME_STRIDE; re += -(w[b0 + 1] + w[b1 + 1]) / 2 * L.scale[sp]; }
      pts.push(re / spins.length);
    }
  }
  const [, bEnd] = acqI >= 0 ? evRange(acqI) : [0, 0];
  const total = acqI >= 0 ? Math.max(1, bEnd - evRange(acqI)[0]) : 1;
  plotLine(cf, pts, total, 'FID (temps →)', '#1b8a5a');
  cs.hidden = !done;
  if (done && spec) {
    const N = spec.f.length, vals = [];
    for (let k = N - 1; k >= 0; k--) vals.push(spec.re[k] / spec.norm);
    plotLine(cs, vals, vals.length, 'Spectre (fréquence ←)', '#5b3fd6', true);
  }
}
function plotLine(cv, vals, total, label, color, auto) {
  const dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
  if (!w) return;
  cv.width = w * dpr; cv.height = h * dpr;
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
  let m = 1; if (auto) { m = 0; vals.forEach(v => { m = Math.max(m, Math.abs(v)); }); m = m || 1; }
  const y0 = h / 2;
  g.strokeStyle = '#dfe3ea'; g.beginPath(); g.moveTo(0, y0); g.lineTo(w, y0); g.stroke();
  g.fillStyle = '#6a7488'; g.font = '12px system-ui'; g.textAlign = 'right'; g.fillText(label, w - 6, 14); g.textAlign = 'left';
  if (!vals.length) return;
  g.strokeStyle = color; g.lineWidth = 2; g.beginPath();
  vals.forEach((v, k) => { const x = 4 + k / Math.max(1, total - 1) * (w - 8), y = y0 - v / m * (h / 2 - 8); k ? g.lineTo(x, y) : g.moveTo(x, y); });
  g.stroke();
}

init();
