// =====================================================================
//  Outils partagés par les deux concepteurs de séquences :
//  lien partageable (#chapitre?seq=…&param=…), sauvegarde locale,
//  annuler / rétablir, déplacement des blocs (souris, doigt, clavier).
// =====================================================================

/** lit « #id?clé=valeur&… » ; les virgules et les + restent lisibles */
export function hashParts() {
  const h = location.hash.slice(1), i = h.indexOf('?');
  const id = i < 0 ? h : h.slice(0, i), q = {};
  if (i >= 0) h.slice(i + 1).split('&').forEach(kv => {
    const j = kv.indexOf('=');
    if (j > 0) try { q[decodeURIComponent(kv.slice(0, j))] = decodeURIComponent(kv.slice(j + 1)); } catch (e) { /* ignoré */ }
  });
  return { id, q };
}
export function queryString(q) {
  return Object.entries(q).map(([k, v]) => `${k}=${encodeURIComponent(String(v)).replace(/%2C/g, ',').replace(/%2B/g, '+').replace(/%3A/g, ':')}`).join('&');
}
/** remplace l'adresse sans créer d'entrée d'historique ni déclencher hashchange */
export function writeHash(id, q) { history.replaceState(null, '', `#${id}?${queryString(q)}`); }
export function shareURL(id, q) { return `${location.origin}${location.pathname}#${id}?${queryString(q)}`; }

// --- sauvegarde locale (peut être indisponible : navigation privée, iframe…) ---
export function store(key, v) { try { localStorage.setItem(key, v); } catch (e) { /* ignoré */ } }
export function stored(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
export function parseQuery(str) { const q = {}; (str || '').split('&').forEach(kv => { const j = kv.indexOf('='); if (j > 0) try { q[kv.slice(0, j)] = decodeURIComponent(kv.slice(j + 1)); } catch (e) { /* ignoré */ } }); return q; }

// --- phases : x, y, -x, -y, sinon pNNN (degrés) ---
const PH_OUT = { 0: 'x', 90: 'y', 180: '-x', 270: '-y' }, PH_IN = { x: 0, y: 90, '-x': 180, '-y': 270 };
export const encPhase = p => PH_OUT[((p % 360) + 360) % 360] ?? 'p' + +(+p).toFixed(1);
export function decPhase(s) {
  if (s == null || s === '') return 0;
  if (s in PH_IN) return PH_IN[s];
  const m = /^p(-?\d+(?:\.\d+)?)$/.exec(s); return m ? +m[1] : NaN;
}
export const num = (s, lo, hi) => { const v = Number(s); return s !== '' && isFinite(v) && v >= lo && v <= hi ? v : NaN; };

// --- annuler / rétablir : instantanés JSON de la liste de blocs ---
export function undoStack(get, set, onChange) {
  const past = [], fut = [];
  const ch = () => onChange && onChange();
  return {
    push() { past.push(get()); if (past.length > 100) past.shift(); fut.length = 0; ch(); },
    undo() { if (!past.length) return; fut.push(get()); set(past.pop()); ch(); },
    redo() { if (!fut.length) return; past.push(get()); set(fut.pop()); ch(); },
    clear() { past.length = 0; fut.length = 0; ch(); },
    get canUndo() { return past.length > 0; },
    get canRedo() { return fut.length > 0; },
  };
}

/**
 * Frise de blocs (.blk[data-i] avec une croix [data-del]) :
 * clic = choisir, croix = supprimer, glisser = déplacer ;
 * clavier sur un bloc : Entrée/Espace = choisir, Suppr = supprimer, Maj+←/→ = déplacer.
 * cb : { pick(i), del(i), move(from, to) }
 */
export function chipControls(tl, cb) {
  let drag = null, justDragged = false;
  const clear = () => tl.querySelectorAll('.blk').forEach(b => b.classList.remove('drag', 'dropL', 'dropR'));
  tl.addEventListener('pointerdown', e => {
    if (e.button || e.target.closest('[data-del]')) return;
    const el = e.target.closest('.blk'); if (!el) return;
    drag = { el, from: +el.dataset.i, x: e.clientX, y: e.clientY, on: false, to: null, id: e.pointerId };
  });
  tl.addEventListener('pointermove', e => {
    if (!drag) return;
    if (!drag.on) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return;
      drag.on = true; drag.el.classList.add('drag');
      try { tl.setPointerCapture(drag.id); } catch (err) { /* ignoré */ }
    }
    e.preventDefault();
    clear(); drag.el.classList.add('drag');
    const over = document.elementFromPoint(e.clientX, e.clientY);
    const b = over && over.closest ? over.closest('.blk') : null;
    if (b && tl.contains(b)) {
      const r = b.getBoundingClientRect(), after = e.clientX > r.left + r.width / 2, i = +b.dataset.i;
      drag.to = after ? i + 1 : i; b.classList.add(after ? 'dropR' : 'dropL');
    } else drag.to = null;
  });
  const end = () => {
    if (!drag) return;
    const d = drag; drag = null; clear();
    if (!d.on) return;
    justDragged = true; setTimeout(() => { justDragged = false; }, 0);
    if (d.to == null) return;
    const to = d.to > d.from ? d.to - 1 : d.to;
    if (to !== d.from) cb.move(d.from, to);
  };
  tl.addEventListener('pointerup', end);
  tl.addEventListener('pointercancel', () => { drag = null; clear(); });
  tl.addEventListener('click', e => {
    if (justDragged) return;
    const x = e.target.closest('[data-del]'); if (x) { cb.del(+x.dataset.del); return; }
    const b = e.target.closest('.blk'); if (b) cb.pick(+b.dataset.i);
  });
  tl.addEventListener('keydown', e => {
    const b = e.target.closest('.blk'); if (!b) return;
    const i = +b.dataset.i, n = tl.querySelectorAll('.blk').length;
    const refocus = j => requestAnimationFrame(() => { const t = tl.querySelector(`.blk[data-i="${j}"]`); if (t) t.focus(); });
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cb.pick(i); refocus(i); }
    else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); cb.del(i); refocus(Math.min(i, n - 2)); }
    else if (e.shiftKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      e.preventDefault(); e.stopPropagation();
      const j = i + (e.key === 'ArrowLeft' ? -1 : 1);
      if (j >= 0 && j < n) { cb.move(i, j); refocus(j); }
    }
  });
}

