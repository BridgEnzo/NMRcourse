// =====================================================================
//  Physique du voyage, sans aucun affichage (testable avec node)
//  1. équations de Bloch   2. spectre exact de N spins ½   3. IRM (FFT)
// =====================================================================
export const TAU = 2 * Math.PI;
export const GAMMA_H = 42.577;            // ¹H, MHz par tesla
const H_K = 6.62607e-34 / 1.380649e-23;   // h / k_B
/** polarisation (N↑ − N↓)/N des protons à la température T */
export const polarisation = (B, T = 298) => Math.tanh(H_K * GAMMA_H * 1e6 * B / (2 * T));

/** rotation d'un vecteur v autour de l'axe w (rad/s) pendant dt — formule de Rodrigues */
export function tourne(v, w, dt) {
  const n = Math.hypot(w[0], w[1], w[2]); if (n < 1e-12) return v;
  const a = n * dt, c = Math.cos(a), s = Math.sin(a), u = [w[0] / n, w[1] / n, w[2] / n];
  const d = (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) * (1 - c);
  const [x, y, z] = v;
  v[0] = x * c + (u[1] * z - u[2] * y) * s + u[0] * d;
  v[1] = y * c + (u[2] * x - u[0] * z) * s + u[1] * d;
  v[2] = z * c + (u[0] * y - u[1] * x) * s + u[2] * d;
  return v;
}
/** un pas de Bloch : rotation exacte puis relaxation exacte */
export function bloch(M, w, dt, { T1 = Infinity, T2 = Infinity, M0 = 1 } = {}) {
  tourne(M, w, dt);
  const e2 = Math.exp(-dt / T2), e1 = Math.exp(-dt / T1);
  M[0] *= e2; M[1] *= e2; M[2] = M0 + (M[2] - M0) * e1;
  return M;
}
/** angle de bascule maximal (rad) atteint avec un champ tournant de force nu1, désaccordé de d (Hz) */
export function basculeMax(nu1, d) { return Math.acos(Math.max(-1, 1 - 2 * nu1 * nu1 / (nu1 * nu1 + d * d))); }

