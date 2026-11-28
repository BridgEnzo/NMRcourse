// =====================================================================
//  Explications automatiques : par événement et pour toute la séquence
// =====================================================================
import { BASIS, IDX, derive, spinNames, eventMs, observables, metric, run, observedSpins } from './engine.js';
import { phaseName, fmtMs, esc } from './diagram.js';

const nf = (x, k = 2) => (Math.abs(x) < 0.5 * Math.pow(10, -k) ? 0 : x).toFixed(k).replace('.', ',').replace('-', '−');
const pct = x => Math.round(x * 100) + ' %';
const near = (a, b, tol = 3) => Math.abs(a - b) <= tol;

export function opHTML(label) {
  return label.replace(/^2/, '2').replace(/([IS])([xyz])/g, '$1<sub>$2</sub>');
}

function kind(b) {
  const tr = f => f === 1 || f === 2;
  if (!b.i || !b.j) return tr(b.i || b.j) ? 'inphase' : 'pol';
  if (tr(b.i) && tr(b.j)) return 'mq';
  if (b.i === 3 && b.j === 3) return 'zz';
  return 'anti';
}

const KIND_TXT = {
  pol: 'aimantation longitudinale (polarisation) — non observable directement',
  inphase: 'aimantation transverse en phase — <b>observable</b>',
  anti: 'aimantation antiphase — <b>observable</b> (doublet +/−), annulée par découplage',
  zz: 'ordre longitudinal à deux spins — non observable',
  mq: 'cohérences multiples-quanta (zéro + double quantum) — non observables',
};

/** Liste des opérateurs produits présents */
export function poHTML(c, params, thresh = 0.015) {
  const d = derive(params);
  const terms = [];
  BASIS.forEach((b, j) => {
    if (!d.hasS && b.j) return;
    if (Math.abs(c[j]) > thresh) terms.push({ b, v: c[j] });
  });
  if (!terms.length) return '<span class="muted">≈ 0 (aucun terme significatif)</span>';
  terms.sort((a, b) => Math.abs(b.v) - Math.abs(a.v));
  return '<span class="po">' + terms.map((t, k) => {
    const s = t.v < 0 ? '−' : (k ? '+' : '');
    return `<span class="term k-${kind(t.b)}" title="${KIND_TXT[kind(t.b)].replace(/<[^>]+>/g, '')}">${s} ${nf(Math.abs(t.v))}&thinsp;${opHTML(t.b.label)}</span>`;
  }).join(' ') + '</span>';
}

function legendNames(params) {
  const n = spinNames(params), d = derive(params);
  if (!d.hasS) return '';
  return `<p class="muted small">I = ${n.I}, S = ${n.S}${d.mode === 'hetero' ? ` (équilibre : I<sub>z</sub> = 1, S<sub>z</sub> = γ<sub>S</sub>/γ<sub>H</sub> = ${nf(d.eqS)})` : ''}</p>`;
}

function changesHTML(c0, c1, params) {
  const d = derive(params);
  const rows = [];
  BASIS.forEach((b, j) => {
    if (!d.hasS && b.j) return;
    if (Math.abs(c1[j] - c0[j]) > 0.03 && (Math.abs(c0[j]) > 0.03 || Math.abs(c1[j]) > 0.03))
      rows.push(`<tr><td>${opHTML(b.label)}</td><td>${nf(c0[j])}</td><td>→</td><td>${nf(c1[j])}</td><td class="muted small">${KIND_TXT[kind(b)].split(' — ')[0]}</td></tr>`);
  });
  return rows.length ? `<table class="chg"><tr><th>terme</th><th>avant</th><th></th><th>après</th><th></th></tr>${rows.join('')}</table>` : '<p class="muted small">Aucun changement notable de l\'état.</p>';
}

// ---------------------------------------------------------------------
//  Échos
// ---------------------------------------------------------------------
function is180(p) { return p && near(Math.abs(p.angle) % 360, 180, 4); }

