// Diagramme de séquence d'impulsions (SVG)
import { derive, spinNames, eventMs } from './engine.js';

const phaseName = p => ({ 0: 'x', 90: 'y', 180: '−x', 270: '−y' })[((p % 360) + 360) % 360] ?? (p + '°');
export { phaseName };

function fmtMs(ms) {
  if (ms >= 1000) return (ms / 1000).toFixed(ms >= 10000 ? 0 : 2) + ' s';
  if (ms >= 10) return ms.toFixed(0) + ' ms';
  if (ms >= 1) return ms.toFixed(2) + ' ms';
  return (ms * 1000).toFixed(0) + ' µs';
}
export { fmtMs };

export function diagramSVG(seq, params, current = -1) {
  const d = derive(params);
  const names = spinNames(params);
  const evs = seq.events;
  const hasGrad = evs.some(e => e.type === 'grad');
  const rows = [{ key: 'I', label: d.mode === 'hetero' ? names.chI : '¹H' }];
  if (d.mode === 'hetero') rows.push({ key: 'S', label: names.chS });
  if (hasGrad) rows.push({ key: 'G', label: 'G<tspan font-size="10">z</tspan>' });
  const rowH = 62, top = 26, left = 46;
  const cols = evs.map((e, i) => {
    if (e.type === 'pulse') {
      const a = Math.max(e.I ? Math.abs(e.I.angle) : 0, e.S && d.mode === 'hetero' ? Math.abs(e.S.angle) : 0);
      return 10 + Math.min(1, a / 180) * 16 + 6;
    }
    if (e.type === 'delay' || e.type === 't1') return 64;
    if (e.type === 'grad') return 40;
    if (e.type === 'acq') return 120;
    return 30;
  });
  const W = left + cols.reduce((a, b) => a + b, 0) + 16;
  const H = top + rows.length * rowH + 4;
  const yBase = r => top + r * rowH + rowH - 16;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" class="seq-svg">`;
  rows.forEach((r, k) => {
    s += `<text x="4" y="${yBase(k) - 4}" class="ch-label">${r.label}</text>`;
    s += `<line x1="${left - 4}" y1="${yBase(k)}" x2="${W - 8}" y2="${yBase(k)}" class="baseline"/>`;
  });
  let x = left;
  evs.forEach((e, i) => {
    const w = cols[i];
    const cls = i === current ? 'ev cur' : 'ev';
    s += `<g class="${cls}" data-ev="${i}"><rect x="${x}" y="2" width="${w}" height="${H - 4}" class="ev-bg" rx="4"/>`;
    if (e.type === 'pulse') {
      const draw = (row, p) => {
        const y0 = yBase(row);
        const hgt = 34, pw = 6 + Math.min(1, Math.abs(p.angle) / 180) * 14;
        const px = x + (w - pw) / 2;
        const filled = Math.abs(Math.abs(p.angle) - 180) > 1;
        s += `<rect x="${px}" y="${y0 - hgt}" width="${pw}" height="${hgt}" class="${filled ? 'pulse' : 'pulse open'}"/>`;
        s += `<text x="${x + w / 2}" y="${y0 - hgt - 4}" class="p-label" text-anchor="middle">${Math.round(p.angle)}${phaseName(p.phase)}</text>`;
      };
      if (e.I) draw(0, e.I);
      if (e.S && d.mode === 'hetero') draw(1, e.S);
    } else if (e.type === 'delay' || e.type === 't1') {
      const ms = eventMs(e, i, params, d);
      const lab = e.type === 't1' ? (e.frac !== 1 ? `t₁/${Math.round(1 / (e.frac || 1))}` : 't₁') : (e.label || 'τ');
      s += `<text x="${x + w / 2}" y="${yBase(0) + 13}" class="d-label${e.type === 't1' ? ' t1' : ''}" text-anchor="middle">${esc(lab)}</text>`;
      if (e.type !== 't1') s += `<text x="${x + w / 2}" y="${yBase(0) - 20}" class="d-val" text-anchor="middle">${fmtMs(ms)}</text>`;
      else s += `<line x1="${x + 6}" y1="${yBase(0) - 8}" x2="${x + w - 6}" y2="${yBase(0) - 8}" class="t1-arrow" marker-end="url(#arr)"/>`;
    } else if (e.type === 'grad') {
      const row = rows.length - 1, y0 = yBase(row), a = Math.max(-1.5, Math.min(1.5, +e.area || 0));
      const h = 30 * a / 1.5 + (a >= 0 ? 4 : -4);
      s += `<path d="M${x + 6},${y0} Q${x + w / 2},${y0 - 2 * h} ${x + w - 6},${y0} Z" class="grad"/>`;
      s += `<text x="${x + w / 2}" y="${y0 + 13}" class="d-label" text-anchor="middle">${esc(e.label || 'G')} ${(+e.area).toFixed(2)}</text>`;
    } else if (e.type === 'acq') {
      const row = d.mode === 'hetero' && e.obs === 'S' ? 1 : 0;
      const y0 = yBase(row);
      let path = `M${x + 4},${y0}`;
      for (let k = 0; k <= 100; k++) {
        const t = k / 100, xx = x + 4 + t * (w - 10);
        path += ` L${xx.toFixed(1)},${(y0 - 26 * Math.exp(-3 * t) * Math.cos(t * 40)).toFixed(1)}`;
      }
      s += `<path d="${path}" class="fid"/>`;
      s += `<text x="${x + w / 2}" y="${y0 + 13}" class="d-label" text-anchor="middle">acq</text>`;
      if (e.dec && d.mode === 'hetero') {
        const yr = yBase(row === 0 ? 1 : 0);
        s += `<rect x="${x + 4}" y="${yr - 14}" width="${w - 10}" height="14" class="cpd"/><text x="${x + w / 2}" y="${yr - 3}" class="cpd-t" text-anchor="middle">découplage</text>`;
      }
    }
    s += '</g>';
    x += w;
  });
  s += `<defs><marker id="arr" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 Z" fill="#7a55e0"/></marker></defs>`;
  s += '</svg>';
  return s;
}
function esc(t) { return String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]); }
export { esc };
