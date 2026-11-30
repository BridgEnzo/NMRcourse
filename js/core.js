// =====================================================================
//  Outils communs : couleurs, nombres, équations (KaTeX), dessin canvas
// =====================================================================
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const PI = Math.PI, TAU = 2 * Math.PI, DEG = PI / 180;

// --- couleurs : résolues depuis les variables CSS (thème clair/sombre) ---
let probe;
export function css(name) {
  if (!probe) { probe = document.createElement('i'); probe.style.display = 'none'; document.body.appendChild(probe); }
  probe.style.color = `var(${name})`;
  return getComputedStyle(probe).color;
}
export const C = () => ({
  x: css('--cx'), y: css('--cy'), z: css('--cz'), b1: css('--b1'), m: css('--m'), ink: css('--ink'),
  mut: css('--mut'), line: css('--line'), acc: css('--acc'), a: css('--ca'), b: css('--cb'), card: css('--card'),
});
// couleurs des équations : des classes CSS (voir app.css, .katex .kx…), donc adaptées au thème clair ou sombre
export const H = { x: 'kx', y: 'ky', z: 'kz', m: 'km', o: 'ko', a: 'ka', b: 'kb' };

// --- nombres « à la française » ---
export const nf = (x, d = 2) => { const v = Math.abs(x) < 0.5 * 10 ** -d ? 0 : x; return v.toFixed(d).replace('.', '{,}'); };
export const nt = (x, d = 2) => nf(x, d).replace('{,}', ',').replace('-', '−');
export const col = (c, s) => String.raw`\htmlClass{${c}}{${s}}`;
export function sci(x, d = 2) { // 1,23 \times 10^{-5}
  if (x === 0) return '0';
  const e = Math.floor(Math.log10(Math.abs(x))), m = x / 10 ** e;
  return `${nf(m, d)}\\times 10^{${e}}`;
}

// --- équations ---
// rendu KaTeX mis en cache et limité à ~14 images/s par équation : les animations restent fluides
const TX = new WeakMap();
const SRC = new WeakMap(); // source TeX de chaque élément rendu, pour pouvoir le réafficher
const KOPT = { throwOnError: false, strict: false, trust: t => t.command === '\\htmlClass' };
function render(el, s, display) {
  if (window.katex) { try { katex.render(s, el, { ...KOPT, displayMode: display }); return; } catch (e) { /* repli */ } }
  el.textContent = s;
}
function texNow(el, s, display) {
  render(el, s, display);
  SRC.set(el, { s, display }); el.classList.add('khost'); el.classList.remove('kwrap');
  const box = el.closest('.eq, .live');
  if (box) requestAnimationFrame(() => fitMath(box));
}
/**
 * Formule plus large que sa boîte :
 * 1. on réduit sa taille, jusqu'à 70 % ;
 * 2. si ça ne suffit pas (téléphone), une formule centrée est réaffichée « en ligne », ce qui
 *    lui permet de passer à la ligne après un signe = ou + ; seules les matrices gardent l'ascenseur.
 */