// ---------------------------------------------------------------------
//  Spectre exact : H = Σ νᵢ Iᵢz + Σ Jᵢⱼ Iᵢ·Iⱼ, diagonalisé bloc par bloc (Mz)
//  Rien n'est supposé sur le couplage : l'effet de toit apparaît tout seul.
// ---------------------------------------------------------------------
/** valeurs et vecteurs propres d'une matrice symétrique (Jacobi) ; V[k] = k-ième vecteur */
export function jacobi(A) {
  const n = A.length, V = A.map((_, i) => { const r = new Float64Array(n); r[i] = 1; return r; });
  for (let sw = 0; sw < 60; sw++) {
    let off = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += A[i][j] ** 2;
    if (off < 1e-16) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      const g = A[p][q]; if (Math.abs(g) < 1e-13) continue;
      const th = (A[q][q] - A[p][p]) / (2 * g), t = (th >= 0 ? 1 : -1) / (Math.abs(th) + Math.sqrt(th * th + 1));
      const c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) { const a = A[k][p], b = A[k][q]; A[k][p] = c * a - s * b; A[k][q] = s * a + c * b; }
      for (let k = 0; k < n; k++) { const a = A[p][k], b = A[q][k]; A[p][k] = c * a - s * b; A[q][k] = s * a + c * b; }
      const vp = V[p], vq = V[q];
      for (let k = 0; k < n; k++) { const a = vp[k], b = vq[k]; vp[k] = c * a - s * b; vq[k] = s * a + c * b; }
    }
  }
  return { E: A.map((r, i) => r[i]), V };
}
/** nu : fréquences (Hz) ; J[i][j] (Hz). Renvoie [[fréquence, intensité]…], somme des intensités = nombre de spins */
export function spectreExact(nu, J) {
  const n = nu.length, blocs = Array.from({ length: n + 1 }, () => []), rang = new Int32Array(1 << n);
  for (let s = 0; s < 1 << n; s++) { let k = 0; for (let i = 0; i < n; i++) k += s >> i & 1; rang[s] = blocs[k].length; blocs[k].push(s); }
  const sol = blocs.map(et => {
    const A = et.map(() => new Float64Array(et.length));
    et.forEach((s, a) => {
      let e = 0;
      for (let i = 0; i < n; i++) {
        const mi = s >> i & 1 ? -0.5 : 0.5; e += nu[i] * mi;
        for (let j = i + 1; j < n; j++) {
          const jj = J[i][j]; if (!jj) continue;
          const mj = s >> j & 1 ? -0.5 : 0.5; e += jj * mi * mj;
          if (mi !== mj) A[a][rang[s ^ (1 << i) ^ (1 << j)]] += jj / 2;
        }
      }
      A[a][a] = e;
    });
    return jacobi(A);
  });
  const raies = [], norme = n / (n * 2 ** (n - 1));
  for (let k = 0; k < n; k++) { // k spins β → k+1 spins β
    const bas = blocs[k], haut = blocs[k + 1], S = sol[k], T = sol[k + 1];
    for (let b = 0; b < haut.length; b++) {
      const w = new Float64Array(bas.length), v = T.V[b]; // I+ appliqué au vecteur
      haut.forEach((s, q) => { for (let i = 0; i < n; i++) if (s >> i & 1) w[rang[s ^ (1 << i)]] += v[q]; });
      for (let a = 0; a < bas.length; a++) {
        let m = 0; const u = S.V[a]; for (let q = 0; q < w.length; q++) m += u[q] * w[q];
        const I = m * m * norme; if (I > 1e-5) raies.push([S.E[a] - T.E[b], I]);
      }
    }
  }
  // raies confondues regroupées
  raies.sort((a, b) => a[0] - b[0]);
  const out = []; for (const r of raies) { const l = out[out.length - 1]; if (l && r[0] - l[0] < 0.01) { l[0] = (l[0] * l[1] + r[0] * r[1]) / (l[1] + r[1]); l[1] += r[1]; } else out.push([...r]); }
  return out;
}
/** raies d'une molécule (voir molecules.js) : [[ppm, intensité]…] à la fréquence F (MHz) */
export function raiesMolecule(mol, F) {
  const out = [];
  for (const sys of mol.systemes) {
    const idx = []; sys.g.forEach(g => { for (let k = 0; k < mol.groupes[g].H.length; k++) idx.push([g, k]); });
    const nu = idx.map(([g]) => mol.groupes[g].d * F);
    if (!sys.J) { out.push([mol.groupes[sys.g[0]].d, idx.length]); continue; }
    const J = idx.map(a => idx.map(b => a === b ? 0 : sys.J(a, b)));
    for (const [f, I] of spectreExact(nu, J)) out.push([f / F, I]);
  }
  return out;
}
/** hauteur du spectre en x (ppm) : somme de lorentziennes de largeur lw (Hz) */
export function hauteur(raies, x, F, lw) {
  const h = lw / F / 2; let s = 0;
  for (let k = 0; k < raies.length; k++) { const d = (x - raies[k][0]) / h; s += raies[k][1] / (1 + d * d); }
  return s;
}

