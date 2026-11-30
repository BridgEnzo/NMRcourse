// =====================================================================
//  Moteur de simulation RMN — système de deux spins 1/2 (I, S)
//  Matrice densité 4x4 (écart à l'équilibre), ensemble d'isochromats
//  (tranches d'échantillon) pour l'inhomogénéité B0/B1 et les gradients.
//  Base : |αα>, |αβ>, |βα>, |ββ>  (premier = I, second = S)
// =====================================================================

const TAU = 2 * Math.PI;
const DEG = Math.PI / 180;

export const NUCLEI = {
  '13C': { gamma: 0.25145, label: '¹³C' },
  '15N': { gamma: -0.10137, label: '¹⁵N' },
  '31P': { gamma: 0.40481, label: '³¹P' },
  '19F': { gamma: 0.94094, label: '¹⁹F' },
};

/** Nombre de tours d'hélice (sur l'échantillon) créés par un gradient d'aire 1 pour ¹H */
export const GRAD_TURNS = 16;

export const DEFAULT_PARAMS = {
  mode: 'hetero',   // 'single' (¹H isolé) | 'homo' (deux ¹H couplés) | 'hetero' (¹H–X)
  nucS: '13C',
  nuI: 40,          // offset de I dans le référentiel tournant (Hz)
  nuS: -30,         // offset de S (Hz)
  J: 140,           // couplage scalaire (Hz)
  T1I: 2, T2I: 0.5, T1S: 3, T2S: 0.8, // s
  sigma: 0,         // relaxation croisée (NOE) s⁻¹
  inhom: 2,         // inhomogénéité B0, largeur à mi-hauteur (Hz, pour ¹H)
  b1err: 0,         // erreur de calibration des impulsions (%)
  b1inhom: 0,       // inhomogénéité B1 (± %)
  ds: 0,            // scans préalables (état stationnaire)
  t1anim: 4,        // valeur de t1 utilisée pour l'animation (ms)
  nSlices: 64,
};

// ---------------------------------------------------------------------
//  Algèbre complexe 4x4
// ---------------------------------------------------------------------
export function cz() { return { re: new Float64Array(16), im: new Float64Array(16) }; }
function cclone(A) { return { re: Float64Array.from(A.re), im: Float64Array.from(A.im) }; }

function cmul(A, B) {
  const C = cz();
  for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) {
    const ar = A.re[i * 4 + k], ai = A.im[i * 4 + k];
    if (ar === 0 && ai === 0) continue;
    for (let j = 0; j < 4; j++) {
      const br = B.re[k * 4 + j], bi = B.im[k * 4 + j];
      C.re[i * 4 + j] += ar * br - ai * bi;
      C.im[i * 4 + j] += ar * bi + ai * br;
    }
  }
  return C;
}
function cadj(A) {
  const C = cz();
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    C.re[i * 4 + j] = A.re[j * 4 + i];
    C.im[i * 4 + j] = -A.im[j * 4 + i];
  }
  return C;
}
function kron(a, b) {
  const C = cz();
  for (let ia = 0; ia < 2; ia++) for (let ja = 0; ja < 2; ja++)
    for (let ib = 0; ib < 2; ib++) for (let jb = 0; jb < 2; jb++) {
      const r = 2 * ia + ib, c = 2 * ja + jb;
      const ar = a.re[ia * 2 + ja], ai = a.im[ia * 2 + ja];
      const br = b.re[ib * 2 + jb], bi = b.im[ib * 2 + jb];
      C.re[r * 4 + c] = ar * br - ai * bi;
      C.im[r * 4 + c] = ar * bi + ai * br;
    }
  return C;
}
/** Re Tr(A·B) */
function trRe(A, B) {
  let s = 0;
  for (let m = 0; m < 4; m++) for (let n = 0; n < 4; n++)
    s += A.re[m * 4 + n] * B.re[n * 4 + m] - A.im[m * 4 + n] * B.im[n * 4 + m];
  return s;
}

// Opérateurs 2x2 d'un spin 1/2
const P2 = {
  E: { re: [1, 0, 0, 1], im: [0, 0, 0, 0] },
  x: { re: [0, 0.5, 0.5, 0], im: [0, 0, 0, 0] },
  y: { re: [0, 0, 0, 0], im: [0, -0.5, 0.5, 0] },
  z: { re: [0.5, 0, 0, -0.5], im: [0, 0, 0, 0] },
  a: { re: [1, 0, 0, 0], im: [0, 0, 0, 0] }, // projecteur |α><α|
  b: { re: [0, 0, 0, 1], im: [0, 0, 0, 0] }, // projecteur |β><β|
};
const AX = ['E', 'x', 'y', 'z'];
const M_I = [0.5, 0.5, -0.5, -0.5];
const M_S = [0.5, -0.5, 0.5, -0.5];