export function echoAt(evs, i, params) {
  // i = indice de l'impulsion centrale
  const d = derive(params);
  const e = evs[i];
  if (!e || e.type !== 'pulse') return null;
  const flipI = is180(e.I), flipS = d.mode === 'hetero' ? is180(e.S) : (d.mode === 'homo' ? flipI : false);
  if (!flipI && !flipS) return null;
  const a = evs[i - 1], b = evs[i + 1];
  if (!a || !b || !['delay', 't1'].includes(a.type) || a.type !== b.type) return null;
  const ta = eventMs(a, i - 1, params, d), tb = eventMs(b, i + 1, params, d);
  if (ta <= 0 || Math.abs(ta - tb) > 0.01 * Math.max(ta, tb)) return null;
  const n = spinNames(params);
  const out = { tau: ta, lines: [] };
  if (d.mode === 'single') {
    out.lines.push(`déplacement chimique et inhomogénéité B₀ de ${n.I} <b>refocalisés</b> ; seule la relaxation T2 agit sur 2τ`);
  } else if (d.mode === 'homo') {
    out.lines.push('déplacements chimiques et inhomogénéité <b>refocalisés</b> pour les deux protons');
    out.lines.push(`le couplage homonucléaire J <b>n'est pas refocalisé</b> (les deux spins sont inversés) : il évolue pendant 2τ (πJ·2τ = ${nf(180 * d.J * 2 * ta / 1000, 0)}°)`);
  } else {
    if (flipI && flipS) {
      out.lines.push(`déplacements chimiques de ${n.I} et ${n.S} <b>refocalisés</b>`);
      out.lines.push(`couplage J <b>actif</b> pendant 2τ : πJ·2τ = ${nf(180 * d.J * 2 * ta / 1000, 0)}° (90° quand 2τ = 1/(2J) = ${fmtMs(d.J ? 500 / d.J : 0)})`);
    } else if (flipI) {
      out.lines.push(`déplacement chimique de ${n.I} <b>refocalisé</b> ; couplage J <b>refocalisé</b> (seul ${n.I} est inversé)`);
      out.lines.push(`pour ${n.S} : son déplacement chimique continue d'évoluer, mais J est refocalisé`);
    } else {
      out.lines.push(`couplage J <b>refocalisé</b> (seul ${n.S} est inversé) ; déplacement chimique de ${n.I} <b>non</b> refocalisé`);
      out.lines.push(`déplacement chimique de ${n.S} refocalisé`);
    }
  }
  return out;
}

function echoContext(evs, i, params) {
  const e1 = echoAt(evs, i + 1, params);
  if (e1) return { role: 'première moitié', echo: e1 };
  const e2 = echoAt(evs, i - 1, params);
  if (e2) return { role: 'seconde moitié', echo: e2 };
  return null;
}

