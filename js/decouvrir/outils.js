// Petits outils : réglages du panneau, dessin 2D, son
import { COUL } from './monde.js';
import { TAU, hauteur, raiesMolecule } from './physique.js';
export const $ = (s, r = document) => r.querySelector(s);
export const nb = (x, d = 1) => x.toFixed(d).replace('.', ',').replace('-', '−');
let zone; export const vers = z => { zone = z; z.textContent = ''; };
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
export function curseur({ id: id0, nom, min, max, pas = 0.01, val, fmt, on }) {
  const id = 'dv_' + id0;
  const r = el('div', 'sl', `<label for="${id}">${nom}</label><input id="${id}" type="range" min="${min}" max="${max}" step="${pas}"><output for="${id}"></output>`), i = $('input', r), o = $('output', r);
  const maj = () => { o.textContent = fmt(+i.value); i.setAttribute('aria-valuetext', o.textContent); };
  i.value = val; maj(); i.addEventListener('input', () => { maj(); on(+i.value); }); zone.append(r);
  return { met(v) { i.value = v; maj(); }, el: r, i };
}
export function boutons(liste, cls = '') { const r = el('div', 'btns ' + cls); const b = liste.map(({ nom, on, fort }) => { const x = el('button', fort ? 'pri' : '', nom); x.type = 'button'; if (on) x.addEventListener('click', on); r.append(x); return x; }); zone.append(r); return b; }
export function choix(nom, opts, val, on) { // opts : [[valeur, texte]…]
  const r = el('div', 'seg choix'); r.setAttribute('role', 'group'); r.setAttribute('aria-label', nom);
  const b = opts.map(([v, t]) => { const x = el('button', '', t); x.type = 'button'; x.addEventListener('click', () => { met(v); on(v); }); r.append(x); return [v, x]; });
  const met = v => b.forEach(([w, x]) => { x.setAttribute('aria-pressed', w === v); x.classList.toggle('sel', w === v); }); met(val); zone.append(r); return { met };
}
export function note(h) { const p = el('p', 'note', h); p.setAttribute('aria-live', 'polite'); zone.append(p); return p; }

// --- dessin ---
export function toile(cv) {
  const r = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return null;
  if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); }
  const g = cv.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h); g.lineJoin = g.lineCap = 'round'; return [g, w, h];
}
export const mot = (g, s, x, y, c = COUL.sourd, a = 'left', t = 14, gr = 400) => { g.fillStyle = c; g.textAlign = a; g.font = `${gr} ${t}px Barlow, system-ui, sans-serif`; g.fillText(s, x, y); };
export const trait = (g, x0, y0, x1, y1, c = 'rgba(168,196,195,.35)', l = 1, d = []) => { g.setLineDash(d); g.strokeStyle = c; g.lineWidth = l; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.setLineDash([]); };
export function courbe(g, n, f, c, l = 2, plein) { // f(k) → [x, y] ; plein = y de base
  g.beginPath(); let a, b; for (let k = 0; k <= n; k++) { const p = f(k); if (!k) a = p; b = p; k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }
  g.strokeStyle = c; g.lineWidth = l; g.stroke();
  if (plein != null) { g.lineTo(b[0], plein); g.lineTo(a[0], plein); g.closePath(); g.globalAlpha = 0.18; g.fillStyle = c; g.fill(); g.globalAlpha = 1; }
}
export const point = (g, x, y, c, r = 5) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };

