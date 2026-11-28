// Génère un squelette de programme d'impulsions au format Bruker (TopSpin).
// Pédagogique : NON testé sur spectromètre.
import { derive, evalMs, spinNames } from './engine.js';
import { fmtMs } from './diagram.js';

const phIdx = p => (((Math.round(p / 90) % 4) + 4) % 4);

export function toBruker(seq, params) {
  const d = derive(params), n = spinNames(params);
  const evs = seq.events;
  const L = [], defs = [], phases = [];
  const name = (seq.bruker || seq.name || 'maseq').replace(/[^\w.-]/g, '_');
  const hasGrad = evs.some(e => e.type === 'grad');
  const acqI = evs.findIndex(e => e.type === 'acq');
  const acq = acqI >= 0 ? evs[acqI] : null;
  const hasT1 = evs.some(e => e.type === 't1');
  const dec = acq && acq.dec && d.mode === 'hetero';
  L.push(`;${name}`);
  L.push(`;${(seq.name || '').replace(/\n/g, ' ')}`);
  L.push(';généré par RMN Visuelle — SQUELETTE PÉDAGOGIQUE NON TESTÉ.');
  L.push(';Vérifier puissances, durées, gradients, cyclage de phase et');
  L.push(';protection de la sonde avant toute utilisation sur un spectromètre.');
  L.push(';');
  L.push('#include <Avance.incl>');
  if (hasGrad) L.push('#include <Grad.incl>');
  L.push('#include <Delay.incl>');
  L.push('');
  if (hasT1) L.push('"in0=inf1"', '"d0=3u"', '');
  L.push('1 ze');
  if (dec) L.push('  d11 pl12:f2');
  let start = 0;
  if (evs[0] && evs[0].type === 'delay' && /d1\b/.test(evs[0].label || '')) start = 1;
  L.push(`2 d1${d.mode === 'hetero' ? ' pl1:f1 pl2:f2' : ' pl1:f1'}${dec ? ' do:f2' : ''}`);
  defs.push(';pl1 : puissance f1 (impulsions dures ' + n.chI + ')');
  if (d.mode === 'hetero') defs.push(';pl2 : puissance f2 (impulsions dures ' + n.chS + ')');
  defs.push(`;p1 : 90° ${n.chI}   p2 : 180° ${n.chI}`);
  if (d.mode === 'hetero') defs.push(`;p3 : 90° ${n.chS}   p4 : 180° ${n.chS}`);
  defs.push(';d1 : délai de relaxation');
  if (d.hasS) defs.push(`;cnst2 : J = ${d.J} Hz`);
  const usedD = new Map();
  let autoD = 2, ph = 1, gp = 1;
  const pulseTok = (p, ch) => {
    const a = Math.abs(p.angle);
    const base = ch === 'f1' ? ['p1', 'p2'] : ['p3', 'p4'];
    let tok;
    if (Math.abs(a - 90) < 0.5) tok = base[0];
    else if (Math.abs(a - 180) < 0.5) tok = base[1];
    else tok = `${base[0]}*${(a / 90).toFixed(3)}`;
    const phn = `ph${ph++}`;
    phases.push(`${phn}=${phIdx(p.phase)}`);
    return `(${tok} ${phn})${ch === 'f2' ? ':f2' : ''}`;
  };
  for (let i = start; i < evs.length; i++) {
    const e = evs[i];
    if (e.type === 'pulse') {
      const parts = [];
      if (e.I) parts.push(pulseTok(e.I, 'f1'));
      if (e.S && d.mode === 'hetero') parts.push(pulseTok(e.S, 'f2'));
      if (parts.length) L.push('  ' + parts.join(' '));
    } else if (e.type === 'delay') {
      let lab = (e.label || '').trim();
      if (!/^(d\d+|vd)$/.test(lab)) lab = `d${autoD++}`;
      if (lab === 'd1') lab = `d${autoD++}`;
      L.push(`  ${lab}`);
      if (!usedD.has(lab)) {
        const ms = evalMs(e.ms, d.J);
        usedD.set(lab, 1);
        defs.push(`;${lab} : ${/J/.test(String(e.ms)) ? String(e.ms) + ' = ' : ''}${fmtMs(ms)}${lab === 'vd' ? ' (liste vdlist)' : ''}`);
      }
    } else if (e.type === 't1') {
      L.push(`  d0${e.frac && e.frac !== 1 ? `   ;t1 × ${e.frac}` : ''}`);
    } else if (e.type === 'grad') {
      L.push(`  p16:gp${gp}`, '  d16');
      defs.push(`;gpz${gp} : ${(Math.abs(+e.area) * 50).toFixed(0)} % (signe ${+e.area < 0 ? '−' : '+'} ; aire relative ${e.area})`);
      gp++;
    } else if (e.type === 'acq') {
      L.push(`  go=2 ph31${dec ? ' cpd2:f2' : ''}`);
      if (hasT1) {
        L.push(`  d1 mc #0 to 2 F1PH(calph(ph1, +90), caldel(d0, +in0))`);
      } else L.push(`  d1 mc #0 to 2 F0(zd)`);
      if (dec) L.push('  d11 do:f2');
      const rec = phIdx(acq.phase || 0);
      phases.push(`ph31=${rec}`);
      break;
    }
  }
  L.push('exit', '');
  L.push(...phases);
  L.push(';cyclage de phase non généré : une seule valeur par phase.');
  L.push('');
  if (hasGrad) defs.push(';p16 : durée des gradients (ex. 1 ms) ; d16 : retour (200 µs)');
  if (dec) defs.push(';pl12 : puissance de découplage f2 ; cpdprg2 : garp/waltz16');
  if (hasT1) defs.push(';in0 : incrément de t1 = 1/SW(F1) ; d0 : t1 initial');
  L.push(...defs);
  return L.join('\n');
}
