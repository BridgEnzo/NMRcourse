// =====================================================================
//  Diagramme de séquence, notation des articles et des manuels :
//  une ligne par canal (¹H, ¹³C, Gz), 90° = rectangle fin plein,
//  180° = rectangle large vide, phase au-dessus, FID sur le canal observé,
//  découplage en bande grisée, gradients en demi-sinus.
//  Échelle schématique : les impulsions ne durent que quelques µs,
//  les délais quelques ms ; on dessine l'ordre, pas les durées.
// =====================================================================
import { setup, text, C } from './core.js';

const PH = { 0: 'x', 90: 'y', 180: '−x', 270: '−y' };
export const phn = p => PH[((p % 360) + 360) % 360] ?? Math.round(p) + '°';

const LANE_H = 34, TOP = 18, BOTTOM = 18;
/** hauteur conseillée du canvas pour n lignes */
export const diagramHeight = n => n * LANE_H + TOP + BOTTOM;

/**
 * items : [{ type: 'pulse', ch: { H: {angle, phase}, C: {angle, phase} } }
 *        | { type: 'delay', label } | { type: 't1', frac } | { type: 'grad', area }
 *        | { type: 'acq', obs: 'H'|'C', dec }]
 * opt   : { lanes: ['H','C','G'], names: {H, C, G}, cur: {i, frac}, sel }
 * renvoie { hit(x) } : indice du bloc sous l'abscisse x (px CSS), ou −1
 */
