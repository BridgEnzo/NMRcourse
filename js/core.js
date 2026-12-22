// =====================================================================
//  Outils communs : couleurs, nombres, équations (KaTeX), dessin canvas
// =====================================================================
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const PI = Math.PI, TAU = 2 * Math.PI, DEG = PI / 180;

// --- couleurs : résolues depuis les variables CSS (thème clair/sombre) ---
let probe;
export function css(name) {
  if (!probe) { probe = document.createElement('i'); probe.style.cssText = 'display:none;color-scheme:dark'; document.body.appendChild(probe); }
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
const FIT = new WeakMap(); // par formule : largeur de boîte, taille et repli déjà trouvés
function texNow(el, s, display) {
  SRC.set(el, { s, display }); el.classList.add('khost');
  const box = el.closest('.eq, .live');
  if (box && box.clientWidth) ajusteFormule(el, box); else { render(el, s, display); el.classList.remove('kwrap'); }
}
/**
 * Formule plus large que sa boîte : on réduit jusqu'à 75 %, puis on la replie sur plusieurs lignes.
 * Le réglage trouvé est gardé tant que la largeur ne change pas : pendant une animation,
 * la formule ne change ni de taille ni de nombre de lignes.
 */
function ajusteFormule(h, box) {
  const src = SRC.get(h), cs = getComputedStyle(box), cw = Math.round(box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight));
  let f = FIT.get(h); if (!f || f.cw !== cw || f.base !== cs.fontSize) { f = { cw, base: cs.fontSize, t: 1, repli: false }; FIT.set(h, f); if (box.classList.contains('live')) box.style.minHeight = ''; }
  const pose = () => { if (f.repli) { render(h, '\\displaystyle ' + src.s, false); h.classList.add('kwrap'); } else { render(h, src.s, src.display); h.classList.remove('kwrap'); } const k = h.querySelector('.katex'); if (k) k.style.fontSize = f.t < 1 ? f.t * 1.21 + 'em' : ''; return k; };
  const large = k => f.repli ? Math.max(0, ...[...k.querySelectorAll('.base')].map(b => b.getBoundingClientRect().width)) : Math.max(k.scrollWidth, ...[...k.querySelectorAll('.katex-html')].map(b => b.scrollWidth), box.scrollWidth > box.clientWidth + 1 ? cw + box.scrollWidth - box.clientWidth : 0);
  let k = pose(); if (!k) return;
  for (let i = 0; i < 6; i++) {
    const w = large(k); if (w <= cw + 1) break;
    const t = f.t * (cw - 3) / w;
    if (!f.repli && src.display && t < (/matrix/.test(src.s) ? 0.56 : 0.75)) { f.repli = true; f.t = 0.9; } else { f.t = Math.max(0.55, Math.min(f.t - 0.02, t)); if (f.t <= 0.55) { k = pose(); break; } }
    k = pose();
  }
  if (box.classList.contains('live')) { const H = box.offsetHeight; if (H > (parseFloat(box.style.minHeight) || 0) + 1) { box.style.minHeight = H + 'px'; dispatchEvent(new Event('rmnv:live')); } }
}
export function fitMath(box) { if (box.clientWidth) [box, ...box.querySelectorAll('.khost')].filter(h => SRC.has(h)).forEach(h => ajusteFormule(h, box)); }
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
  const dpr = window.devicePixelRatio || 1, w = cv.clientWidth || 300, h = cv.clientHeight || 200; // valeurs de secours : chapitre pas encore affiché
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  const g = cv.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
  g.lineCap = 'round'; g.lineJoin = 'round'; g._w = w; g._h = h;
  return [g, w, h];
}
const rvb = c => (c.match(/[\d.]+/g) || [200, 200, 200]).slice(0, 3).map(Number);
/** mélange d'une couleur « rgb(…) » avec du blanc (t > 0) ou du noir (t < 0) */
export const teinte = (c, t) => { const q = t > 0 ? 255 : 0, a = Math.abs(t); return `rgb(${rvb(c).map(v => Math.round(v + (q - v) * a)).join(',')})`; };
export const rgba = (c, a) => `rgba(${rvb(c).join(',')},${a})`;
/** couleur d'un isochromat, du plus lent (bleu) au plus rapide (rouge) : u de 0 à 1 */
export const nuance = u => { const P = [[110, 190, 255], [110, 226, 190], [245, 226, 130], [255, 128, 100]], x = Math.max(0, Math.min(0.9999, u)) * 3, i = Math.floor(x), f = x - i; return `rgb(${P[i].map((v, k) => Math.round(v + (P[i + 1][k] - v) * f)).join(',')})`; };