// ---------------------------------------------------------------------
//  Base des opérateurs produits (15 opérateurs cartésiens, Tr(B²)=1)
// ---------------------------------------------------------------------
export const BASIS = (() => {
  const out = [];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    if (!i && !j) continue;
    const M = kron(P2[AX[i]], P2[AX[j]]);
    if (i && j) for (let k = 0; k < 16; k++) { M.re[k] *= 2; M.im[k] *= 2; }
    const label = i && !j ? 'I' + AX[i] : !i && j ? 'S' + AX[j] : '2I' + AX[i] + 'S' + AX[j];
    out.push({ i, j, label, M });
  }
  return out;
})();
/** index dans BASIS de l'opérateur (i: facteur de I, j: facteur de S), 0=E 1=x 2=y 3=z */
export const bi = (i, j) => i * 4 + j - 1;
export const IDX = {
  Ix: bi(1, 0), Iy: bi(2, 0), Iz: bi(3, 0), Sx: bi(0, 1), Sy: bi(0, 2), Sz: bi(0, 3),
  IxSz: bi(1, 3), IySz: bi(2, 3), IzSx: bi(3, 1), IzSy: bi(3, 2), IzSz: bi(3, 3),
};

export function decompose(rho) { return BASIS.map(b => trRe(rho, b.M)); }
function recompose(c) {
  const R = cz();
  for (let j = 0; j < 15; j++) {
    const v = c[j]; if (!v) continue;
    const M = BASIS[j].M;
    for (let k = 0; k < 16; k++) { R.re[k] += v * M.re[k]; R.im[k] += v * M.im[k]; }
  }
  return R;
}

// opérateurs pour dessiner les vecteurs : composante q du spin X, partenaire dans l'état α ou β
const VEC_OPS = (() => {
  const ops = [[[], []], [[], []]];
  ['x', 'y', 'z'].forEach((q, k) => {
    ops[0][0][k] = kron(P2[q], P2.a); ops[0][1][k] = kron(P2[q], P2.b);
    ops[1][0][k] = kron(P2.a, P2[q]); ops[1][1][k] = kron(P2.b, P2[q]);
  });
  return ops;
})();

// ---------------------------------------------------------------------
//  Paramètres dérivés, tranches
// ---------------------------------------------------------------------
export function derive(p) {
  const mode = p.mode || 'hetero';
  const hasS = mode !== 'single';
  const gS = mode === 'hetero' ? (NUCLEI[p.nucS] ? NUCLEI[p.nucS].gamma : 0.25145) : 1;
  const inv = x => (+x > 0 && isFinite(+x)) ? 1 / +x : 0;
  return {
    mode, hasS, gS,
    eqI: 1, eqS: hasS ? gS : 0,
    J: hasS ? (+p.J || 0) : 0,
    nuI: +p.nuI || 0, nuS: hasS ? (+p.nuS || 0) : 0,
    R1I: inv(p.T1I), R2I: inv(p.T2I),
    R1S: hasS ? inv(p.T1S) : 0, R2S: hasS ? inv(p.T2S) : 0,
    sigma: hasS ? (+p.sigma || 0) : 0,
  };
}

export function spinNames(p) {
  const m = p.mode || 'hetero';
  if (m === 'single') return { I: '¹H', S: '' , chI: '¹H', chS: '' };
  if (m === 'homo') return { I: 'Hₐ', S: 'Hₓ', chI: '¹H', chS: '' };
  const n = NUCLEI[p.nucS] ? NUCLEI[p.nucS].label : '¹³C';
  return { I: '¹H', S: n, chI: '¹H', chS: n };
}

