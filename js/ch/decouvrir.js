// =====================================================================
//  Partie « Découvrir » : 11 étapes sans prérequis, avant le chapitre 1.
//  Chaque étape devient un chapitre ordinaire (id, nav, html, init, draw, tick)
//  avec en plus enter() et leave(), appelés à l'arrivée et au départ.
// =====================================================================
import { aimant, resonance, signal, echo, fourier } from '../decouvrir/scenes-aimant.js';
import { molecule, voisins, labo, enquete } from '../decouvrir/scenes-chimie.js';
import { gradient, irm } from '../decouvrir/scenes-irm.js';
import { M, creer, accroche, dessine, coupeVue } from '../decouvrir/monde.js';
import { $, toile, vers, tais } from '../decouvrir/outils.js';
import { tex } from '../core.js';
import { boutonVitesse } from '../mep.js';

const CLE = 'rmnv.missions';
let faits; try { faits = new Set(JSON.parse(localStorage.getItem(CLE) || '[]')); } catch (e) { faits = new Set(); }
export const missionReussie = id => faits.has(id);
/** mission réussie : gardée, et l'étape compte comme lue */
export function reussir(id) { if (faits.has(id)) return; faits.add(id); try { localStorage.setItem(CLE, JSON.stringify([...faits])); } catch (e) { /* navigation privée */ } if (/^[da]-/.test(id)) dispatchEvent(new CustomEvent('rmnv:lu', { detail: id })); }
export const blocMission = (id, t) => `<div class="try mission${faits.has(id) ? ' fait' : ''}"><b>${faits.has(id) ? 'Mission réussie :' : 'Mission :'}</b> <span role="status">${t}</span></div>`;
export function marqueMission(root, id, m) { const b = $('.mission', root); b.classList.add('fait'); $('b', b).textContent = 'Réussi :'; const p = $('span', b); if (p.textContent !== m) p.textContent = m; reussir(id); }
export const boutonPause = '<button type="button" class="pause" aria-pressed="false">Pause</button>';

const S = [aimant, resonance, signal, echo, fourier, molecule, voisins, labo, gradient, irm, enquete];
export const DESC_D = {
  'd-aimant': 'Les protons sont des aimants : ce que change un champ puissant.', 'd-resonance': 'Trouver soi-même la fréquence qui couche l’aimantation.', 'd-signal': 'Voir et écouter le signal que capte la bobine.',
  'd-echo': 'Faire renaître un signal disparu.', 'd-fourier': 'Séparer les notes d’un accord : naissance du spectre.', 'd-molecule': 'Pourquoi chaque hydrogène a sa place dans le spectre.',
  'd-voisins': 'D’où viennent doublets, triplets et quadruplets.', 'd-spectrometre': 'Six molécules, un aimant réglable, des spectres exacts.', 'd-gradient': 'L’idée qui a donné l’IRM.', 'd-irm': 'Construire une image ligne par ligne, choisir le contraste.', 'd-enquete': 'Reconnaître une molécule à son spectre.',
};
export const etapes = S.map((s, i) => {
  const id = 'd-' + s.id; let root, z3, plan, vif, pause = false, vu = '', police = 0;
  document.fonts && document.fonts.ready.then(() => { police = 1; });
  const peint = () => { if (!s.plan) return; const c = s.sig && [s.sig(), plan.clientWidth, plan.clientHeight, police].join(); if (c && c === vu) return; const t = toile(plan); if (t) { vu = c; s.plan(...t); } };
  const lieu = e => { const r = plan.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, r.width, r.height]; };
  return {
    id, nav: s.nom, code: 'D' + (i + 1), scene: s,
    html: `<div class="viz"><div class="z3"><p class="aide">Glisse pour tourner autour</p>${s.gl ? boutonPause : ''}</div><canvas class="plan" role="img" aria-label="${s.titre} : graphique de l’étape"></canvas>${s.vif ? '<div class="live"></div>' : ''}<div class="ctrl"></div></div>
<div class="txt"><h2>${s.titre}</h2>${s.texte}${blocMission(id, s.mission)}
<h3>${s.vif ? 'En équation' : 'La méthode'}</h3>${s.eq}<p>Pour aller plus loin : <a href="#${s.lien[0]}">chapitre {{ch:${s.lien[0]}}}, ${s.lien[1]}</a>.</p></div>`,
    init(r) {
      root = r; $('.fig', r).classList.add('plein'); vif = $('.live', r); z3 = $('.z3', r); plan = $('.plan', r); plan.hidden = !s.plan;
      plan.style.cursor = s.touche || s.glisse ? 'pointer' : ''; plan.style.touchAction = s.glisse ? 'none' : '';
      plan.addEventListener('pointerdown', e => { if (s.glisse) { plan.setPointerCapture(e.pointerId); s.glisse(...lieu(e)); } });
      plan.addEventListener('pointermove', e => { if (s.glisse && e.buttons) s.glisse(...lieu(e)); });
      plan.addEventListener('click', e => s.touche && s.touche(...lieu(e)));
      for (const n of ['pointerup', 'pointercancel']) plan.addEventListener(n, () => s.lache && s.lache());
      const b = $('.pause', r); if (b) { b.after(boutonVitesse()); b.onclick = () => { pause = !pause; b.textContent = pause ? 'Reprendre' : 'Pause'; b.setAttribute('aria-pressed', pause); }; }
    },
    enter() {
      const g = creer() ? s.gl : 0; if (s.gl) accroche(z3, `Vue 3D : ${s.titre}. Fais glisser pour tourner autour.`);
      z3.hidden = !g && !!s.plan; z3.style.setProperty('--part', (g || 1) * 100); plan.style.flex = `${(1 - g) * 100} 1 0`; vu = '';
      vers($('.ctrl', root)); s.monte(m => marqueMission(root, id, m), $('.ctrl', root)); coupeVue();
    },
    leave() { s.quitte && s.quitte(); tais(); },
    draw() { vu = ''; peint(); if (vif) tex(vif, s.vif()); },
    pas(dt) { if (s.image) s.image(dt); },
    tick(dt, reel = dt) { if (!pause && s.image) s.image(dt); if (s.gl && M.ok) dessine(reel); peint(); if (vif) tex(vif, s.vif()); },
  };
});
