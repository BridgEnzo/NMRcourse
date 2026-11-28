// Sphère de Bloch 3D (projection orthographique), rotation à la souris / au doigt
import { FRAME_STRIDE, SHOWN_SLICES } from './engine.js';

export const COLORS = {
  net: '#5b3fd6', a: '#1f77b4', b: '#d6452b', iso: '#6b7a99', axis: '#f08c00', grid: '#c9cfdc',
};

export class BlochView {
  constructor(canvas) {
    this.cv = canvas;
    this.az = -0.62; this.el = 0.38;
    this.opts = { spin: 0, comps: true, iso: false, trail: true, scale: 1, shadow: false, light: false };
    let drag = null;
    canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, az: this.az, el: this.el }; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', e => {
      if (!drag) return;
      this.az = drag.az + (e.clientX - drag.x) * 0.01;
      this.el = Math.max(-1.45, Math.min(1.45, drag.el + (e.clientY - drag.y) * 0.01));
      this.draw(this._last, this._trail, this._pulse);
    });
    canvas.addEventListener('pointerup', () => { drag = null; });
    canvas.addEventListener('pointercancel', () => { drag = null; });
    new ResizeObserver(() => this.draw(this._last, this._trail, this._pulse)).observe(canvas);
  }
  resetView() { this.az = -0.62; this.el = 0.38; this.draw(this._last, this._trail, this._pulse); }

  proj([x, y, z]) {
    const ca = Math.cos(this.az), sa = Math.sin(this.az), ce = Math.cos(this.el), se = Math.sin(this.el);
    const xp = x * ca - y * sa, yp = x * sa + y * ca;
    const depth = xp * ce + z * se;
    const up = -xp * se + z * ce;
    return [this.cx + this.R * yp, this.cy - this.R * up, depth];
  }

  /** frame: {v: Float32Array}, trail: [[x,y,z]...] pulse: {phase, ch} | null */
  draw(frame, trail, pulse) {
    this._last = frame; this._trail = trail; this._pulse = pulse;
    const cv = this.cv, dpr = window.devicePixelRatio || 1;
    const w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h) return;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    const g = cv.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    this.cx = w / 2; this.cy = h / 2; this.R = Math.min(w, h) * 0.38;

    // sphère
    g.strokeStyle = COLORS.grid; g.lineWidth = 1;
    g.beginPath(); g.arc(this.cx, this.cy, this.R, 0, 2 * Math.PI); g.stroke();
    const circle = (fn) => {
      const pts = []; for (let k = 0; k <= 96; k++) { const t = k / 96 * 2 * Math.PI; pts.push(this.proj(fn(t))); }
      for (let k = 0; k < pts.length - 1; k++) {
        g.setLineDash(pts[k][2] < 0 ? [3, 4] : []);
        g.globalAlpha = pts[k][2] < 0 ? 0.5 : 1;
        g.beginPath(); g.moveTo(pts[k][0], pts[k][1]); g.lineTo(pts[k + 1][0], pts[k + 1][1]); g.stroke();
      }
      g.setLineDash([]); g.globalAlpha = 1;
    };
    g.strokeStyle = '#aab3c5'; circle(t => [Math.cos(t), Math.sin(t), 0]);
    if (!this.opts.light) { g.strokeStyle = COLORS.grid; circle(t => [Math.cos(t), 0, Math.sin(t)]); circle(t => [0, Math.cos(t), Math.sin(t)]); }

    // axes
    const axes = [[[1.2, 0, 0], 'x'], [[0, 1.2, 0], 'y'], [[0, 0, 1.2], 'z (B₀)'], [[-1.2, 0, 0], ''], [[0, -1.2, 0], this.opts.light ? '−y' : ''], [[0, 0, -1.2], '']];
    g.font = '13px system-ui, sans-serif'; g.fillStyle = '#4a5468';
    const o = this.proj([0, 0, 0]);
    for (const [p, lab] of axes) {
      const q = this.proj(p);
      g.strokeStyle = '#8f99ad'; g.lineWidth = 1; g.setLineDash(lab ? [] : [2, 3]);
      g.beginPath(); g.moveTo(o[0], o[1]); g.lineTo(q[0], q[1]); g.stroke(); g.setLineDash([]);
      if (lab) g.fillText(lab, q[0] + (lab === '−y' ? -18 : 4), q[1] + (lab === 'x' ? 12 : -4));
    }

    // axe de rotation B1
    if (pulse) {
      const a = pulse.phase * Math.PI / 180;
      const p1 = this.proj([1.15 * Math.cos(a), 1.15 * Math.sin(a), 0]);
      g.strokeStyle = COLORS.axis; g.lineWidth = 3;
      g.beginPath(); g.moveTo(o[0], o[1]); g.lineTo(p1[0], p1[1]); g.stroke();
      g.fillStyle = COLORS.axis; g.font = 'bold 13px system-ui'; g.fillText('B₁', p1[0] + 5, p1[1] - 5);
    }
    if (!frame) return;
    const s = this.opts.spin, sc = this.opts.scale;
    const get = (c, k) => { const b = (s * 2 + c) * FRAME_STRIDE + (k < 0 ? 0 : 3 + 3 * k); return [frame.v[b] * sc, frame.v[b + 1] * sc, frame.v[b + 2] * sc]; };

    // trajectoire
    if (this.opts.trail && trail && trail.length > 1) {
      g.strokeStyle = COLORS.net; g.globalAlpha = 0.35; g.lineWidth = 1.5;
      g.beginPath();
      trail.forEach((p, k) => { const q = this.proj(p.map(v => v * sc)); k ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); });
      g.stroke(); g.globalAlpha = 1;
    }
    if (this.opts.iso) {
      for (let c = 0; c < (this.opts.comps ? 2 : 1); c++) for (let k = 0; k < SHOWN_SLICES; k++) {
        let v = get(c, k);
        if (!this.opts.comps) { const v2 = get(1, k); v = v.map((x, i) => (x + v2[i]) / 2); }
        this.arrow(g, v, this.opts.comps ? (c ? COLORS.b : COLORS.a) : COLORS.iso, 1, 0.35);
      }
    }
    if (this.opts.comps) { this.arrow(g, get(0, -1), COLORS.a, 2.5, 0.95); this.arrow(g, get(1, -1), COLORS.b, 2.5, 0.95); }
    const n0 = get(0, -1), n1 = get(1, -1);
    const net = n0.map((x, i) => (x + n1[i]) / 2);
    if (this.opts.shadow && Math.hypot(net[0], net[1]) > 0.03) {
      const tip = this.proj(net), sh = this.proj([net[0], net[1], 0]);
      g.strokeStyle = COLORS.net; g.globalAlpha = 0.45; g.setLineDash([3, 3]); g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(tip[0], tip[1]); g.lineTo(sh[0], sh[1]); g.moveTo(o[0], o[1]); g.lineTo(sh[0], sh[1]); g.stroke();
      g.setLineDash([]); g.globalAlpha = 1;
    }
    this.arrow(g, net, COLORS.net, this.opts.light ? 5 : 4, 1);
  }

  arrow(g, v, color, width, alpha) {
    const len = Math.hypot(v[0], v[1], v[2]);
    if (len < 1e-3) return;
    const o = this.proj([0, 0, 0]), p = this.proj(v);
    g.globalAlpha = alpha; g.strokeStyle = color; g.fillStyle = color; g.lineWidth = width;
    g.beginPath(); g.moveTo(o[0], o[1]); g.lineTo(p[0], p[1]); g.stroke();
    const dx = p[0] - o[0], dy = p[1] - o[1], L = Math.hypot(dx, dy);
    if (L > 6) {
      const ux = dx / L, uy = dy / L, hs = 4 + width * 1.6;
      g.beginPath(); g.moveTo(p[0], p[1]);
      g.lineTo(p[0] - ux * hs * 1.6 - uy * hs, p[1] - uy * hs * 1.6 + ux * hs);
      g.lineTo(p[0] - ux * hs * 1.6 + uy * hs, p[1] - uy * hs * 1.6 - ux * hs);
      g.closePath(); g.fill();
    }
    g.globalAlpha = 1;
  }
}