/** boutons d'action sous l'éditeur d'un bloc */
export function blockOpsHTML(i, n, canDup) {
  return `<div class="btns blkops"><button data-op="left"${i ? '' : ' disabled'} aria-label="déplacer vers la gauche">◀ avant</button><button data-op="right"${i < n - 1 ? '' : ' disabled'} aria-label="déplacer vers la droite">après ▶</button>${canDup ? '<button data-op="dup">dupliquer</button>' : ''}<button data-op="del">supprimer</button></div>`;
}
export function wireBlockOps(el, i, cb) {
  el.querySelectorAll('[data-op]').forEach(b => {
    b.onclick = () => ({ left: () => cb.move(i, i - 1), right: () => cb.move(i, i + 1), dup: () => cb.dup(i), del: () => cb.del(i) })[b.dataset.op]();
  });
}

/** Ctrl/Cmd+Z, Ctrl+Maj+Z, Ctrl+Y : seulement quand le chapitre est affiché et hors champ de saisie */
export function undoKeys(root, hist) {
  document.addEventListener('keydown', e => {
    if (!root.classList.contains('on') || !(e.ctrlKey || e.metaKey)) return;
    if (e.target.matches && e.target.matches('input[type=text],textarea,select')) return;
    const k = e.key.toLowerCase();
    if (k === 'z' && !e.shiftKey) { e.preventDefault(); hist.undo(); }
    else if ((k === 'z' && e.shiftKey) || k === 'y') { e.preventDefault(); hist.redo(); }
  });
}

/** copie le lien ; si le presse-papiers est refusé, affiche le lien à sélectionner */
export async function copyLink(url, msgEl) {
  try { await navigator.clipboard.writeText(url); msgEl.innerHTML = 'Lien copié : il ouvre cette séquence avec ses paramètres.'; }
  catch (e) { msgEl.innerHTML = `Copie ce lien : <input type="text" readonly class="linkbox" value="${url.replace(/"/g, '&quot;')}">`; const i = msgEl.querySelector('input'); i.focus(); i.select(); }
}
