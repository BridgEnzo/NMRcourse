// =====================================================================
//  Application installable : service worker (hors connexion),
//  bouton « Installer », aide pour iPhone/iPad, avis de mise à jour.
// =====================================================================
const $ = s => document.querySelector(s);
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let deferred = null; // évènement beforeinstallprompt (Chrome, Edge, Android)

function help() {
  let how;
  if (deferred) how = '<p>Ton navigateur peut installer l\'application directement : clique sur <b>Installer</b> ci-dessous.</p>';
  else if (ios) how = '<ol><li>Ouvre ce site dans <b>Safari</b>.</li><li>Touche le bouton <b>Partager</b> (le carré avec une flèche vers le haut).</li><li>Choisis <b>Sur l\'écran d\'accueil</b>, puis <b>Ajouter</b>.</li></ol>';
  else how = '<ul><li><b>Chrome, Edge</b> (ordinateur ou Android) : icône d\'installation dans la barre d\'adresse, ou menu ⋮ → <b>Installer l\'application</b>.</li><li><b>Safari sur Mac</b> : menu Fichier → <b>Ajouter au Dock</b>.</li><li><b>Firefox</b> ne sait pas installer d\'application web : utilise Chrome ou Edge pour cela.</li></ul>';
  return `<h3>Installer RMN Visuelle</h3>${how}<p class="note">Une fois installée, l'application a son icône, s'ouvre en plein écran et fonctionne <b>sans connexion</b>. Elle se met à jour toute seule quand le site change.</p>`;
}
function openHelp() {
  const d = $('#instdlg');
  if (standalone()) { d.querySelector('.body').innerHTML = '<h3>Application installée</h3><p>Tu utilises déjà RMN Visuelle en tant qu\'application. Elle fonctionne hors connexion.</p>'; }
  else d.querySelector('.body').innerHTML = help();
  $('#instgo').hidden = !deferred || standalone();
  d.showModal();
}
async function install() {
  if (!deferred) return openHelp();
  deferred.prompt();
  await deferred.userChoice.catch(() => null);
  deferred = null; refresh();
  if ($('#instdlg').open) $('#instdlg').close();
}
function refresh() {
  // bouton de l'en-tête : seulement quand l'installation est possible et pas déjà faite
  $('#install').hidden = standalone() || !(deferred || ios);
}

export function initPWA() {
  document.body.insertAdjacentHTML('beforeend', `
    <dialog id="instdlg" aria-labelledby="instt"><div class="body"></div>
      <div class="btns"><button id="instgo" class="pri">Installer</button><button id="instx">Fermer</button></div></dialog>
    <div id="update" class="toast" role="status" hidden>Nouvelle version disponible. <button id="updgo" class="pri">Recharger</button></div>`);
  $('#install').onclick = () => (deferred ? install() : openHelp());
  $('#instgo').onclick = install;
  $('#instx').onclick = () => $('#instdlg').close();
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; refresh(); });
  addEventListener('appinstalled', () => { deferred = null; refresh(); });
  refresh();

  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  navigator.serviceWorker.register('sw.js').then(reg => {
    const offer = w => {
      if (!w || !navigator.serviceWorker.controller) return; // première installation : rien à proposer
      $('#update').hidden = false;
      $('#updgo').onclick = () => w.postMessage('activer');
    };
    if (reg.waiting) offer(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w.addEventListener('statechange', () => { if (w.state === 'installed') offer(w); });
    });
  }).catch(() => { /* hors ligne au premier chargement, ou navigateur restreint */ });
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!reloading && !$('#update').hidden) { reloading = true; location.reload(); } });
}
export const openInstallHelp = openHelp;
