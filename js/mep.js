// =====================================================================
//  Mise en page commune à tous les chapitres.
//  .viz = .fig (dessins + équation vivante) puis .dock (réglages).
//  Ordinateur : l'ensemble reste à l'écran pendant qu'on lit.
//  Téléphone  : la figure reste en haut, les réglages dans une barre en bas ;
//  la barre se replie quand on lit et se rouvre d'un appui.
//  Partout    : bouton « Agrandir » (figure et réglages en plein écran) et vitesse d'animation.
// =====================================================================
const $ = (s, r) => r.querySelector(s);
export const petit = matchMedia('(max-width: 860px)');

// --- vitesse des animations, gardée dans le navigateur ---
const VIT = [1, 0.5, 0.25], KV = 'rmnv.vitesse'; let vit = 1;
try { const v = +localStorage.getItem(KV); if (VIT.includes(v)) vit = v; } catch (e) { /* navigation privée */ }
export const vitesse = () => vit;
const nomVit = () => 'Vitesse × ' + ({ 1: '1', 0.5: '½', 0.25: '¼' })[vit];
export const boutonVitesse = () => { const b = document.createElement('button'); b.type = 'button'; b.className = 'vit'; b.textContent = nomVit(); b.title = 'Ralentir les animations'; return b; };
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('.vit'); if (!b) return; vit = VIT[(VIT.indexOf(vit) + 1) % 3]; try { localStorage.setItem(KV, vit); } catch (x) { /* idem */ } document.querySelectorAll('.vit').forEach(x => { x.textContent = nomVit(); }); });