function normInv(p) { // Acklam
  const a = [-3.969683028665376e+01, 2.209460984245205e+02, -2.759285104469687e+02, 1.383577518672690e+02, -3.066479806614716e+01, 2.506628277459239e+00];
  const b = [-5.447609879822406e+01, 1.615858368580409e+02, -1.556989798598866e+02, 6.680131188771972e+01, -1.328068155288572e+01];
  const c = [-7.784894002430293e-03, -3.223964580411365e-01, -2.400758277161838e+00, -2.549732539343734e+00, 4.374664141464968e+00, 2.938163982698783e+00];
  const d = [7.784695709041462e-03, 3.224671290700398e-01, 2.445134137142996e+00, 3.754408661907416e+00];
  const pl = 0.02425;
  if (p < pl) { const q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  if (p > 1 - pl) { const q = Math.sqrt(-2 * Math.log(1 - p)); return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  const q = p - 0.5, r = q * q;
  return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}

export function makeSlices(p) {
  const N = p.nSlices || 64, sd = (+p.inhom || 0) / 2.3548, out = [];
  for (let k = 0; k < N; k++) {
    const z = (k + 0.5) / N - 0.5;          // position (gradients)
    const ki = (k * 37) % N, kb = (k * 23) % N; // permutations : décorréler B0, B1 et position
    out.push({
      z,
      dnu: sd > 0 ? sd * normInv((ki + 0.5) / N) : 0,
      b1: (1 + (+p.b1err || 0) / 100) * (1 + (+p.b1inhom || 0) / 100 * (((kb + 0.5) / N) * 2 - 1)),
    });
  }
  return out;
}

// ---------------------------------------------------------------------
//  Durées
// ---------------------------------------------------------------------
/** Évalue une durée en ms. Une expression contenant J (ex. "1/(4J)") est en secondes → convertie. */
export function evalMs(v, J) {
  if (typeof v === 'number') return v;
  let s = String(v ?? '').trim().replace(/,/g, '.');
  if (!s) return 0;
  if (!/^[0-9.+\-*/()J\s]*$/.test(s)) return NaN;
  const hasJ = /J/.test(s);
  s = s.replace(/(\d|\))\s*J/g, '$1*J').replace(/(\d|\))\s*\(/g, '$1*(');
  try {
    const val = Function('J', '"use strict";return (' + s + ');')(J);
    if (!isFinite(val)) return NaN;
    return hasJ ? val * 1000 : val;
  } catch (e) { return NaN; }
}

export function eventMs(ev, i, params, d, opt = {}) {
  if (ev.type === 't1') {
    const t1 = opt.t1ms != null ? opt.t1ms : (+params.t1anim || 0);
    return Math.max(0, t1 * (ev.frac ?? 1));
  }
  if (ev.type !== 'delay') return 0;
  if (opt.delayOverride && opt.delayOverride[i] != null) return opt.delayOverride[i];
  const v = evalMs(ev.ms, d.J);
  return isFinite(v) ? Math.max(0, v) : 0;
}

// ---------------------------------------------------------------------
//  Propagateurs
// ---------------------------------------------------------------------
const ID2 = { re: [1, 0, 0, 1], im: [0, 0, 0, 0] };
function rot2(theta, phi) { // exp(-i θ (cosφ σx + sinφ σy)/2)
  const c = Math.cos(theta / 2), s = Math.sin(theta / 2), cp = Math.cos(phi), sp = Math.sin(phi);
  return { re: [c, -s * sp, s * sp, c], im: [0, -s * cp, -s * cp, 0] };
}
function pulseU(ev, d, scale, frac) {
  let rI = ID2, rS = ID2;
  const I = ev.I, S = ev.S;
  if (d.mode === 'homo') {
    if (I) rI = rS = rot2(I.angle * DEG * scale * frac, I.phase * DEG);
  } else {
    if (I) rI = rot2(I.angle * DEG * scale * frac, I.phase * DEG);
    if (S && d.mode === 'hetero') rS = rot2(S.angle * DEG * scale * frac, S.phase * DEG);
  }
  return kron(rI, rS);
}
function applyU(rho, U) { return cmul(cmul(U, rho), cadj(U)); }

function energies(nuI, nuS, J) { // rad/s
  const E = new Float64Array(4);
  for (let n = 0; n < 4; n++) E[n] = TAU * (nuI * M_I[n] + nuS * M_S[n] + J * M_I[n] * M_S[n]);
  return E;
}
/** ρ_mn ← ρ_mn · exp(-i (E_m − E_n) t) */
function phaseDiag(rho, E, t) {
  for (let m = 0; m < 4; m++) for (let n = 0; n < 4; n++) {
    if (m === n) continue;
    const a = -(E[m] - E[n]) * t, c = Math.cos(a), s = Math.sin(a);
    const k = m * 4 + n, re = rho.re[k], im = rho.im[k];
    rho.re[k] = re * c - im * s; rho.im[k] = re * s + im * c;
  }
}

function relaxCoefs(c, d, t, eqI, eqS) {
  const rr = (f, R1, R2) => f === 0 ? 0 : f === 3 ? R1 : R2;
  for (let j = 0; j < 15; j++) {
    if (j === IDX.Iz || j === IDX.Sz) continue;
    const b = BASIS[j];
    const rate = rr(b.i, d.R1I, d.R2I) + rr(b.j, d.R1S, d.R2S);
    if (rate) c[j] *= Math.exp(-rate * t);
  }
  const a = d.R1I, e = d.R1S, s = d.sigma;
  const dI = c[IDX.Iz] - eqI, dS = c[IDX.Sz] - eqS;
  const m = (a + e) / 2, r = Math.sqrt(((a - e) / 2) ** 2 + s * s);
  const em = Math.exp(-m * t), ch = Math.cosh(r * t), sh = r > 1e-12 ? Math.sinh(r * t) / r : t;
  const A11 = em * (ch - sh * (a - m)), A12 = em * (-sh * s), A22 = em * (ch - sh * (e - m));
  c[IDX.Iz] = eqI + A11 * dI + A12 * dS;
  c[IDX.Sz] = eqS + A12 * dI + A22 * dS;
}

function hasRelax(d) { return d.R1I || d.R2I || d.R1S || d.R2S || d.sigma; }

function evolveFree(ens, ctx, t, dec, nsub) {
  const { d, slices } = ctx;
  if (t <= 0) return;
  const dt = t / nsub;
  const relax = hasRelax(d);
  for (let s = 0; s < nsub; s++) {
    for (let k = 0; k < ens.length; k++) {
      const sl = slices[k];
      const E = energies(d.nuI + sl.dnu, d.nuS + sl.dnu * d.gS, dec ? 0 : d.J);
      phaseDiag(ens[k], E, dt);
      if (relax) {
        const c = decompose(ens[k]);
        relaxCoefs(c, d, dt, ctx.eqI, ctx.eqS);
        ens[k] = recompose(c);
      }
    }
  }
}

function maxFreq(d, params) {
  return Math.abs(d.nuI) + Math.abs(d.nuS) * (d.hasS ? 1 : 0) + Math.abs(d.J) / 2 + 1.2 * (+params.inhom || 0);
}
function frameCount(t, d, params, lo = 24, hi = 300) {
  const n = Math.ceil(maxFreq(d, params) * t * 360 / 20);
  return Math.max(lo, Math.min(hi, n));
}

// ---------------------------------------------------------------------
//  Images (vecteurs d'aimantation pour la sphère de Bloch)
// ---------------------------------------------------------------------
export const SHOWN_SLICES = 16;
export const FRAME_STRIDE = 3 + SHOWN_SLICES * 3; // par (spin, composante)

function makeFrame(ens, ev, frac, time) {
  const N = ens.length, step = Math.max(1, Math.floor(N / SHOWN_SLICES));
  const out = new Float32Array(4 * FRAME_STRIDE);
  for (let s = 0; s < 2; s++) for (let c = 0; c < 2; c++) {
    const base = (s * 2 + c) * FRAME_STRIDE;
    let nx = 0, ny = 0, nz = 0;
    for (let k = 0; k < N; k++) {
      const ops = VEC_OPS[s][c];
      const x = 2 * trRe(ens[k], ops[0]), y = 2 * trRe(ens[k], ops[1]), z = 2 * trRe(ens[k], ops[2]);
      nx += x; ny += y; nz += z;
      if (k % step === 0 && k / step < SHOWN_SLICES) {
        const o = base + 3 + (k / step) * 3;
        out[o] = x; out[o + 1] = y; out[o + 2] = z;
      }
    }
    out[base] = nx / N; out[base + 1] = ny / N; out[base + 2] = nz / N;
  }
  return { ev, frac, time, v: out };
}

/** Résumé d'un ensemble : coefficients moyens + amplitude transverse moyenne par tranche */
function summarize(ens) {
  const N = ens.length;
  const c = new Float64Array(15);
  let tI = 0, tS = 0;
  for (let k = 0; k < N; k++) {
    const ck = decompose(ens[k]);
    for (let j = 0; j < 15; j++) c[j] += ck[j];
    tI += Math.hypot(ck[IDX.Ix], ck[IDX.Iy], ck[IDX.IxSz], ck[IDX.IySz]);
    tS += Math.hypot(ck[IDX.Sx], ck[IDX.Sy], ck[IDX.IzSx], ck[IDX.IzSy]);
  }
  for (let j = 0; j < 15; j++) c[j] /= N;
  return { c, perSliceI: tI / N, perSliceS: tS / N };
}

// ---------------------------------------------------------------------
//  Exécution d'une séquence
// ---------------------------------------------------------------------
/**
 * opt : { record, source: 'all'|'I'|'S', noRelax, t1ms, phaseShift: {idx:{I:deg,S:deg}},
 *         delayOverride: {idx: ms}, skipGrad }
 */
export function run(seq, params, opt = {}) {
  const d = derive(params);
  if (opt.noRelax) { d.R1I = d.R2I = d.R1S = d.R2S = 0; d.sigma = 0; }
  const eqI = opt.source === 'S' ? 0 : d.eqI;
  const eqS = opt.source === 'I' ? 0 : d.eqS;
  const slices = makeSlices(params);
  const c0 = new Float64Array(15); c0[IDX.Iz] = eqI; c0[IDX.Sz] = eqS;
  const rho0 = recompose(c0);
  const ens = slices.map(() => cclone(rho0));
  const evs = seq.events || [];
  const acqIdx = evs.findIndex(e => e.type === 'acq');
  const nScans = 1 + Math.max(0, Math.min(16, params.ds | 0));
  const ctx = { d, slices, eqI, eqS, params, opt, time: 0 };
  const frames = [], before = [], after = [], times = [];
  for (let scan = 0; scan < nScans; scan++) {
    const last = scan === nScans - 1;
    const frs = opt.record && last ? frames : null;
    ctx.time = 0;
    if (frs) frs.push(makeFrame(ens, -1, 0, 0));
    for (let i = 0; i < evs.length; i++) {
      const ev = evs[i];
      if (last) { before[i] = summarize(ens); times[i] = ctx.time; }
      if (ev.type === 'acq') {
        if (!last) evolveFree(ens, ctx, acqSetup(params, d, ev).aq, ev.dec, 6);
        else {
          after[i] = before[i];
          if (frs) animateAcq(ens, ctx, ev, i, frs);
        }
        break;
      }
      applyEvent(ens, ev, i, ctx, frs);
      if (last) after[i] = summarize(ens);
    }
  }
  return { ens, d, before, after, frames, acqIdx, times, total: ctx.time };
}

function applyEvent(ens, ev, i, ctx, frames) {
  const { d, slices, params, opt } = ctx;
  if (ev.type === 'pulse') {
    let e = ev;
    const sh = opt.phaseShift && opt.phaseShift[i];
    if (sh) e = {
      ...ev,
      I: ev.I ? { ...ev.I, phase: ev.I.phase + (sh.I || 0) } : null,
      S: ev.S ? { ...ev.S, phase: ev.S.phase + (sh.S || 0) } : null,
    };
    const maxA = Math.max(e.I ? Math.abs(e.I.angle) : 0, e.S && d.mode === 'hetero' ? Math.abs(e.S.angle) : 0);
    const nf = frames ? Math.max(10, Math.min(60, Math.round(maxA / 3))) : 1;
    const cache = new Map();
    const Us = slices.map(s => {
      if (!cache.has(s.b1)) cache.set(s.b1, pulseU(e, d, s.b1, 1 / nf));
      return cache.get(s.b1);
    });
    for (let f = 0; f < nf; f++) {
      for (let k = 0; k < ens.length; k++) ens[k] = applyU(ens[k], Us[k]);
      if (frames) frames.push(makeFrame(ens, i, (f + 1) / nf, ctx.time));
    }
  } else if (ev.type === 'delay' || ev.type === 't1') {
    const t = eventMs(ev, i, params, d, opt) / 1000;
    if (frames) {
      const sm = summarize(ens);
      const still = sm.perSliceI + sm.perSliceS < 1e-3 && Math.abs(sm.c[IDX.Iz] - ctx.eqI) < 2e-3 && Math.abs(sm.c[IDX.Sz] - ctx.eqS) < 2e-3
        && Math.abs(sm.c[IDX.IzSz]) < 1e-3;
      const nf = t <= 0 ? 1 : still ? 20 : frameCount(t, d, params, 40, 260);
      for (let f = 0; f < nf; f++) {
        evolveFree(ens, ctx, t / nf, false, 1);
        frames.push(makeFrame(ens, i, (f + 1) / nf, ctx.time + t * (f + 1) / nf));
      }
    } else {
      const nsub = t > 0 ? Math.max(1, Math.min(8, 1 + Math.floor(t * (d.R2I + d.R2S + d.sigma) * 3))) : 1;
      evolveFree(ens, ctx, t, false, nsub);
    }
    ctx.time += t;
  } else if (ev.type === 'grad') {
    if (opt.skipGrad) return;
    const area = +ev.area || 0;
    const nf = frames ? 20 : 1;
    for (let f = 0; f < nf; f++) {
      for (let k = 0; k < ens.length; k++) {
        const phi = TAU * GRAD_TURNS * area * slices[k].z / nf;
        const E = new Float64Array(4);
        for (let n = 0; n < 4; n++) E[n] = phi * (M_I[n] + M_S[n] * d.gS);
        phaseDiag(ens[k], E, 1);
      }
      if (frames) frames.push(makeFrame(ens, i, (f + 1) / nf, ctx.time));
    }
  }
}

function animateAcq(ens0, ctx, ev, i, frames) {
  const ens = ens0.map(cclone);
  const { aq } = acqSetup(ctx.params, ctx.d, ev);
  const mf = maxFreq(ctx.d, ctx.params);
  const t = Math.min(aq, Math.max(0.15, Math.min(0.6, 3 / Math.max(mf, 1))));
  const nf = Math.max(120, Math.min(320, Math.ceil(mf * t * 360 / 9)));
  for (let f = 0; f < nf; f++) {
    evolveFree(ens, ctx, t / nf, ev.dec, 1);
    frames.push(makeFrame(ens, i, (f + 1) / nf, ctx.time + t * (f + 1) / nf));
  }
}

// ---------------------------------------------------------------------
//  Acquisition : FID et spectre
// ---------------------------------------------------------------------
export function observedSpins(d, ev) {
  if (d.mode === 'single') return ['I'];
  if (d.mode === 'homo') return ['I', 'S'];
  return [ev && ev.obs === 'S' ? 'S' : 'I'];
}
function niceCeil(x) {
  const p = Math.pow(10, Math.floor(Math.log10(x)));
  for (const m of [1, 1.25, 1.6, 2, 2.5, 3.2, 4, 5, 6.4, 8, 10]) if (m * p >= x) return m * p;
  return 10 * p;
}
export function acqSetup(params, d, ev, N = 1024) {
  let maxF = 0;
  for (const s of observedSpins(d, ev)) maxF = Math.max(maxF, Math.abs(s === 'I' ? d.nuI : d.nuS));
  const inh = (+params.inhom || 0) * (observedSpins(d, ev)[0] === 'S' ? Math.abs(d.gS) : 1);
  maxF += (ev && ev.dec ? 0 : Math.abs(d.J) / 2) + 2 * inh + 25;
  const sw = niceCeil(2.4 * maxF);
  return { sw, N, dt: 1 / sw, aq: N / sw };
}

export function computeFID(ens, params, ev, N = 1024) {
  const d = derive(params);
  const { sw, dt } = acqSetup(params, d, ev, N);
  const slices = makeSlices(params);
  const obs = observedSpins(d, ev);
  const re = new Float64Array(N), im = new Float64Array(N);
  for (let k = 0; k < ens.length; k++) {
    const rho = ens[k], sl = slices[k];
    const E = energies(d.nuI + sl.dnu, d.nuS + sl.dnu * d.gS, ev && ev.dec ? 0 : d.J);
    for (const spin of obs) {
      const pairs = spin === 'I' ? [[2, 0], [3, 1]] : [[1, 0], [3, 2]];
      const R = spin === 'I' ? d.R2I : d.R2S;
      for (const [m, n] of pairs) {
        let ar = rho.re[m * 4 + n], ai = rho.im[m * 4 + n];
        if (Math.abs(ar) + Math.abs(ai) < 1e-12) continue;
        const f = -(E[m] - E[n]) / TAU;
        const dec = Math.exp(-R * dt), wr = dec * Math.cos(TAU * f * dt), wi = dec * Math.sin(TAU * f * dt);
        for (let t = 0; t < N; t++) {
          re[t] += ar; im[t] += ai;
          const nr = ar * wr - ai * wi; ai = ar * wi + ai * wr; ar = nr;
        }
      }
    }
  }
  const inv = 1 / ens.length;
  for (let t = 0; t < N; t++) { re[t] *= inv; im[t] *= inv; }
  return { re, im, sw, N, dt };
}

export function fft(re, im, inverse = false) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (inverse ? 2 : -2) * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const a = i + k, b = a + len / 2;
        const tr = re[b] * cr - im[b] * ci, ti = re[b] * ci + im[b] * cr;
        re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
        const ncr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = ncr;
      }
    }
  }
}