export function fitMath(box) {
  if (!box.clientWidth) return; // boîte cachée : on refera au prochain affichage
  const cs = getComputedStyle(box), cw = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const hosts = [box, ...box.querySelectorAll('.khost')].filter(h => SRC.has(h));
  for (const h of hosts) {
    const src = SRC.get(h);
    if (h.classList.contains('kwrap')) { render(h, src.s, src.display); h.classList.remove('kwrap'); } // repart de l'affichage normal
    const k = h.querySelector('.katex'); if (!k) continue;
    k.style.fontSize = '';
    const over = () => box.scrollWidth > box.clientWidth + 1; // c'est la boîte, marges comprises, qui doit tenir
    const sw = k.scrollWidth;
    if (sw <= cw && !over()) continue;
    let size = Math.max(0.7, Math.min(1, (cw - 6) / sw)) * 1.21;
    k.style.fontSize = size + 'em';
    for (let it = 0; it < 4 && over() && size > 0.7 * 1.21 + 1e-6; it++) { // ajustement fin sur le débordement réel
      size = Math.max(0.7 * 1.21, size * (box.clientWidth - 2) / box.scrollWidth); k.style.fontSize = size + 'em';
    }
    if (!over() || !src.display) continue;
    render(h, '\\displaystyle ' + src.s, false); h.classList.add('kwrap');
    const k2 = h.querySelector('.katex'); if (!k2) continue;
    k2.style.fontSize = (0.85 * 1.21) + 'em';
    // un morceau insécable (matrice, alignement) encore trop large : on réduit jusqu'à 70 %
    const w2 = Math.max(...[...k2.querySelectorAll('.base')].map(b => b.getBoundingClientRect().width), 0);
    if (w2 > cw) k2.style.fontSize = (Math.max(0.7, 0.85 * (cw - 6) / w2) * 1.21) + 'em';
  }
}
export function fitAllMath(root) { root.querySelectorAll('.eq, .live').forEach(fitMath); }
export function tex(el, s, display = true) {
  if (typeof el === 'string') el = document.getElementById(el);
  if (!el) return;
  let st = TX.get(el);
  if (!st) { st = { cur: null, pend: null, last: -1e9, timer: null }; TX.set(el, st); }
  st.pend = s; st.display = display;
  if (st.cur === s) return;
  const go = () => { st.timer = null; st.last = performance.now(); if (st.cur !== st.pend) { st.cur = st.pend; texNow(el, st.pend, st.display); } };
  const dt = performance.now() - st.last;
  if (dt > 70) go(); else if (!st.timer) st.timer = setTimeout(go, 70 - dt);
}
/** regroupe les mises à jour coûteuses à une par image d'écran */
export function coalesce(fn) {
  let q = false;
  return () => { if (q) return; q = true; requestAnimationFrame(() => { q = false; fn(); }); };
}
export function renderStatic(root) {
  $$('[data-tex]', root).forEach(el => tex(el, el.dataset.tex, !el.classList.contains('im')));
}

// --- canvas ---
export function setup(cv) {
  const dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  const g = cv.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
  g.lineCap = 'round'; g.lineJoin = 'round';
  return [g, w, h];
}
export function arrow(g, x0, y0, x1, y1, color, wd = 3, alpha = 1) {
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy);
  if (L < 0.5) return;
  g.globalAlpha = alpha; g.strokeStyle = color; g.fillStyle = color; g.lineWidth = wd;
  g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  if (L > 8) {
    const ux = dx / L, uy = dy / L, s = 4 + wd * 1.3;
    g.beginPath(); g.moveTo(x1 + ux * 2, y1 + uy * 2);
    g.lineTo(x1 - ux * s * 1.5 - uy * s * 0.8, y1 - uy * s * 1.5 + ux * s * 0.8);
    g.lineTo(x1 - ux * s * 1.5 + uy * s * 0.8, y1 - uy * s * 1.5 - ux * s * 0.8); g.closePath(); g.fill();
  }
  g.globalAlpha = 1;
}
export function dash(g, x0, y0, x1, y1, color, wd = 1.2) {
  g.save(); g.setLineDash([4, 4]); g.strokeStyle = color; g.lineWidth = wd;
  g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.restore();
}
export function text(g, s, x, y, color, font = '600 13px system-ui', align = 'left') {
  g.fillStyle = color; g.font = font; g.textAlign = align; g.fillText(s, x, y); g.textAlign = 'left';
}

// --- sphère de Bloch (vue partagée, orientable au doigt) ---
export const view = { az: -0.62, el: 0.36 };
/**
 * arrows : [{v:[x,y,z], color, w, alpha}]  (le premier est dessiné en dernier = au-dessus)
 * opt : { b1: phase° | null, trail: [[x,y,z]], shadow: bool, labels: true }
 */