// ---------------------------------------------------------------------
//  IRM : coupe de tête simplifiée, contraste, espace k
// ---------------------------------------------------------------------
export const NI = 128;
// densité de protons, T1 et T2 en ms (ordres de grandeur à 1,5 T)
export const TISSUS = [
  { n: 'air ou os', pd: 0, t1: 1, t2: 1 }, { n: 'graisse', pd: 1, t1: 260, t2: 80 }, { n: 'liquide', pd: 1, t1: 4000, t2: 2000 },
  { n: 'matière grise', pd: 0.82, t1: 950, t2: 100 }, { n: 'matière blanche', pd: 0.7, t1: 600, t2: 80 }, { n: 'lésion', pd: 0.86, t1: 1300, t2: 220 },
];
export const signalTissu = (t, TR, TE) => t.pd * (1 - Math.exp(-TR / t.t1)) * Math.exp(-TE / t.t2);
export function fantome() {
  const m = new Uint8Array(NI * NI);
  const ell = (x, y, cx, cy, a, b, r = 0) => { const c = Math.cos(r), s = Math.sin(r), u = (x - cx) * c + (y - cy) * s, v = -(x - cx) * s + (y - cy) * c; return (u / a) ** 2 + (v / b) ** 2; };
  for (let j = 0; j < NI; j++) for (let i = 0; i < NI; i++) {
    const x = (i + 0.5) / NI * 2 - 1, y = (j + 0.5) / NI * 2 - 1, X = Math.abs(x), an = Math.atan2(y * 0.82, x);
    let t = 0;
    if (ell(x, y, 0, 0, 0.74, 0.92) < 1) t = 1;
    if (ell(x, y, 0, 0, 0.69, 0.87) < 1) t = 0;
    if (ell(x, y, 0, 0, 0.635, 0.815) < 1) t = 2;
    const r = Math.sqrt(ell(x, y, 0, 0, 0.6, 0.78));
    const pli = 0.035 * Math.sin(an * 17 + 1.3 * Math.sin(an * 4)) + 0.02 * Math.sin(an * 29);
    if (r < 0.97 + pli && X > 0.012 + 0.012 * Math.sin(y * 24) ** 2) t = 3;
    if (r < 0.79 + pli * 2.1 && X > 0.05) t = 4;
    if (Math.abs(y) < 0.13 && X < 0.3) t = 4;                                    // corps calleux, pont entre hémisphères
    if (ell(X, y, 0.2, 0.09, 0.085, 0.15, -0.25) < 1) t = 3;                      // thalamus
    if (ell(X, y, 0.31, -0.08, 0.055, 0.17, -0.3) < 1) t = 3;                     // putamen
    if (ell(X, y, 0.1, -0.2, 0.05, 0.17, -0.35) < 1) t = 2;                       // ventricules, cornes avant
    if (ell(X, y, 0.17, 0.33, 0.05, 0.15, -0.35) < 1) t = 2;                      // cornes arrière
    if (X < 0.014 && y > 0 && y < 0.2) t = 2;
    if (ell(x, y, 0.36, 0.36, 0.085, 0.075) < 1) t = 5;
    m[j * NI + i] = t;
  }
  return m;
}
/** FFT en place, n puissance de 2 ; sens = −1 (directe) ou +1 (inverse, normalisée) */
export function fft(re, im, sens = -1) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let L = 2; L <= n; L <<= 1) for (let k = 0; k < L / 2; k++) {
    const a = sens * TAU * k / L, c = Math.cos(a), s = Math.sin(a);
    for (let i = k; i < n; i += L) { const j = i + L / 2, x = re[j] * c - im[j] * s, y = re[j] * s + im[j] * c; re[j] = re[i] - x; im[j] = im[i] - y; re[i] += x; im[i] += y; }
  }
  if (sens > 0) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
}
/** FFT 2D centrée (la fréquence nulle au milieu du tableau) */
export function fft2(re, im, sens = -1) {
  const N = Math.sqrt(re.length), a = new Float64Array(N), b = new Float64Array(N), h = N / 2;
  for (let pas = 0; pas < 2; pas++) for (let l = 0; l < N; l++) {
    const at = k => pas ? k * N + l : l * N + k;
    for (let k = 0; k < N; k++) { const q = at((k + h) % N); a[k] = re[q]; b[k] = im[q]; }
    fft(a, b, sens);
    for (let k = 0; k < N; k++) { const q = at((k + h) % N); re[q] = a[k]; im[q] = b[k]; }
  }
}
