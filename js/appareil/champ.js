// =====================================================================
//  Physique des shims (sans affichage, testée avec node)
//  Le champ parasite dans le tube est une somme d'harmoniques sphériques ;
//  chaque bobine de shim en produit une. Unités : x, y, z rapportés à la
//  demi-hauteur du volume actif ; coefficients en Hz (¹H).
// =====================================================================
export const RAYON = 0.21; // rayon du tube / demi-hauteur active (2,1 mm / 10 mm)
export const SHIMS = [
  { id: 'z', n: 'Z', f: (x, y, z) => z, amp: 1 },
  { id: 'z2', n: 'Z²', f: (x, y, z) => z * z - (x * x + y * y) / 2, amp: 1 },
  { id: 'z3', n: 'Z³', f: (x, y, z) => z * z * z - 1.5 * z * (x * x + y * y), amp: 1 },
  { id: 'x', n: 'X', f: x => x / RAYON, amp: 0.7 },
  { id: 'y', n: 'Y', f: (x, y) => y / RAYON, amp: 0.7 },
  { id: 'xz', n: 'XZ', f: (x, y, z) => x * z / RAYON, amp: 0.7 },
  { id: 'yz', n: 'YZ', f: (x, y, z) => y * z / RAYON, amp: 0.7 },
  { id: 'xy', n: 'XY', f: (x, y) => 2 * x * y / RAYON ** 2, amp: 0.6 },
  { id: 'x2y2', n: 'X²−Y²', f: (x, y) => (x * x - y * y) / RAYON ** 2, amp: 0.6 },
];
/** points répartis également dans le cylindre actif */
export const POINTS = (() => { const o = [], N = 3600; for (let k = 0; k < N; k++) { const r = RAYON * Math.sqrt((k * 0.754877666 + 0.31) % 1), f = k * 2.399963, z = ((k * 0.569840291 + 0.17) % 1) * 2 - 1; o.push([r * Math.cos(f), r * Math.sin(f), z]); } return o; })();
const BASE = SHIMS.map(s => Float64Array.from(POINTS, p => s.f(...p)));
/** écart de champ (Hz) en chaque point. rotation : les défauts en x, y sont moyennés à zéro */
export function carte(c, rotation = false) { const v = new Float64Array(POINTS.length); c.forEach((a, k) => { if (!a || rotation && k > 2) return; const b = BASE[k]; for (let i = 0; i < v.length; i++) v[i] += a * b[i]; }); return v; }
export const LN = 0.35; // largeur naturelle de la raie (Hz)
/** forme de la raie : chaque point du tube chante à sa fréquence. L'intégrale reste constante. */
export function raie(v, n = 601, W = 30) { // de −W à W
  const h = new Float64Array(n), d = 2 * W / (n - 1); for (const f of v) { const u = (f + W) / d, i = Math.floor(u); if (i >= 0 && i < n - 1) { h[i] += 1 - u + i; h[i + 1] += u - i; } }
  const y = new Float64Array(n), g = LN / 2, K = Math.ceil(W / d); const L = Float64Array.from({ length: K + 1 }, (_, k) => g * g / (g * g + (k * d) ** 2));
  for (let i = 0; i < n; i++) if (h[i]) for (let j = Math.max(0, i - K); j <= Math.min(n - 1, i + K); j++) y[j] += h[i] * L[Math.abs(i - j)];
  for (let i = 0; i < n; i++) y[i] /= v.length; return y; // 1 = raie parfaite (à la finesse de la grille près)
}
export function largeur(y, W = 30) { const m = Math.max(...y), n = y.length; let a = 0, b = n - 1; while (y[a] < m / 2) a++; while (y[b] < m / 2) b--; const it = (i, j) => i + (m / 2 - y[i]) / (y[j] - y[i] || 1) * (j - i); const g = a ? it(a - 1, a) : 0, d = b < n - 1 ? it(b + 1, b) : n - 1; return (d - g) * 2 * W / (n - 1); }

// --- tracé des bobines : segments sur un cylindre de rayon 1, avec le sens du courant ---
// boucle : { y, s } ; selle : { f centre, df largeur, y, h, s }
const R3 = Math.sqrt(3) / 2;
const gz = y => y / (1 + y * y) ** 2.5, Z3 = gz(1.25) / gz(0.42); // annule le terme en Z
export const BOBINES = {
  z: { b: [{ y: R3, s: 1 }, { y: -R3, s: -1 }] },
  z2: { b: [{ y: 1.1, s: 1 }, { y: -1.1, s: 1 }, { y: 0.32, s: -0.42 }, { y: -0.32, s: -0.42 }] },
  z3: { b: [{ y: 1.25, s: 1 }, { y: -1.25, s: -1 }, { y: 0.42, s: -Z3 }, { y: -0.42, s: Z3 }] },
};
const golay = (m, dec, imp) => { const o = []; for (const c of [-1, 1]) for (let k = 0; k < 2 * m; k++) o.push({ f: dec + k * Math.PI / m, df: 2 * Math.PI / 3 / m, y: c * 1.48, h: 2.18, s: (k % 2 ? -1 : 1) * (imp ? c : 1) }); return { s: o }; };
Object.assign(BOBINES, { x: golay(1, 0), y: golay(1, Math.PI / 2), xz: golay(1, 0, 1), yz: golay(1, Math.PI / 2, 1), xy: golay(2, Math.PI / 4), x2y2: golay(2, 0) });
/** composante axiale du champ (Biot–Savart, unités arbitraires) ; azimut f compté depuis x */
export function champBobine(id, x, y, z) {
  let B = 0; const seg = (p, q, s) => { const dl = [q[0] - p[0], q[1] - p[1]], r = [x - (p[0] + q[0]) / 2, y - (p[1] + q[1]) / 2, z - (p[2] + q[2]) / 2], d = Math.hypot(...r); B += s * (dl[0] * r[1] - dl[1] * r[0]) / d ** 3; };
  const c = BOBINES[id], P = (f, h) => [Math.cos(f), Math.sin(f), h], n = 60;
  for (const o of c.b || []) for (let k = 0; k < 2 * n; k++) seg(P(k * Math.PI / n, o.y), P((k + 1) * Math.PI / n, o.y), o.s);
  for (const o of c.s || []) for (let k = 0; k < n; k++) { const a = o.f - o.df / 2 + o.df * k / n, b = a + o.df / n; seg(P(a, o.y - o.h / 2), P(b, o.y - o.h / 2), o.s * Math.sign(o.y)); seg(P(b, o.y + o.h / 2), P(a, o.y + o.h / 2), o.s * Math.sign(o.y)); }
  return B; // les brins parallèles à z ne créent pas de composante axiale
}