export function sphere(cv, arrows, opt = {}) {
  const [g, w, h] = setup(cv), c = C();
  const cx = w / 2, cy = h / 2 + 6, R = Math.min(w, h) * 0.36;
  const P = ([x, y, z]) => {
    const ca = Math.cos(view.az), sa = Math.sin(view.az), ce = Math.cos(view.el), se = Math.sin(view.el);
    const xp = x * ca - y * sa, yp = x * sa + y * ca;
    return [cx + R * yp, cy - R * (-xp * se + z * ce), xp * ce + z * se];
  };
  g.strokeStyle = c.line; g.lineWidth = 1.2; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.stroke();
  for (let k = 0; k < 64; k++) {
    const a = P([Math.cos(k / 64 * TAU), Math.sin(k / 64 * TAU), 0]), b = P([Math.cos((k + 1) / 64 * TAU), Math.sin((k + 1) / 64 * TAU), 0]);
    g.globalAlpha = a[2] < 0 ? 0.35 : 0.9; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
  }
  g.globalAlpha = 1;
  const o = P([0, 0, 0]);
  [[[1.25, 0, 0], c.x, 'x'], [[0, 1.25, 0], c.y, 'y'], [[0, 0, 1.25], c.z, 'z']].forEach(([p, cc, l]) => {
    const q = P(p), qn = P(p.map(t => -t));
    dash(g, o[0], o[1], qn[0], qn[1], cc, 1);
    g.strokeStyle = cc; g.lineWidth = 1.4; g.beginPath(); g.moveTo(o[0], o[1]); g.lineTo(q[0], q[1]); g.stroke();
    text(g, l, q[0] + 4, q[1] + 4, cc);
  });
  if (opt.b1 != null) {
    const a = opt.b1 * DEG, q = P([1.18 * Math.cos(a), 1.18 * Math.sin(a), 0]);
    g.strokeStyle = c.b1; g.lineWidth = 4; g.beginPath(); g.moveTo(o[0], o[1]); g.lineTo(q[0], q[1]); g.stroke();
    text(g, 'B₁', q[0] + 5, q[1] - 4, c.b1);
  }
  if (opt.trail && opt.trail.length > 1) {
    g.strokeStyle = c.m; g.globalAlpha = 0.4; g.lineWidth = 1.6; g.beginPath();
    opt.trail.forEach((p, k) => { const q = P(p); k ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); });
    g.stroke(); g.globalAlpha = 1;
  }
  for (let k = arrows.length - 1; k >= 0; k--) {
    const a = arrows[k], v = a.v;
    if (opt.shadow && k === 0 && Math.hypot(v[0], v[1]) > 0.03) {
      const t = P(v), s = P([v[0], v[1], 0]);
      dash(g, t[0], t[1], s[0], s[1], a.color, 1); dash(g, o[0], o[1], s[0], s[1], a.color, 1);
    }
    const t = P(v); arrow(g, o[0], o[1], t[0], t[1], a.color || c.m, a.w || 4, a.alpha ?? 1);
  }
  return { g, P };
}
export function dragView(cv, redraw) {
  let d = null;
  cv.style.touchAction = 'none';
  cv.addEventListener('pointerdown', e => { d = [e.clientX, e.clientY, view.az, view.el]; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => {
    if (!d) return;
    view.az = d[2] + (e.clientX - d[0]) * 0.01;
    view.el = Math.max(-1.4, Math.min(1.4, d[3] + (e.clientY - d[1]) * 0.01));
    redraw();
  });
  cv.addEventListener('pointerup', () => { d = null; });
  cv.addEventListener('pointercancel', () => { d = null; });
}

// --- cercle vu de dessus (plan xy) avec composantes ---
export function topCircle(cv, arrows, opt = {}) {
  const [g, w, h] = setup(cv), c = C();
  const cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.4;
  g.strokeStyle = c.line; g.lineWidth = 1.2; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.stroke();
  g.strokeStyle = c.x; g.lineWidth = 1.3; g.beginPath(); g.moveTo(cx - R - 6, cy); g.lineTo(cx + R + 6, cy); g.stroke();
  g.strokeStyle = c.y; g.beginPath(); g.moveTo(cx, cy + R + 6); g.lineTo(cx, cy - R - 6); g.stroke();
  text(g, 'x', cx + R + 2, cy + 15, c.x); text(g, 'y', cx + 6, cy - R - 2, c.y);
  if (opt.title) text(g, opt.title, 6, 16, c.ink, '600 13px system-ui');
  for (let k = arrows.length - 1; k >= 0; k--) {
    const a = arrows[k];
    arrow(g, cx, cy, cx + a.v[0] * R, cy - a.v[1] * R, a.color, a.w || 3, a.alpha ?? 1);
    if (a.label) text(g, a.label, cx + a.v[0] * R * 1.08 + 3, cy - a.v[1] * R * 1.08, a.color, '600 12px system-ui');
  }
  if (opt.z != null) { // jauge de la composante z
    const x0 = w - 14, y0 = cy;
    g.strokeStyle = c.line; g.lineWidth = 6; g.beginPath(); g.moveTo(x0, y0 - R); g.lineTo(x0, y0 + R); g.stroke();
    g.strokeStyle = c.z; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0, y0 - opt.z * R); g.stroke();
    text(g, 'z', x0 - 3, y0 - R - 4, c.z, '600 12px system-ui');
  }
  return { g, cx, cy, R };
}