// ---------------------------------------------------------------------
//  Explication d'un événement
// ---------------------------------------------------------------------
export function explainEvent(seq, params, res, i) {
  const d = res.d, n = spinNames(params), evs = seq.events;
  if (i < 0) {
    return `<h3>État initial : équilibre thermique</h3>
<p>Dans B₀, la différence de population entre |α⟩ et |β⟩ (loi de Boltzmann, ~10⁻⁵) crée une petite aimantation nette le long de +z. En opérateurs produits (écart à l'équilibre) :</p>
<p class="state">σ<sub>eq</sub> = ${poHTML(res.before[0] ? res.before[0].c : [], params)}</p>
${legendNames(params)}
<p class="muted small">Clique sur un élément du diagramme ou fais défiler la barre de temps pour suivre l'aimantation.</p>`;
  }
  const ev = evs[i];
  if (!ev) return '';
  const b = res.before[i], a = res.after[i];
  if (!b) return `<h3>Événement ${i + 1}</h3><p class="muted">Cet événement est après l'acquisition : il est ignoré.</p>`;
  let h = '';
  const stateBlock = () => `<div class="states"><div><span class="muted small">avant</span><div class="state">${poHTML(b.c, params)}</div></div><div><span class="muted small">après</span><div class="state">${poHTML(a.c, params)}</div></div></div>${changesHTML(b.c, a.c, params)}${legendNames(params)}`;

  if (ev.type === 'pulse') {
    const parts = [];
    const one = (p, who) => {
      const ang = ((p.angle % 360) + 360) % 360;
      let txt = `<p><b>${Math.round(p.angle)}°<sub>${phaseName(p.phase)}</sub> sur ${who}</b> : le champ B₁ appliqué selon l'axe ${phaseName(p.phase)} du référentiel tournant fait tourner l'aimantation de ${who} de ${Math.round(p.angle)}° autour de cet axe (convention : 90°ₓ · I<sub>z</sub> → −I<sub>y</sub>).</p>`;
      if (near(ang, 90) || near(ang, 270)) txt += `<p>Une 90° <b>bascule</b> l'aimantation longitudinale dans le plan transverse (excitation), ou ramène vers ±z une aimantation transverse perpendiculaire à l'axe (stockage / lecture). Une aimantation colinéaire à l'axe n'est pas affectée.</p>`;
      else if (near(ang, 180)) txt += `<p>Une 180° <b>inverse</b> les populations (z → −z) et retourne l'aimantation transverse autour de l'axe ${phaseName(p.phase)}. Placée entre deux délais égaux, elle forme un <b>écho</b>.</p>`;
      else if (near(ang, 0) || near(ang, 360)) txt += `<p>Une rotation de 360° ramène tout au point de départ : en pratique, on cherche le <b>signal nul</b> à 360° pour calibrer l'impulsion de 90° (p1).</p>`;
      else {
        const r = p.angle * Math.PI / 180;
        txt += `<p>Angle partiel : sur une aimantation longitudinale, une fraction cos θ = ${nf(Math.cos(r))} reste en z, sin θ = ${nf(Math.sin(r))} passe dans le plan transverse.</p>`;
      }
      return txt;
    };
    if (d.mode === 'homo' && ev.I) parts.push(one(ev.I, `tous les ¹H (Hₐ et Hₓ, même canal)`));
    else {
      if (ev.I) parts.push(one(ev.I, n.chI || n.I));
      if (ev.S && d.mode === 'hetero') parts.push(one(ev.S, n.chS));
    }
    if (ev.I && ev.S && d.mode === 'hetero') parts.push(`<p>Les deux impulsions sont <b>simultanées</b> : sur un terme produit comme 2I<sub>x</sub>S<sub>z</sub>, chaque facteur tourne indépendamment.</p>`);
    const echo = echoAt(evs, i, params);
    if (echo) parts.push(`<div class="note"><b>Écho de spin</b> (τ = ${fmtMs(echo.tau)} de part et d'autre) :<ul>${echo.lines.map(l => `<li>${l}</li>`).join('')}</ul></div>`);
    if ((+params.b1err || 0) !== 0 || (+params.b1inhom || 0) !== 0)
      parts.push(`<p class="warn-inline">Impulsions imparfaites : erreur de calibration ${params.b1err || 0} %, inhomogénéité B₁ ±${params.b1inhom || 0} %. L'angle réel diffère de l'angle nominal.</p>`);
    h = `<h3>Impulsion RF</h3>${parts.join('')}${stateBlock()}`;
  } else if (ev.type === 'delay' || ev.type === 't1') {
    const ms = eventMs(ev, i, params, d), t = ms / 1000;
    const li = [];
    li.push(`<b>Déplacement chimique</b> : ${n.I} tourne autour de z de 360°·ν·τ = ${nf(360 * d.nuI * t, 0)}° (ν = ${d.nuI} Hz)` + (d.hasS ? ` ; ${n.S} de ${nf(360 * d.nuS * t, 0)}° (ν = ${d.nuS} Hz)` : ''));
    if (d.hasS && d.J) {
      const th = 180 * d.J * t;
      li.push(`<b>Couplage J</b> (${d.J} Hz) : angle πJτ = ${nf(th, 0)}° → I<sub>x</sub> ↦ I<sub>x</sub>·cos(πJτ) + 2I<sub>y</sub>S<sub>z</sub>·sin(πJτ), avec cos = ${nf(Math.cos(th * Math.PI / 180))}, sin = ${nf(Math.sin(th * Math.PI / 180))}. Conversion en phase ↔ antiphase totale pour τ = 1/(2J) = ${fmtMs(500 / d.J)}.`);
    }
    const relax = [];
    if (d.R2I) relax.push(`transverse ${n.I} × e<sup>−τ/T2</sup> = ${nf(Math.exp(-t * d.R2I))}`);
    if (d.R1I) relax.push(`longitudinale ${n.I} : 1 − e<sup>−τ/T1</sup> = ${nf(1 - Math.exp(-t * d.R1I))} du chemin vers l'équilibre`);
    if (d.hasS && d.R2S) relax.push(`transverse ${n.S} × ${nf(Math.exp(-t * d.R2S))}`);
    if (relax.length) li.push(`<b>Relaxation</b> : ${relax.join(' ; ')}`);
    if (d.sigma) li.push(`<b>Relaxation croisée (NOE)</b> σ = ${d.sigma} s⁻¹ : échange d'aimantation z entre les deux spins (σ·τ = ${nf(d.sigma * t)})`);
    if (+params.inhom) li.push(`<b>Inhomogénéité B₀</b> (${params.inhom} Hz) : les isochromats s'écartent en éventail (déphasage réversible par un écho, temps caractéristique ~ ${fmtMs(1000 / (Math.PI * params.inhom))})`);
    const ctxEcho = echoContext(evs, i, params);
    let echoTxt = '';
    if (ctxEcho) echoTxt = `<div class="note">Ce délai est la <b>${ctxEcho.role}</b> d'un écho de spin :<ul>${ctxEcho.echo.lines.map(l => `<li>${l}</li>`).join('')}</ul></div>`;
    let t1txt = '';
    if (ev.type === 't1') {
      const tr = [];
      const c = b.c;
      if (Math.hypot(c[IDX.Ix], c[IDX.Iy], c[IDX.IxSz], c[IDX.IySz]) > 0.05) tr.push(`${n.I} (ν ≈ ${d.nuI} Hz)`);
      if (d.hasS && Math.hypot(c[IDX.Sx], c[IDX.Sy], c[IDX.IzSx], c[IDX.IzSy]) > 0.05 * Math.max(0.1, Math.abs(d.eqS))) tr.push(`${n.S} (ν ≈ ${d.nuS} Hz)`);
      const mq = [bi2(1, 1), bi2(1, 2), bi2(2, 1), bi2(2, 2)].some(j => Math.abs(c[j]) > 0.05);
      if (mq) tr.push(`cohérences MQ (ν<sub>I</sub> ± ν<sub>S</sub>)`);
      t1txt = `<div class="note"><b>Période d'évolution t1</b> (incrémentée d'un scan à l'autre en 2D ; ici t1 = ${fmtMs(+params.t1anim || 0)}${ev.frac !== 1 ? ` × ${ev.frac}` : ''} pour l'animation). Les cohérences présentes « étiquettent » le signal final par leur fréquence : ${tr.length ? tr.join(', ') : '<b>aucune cohérence transverse ici — la dimension F1 sera vide (rien n\'évolue pendant t1)</b>'}.</div>`;
    }
    h = `<h3>${ev.type === 't1' ? 'Évolution t1' : 'Délai'} ${esc(ev.label || '')} = ${fmtMs(ms)}</h3>
<p>Pendant une évolution libre (aucune RF), le hamiltonien est H = 2π(ν<sub>I</sub>I<sub>z</sub>${d.hasS ? ' + ν<sub>S</sub>S<sub>z</sub> + J·I<sub>z</sub>S<sub>z</sub>' : ''}) ; plusieurs effets se superposent :</p><ul>${li.map(x => `<li>${x}</li>`).join('')}</ul>${t1txt}${echoTxt}${stateBlock()}`;
  } else if (ev.type === 'grad') {
    const prev = evs.slice(0, i).filter(e => e.type === 'grad');
    const avB = Math.hypot(b.c[IDX.Ix], b.c[IDX.Iy], b.c[IDX.IxSz], b.c[IDX.IySz]);
    const avA = Math.hypot(a.c[IDX.Ix], a.c[IDX.Iy], a.c[IDX.IxSz], a.c[IDX.IySz]);
    let verdict = '';
    if (avA < 0.3 * avB && avB > 0.05) verdict = `<p class="warn-inline">L'aimantation transverse moyenne de ${n.I} passe de ${nf(avB)} à ${nf(avA)} : elle est <b>défocalisée</b>. Dans chaque tranche elle existe encore (|M| ≈ ${nf(a.perSliceI)}) : un gradient ultérieur qui satisfait Σ p·γ·G = 0 pourra la refocaliser.</p>`;
    else if (avA > 1.5 * avB + 0.05) verdict = `<p class="ok-inline">L'aimantation transverse moyenne passe de ${nf(avB)} à ${nf(avA)} : ce gradient <b>refocalise</b> un chemin de cohérence créé plus tôt.</p>`;
    h = `<h3>Gradient de champ ${esc(ev.label || '')} (aire ${nf(+ev.area)})</h3>
<p>Le gradient rend B₀ dépendant de la position z. Une cohérence d'ordre p d'un noyau de rapport gyromagnétique γ acquiert la phase φ(z) = −p·γ·G·z·δ : l'aimantation s'enroule en hélice (${16 * Math.abs(+ev.area || 0)} tours pour ¹H sur l'échantillon ici) et sa moyenne s'annule.</p>
<ul><li>survivent : aimantation z (I<sub>z</sub>, S<sub>z</sub>), ordre 2I<sub>z</sub>S<sub>z</sub>${d.mode === 'homo' ? ', et les cohérences zéro-quantum homonucléaires' : ''}</li>
<li>défocalisées : toutes les cohérences transverses et multiples-quanta</li>
<li>un chemin est refocalisé quand Σ<sub>k</sub> p<sub>k</sub>·γ<sub>k</sub>·G<sub>k</sub> = 0 sur tous les gradients${prev.length ? ` (gradients précédents : ${prev.map(g => nf(+g.area)).join(', ')})` : ''}</li></ul>${verdict}${stateBlock()}`;
  } else if (ev.type === 'acq') {
    h = `<h3>Acquisition</h3>${acqText(b, d, ev, params)}<div class="state">${poHTML(b.c, params)}</div>${legendNames(params)}`;
  }
  return h;
}
function bi2(i, j) { return i * 4 + j - 1; }