export function seqDiagram(cv, items, opt = {}) {
  const lanes = opt.lanes || ['H'];
  const want = diagramHeight(lanes.length) + 'px';
  if (cv.style.height !== want) cv.style.height = want;
  const [g, w, h] = setup(cv), c = C();
  const names = { H: '¹H', C: '¹³C', G: 'Gz', ...(opt.names || {}) };
  const L = 40, R = 8, ph = LANE_H * 0.62;
  const base = k => TOP + LANE_H * (k + 1) - 6;
  const lk = ln => lanes.indexOf(ln);
  const pwOf = a => Math.max(4, Math.abs(a) / 10);

  // largeurs naturelles puis mise à l'échelle sur la largeur disponible
  const nat = items.map(it => {
    if (it.type === 'pulse') return Math.max(...['H', 'C'].map(k => it.ch[k] ? pwOf(it.ch[k].angle) : 0)) + 10;
    if (it.type === 'delay' || it.type === 't1') return 46;
    if (it.type === 'grad') return 30;
    if (it.type === 'acq') return 84;
    return 20;
  });
  const total = nat.reduce((a, b) => a + b, 0) || 1;
  const sc = Math.min(1.6, (w - L - R) / total);
  const xs = [L]; nat.forEach(n => xs.push(xs[xs.length - 1] + n * sc));
  const yTop = TOP - 6, yBot = h - BOTTOM + 2;

  // bloc sélectionné, périodes t₁
  if (opt.sel != null && opt.sel >= 0 && opt.sel < items.length) {
    g.fillStyle = c.acc; g.globalAlpha = 0.13; g.fillRect(xs[opt.sel], yTop, xs[opt.sel + 1] - xs[opt.sel], yBot - yTop); g.globalAlpha = 1;
  }
  items.forEach((it, i) => {
    if (it.type !== 't1') return;
    g.fillStyle = c.z; g.globalAlpha = 0.08; g.fillRect(xs[i], yTop, xs[i + 1] - xs[i], yBot - yTop); g.globalAlpha = 1;
  });

  // lignes de base
  lanes.forEach((ln, k) => {
    const y = base(k);
    text(g, names[ln], 4, y - 4, ln === 'G' ? c.z : c.ink, '600 12px system-ui');
    g.strokeStyle = c.mut; g.lineWidth = 1.2; g.beginPath(); g.moveTo(L - 4, y); g.lineTo(w - R, y); g.stroke();
  });

  items.forEach((it, i) => {
    const x0 = xs[i], x1 = xs[i + 1], xm = (x0 + x1) / 2;
    if (it.type === 'pulse') {
      for (const ln of ['H', 'C']) {
        const p = it.ch[ln], k = lk(ln);
        if (!p || k < 0) continue;
        const a = Math.abs(p.angle), y = base(k), pw = pwOf(a) * sc;
        const is90 = Math.abs(a - 90) < 1, is180 = Math.abs(a - 180) < 1;
        g.lineWidth = 1.4; g.strokeStyle = c.ink;
        g.fillStyle = is180 ? c.card : is90 ? c.ink : c.mut;
        g.beginPath(); g.roundRect(xm - pw / 2, y - ph, pw, ph, Math.min(3, pw / 3)); g.fill(); g.stroke();
        const pl = p.label || phn(p.phase), lab = is90 || is180 ? pl : `${Math.round(p.angle)}°${pl}`;
        text(g, lab, xm, y - ph - 3, c.mut, '11px system-ui', 'center');
      }
    } else if (it.type === 'delay' || it.type === 't1') {
      const y = h - 5, col = it.type === 't1' ? c.z : c.mut, room = x1 - x0 - 4;
      const lab = it.type === 't1' ? (it.frac === 0.5 ? 't₁/2' : 't₁') : it.label;
      const wt = it.type === 't1' ? '600 ' : '';
      let size = 13; const F = n => `${wt}${n}px Barlow, system-ui, sans-serif`; g.font = F(size);
      while (size > 9 && g.measureText(lab).width > room - 8) g.font = F(--size);
      const lw = g.measureText(lab).width;
      if (lw < room - 8) { // traits de cote seulement s'il reste de la place
        g.strokeStyle = col; g.lineWidth = 1;
        g.beginPath(); g.moveTo(x0 + 2, y - 9); g.lineTo(x0 + 2, y - 3); g.moveTo(x1 - 2, y - 9); g.lineTo(x1 - 2, y - 3); g.stroke();
      }
      text(g, lab, xm, y, col, `${wt}${size}px system-ui`, 'center');
    } else if (it.type === 'grad') {
      const k = lk('G'); if (k < 0) return;
      const y = base(k), amp = ph * Math.max(0.15, Math.min(1, Math.abs(+it.area || 0) / 2)) * Math.sign(+it.area || 1);
      g.fillStyle = c.z; g.globalAlpha = 0.45; g.beginPath(); g.moveTo(x0 + 3, y);
      for (let s = 0; s <= 20; s++) { const u = s / 20; g.lineTo(x0 + 3 + u * (x1 - x0 - 6), y - amp * Math.sin(Math.PI * u)); }
      g.closePath(); g.fill(); g.globalAlpha = 1; g.strokeStyle = c.z; g.lineWidth = 1.2; g.stroke();
    } else if (it.type === 'acq') {
      const k = lk(it.obs);
      if (k >= 0) {
        const y = base(k) - ph * 0.45, A = ph * 0.45;
        g.strokeStyle = c.m; g.lineWidth = 1.8; g.beginPath();
        for (let s = 0; s <= 80; s++) { const u = s / 80, xx = x0 + 3 + u * (x1 - x0 - 6); const v = y - A * Math.exp(-3 * u) * Math.cos(u * 26); s ? g.lineTo(xx, v) : g.moveTo(xx, v); }
        g.stroke();
      }
      if (it.dec) for (const ln of ['H', 'C']) {
        const kk = lk(ln); if (ln === it.obs || kk < 0) continue;
        const y = base(kk), bh = ph * 0.38;
        g.fillStyle = c.mut; g.globalAlpha = 0.3; g.fillRect(x0 + 3, y - bh, x1 - x0 - 6, bh); g.globalAlpha = 1;
        text(g, 'découplage', xm, y - bh - 3, c.mut, '11px system-ui', 'center');
      }
    }
  });

  // curseur de lecture
  if (opt.cur) {
    const { i, frac } = opt.cur;
    const x = i < 0 || i >= items.length ? (i < 0 ? L - 2 : xs[items.length]) : xs[i] + Math.min(1, Math.max(0, frac)) * (xs[i + 1] - xs[i]);
    g.strokeStyle = c.b1; g.lineWidth = 2; g.beginPath(); g.moveTo(x, yTop); g.lineTo(x, yBot); g.stroke();
  }
  return { hit: x => { for (let i = 0; i < items.length; i++) if (x >= xs[i] && x < xs[i + 1]) return i; return -1; } };
}

/** fait du canvas une zone cliquable : onPick(indice du bloc) */
export function pickable(cv, getHit, onPick) {
  cv.style.cursor = 'pointer';
  cv.addEventListener('click', e => {
    const hitter = getHit(); if (!hitter) return;
    const r = cv.getBoundingClientRect(), i = hitter.hit(e.clientX - r.left);
    if (i >= 0) onPick(i);
  });
}