/** range les éléments d'un chapitre dans .fig et .dock ; à appeler une fois, avant init() */
export function ranger(root) {
  const v = $('.viz', root); if (!v) return;
  const ctrl = [...v.children].find(e => e.classList.contains('ctrl')), fig = document.createElement('div'), dock = document.createElement('div');
  fig.className = 'fig'; dock.className = 'dock';
  const haut = [], live = [];
  for (const e of [...v.children]) {
    if (e === ctrl) continue;
    if (e.id === 'a_card') { $('.txt h2 + p', root).after(e); continue; }    // fiche de l'isotope : c'est du texte
    if (e.matches('.seg,.steps,.stepx')) { haut.push(e); continue; }          // onglets et étapes : ce sont des réglages
    if (e.classList.contains('live')) { live.push(e); continue; }
    fig.append(e);
  }
  fig.append(...live); v.append(fig);
  // sur téléphone, les légendes passent sous la figure pour laisser la place aux dessins
  if (fig.querySelector('.cap')) { const p = document.createElement('p'); p.className = 'legendes'; $('.txt h2', root)?.after(p); }
  const ag = document.createElement('button'); ag.type = 'button'; ag.className = 'agrandir'; etatAgrandir(ag, false); ag.innerHTML = '<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M12 3h5v5M17 3l-6 6M8 17H3v-5M3 17l6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  ag.onclick = () => agrandir(root, !v.classList.contains('grand'));
  if (ctrl) {
    ctrl.prepend(...haut);
    dock.innerHTML = '<div class="poignee"><button type="button" class="jouer" hidden></button><button type="button" class="plier" aria-expanded="true">Réglages</button></div>';
    $('.poignee', dock).prepend(ag); dock.append(ctrl); v.append(dock);
    $('.plier', dock).onclick = () => { ouvrir(root, dock.classList.contains('plie')); y0 = scrollY; };
    $('.jouer', dock).onclick = () => { const p = principal(ctrl).jouer; if (p) { p.click(); jouer(root); } };
    const p = ctrl.querySelector('button.pri'); if (p && /▶/.test(p.textContent)) p.after(boutonVitesse());
  }
}
export const estGrand = root => !!root && !!$('.viz.grand', root);
function etatAgrandir(b, o) { b.setAttribute('aria-pressed', o); b.title = o ? 'Réduire la figure' : 'Agrandir la figure'; b.setAttribute('aria-label', b.title); }
export function agrandir(root, o) {
  const v = $('.viz', root); if (!v || v.classList.contains('grand') === o) return; v.classList.toggle('grand', o); document.documentElement.classList.toggle('figée', o);
  document.querySelectorAll('header .agrandir').forEach(b => etatAgrandir(b, o)); etatAgrandir($('.agrandir', v), o); ouvrir(root, !(o && petit.matches)); dispatchEvent(new Event('rmnv:taille'));
}
const vu = e => !e.closest('[hidden]');
function principal(ctrl) { const l = [...ctrl.querySelectorAll('.sl')].filter(vu); return { un: $('[data-princ]', ctrl) || l[0] || [...ctrl.querySelectorAll('.seg,.steps,.btns,.choix,.bts')].filter(vu)[0], jouer: [...ctrl.querySelectorAll('button.pri')].filter(vu)[0] }; }
/** bouton de lecture de la barre repliée : même état que le vrai */
export function jouer(root) {
  const c = $('.dock .ctrl', root); if (!c) return; const { un, jouer: j } = principal(c), b = $('.jouer', root), h = !j || !un || un.contains(j) || !!j.dataset.maintenir; if (b.hidden !== h) b.hidden = h; if (h) return;
  const t = j.textContent.trim(), s = t.startsWith('▶') ? '▶' : t.startsWith('❚❚') ? '❚❚' : t.length > 18 ? '▶' : t; if (b.textContent !== s) b.textContent = s; if (b.getAttribute('aria-label') !== t) b.setAttribute('aria-label', t);
}
/** repère le réglage laissé visible quand la barre est repliée */
export function marquer(root) {
  const c = $('.dock .ctrl', root); if (!c) return; const { un } = principal(c);
  c.querySelectorAll('.princ,.voie').forEach(e => e.classList.remove('princ', 'voie')); if (un) { un.classList.add('princ'); for (let e = un.parentElement; e && e !== c; e = e.parentElement) e.classList.add('voie'); }
  jouer(root);
}
export function ouvrir(root, o) { const d = $('.dock', root); if (!d) return; if (!o) marquer(root); d.classList.toggle('plie', !o); const b = $('.plier', d); b.setAttribute('aria-expanded', o); b.textContent = o ? 'Replier' : 'Réglages'; }
let y0 = 0;
/** en lisant (vers le bas), la barre se replie d'elle-même */
export function suivreLecture(root) { if (!petit.matches || !root) return; if (scrollY < y0) y0 = scrollY; const d = $('.dock', root); if (d && !d.classList.contains('plie') && scrollY - y0 > 60 && !d.contains(document.activeElement?.matches('input[type=text],select') ? document.activeElement : null)) ouvrir(root, false); }

/**
 * Répartit la hauteur disponible entre les dessins. Chaque dessin a un poids et un minimum ;
 * les largeurs restent pleines : rien n'est jamais écrasé par une légende.
 */