/** Spectre : convention « −y = absorption positive », phase récepteur en degrés */
export function spectrum(fid, recPhase = 0, zf = 2) {
  const N = fid.N * zf;
  const re = new Float64Array(N), im = new Float64Array(N);
  const ph = recPhase * DEG, c = Math.cos(ph), s = Math.sin(ph);
  for (let t = 0; t < fid.N; t++) {
    // multiplier par i·e^{-iφ}
    const ar = -fid.im[t], ai = fid.re[t];
    re[t] = ar * c + ai * s; im[t] = ai * c - ar * s;
  }
  re[0] *= 0.5; im[0] *= 0.5;
  fft(re, im);
  const R = new Float64Array(N), I = new Float64Array(N), f = new Float64Array(N);
  for (let k = 0; k < N; k++) {
    const src = (k + N / 2) % N;
    R[k] = re[src]; I[k] = im[src];
    f[k] = (k - N / 2) * fid.sw / N;
  }
  return { re: R, im: I, f, sw: fid.sw };
}

// ---------------------------------------------------------------------
//  Analyses
// ---------------------------------------------------------------------
/** amplitudes observables (relatives à l'équilibre de chaque spin observé) */
export function observables(c, d, ev) {
  const out = [];
  for (const s of observedSpins(d, ev)) {
    const eq = s === 'I' ? 1 : Math.abs(d.eqS) || 1;
    const inx = s === 'I' ? c[IDX.Ix] : c[IDX.Sx], iny = s === 'I' ? c[IDX.Iy] : c[IDX.Sy];
    const anx = s === 'I' ? c[IDX.IxSz] : c[IDX.IzSx], any = s === 'I' ? c[IDX.IySz] : c[IDX.IzSy];
    const sign = s === 'S' && d.eqS < 0 ? -1 : 1;
    out.push({
      spin: s, eq,
      inPhase: Math.hypot(inx, iny) / eq,
      anti: d.hasS ? Math.hypot(anx, any) / eq : 0,
      inPhaseAngle: Math.atan2(iny, inx), antiAngle: Math.atan2(any, anx),
      signed: -sign * iny / eq, // projection sur −y (référence d'une 90°x)
      inx: inx / eq, iny: iny / eq, anx: anx / eq, any: any / eq,
    });
  }
  return out;
}
export function metric(c, d, ev) {
  const o = observables(c, d, ev);
  let m = 0;
  for (const x of o) m += (ev && ev.dec) ? x.inPhase : Math.hypot(x.inPhase, x.anti);
  return m / o.length;
}
export function signedMetric(c, d, ev) {
  const o = observables(c, d, ev);
  return o.reduce((a, x) => a + x.signed, 0) / o.length;
}

