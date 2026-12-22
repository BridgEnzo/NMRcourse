// =====================================================================
//  Options de l'application : thème (auto, clair, sombre) et taille du texte.
//  Gardées dans le navigateur ; appliquées dès le chargement par un petit
//  script dans index.html (pas de flash de l'ancien thème).
// =====================================================================
const KS = 'rmnv.style', KT = 'rmnv.theme', KX = 'rmnv.texte';
const put = (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (e) { /* navigation privée */ } };
const root = document.documentElement;
const dark = () => root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;

let changed = () => {};
function setTheme(t) { // 'auto' | 'light' | 'dark'
  if (t === 'light' || t === 'dark') root.dataset.theme = t; else delete root.dataset.theme;
  put(KT, t); sync(); changed();
}
function setStyle(t) { // 'aimant' (nouveau) | 'original'
  if (t === 'original') root.dataset.style = t; else delete root.dataset.style;
  put(KS, t === 'original' ? t : null); sync(); changed();
}
function setTexte(t) { // 'normal' | 'grand'
  if (t === 'grand') root.dataset.texte = 'grand'; else delete root.dataset.texte;
  put(KX, t === 'grand' ? t : null); sync(); changed();
}
function sync() {
  const st = root.dataset.style || 'aimant', t = root.dataset.theme || 'auto', x = root.dataset.texte || 'normal';
  document.querySelectorAll('#o_style [data-v]').forEach(b => { b.classList.toggle('sel', b.dataset.v === st); b.setAttribute('aria-pressed', b.dataset.v === st); });
  document.querySelectorAll('#o_theme [data-v]').forEach(b => { b.classList.toggle('sel', b.dataset.v === t); b.setAttribute('aria-pressed', b.dataset.v === t); });
  document.querySelectorAll('#o_texte [data-v]').forEach(b => { b.classList.toggle('sel', b.dataset.v === x); b.setAttribute('aria-pressed', b.dataset.v === x); });
  const q = document.getElementById('themebtn');
  if (q) {
    const d = dark();
    q.textContent = d ? '☀' : '☾';
    q.setAttribute('aria-label', d ? 'Passer au thème clair' : 'Passer au thème sombre');
    q.title = q.getAttribute('aria-label');
  }
  const m = document.querySelector('meta[name="theme-color"]');
  if (m) m.content = d2hex();
}
const d2hex = () => (root.dataset.style === 'original' ? (dark() ? '#15161a' : '#4a35c8') : dark() ? '#0c3339' : '#f4f0e6');

/**
 * panel : le menu des chapitres, où s'ajoutent les options ;
 * onChange : redessiner le chapitre affiché (les dessins lisent les couleurs du thème).
 */
export function initOptions(panel, onChange) {
  changed = onChange || changed;
  panel.insertAdjacentHTML('beforeend', `<div class="popts" role="group" aria-label="Options de l'application">
    <h4>Options</h4>
    <div class="orow"><span id="o_sl">Couleurs</span><div class="seg" id="o_style" role="group" aria-labelledby="o_sl">
      <button data-v="aimant">Pétrole</button><button data-v="original">Violet</button></div></div>
    <div class="orow"><span id="o_tl">Thème</span><div class="seg" id="o_theme" role="group" aria-labelledby="o_tl">
      <button data-v="auto">Auto (système)</button><button data-v="light">Clair</button><button data-v="dark">Sombre</button></div></div>
    <div class="orow"><span id="o_xl">Texte</span><div class="seg" id="o_texte" role="group" aria-labelledby="o_xl">
      <button data-v="normal">Normal</button><button data-v="grand">Grand</button></div></div>
  </div>`);
  panel.querySelector('#o_style').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) setStyle(b.dataset.v); });
  panel.querySelector('#o_theme').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) setTheme(b.dataset.v); });
  panel.querySelector('#o_texte').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) setTexte(b.dataset.v); });
  const q = document.getElementById('themebtn');
  if (q) q.addEventListener('click', () => setTheme(dark() ? 'light' : 'dark'));
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', sync);
  sync();
}