export function ajuster(root) {
  const v = $('.viz', root), f = v && $('.fig', v); if (!f || root.classList.contains('full')) return;
  const grand = v.classList.contains('grand'), tel = petit.matches && !grand, dock = $('.dock', v), leg = $('.legendes', root);
  if (leg) { const t = [...f.querySelectorAll('.cap')].filter(c => c.innerHTML.trim()).map(c => c.innerHTML.trim()), h = t.length === 2 ? `<b>À gauche :</b> ${t[0]}. <b>À droite :</b> ${t[1]}.` : t.join('. '); if (leg.dataset.h !== h) { leg.dataset.h = h; leg.innerHTML = h; } }
  const H = tel ? Math.round(Math.max(340, Math.min(440, innerHeight * 0.52))) : v.clientHeight - (dock ? dock.offsetHeight : 0);
  f.style.height = tel ? H + 'px' : ''; v.style.setProperty('--fig', H + 'px'); document.documentElement.style.setProperty('--figure', H + 64 + 'px');
  if (f.classList.contains('plein')) return; // vues 3D : elles remplissent déjà la place
  const cs = getComputedStyle(f), vis = [...f.children].filter(e => e.offsetParent !== null && getComputedStyle(e).position !== 'absolute');
  const col = grand && innerWidth < 700 && innerHeight > innerWidth; f.classList.toggle('empile', col);
  const lignes = []; let fixe = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + parseFloat(cs.rowGap || 0) * (vis.length - 1);
  const grille = cs.display === 'grid' && !col;
  for (const e of vis) {
    const cv = e.tagName === 'CANVAS' ? [e] : [...e.querySelectorAll('canvas')].filter(c => c.offsetParent !== null), m = e.classList.contains('live') ? 0 : parseFloat(getComputedStyle(e).marginTop) + parseFloat(getComputedStyle(e).marginBottom);
    if (!cv.length || e.classList.contains('dg')) { fixe += (e.classList.contains('dg') ? parseFloat(e.style.height) || 104 : e.offsetHeight) + m; continue; }
    cv.forEach(c => { if (!c.dataset.p) c.dataset.p = c.classList.contains('sq') ? 190 : parseFloat(c.style.height) || (c.style.aspectRatio ? 230 : 130); });
    const caps = tel ? 0 : Math.max(0, ...[...e.querySelectorAll('.cap')].map(c => c.offsetHeight + 2)), carre = cv.some(c => c.classList.contains('sq'));
    const g = col || grille && e.id === undefined ? cv.length : getComputedStyle(e).gridTemplateColumns?.split(' ').length > 1 ? 1 : cv.length; // dessins empilés dans la ligne
    lignes.push({ e, cv, n: g, p: Math.max(...cv.map(c => +c.dataset.p)) * g, caps: caps * (col ? cv.length : 1) + m, max: carre ? cv[0].clientWidth * g * 1.02 : Infinity });
  }
  let L = lignes; if (grille) { const p = Math.max(...L.map(l => l.p)), c = Math.max(...L.map(l => l.caps)); fixe += c; const h = Math.max(70, H - fixe - 4 + parseFloat(cs.rowGap || 0) * (L.length - 1)); void p; L.forEach(l => { const y = Math.min(h, l.max); l.cv.forEach(k => { k.style.aspectRatio = 'auto'; k.style.height = Math.floor(y / l.n) + 'px'; }); }); return; }
  fixe += L.reduce((s, l) => s + l.caps, 0); let reste = Math.max(90, H - fixe - 4), P = L.reduce((s, l) => s + l.p, 0); const h = new Map();
  for (let t = 0; t < 3; t++) { const libres = L.filter(l => !h.has(l)); if (!libres.length) break; let bloque = false; for (const l of libres) if (reste * l.p / P > l.max) { h.set(l, l.max); reste -= l.max; P -= l.p; bloque = true; break; } if (!bloque) { libres.forEach(l => h.set(l, reste * l.p / P)); break; } }
  L.forEach(l => l.cv.forEach(c => { c.style.aspectRatio = 'auto'; c.style.height = Math.floor((h.get(l) ?? 90) / l.n) + 'px'; }));
}
/** arrivée sur un chapitre */
export function arriver(root) {
  y0 = 0; marquer(root); ouvrir(root, true); if (!petit.matches || /^(sequence|cyclage|a-|d-resonance|d-enquete)/.test(root.id)) return;
  const f = $('.fig', root), d = $('.dock', root); if (f && d && innerHeight - 64 - (f.offsetHeight || 340) - d.offsetHeight < 110) ouvrir(root, false); // petit écran : on laisse voir le texte
}
/** typographie : espace insécable devant : ; ? ! » et après « */
export function typo(root) { const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentElement.closest('script,style,[data-tex],.katex') ? 2 : 1 }); for (let n; (n = w.nextNode());) { const t = n.nodeValue.replace(/ ([:;?!»])/g, '\u00a0$1').replace(/« /g, '«\u00a0'); if (t !== n.nodeValue) n.nodeValue = t; } }