export function referenceSequence(params, acqEv) {
  const d = derive(params);
  const obs = observedSpins(d, acqEv);
  const pulse = obs[0] === 'S' ? { type: 'pulse', I: null, S: { angle: 90, phase: 0 } } : { type: 'pulse', I: { angle: 90, phase: 0 }, S: null };
  return { events: [pulse, { ...acqEv, type: 'acq' }] };
}

/** balayage d'un délai : renvoie [{ms, m, s}] */
export function scanDelay(seq, params, idx, values) {
  const acq = seq.events.find(e => e.type === 'acq');
  const group = Array.isArray(idx) ? idx : [idx];
  return values.map(ms => {
    const ov = {}; group.forEach(i => { ov[i] = ms; });
    const r = run(seq, params, { delayOverride: ov });
    const st = r.after[r.acqIdx] || (r.after.length ? r.after[r.after.length - 1] : null);
    if (!st) return { ms, m: 0, s: 0 };
    return { ms, m: metric(st.c, r.d, acq), s: signedMetric(st.c, r.d, acq) };
  });
}

// ---------------------------------------------------------------------
//  Cyclage de phase, notation Bruker : une liste de quarts de tour par impulsion
//  (I.cyc, S.cyc : 0 = x, 1 = y, 2 = −x, 3 = −y) et pour le récepteur (acq.rcyc).
//  Chaque liste se répète indépendamment ; le nombre de scans est le PPCM des longueurs.
// ---------------------------------------------------------------------
const gcd = (a, b) => b ? gcd(b, a % b) : a;
export function cycleLength(seq) {
  let n = 1;
  for (const e of seq.events || []) {
    const ls = e.type === 'pulse' ? [e.I && e.I.cyc, e.S && e.S.cyc] : e.type === 'acq' ? [e.rcyc] : [];
    for (const l of ls) if (l && l.length) n = n * l.length / gcd(n, l.length);
  }
  return Math.min(n, 64);
}
/** séquence du scan k : phases résolues, phase récepteur dans acq.phase */
export function resolveStep(seq, k) {
  const at = (l, base) => l && l.length ? l[k % l.length] * 90 : base;
  return {
    ...seq, events: (seq.events || []).map(e => e.type === 'pulse'
      ? { ...e, I: e.I ? { ...e.I, phase: at(e.I.cyc, e.I.phase) } : null, S: e.S ? { ...e.S, phase: at(e.S.cyc, e.S.phase) } : null }
      : e.type === 'acq' ? { ...e, phase: at(e.rcyc, e.phase || 0) } : e),
  };
}
/** applique la phase du récepteur φ à une FID (rotation e^{−iφ}, même convention que spectrum) */
function receive(fid, deg) {
  if (!deg) return fid;
  const c = Math.cos(deg * DEG), s = Math.sin(deg * DEG), re = new Float64Array(fid.N), im = new Float64Array(fid.N);
  for (let t = 0; t < fid.N; t++) { re[t] = fid.re[t] * c + fid.im[t] * s; im[t] = fid.im[t] * c - fid.re[t] * s; }
  return { ...fid, re, im };
}
/**
 * FID du cycle complet : chaque scan est reçu avec sa phase, puis on fait la moyenne.
 * renvoie { fid (moyenne), scans: [fid reçue de chaque scan], n, rec: [phases récepteur] }
 */