// --- graphique générique y(x) ---
/**
 * series : [{pts:[[x,y]...], color, w, fill, dash, alpha}]
 * opt : { xmin, xmax, ymin, ymax, xlabel, ylabel, rev (x décroissant), marks:[{x, color}], dots:[{x,y,color}], zero:true }
 */
export function plot(cv, series, opt = {}) {
  const [g, w, h] = setup(cv), c = C();
  const L = opt.left ?? 8, R = 8, T = opt.top ?? 18, B = opt.bottom ?? 18;
  let { xmin, xmax, ymin, ymax } = opt;
  if (ymin == null || ymax == null) {
    let lo = Infinity, hi = -Infinity;
    series.forEach(s => s.pts.forEach(p => { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); }));
    if (!isFinite(lo)) { lo = -1; hi = 1; }
    const pad = (hi - lo) * 0.08 || 0.5;
    ymin = ymin ?? Math.min(0, lo - pad); ymax = ymax ?? hi + pad;
  }
  const X = x => opt.rev ? L + (xmax - x) / (xmax - xmin) * (w - L - R) : L + (x - xmin) / (xmax - xmin) * (w - L - R);
  const Y = y => T + (ymax - y) / (ymax - ymin) * (h - T - B);
  if (opt.zero !== false && ymin < 0 && ymax > 0) { g.strokeStyle = c.line; g.lineWidth = 1; g.beginPath(); g.moveTo(L, Y(0)); g.lineTo(w - R, Y(0)); g.stroke(); }
  if (opt.ticks) opt.ticks.forEach(([x, l]) => text(g, l, X(x), h - 4, c.mut, '11px system-ui', 'center'));
  (opt.marks || []).forEach(m => dash(g, X(m.x), T, X(m.x), h - B, m.color || c.b1));
  series.forEach(s => {
    if (!s.pts.length) return;
    g.globalAlpha = s.alpha ?? 1;
    if (s.fill) {
      for (let k = 1; k < s.pts.length; k++) {
        const a = s.pts[k - 1], b = s.pts[k];
        g.fillStyle = (a[1] + b[1]) >= 0 ? s.fill[0] : s.fill[1];
        g.beginPath(); g.moveTo(X(a[0]), Y(0)); g.lineTo(X(a[0]), Y(a[1])); g.lineTo(X(b[0]), Y(b[1])); g.lineTo(X(b[0]), Y(0)); g.fill();
      }
      g.globalAlpha = 1;
    }
    g.strokeStyle = s.color; g.lineWidth = s.w || 2;
    if (s.dash) g.setLineDash([4, 4]);
    g.beginPath(); s.pts.forEach((p, k) => k ? g.lineTo(X(p[0]), Y(p[1])) : g.moveTo(X(p[0]), Y(p[1]))); g.stroke();
    g.setLineDash([]); g.globalAlpha = 1;
  });
  (opt.dots || []).forEach(d => { g.fillStyle = d.color; g.beginPath(); g.arc(X(d.x), Y(d.y), d.r || 4.5, 0, TAU); g.fill(); });
  if (opt.title) text(g, opt.title, L + 2, 13, c.mut, '12px system-ui');
  if (opt.xlabel) text(g, opt.xlabel, w - R, h - 4, c.mut, '11px system-ui', 'right');
  return { g, X, Y, w, h };
}

// --- curseurs ---
/** relie <input type=range id> à obj[key] ; out = fonction de mise en forme de la valeur */
export function slider(root, id, obj, key, fmt, onChange) {
  const el = $('#' + id, root), out = $('#' + id + 'o', root);
  el.value = obj[key];
  const upd = () => { if (out) out.textContent = fmt(obj[key]); };
  el.addEventListener('input', () => { obj[key] = +el.value; upd(); onChange && onChange(); });
  upd();
  return { set(v) { obj[key] = v; el.value = v; upd(); } };
}
export function lorentz(f, f0, T2) { // partie réelle et imaginaire de T2/(1 + i 2π(f-f0)T2)
  const u = TAU * (f - f0) * T2, d = 1 + u * u;
  return [T2 / d, -T2 * u / d];
}