/** flèche en relief : tige cylindrique et pointe conique, éclairées d'en haut à gauche */
export function arrow(g, x0, y0, x1, y1, color, wd = 3, alpha = 1) {
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy);
  if (L < 0.5) return;
  const e = Math.min(1, 0.45 + L / 90), W = wd * e, ux = dx / L, uy = dy / L, px = -uy, py = ux, w = W * 1.2, s = Math.min(4.5 + W * 2, L * 0.5), bx = x1 - ux * s, by = y1 - uy * s, d = Math.min(W * 1.35 + 2, s * 0.62);
  const k0 = px * -0.6 + py * -0.8 > 0 ? 1 : -1; // côté éclairé
  g.save(); g.globalAlpha = alpha; g.lineCap = 'round';
  if (wd >= 3 && L > 10) { const gr = g.createLinearGradient(x0 + px * k0 * w / 2, y0 + py * k0 * w / 2, x0 - px * k0 * w / 2, y0 - py * k0 * w / 2); gr.addColorStop(0, teinte(color, 0.4)); gr.addColorStop(0.5, color); gr.addColorStop(1, teinte(color, -0.35)); g.strokeStyle = gr; } else g.strokeStyle = color;
  g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(L > 5 ? bx : x1, L > 5 ? by : y1); g.stroke();
  if (L > 5) for (const k of [k0, -k0]) { g.fillStyle = wd >= 2 ? teinte(color, k === k0 ? 0.25 : -0.22) : color; g.beginPath(); g.moveTo(x1, y1); g.lineTo(bx + px * k * d, by + py * k * d); g.lineTo(bx - px * k * 0.5, by - py * k * 0.5); g.closePath(); g.fill(); }
  g.restore();
}
export function dash(g, x0, y0, x1, y1, color, wd = 1.2) {
  g.save(); g.setLineDash([4, 4]); g.strokeStyle = color; g.lineWidth = wd;
  g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.restore();
}
/** police de l'application ; tailles relevées pour rester lisibles sur téléphone */
export const police = f => f.replace(/([\d.]+)px system-ui/, (_, n) => `${n <= 11 ? 13 : n <= 13 ? 14 : n}px Barlow, system-ui, sans-serif`);
/** titre d'un dessin : réduit si besoin, puis abrégé, pour tenir dans la largeur l */
export function titre(g, s, x, y, l, color, align = 'left') { let n = 14; do { g.font = `600 ${n}px Barlow, system-ui, sans-serif`; } while (g.measureText(s).width > l && --n > 11); while (g.measureText(s).width > l && s.length > 4) s = s.replace(/.…?$/, '…').replace(/\s…$/, '…'); g.fillStyle = color; g.textAlign = align; g.fillText(s, x, y); g.textAlign = 'left'; }
/** texte, toujours ramené à l'intérieur du dessin */
export function text(g, s, x, y, color, font = '600 13px system-ui', align = 'left') {
  g.fillStyle = color; g.font = police(font); g.textAlign = align;
  if (g._w) { const w = g.measureText(s).width, a = align === 'center' ? w / 2 : align === 'right' ? w : 0; x = Math.max(a + 2, Math.min(g._w - (w - a) - 2, x)); y = Math.max(13, Math.min(g._h - 4, y)); }
  g.fillText(s, x, y); g.textAlign = 'left';
}
/** courbe lumineuse : halo large et trait net. pts : [[x, y]…] en pixels ; base : remplissage jusqu'à cette ordonnée */
export function trace(g, pts, color, w = 2.2, base = null, alpha = 1) {
  if (pts.length < 2) return; g.save(); g.lineJoin = g.lineCap = 'round';
  const l = () => { g.beginPath(); pts.forEach((p, k) => k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); };
  if (base != null) { l(); g.lineTo(pts[pts.length - 1][0], base); g.lineTo(pts[0][0], base); g.closePath(); g.globalAlpha = 0.15 * alpha; g.fillStyle = color; g.fill(); }
  g.strokeStyle = color; g.globalAlpha = 0.2 * alpha; g.lineWidth = w * 3; l(); g.stroke(); g.globalAlpha = alpha; g.lineWidth = w; l(); g.stroke(); g.restore();
}
/** petite boule ombrée */
export function boule(g, x, y, r, color, alpha = 1) { r = Math.max(0.5, r); const f = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r); f.addColorStop(0, teinte(color, 0.55)); f.addColorStop(0.5, color); f.addColorStop(1, teinte(color, -0.4)); g.save(); g.globalAlpha = alpha; g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.restore(); }
/** barre arrondie en relief, de l'ordonnée y0 (base) à y1 */
export function barre(g, x, y0, y1, w, color) { const h = Math.abs(y1 - y0); if (h < 0.5) return; const f = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0); f.addColorStop(0, teinte(color, 0.3)); f.addColorStop(0.45, color); f.addColorStop(1, teinte(color, -0.3)); g.fillStyle = f; g.beginPath(); g.roundRect(x - w / 2, Math.min(y0, y1), w, h, Math.min(4, w / 3, h / 2)); g.fill(); }
/** jauge verticale centrée : v de −1 à 1 */
export function jauge(g, x, cy, r, v, color, w = 9) { g.fillStyle = 'rgba(168,205,206,.2)'; g.beginPath(); g.roundRect(x - w / 2, cy - r, w, 2 * r, w / 2); g.fill(); barre(g, x, cy, cy - v * r, w, color); g.fillStyle = 'rgba(243,239,228,.8)'; g.fillRect(x - w / 2 - 2, cy - 0.75, w + 4, 1.5); }
/** plan transverse vu de dessus : disque de verre et deux axes. axes : [[couleur, nom], [couleur, nom]] */
export function disque(g, cx, cy, R, axes, d = 7) {
  R = Math.max(2, R);
  const f = g.createRadialGradient(cx - R * 0.35, cy - R * 0.4, 0, cx, cy, R); f.addColorStop(0, 'rgba(190,232,236,.26)'); f.addColorStop(0.75, 'rgba(110,185,192,.1)'); f.addColorStop(1, 'rgba(170,220,224,.24)');
  g.fillStyle = f; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fill(); g.strokeStyle = 'rgba(178,214,215,.75)'; g.lineWidth = 1.3; g.stroke();
  const [a, b] = axes || [['rgba(178,214,215,.45)'], ['rgba(178,214,215,.45)']];
  g.lineWidth = 1.3; g.strokeStyle = a[0]; g.beginPath(); g.moveTo(cx - R - d, cy); g.lineTo(cx + R + d, cy); g.stroke(); g.strokeStyle = b[0]; g.beginPath(); g.moveTo(cx, cy + R + d); g.lineTo(cx, cy - R - d); g.stroke();
  if (a[1]) text(g, a[1], cx + R + d + 3, cy + 5, a[0], '600 14px system-ui'); if (b[1]) text(g, b[1], cx + 7, cy - R - d + 8, b[0], '600 14px system-ui');
}