// --- spectre complet d'une molécule, avec un agrandissement par groupe ---
const cache = new Map();
export function raies(mol, F) { const k = mol.id + F; if (!cache.has(k)) { if (cache.size > 60) cache.clear(); cache.set(k, raiesMolecule(mol, F)); } return cache.get(k); }
export function spectre(g, w, h, mol, F, { sel = -1, noms = true } = {}) {
  const R = raies(mol, F), max = Math.max(5, ...mol.groupes.map(o => o.d)) > 5 ? 10.5 : 5, bas = h - 24, ord = mol.groupes.map((o, i) => [o, i]).sort((a, b) => b[0].d - a[0].d);
  const n = ord.length, L = 14, gap = 8, lb = Math.min(190, (w - 2 * L - gap * (n - 1)) / n), hb = Math.max(70, h * 0.46), haut = hb + 26, X = p => w - L - p / max * (w - 2 * L), zones = [];
  // spectre entier
  trait(g, L, bas, w - L, bas); for (let p = 0; p <= max; p++) { trait(g, X(p), bas, X(p), bas + 4); if (p < max && (max < 6 || p % 2 === 0)) mot(g, p, X(p), h - 5, COUL.sourd, 'center', 13); }
  mot(g, 'ppm', L, h - 5, COUL.sourd, 'left', 13);
  const lw = Math.max(1.2, F * max / w * 1.3), px = w * 2, ys = []; let top = 0;
  for (let k = 0; k <= px; k++) { const y = hauteur(R, (1 - k / px) * max, F, lw); ys.push(y); top = Math.max(top, y); }
  const Y = v => bas - v / top * (bas - haut - 6);
  courbe(g, px, k => [L + k / px * (w - 2 * L), Y(ys[k])], COUL.ciel, 1.6);
  // agrandissements : fenêtre fixe de 60 Hz
  const x0 = (w - n * lb - gap * (n - 1)) / 2;
  ord.forEach(([o, i], k) => {
    const x = x0 + k * (lb + gap), on = sel === i, c = on ? COUL.corail : COUL.encre, b = hb - 6, dem = 30 / F;
    g.fillStyle = on ? 'rgba(255,127,94,.13)' : 'rgba(243,239,228,.06)'; g.beginPath(); g.roundRect(x, 4, lb, hb, 8); g.fill();
    trait(g, x + lb / 2, hb + 6, X(o.d), Y(0) - 3, on ? COUL.corail : 'rgba(168,196,195,.4)', on ? 1.6 : 1, [3, 4]);
    let m = 0; const v = []; for (let j = 0; j <= 220; j++) { const y = hauteur(R, o.d + dem * (1 - j / 110), F, 0.9); v.push(y); m = Math.max(m, y); }
    courbe(g, 220, j => [x + 5 + j / 220 * (lb - 10), b - v[j] / m * (b - 46)], c, 1.5);
    const H = o.H.length + ' H'; if (noms) { mot(g, o.n.split(' (')[0], x + lb / 2, 21, c, 'center', lb < 70 ? 13 : 15, 600); mot(g, H, x + lb / 2, 37, COUL.sourd, 'center', 13); } else { mot(g, H, x + lb / 2, 21, c, 'center', 15, 600); mot(g, nb(o.d, 2), x + lb / 2, 37, COUL.sourd, 'center', 13); }
    zones.push({ i, x, l: lb, h: hb + 4 });
  });
  return zones;
}
// --- son : on joue vraiment le signal calculé ---
let ctx, src;
export function joue(notes, T2, duree = 2.4) { // notes : [[Hz, amplitude]…]
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); ctx.resume(); tais();
    const n = Math.round(ctx.sampleRate * duree), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0), A = notes.reduce((a, x) => a + x[1], 0) || 1;
    for (let k = 0; k < n; k++) { const t = k / ctx.sampleRate; let s = 0; for (const [f, a] of notes) s += a * Math.cos(TAU * f * t); d[k] = 0.35 * s / A * Math.exp(-t / T2) * Math.min(1, t * 200) * Math.min(1, (duree - t) * 30); }
    src = ctx.createBufferSource(); src.buffer = b; src.connect(ctx.destination); src.start();
  } catch (e) { /* pas de son sur cet appareil */ }
}
export function tais() { try { src && src.stop(); } catch (e) { /* déjà fini */ } src = null; }