export function cycledFID(seq, params, N = 1024, opt = {}) {
  const n = cycleLength(seq), scans = [], rec = [];
  let re = null, im = null, base = null;
  for (let k = 0; k < n; k++) {
    const sk = resolveStep(seq, k), acq = sk.events.find(e => e.type === 'acq');
    const r = run(sk, params, opt);
    const f = receive(computeFID(r.ens, params, acq, N), acq.phase || 0);
    scans.push(f); rec.push(acq.phase || 0);
    if (!re) { re = new Float64Array(f.N); im = new Float64Array(f.N); base = f; }
    for (let t = 0; t < f.N; t++) { re[t] += f.re[t] / n; im[t] += f.im[t] / n; }
  }
  return { fid: { ...base, re, im }, scans, n, rec };
}

// ---------------------------------------------------------------------
//  Spectre 2D (States, transformation de Fourier 2D, module)
// ---------------------------------------------------------------------
/** apod : fenêtre cos² en t₁ et en t₂ (supprime les « croix » de troncature, comme qsine SSB = 2 sous TopSpin) */
export function compute2D(seq, params, { ni = 64, N2 = 512, apod = false } = {}) {
  const d = derive(params);
  const evs = seq.events;
  const t1Idx = evs.findIndex(e => e.type === 't1');
  const acqIdx = evs.findIndex(e => e.type === 'acq');
  if (t1Idx < 0 || acqIdx < 0 || acqIdx < t1Idx) return null;
  const acq = evs[acqIdx];
  // largeur spectrale F1
  let maxF1;
  let shiftIdx = -1, shiftCh = 'I';
  if (d.mode === 'hetero') {
    for (let i = 0; i < t1Idx; i++) if (evs[i].type === 'pulse' && evs[i].S) { shiftIdx = i; shiftCh = 'S'; }
  }
  if (shiftIdx < 0) for (let i = 0; i < t1Idx; i++) if (evs[i].type === 'pulse' && evs[i].I) { shiftIdx = i; shiftCh = 'I'; }
  if (d.mode === 'hetero' && shiftCh === 'S') maxF1 = Math.abs(d.nuS) + (+params.inhom || 0) * Math.abs(d.gS) * 2;
  else maxF1 = Math.max(Math.abs(d.nuI), Math.abs(d.nuS)) + 2 * (+params.inhom || 0);
  maxF1 += Math.abs(d.J) / 2 + 25;
  const sw1 = niceCeil(2.4 * maxF1);
  const p2 = { ...params, ds: 0 };
  const A = [], B = [];
  let f2 = null;
  for (let k = 0; k < ni; k++) {
    const t1ms = k / sw1 * 1000;
    for (const ph of [0, 1]) {
      const opt = { t1ms, phaseShift: ph && shiftIdx >= 0 ? { [shiftIdx]: { [shiftCh]: -90 } } : null };
      const fid = cycleLength(seq) > 1 ? cycledFID(seq, p2, N2, opt).fid : computeFID(run(seq, p2, opt).ens, p2, acq, N2);
      if (apod) for (let t = 0; t < N2; t++) { const w = Math.cos(Math.PI / 2 * t / N2) ** 2; fid.re[t] *= w; fid.im[t] *= w; }
      const sp = spectrum(fid, cycleLength(seq) > 1 ? 0 : acq.phase || 0, 1); // avec cyclage, la phase récepteur est déjà appliquée
      f2 = sp.f;
      (ph ? B : A).push(sp.re);
    }
  }
  const n1 = ni * 2, N = f2.length;
  const data = new Float32Array(n1 * N);
  const cr = new Float64Array(n1), ci = new Float64Array(n1);
  for (let j = 0; j < N; j++) {
    cr.fill(0); ci.fill(0);
    for (let k = 0; k < ni; k++) { const w = apod ? Math.cos(Math.PI / 2 * k / ni) ** 2 : 1; cr[k] = A[k][j] * w; ci[k] = B[k][j] * w; }
    cr[0] *= 0.5; ci[0] *= 0.5;
    fft(cr, ci);
    for (let k = 0; k < n1; k++) {
      const src = (k + n1 / 2) % n1;
      data[k * N + j] = Math.hypot(cr[src], ci[src]);
    }
  }
  const f1 = new Float64Array(n1);
  for (let k = 0; k < n1; k++) f1[k] = (k - n1 / 2) * sw1 / n1;
  return { data, n1, n2: N, f1, f2, sw1, f1Spin: shiftCh };
}