// --- sphère de Bloch (vue partagée, orientable au doigt) ---
export const view = { az: -0.62, el: 0.36 };
/**
 * arrows : [{v:[x,y,z], color, w, alpha}]  (le premier est dessiné en dernier = au-dessus)
 * opt : { b1: phase° | null, trail: [[x,y,z]], shadow: bool }
 */
export function sphere(cv, arrows, opt = {}) {
  const [g, w, h] = setup(cv), c = C();
  const cx = w / 2, R = Math.min(w * 0.37, h * 0.37), cy = h / 2 + R * 0.1, ep = Math.max(0.6, Math.min(1.15, R / 85));
  const ca = Math.cos(view.az), sa = Math.sin(view.az), ce = Math.cos(view.el), se = Math.sin(view.el);
  const P = ([x, y, z]) => { const xp = x * ca - y * sa, yp = x * sa + y * ca; return [cx + R * yp, cy - R * (-xp * se + z * ce), xp * ce + z * se]; };
  let r = g.createRadialGradient(0, 0, 0, 0, 0, R * 0.85); r.addColorStop(0, 'rgba(0,0,0,.4)'); r.addColorStop(1, 'rgba(0,0,0,0)');
  g.save(); g.translate(cx, Math.min(h - 5, cy + R * 1.1)); g.scale(1, 0.13); g.fillStyle = r; g.beginPath(); g.arc(0, 0, R * 0.85, 0, TAU); g.fill(); g.restore();
  r = g.createRadialGradient(cx - R * 0.38, cy - R * 0.45, R * 0.05, cx, cy, R); r.addColorStop(0, 'rgba(255,255,255,.28)'); r.addColorStop(0.5, 'rgba(190,225,228,.08)'); r.addColorStop(0.9, 'rgba(150,205,210,.12)'); r.addColorStop(1, 'rgba(200,235,238,.36)');
  g.fillStyle = r; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fill();
  const cercle = (f, plein) => {
    const p = []; for (let k = 0; k <= 72; k++) p.push(P(f(k / 72 * TAU)));
    if (plein) { g.fillStyle = 'rgba(120,200,208,.14)'; g.beginPath(); p.forEach((q, k) => k ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.fill(); }
    g.lineCap = 'butt'; g.lineWidth = plein ? 1.4 : 1; // deux tracés continus : arrière pâle, avant net
    for (const av of [0, 1]) { g.strokeStyle = `rgba(178,214,215,${(av ? 0.8 : 0.28) * (plein ? 1 : 0.4)})`; g.beginPath(); let on = false; for (let k = 0; k <= 72; k++) { const ok = (p[k][2] >= 0) === !!av; if (ok) { if (on) g.lineTo(p[k][0], p[k][1]); else g.moveTo(p[k][0], p[k][1]); } on = ok; } g.stroke(); } g.lineCap = 'round';
  };
  cercle(t => [Math.cos(t), Math.sin(t), 0], true); cercle(t => [Math.cos(t), 0, Math.sin(t)]); cercle(t => [0, Math.cos(t), Math.sin(t)]);
  const o = P([0, 0, 0]);
  [[[1.25, 0, 0], c.x, 'x'], [[0, 1.25, 0], c.y, 'y'], [[0, 0, 1.22], c.z, 'z']].forEach(([p, cc, l]) => {
    const q = P(p), qn = P(p.map(t => -t * 0.92)), dx = q[0] - o[0], dy = q[1] - o[1], n = Math.hypot(dx, dy) || 1;
    dash(g, o[0], o[1], qn[0], qn[1], rgba(cc, 0.6), 1);
    arrow(g, o[0], o[1], q[0], q[1], cc, 1.5);
    text(g, l, q[0] + dx / n * 10, q[1] + dy / n * 9 + 5, cc, '600 15px system-ui', 'center');
  });
  if (opt.b1 != null) {
    const a = opt.b1 * DEG, q = P([1.18 * Math.cos(a), 1.18 * Math.sin(a), 0]);
    arrow(g, o[0], o[1], q[0], q[1], c.b1, 3.4 * ep);
    const mx = o[0] + (q[0] - o[0]) * 0.6, my = o[1] + (q[1] - o[1]) * 0.6; text(g, 'B₁', mx, my + 18, c.b1, '600 14px system-ui', 'center');
  }
  if (opt.trail && opt.trail.length > 1) trace(g, opt.trail.map(p => P(p)), c.m, 1.8, null, 0.8);
  for (let k = arrows.length - 1; k >= 0; k--) {
    const a = arrows[k], v = a.v;
    if (opt.shadow && k === 0 && Math.hypot(v[0], v[1]) > 0.03) {
      const t = P(v), s = P([v[0], v[1], 0]);
      dash(g, t[0], t[1], s[0], s[1], a.color, 1); dash(g, o[0], o[1], s[0], s[1], a.color, 1);
    }
    const t = P(v); arrow(g, o[0], o[1], t[0], t[1], a.color || c.m, (a.w || 4) * ep, a.alpha ?? 1);
  }
  boule(g, o[0], o[1], 3 * ep, 'rgb(243,239,228)');
  return { g, P };
}
export function dragView(cv, redraw) {
  let d = null;
  cv.style.touchAction = 'pan-y';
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
  const R = Math.min(w / 2 - 26, h / 2 - 16), cx = w / 2, cy = h / 2 + 2, ep = Math.max(0.65, Math.min(1.15, R / 75));
  disque(g, cx, cy, R, [[c.x, 'x'], [c.y, 'y']]);
  if (opt.title) titre(g, opt.title, 6, 15, w - 12, c.ink);
  for (let k = arrows.length - 1; k >= 0; k--) { const a = arrows[k]; arrow(g, cx, cy, cx + a.v[0] * R, cy - a.v[1] * R, a.color, (a.w || 3) * ep, a.alpha ?? 1); }
  // étiquettes écartées perpendiculairement au vecteur : elles ne se superposent jamais
  const pris = []; arrows.filter(a => a.label).forEach((a, i) => { const n = Math.hypot(a.v[0], a.v[1]) || 1, ux = a.v[0] / n, uy = -a.v[1] / n, sg = i % 2 ? -1 : 1, l = Math.max(R * 0.55, n * R * 0.78); let X = cx + ux * l + uy * 13 * sg, Y = cy + uy * l - ux * 13 * sg + 5; if (pris.some(p => Math.hypot(p[0] - X, p[1] - Y) < 17)) { X -= uy * 26 * sg; Y += ux * 26 * sg; } if (pris.some(p => Math.hypot(p[0] - X, p[1] - Y) < 17)) { X -= ux * 22; Y -= uy * 22; } pris.push([X, Y]); text(g, a.label, X, Y, a.color, '600 14px system-ui', 'center'); });
  boule(g, cx, cy, 3, 'rgb(243,239,228)');
  return { g, cx, cy, R };
}

// --- graphique générique y(x) ---
/**
 * series : [{pts:[[x,y]...], color, w, fill, dash, alpha}]
 * opt : { xmin, xmax, ymin, ymax, xlabel, title, rev (x décroissant), marks:[{x, color, label}], dots:[{x,y,color}], ticks, yticks, zero:true }
 */
export function plot(cv, series, opt = {}) {
  const [g, w, h] = setup(cv), c = C();
  const L = opt.left ?? (opt.yticks ? 34 : 12), R = 12, T = opt.top ?? (opt.title ? 24 : 10), B = opt.bottom ?? (opt.ticks || opt.xlabel ? 22 : 10);
  let { xmin, xmax, ymin, ymax } = opt;
  if (ymin == null || ymax == null) {
    let lo = Infinity, hi = -Infinity;
    series.forEach(s => s.pts.forEach(p => { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); }));
    if (!isFinite(lo)) { lo = -1; hi = 1; }
    const pad = (hi - lo) * 0.08 || 0.5;
    ymin = ymin ?? Math.min(0, lo - pad); ymax = ymax ?? hi + pad;
  }
  const X = x => opt.rev ? L + (xmax - x) / (xmax - xmin) * (w - L - R) : L + (x - xmin) / (xmax - xmin) * (w - L - R);
  const Y = y => T + (ymax - y) / (ymax - ymin) * Math.max(4, h - T - B);
  const fd = g.createLinearGradient(0, T, 0, h - B); fd.addColorStop(0, 'rgba(178,214,215,.07)'); fd.addColorStop(1, 'rgba(178,214,215,.02)'); g.fillStyle = fd; g.beginPath(); g.roundRect(L - 4, T - 2, w - L - R + 8, h - T - B + 4, 5); g.fill();
  (opt.yticks || []).forEach(([y, l]) => { g.strokeStyle = 'rgba(178,214,215,.16)'; g.lineWidth = 1; g.beginPath(); g.moveTo(L, Y(y)); g.lineTo(w - R, Y(y)); g.stroke(); text(g, l, L - 7, Y(y) + 4, c.mut, '11px system-ui', 'right'); });
  if (opt.zero !== false && ymin <= 0 && ymax > 0) { g.strokeStyle = 'rgba(178,214,215,.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(L, Y(0)); g.lineTo(w - R, Y(0)); g.stroke(); }
  let lx = Infinity; if (opt.xlabel) { g.font = police('11px system-ui'); lx = w - R - g.measureText(opt.xlabel).width - 6; text(g, opt.xlabel, w - R, h - 5, c.mut, '11px system-ui', 'right'); }
  if (opt.ticks) { let av = -Infinity; [...opt.ticks].map(([x, l]) => [X(x), l]).sort((a, b) => a[0] - b[0]).forEach(([x, l]) => { g.font = police('11px system-ui'); const d = g.measureText(l).width / 2; if (x - d < av + 5 || x + d > lx) return; av = x + d; text(g, l, x, h - 5, c.mut, '11px system-ui', 'center'); }); }
  (opt.marks || []).forEach(m => dash(g, X(m.x), T, X(m.x), h - B, m.color || c.b1, 1.4));
  g.save(); g.beginPath(); g.rect(L - 6, T - 6, w - L - R + 12, h - T - B + 12); g.clip();
  series.forEach(s => {
    if (!s.pts.length) return; const al = s.alpha ?? 1;
    if (s.fill) {
      g.globalAlpha = al * 0.75;
      for (let k = 1; k < s.pts.length; k++) {
        const a = s.pts[k - 1], b = s.pts[k];
        g.fillStyle = (a[1] + b[1]) >= 0 ? s.fill[0] : s.fill[1];
        g.beginPath(); g.moveTo(X(a[0]), Y(0)); g.lineTo(X(a[0]), Y(a[1])); g.lineTo(X(b[0]), Y(b[1])); g.lineTo(X(b[0]), Y(0)); g.fill();
      }
      g.globalAlpha = 1;
    }
    const q = s.pts.map(p => [X(p[0]), Y(p[1])]);
    if (s.dash) { g.save(); g.setLineDash([4, 4]); g.strokeStyle = s.color; g.lineWidth = s.w || 1.2; g.globalAlpha = al; g.beginPath(); q.forEach((p, k) => k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); g.restore(); }
    else trace(g, q, s.color, s.w || 2, !s.fill && (s.w || 2) >= 2 && ymin <= 0 && ymax >= 0 ? Y(0) : null, al);
  });
  g.restore();
  (opt.dots || []).forEach(d => boule(g, X(d.x), Y(d.y), (d.r || 4.5) + 1, d.color));
  if (opt.title) titre(g, opt.title, L - 2, 15, w - L - 8, c.ink);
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