function acqText(st, d, ev, params) {
  const n = spinNames(params);
  const obs = observables(st.c, d, ev);
  let h = '';
  const who = obs.map(o => o.spin === 'I' ? n.I : n.S).join(' et ');
  h += `<p>Le récepteur mesure l'aimantation transverse M<sub>x</sub> + iM<sub>y</sub> de <b>${who}</b>${ev.dec && d.mode === 'hetero' ? `, avec <b>découplage</b> de ${ev.obs === 'S' ? n.I : n.S} (le couplage J est supprimé pendant l'acquisition)` : ''}. Seuls les termes à une seule cohérence (en phase ou antiphase) de ce noyau produisent du signal.</p><ul>`;
  for (const o of obs) {
    const name = o.spin === 'I' ? n.I : n.S;
    const rec = ((Math.round(o.inPhaseAngle * 180 / Math.PI + 90) % 360) + 360) % 360;
    h += `<li><b>${name}</b> : en phase ${nf(o.inPhase)}${d.hasS ? `, antiphase ${nf(o.anti)}` : ''} (relatif à une 90° directe sur ${name}).`;
    if (o.inPhase > 0.05) h += ` Phase du signal en phase : récepteur à ${rec}° pour une absorption positive.`;
    if (d.hasS && !ev.dec) {
      if (o.inPhase > 0.05 && o.anti < 0.3 * o.inPhase) h += ' Spectre : <b>doublet en phase</b> (deux raies de même signe, séparées de J).';
      else if (o.anti > 0.05 && o.inPhase < 0.3 * o.anti) h += ' Spectre : <b>doublet antiphase</b> (une raie positive, une négative). Son intégrale est nulle !';
      else if (o.anti > 0.05) h += ' Spectre : doublet <b>asymétrique</b> (mélange en phase + antiphase).';
    } else if (d.hasS && ev.dec) {
      if (o.anti > 0.05) h += ` <span class="warn-inline">L'antiphase (${nf(o.anti)}) est <b>perdue</b> sous découplage : les deux raies ± se superposent et s'annulent.</span>`;
      if (o.inPhase > 0.05) h += ' Spectre : <b>singulet</b> (découplé).';
    }
    h += '</li>';
  }
  h += '</ul>';
  return h;
}

// ---------------------------------------------------------------------
//  Analyse globale (« que fait ma séquence ? »)
// ---------------------------------------------------------------------
export function analyze(seq, params, res) {
  const d = res.d, n = spinNames(params), evs = seq.events;
  const facts = [], warns = [], tips = [];
  const acqIdx = res.acqIdx;
  if (!evs.length) return { html: '<p class="muted">Séquence vide.</p>' };
  if (acqIdx < 0) {
    warns.push('Aucune acquisition : ajoute « + Acquisition » à la fin de la séquence pour détecter un signal.');
    return { html: render(facts, warns, tips), m: 0 };
  }
  if (acqIdx < evs.length - 1) warns.push(`${evs.length - 1 - acqIdx} événement(s) après l'acquisition sont ignorés.`);
  const acq = evs[acqIdx];
  const st = res.after[acqIdx];
  const m = metric(st.c, d, acq);
  const obs = observables(st.c, d, acq);
  const obsName = obs.map(o => o.spin === 'I' ? n.I : n.S).join(' + ');

  // structure
  const pulses = evs.slice(0, acqIdx).filter(e => e.type === 'pulse');
  const hasT1 = evs.slice(0, acqIdx).some(e => e.type === 't1');
  const grads = evs.slice(0, acqIdx).filter(e => e.type === 'grad');
  const echoes = [];
  for (let i = 0; i < acqIdx; i++) { const e = echoAt(evs, i, params); if (e) echoes.push(e); }
  facts.push(`<b>${pulses.length}</b> impulsion(s), ${echoes.length ? `<b>${echoes.length}</b> écho(s) de spin, ` : ''}${grads.length ? `<b>${grads.length}</b> gradient(s), ` : ''}détection de <b>${obsName}</b>${acq.dec && d.mode === 'hetero' ? ' découplé' : ''} — durée avant acquisition ${fmtMs(res.total * 1000)}.`);
  facts.push(`Intensité détectée : <b>${nf(m)}</b> × celle d'une simple 90° sur ${obsName}${d.mode === 'hetero' && acq.obs === 'S' ? ` (à l'équilibre, ${n.S} n'a que |γ<sub>S</sub>/γ<sub>H</sub>| = ${nf(Math.abs(d.eqS))} de la polarisation de ¹H)` : ''}.`);
  if (hasT1) facts.push('Contient une période <b>t1</b> : expérience <b>2D</b>. Le bouton « Spectre 2D » calcule la carte complète (t1 incrémenté, acquisition States).');

  // origine du signal
  if (d.hasS) {
    const rI = run(seq, params, { source: 'I' });
    const oI = observables(rI.after[acqIdx].c, d, acq);
    const oS = observables(run(seq, params, { source: 'S' }).after[acqIdx].c, d, acq);
    const amp = o => (acq.dec ? o.inPhase : Math.hypot(o.inPhase, o.anti));
    let direct = 0, transfer = 0;
    oI.forEach((o, k) => {
      const fromI = amp(o) * o.eq, fromS = amp(oS[k]) * o.eq;
      if (o.spin === 'I') { direct += fromI; transfer += fromS; } else { direct += fromS; transfer += fromI; }
    });
    const tot = direct + transfer;
    if (tot > 1e-3) {
      const fr = transfer / tot;
      if (d.mode === 'hetero') {
        if (fr > 0.6) facts.push(`<b>Transfert de polarisation</b> : ${pct(fr)} du signal provient de la polarisation de ${acq.obs === 'S' ? n.I : n.S}${acq.obs === 'S' ? ` (gain théorique γ<sub>H</sub>/γ<sub>S</sub> ≈ ${nf(1 / Math.abs(d.gS), 1)})` : ''}.`);
        else if (fr > 0.1) facts.push(`Signal mixte : ${pct(fr)} par transfert depuis ${acq.obs === 'S' ? n.I : n.S}, ${pct(1 - fr)} par excitation directe.`);
        else {
          // aller-retour via l'hétéronoyau (détection inverse) ?
          let via = 0;
          rI.before.slice(0, acqIdx).forEach(b => {
            const c = b.c;
            const sc = acq.obs === 'S'
              ? Math.hypot(c[IDX.Ix], c[IDX.Iy], c[IDX.IxSz], c[IDX.IySz])
              : Math.hypot(c[IDX.Sx], c[IDX.Sy], c[IDX.IzSx], c[IDX.IzSy], c[bi2(1, 1)], c[bi2(1, 2)], c[bi2(2, 1)], c[bi2(2, 2)]);
            via = Math.max(via, sc);
          });
          if (via > 0.3 && acq.obs !== 'S') facts.push(`Le signal de ${n.I} fait un <b>aller-retour</b> par ${n.S} : sa polarisation est transférée en cohérence de ${n.S} (jusqu'à ${nf(via)}) puis ramenée sur ${n.I}. C'est la <b>détection inverse</b> (HSQC, HMQC) : on lit la fréquence de ${n.S} avec la sensibilité de ${n.I}.`);
          else facts.push(`Signal par excitation <b>directe</b> de ${obsName} (pas de transfert).`);
        }
        if (acq.obs === 'S' && fr < 0.1) tips.push(`Le ${n.S} est détecté à partir de sa propre polarisation, faible. Un transfert INEPT depuis ¹H multiplierait le signal par ≈ ${nf(1 / Math.abs(d.gS), 1)}.`);
      } else {
        facts.push(fr > 0.05 ? `<b>${pct(fr)}</b> du signal a été transféré d'un proton à l'autre (par J ou par NOE) : ce sont les <b>pics croisés</b> d'une expérience 2D.` : 'Pas de transfert entre Hₐ et Hₓ : seuls des pics diagonaux seraient visibles en 2D.');
      }
    }
  }
  // relaxation
  if (d.R1I || d.R2I || d.R1S || d.R2S) {
    const m0 = metric(run(seq, params, { noRelax: true }).after[acqIdx].c, d, acq);
    if (m0 > 0.02) {
      const loss = 1 - m / m0;
      if (loss > 0.05) facts.push(`La relaxation coûte <b>${pct(loss)}</b> du signal (${nf(m0)} sans relaxation).`);
      if (loss < -0.05) facts.push(`La relaxation <b>augmente</b> le signal de ${pct(-loss)} : elle reconstruit l'aimantation pendant les délais${(params.ds | 0) > 0 ? ' (sans relaxation, les scans répétés épuiseraient l\'aimantation)' : ''}.`);
    }
  }
  // gradients
  if (grads.length) {
    const mg = metric(run(seq, params, { skipGrad: true }).after[acqIdx].c, d, acq);
    if (mg > 0.02) {
      const keep = m / mg;
      if (keep < 0.05) warns.push('Les gradients <b>détruisent</b> le signal : aucun chemin de cohérence détectable ne vérifie Σ p·γ·G = 0. Vérifie les signes et les aires (ou une 180° entre deux gradients égaux).');
      else facts.push(`Les gradients conservent <b>${pct(Math.min(1.5, keep))}</b> du signal obtenu sans eux : ils sélectionnent ${keep < 0.7 ? 'une partie des chemins de cohérence (élimination des autres = artefacts supprimés)' : 'le chemin principal'}.`);
    }
  }
  // impulsions non standard
  const odd = pulses.flatMap(p => [p.I, d.mode === 'hetero' ? p.S : null]).filter(Boolean)
    .filter(p => { const a = ((p.angle % 90) + 90) % 90; return a > 3 && a < 87; });
  if (odd.length) facts.push(`${odd.length} impulsion(s) d'angle non multiple de 90° : rotations partielles (mélange des états).`);
  if (+params.b1err || +params.b1inhom) facts.push(`Impulsions imparfaites simulées (erreur ${params.b1err || 0} %, inhomogénéité ±${params.b1inhom || 0} %).`);

  // diagnostic signal faible
  if (m < 0.05) {
    const c = st.c;
    const z = Math.hypot(c[IDX.Iz], c[IDX.Sz]);
    const zz = Math.abs(c[IDX.IzSz]);
    const mq = Math.hypot(c[bi2(1, 1)], c[bi2(1, 2)], c[bi2(2, 1)], c[bi2(2, 2)]);
    const obsSpin = obs[0].spin;
    const perSlice = obsSpin === 'I' ? st.perSliceI : st.perSliceS / (Math.abs(d.eqS) || 1);
    const other = d.mode === 'hetero' ? (obsSpin === 'I'
      ? Math.hypot(c[IDX.Sx], c[IDX.Sy], c[IDX.IzSx], c[IDX.IzSy]) / (Math.abs(d.eqS) || 1)
      : Math.hypot(c[IDX.Ix], c[IDX.Iy], c[IDX.IxSz], c[IDX.IySz])) : 0;
    let why = 'Signal quasi nul. ';
    if (perSlice > 0.2) why += `L'aimantation transverse existe dans chaque tranche (|M| ≈ ${nf(perSlice)}) mais ses phases sont <b>dispersées</b> : gradient non compensé ou inhomogénéité non refocalisée. Ajoute un écho ou un gradient opposé.`;
    else if (other > 0.2) why += `L'aimantation est transverse sur l'<b>autre</b> noyau (${obsSpin === 'I' ? n.S : n.I}), qui n'est pas observé : change le canal d'acquisition ou ajoute un transfert retour.`;
    else if (obs.some(o => o.anti > 0.1) && acq.dec) why += `Le signal est <b>antiphase</b> et le découplage l'annule : ajoute un délai de refocalisation (écho de 1/(2J)) ou supprime le découplage.`;
    else if (z > 0.2 && z >= Math.max(zz, mq)) why += `L'aimantation est <b>longitudinale</b> (le long de z) : il manque une impulsion d'excitation/lecture, ou l'angle total vaut ≈ 180°/360°.`;
    else if (zz > 0.2 || mq > 0.2) why += `L'état est un <b>état non observable</b> (${zz > mq ? 'ordre 2I<sub>z</sub>S<sub>z</sub>' : 'cohérences multiples-quanta'}) : une impulsion supplémentaire peut le reconvertir en aimantation observable.`;
    else why += 'L\'aimantation a été perdue (relaxation ou déphasage).';
    warns.push(why);
  } else {
    obs.forEach(o => { if (acq.dec && o.anti > 0.2 && o.anti > o.inPhase) warns.push('Une grande partie du signal est antiphase et sera annulée par le découplage.'); });
  }
  return { html: render(facts, warns, tips), m };
}

function render(facts, warns, tips) {
  return `<h3>Que fait cette séquence ?</h3>
${warns.map(w => `<p class="warn">⚠ ${w}</p>`).join('')}
<ul class="facts">${facts.map(f => `<li>${f}</li>`).join('')}</ul>
${tips.map(t => `<p class="tip">💡 ${t}</p>`).join('')}`;
}

// ---------------------------------------------------------------------
//  Légende courte, en langage simple (mode « Apprendre »)
// ---------------------------------------------------------------------
export function autoCaption(seq, params, res, i) {
  const d = res.d, n = spinNames(params), evs = seq.events;
  if (i < 0) return `<b>Départ : équilibre.</b> L'aimantation de chaque noyau est alignée sur le champ B₀ (axe z). Avance étape par étape avec « Suivant ».`;
  const e = evs[i];
  if (!e) return '';
  const b = res.before[i], a = res.after[i];
  if (e.type === 'pulse') {
    const one = (p, who) => {
      const ang = ((Math.round(p.angle) % 360) + 360) % 360;
      let what = ang === 90 || ang === 270 ? 'elle bascule d\'un quart de tour (z ↔ plan horizontal)'
        : ang === 180 ? 'elle est retournée (haut ↔ bas, et demi-tour dans le plan)'
          : ang === 0 ? 'tour complet : retour au point de départ'
            : `elle bascule de ${ang}° : une partie reste sur z, l'autre part dans le plan`;
      return `<b>Impulsion de ${Math.round(p.angle)}° selon ${phaseName(p.phase)} sur ${who}</b> : l'aimantation tourne autour de l'axe orange ; ${what}.`;
    };
    const parts = [];
    if (d.mode === 'homo' && e.I) parts.push(one(e.I, 'les deux protons'));
    else {
      if (e.I) parts.push(one(e.I, d.mode === 'hetero' ? n.chI : n.I));
      if (e.S && d.mode === 'hetero') parts.push(one(e.S, n.chS));
    }
    const echo = echoAt(evs, i, params);
    if (echo) parts.push(`Placée entre deux attentes égales, elle crée un <b>écho</b> : ${echo.lines[0]}.`);
    return parts.join(' ');
  }
  if (e.type === 'delay' || e.type === 't1') {
    const ms = eventMs(e, i, params, d);
    const tr = b && (b.perSliceI + b.perSliceS) > 1e-3;
    let t = `<b>${e.type === 't1' ? 'Évolution t₁' : 'Attente'} ${esc(e.label || '')} (${fmtMs(ms)}).</b> `;
    if (!tr) {
      const z0 = b ? b.c[IDX.Iz] : 1, z1 = a ? a.c[IDX.Iz] : 1;
      t += Math.abs(z1 - z0) > 0.01 ? 'Rien ne tourne : l\'aimantation, le long de z, revient lentement vers l\'équilibre (relaxation T1).' : 'L\'aimantation est le long de z : rien ne bouge.';
      return t;
    }
    t += 'Aucune impulsion : l\'aimantation tourne autour de z à sa fréquence propre';
    if (d.hasS && d.J) t += ', ses deux composantes (bleue/rouge) s\'écartent à cause du couplage J';
    if (+params.inhom > 5) t += ', les régions de l\'échantillon se dispersent en éventail';
    t += ', et elle raccourcit par relaxation.';
    const ctx = echoContext(evs, i, params);
    if (ctx) t += ` C'est la ${ctx.role} d'un <b>écho</b> : ${ctx.echo.lines[0]}.`;
    return t;
  }
  if (e.type === 'grad') return `<b>Gradient de champ.</b> Chaque tranche de l'échantillon tourne d'un angle différent : l'aimantation transverse s'enroule en hélice et sa somme s'annule. Un second gradient bien choisi peut la dérouler.`;
  if (e.type === 'acq') {
    const o = observables(b.c, d, e);
    const who = o.map(x => x.spin === 'I' ? n.I : n.S).join(' et ');
    const m = metric(b.c, d, e);
    let t = `<b>Acquisition (${who}).</b> La bobine enregistre la rotation de l'aimantation dans le plan horizontal : c'est le FID, puis le spectre par transformée de Fourier.`;
    if (m < 0.05) t += ' <b>Ici il n\'y a presque rien dans le plan horizontal : pas de signal.</b> (Voir « Que fait cette séquence ? » dans Concevoir.)';
    else if (o.some(x => x.anti > 0.3 && x.anti > x.inPhase) && !e.dec) t += ' Les composantes sont opposées : doublet avec une raie positive et une négative.';
    return t;
  }
  return '';
}
