// Généré par tools/precache.mjs : ne pas modifier à la main.
const VERSION = '6372fa89d4b0';
const PRECACHE = [
  "./",
  "./css/app.css",
  "./icons/apple-touch-icon.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/icon-maskable.svg",
  "./icons/icon.svg",
  "./index.html",
  "./js/app.js",
  "./js/ch/2d.js",
  "./js/ch/atome.js",
  "./js/ch/biblio.js",
  "./js/ch/coherences.js",
  "./js/ch/couplage.js",
  "./js/ch/dept.js",
  "./js/ch/echo.js",
  "./js/ch/fid.js",
  "./js/ch/fourier.js",
  "./js/ch/impulsion.js",
  "./js/ch/inept.js",
  "./js/ch/matrice.js",
  "./js/ch/operateurs.js",
  "./js/ch/ppm.js",
  "./js/ch/relaxation.js",
  "./js/ch/sequence.js",
  "./js/ch/sequence2.js",
  "./js/ch/zeeman.js",
  "./js/core.js",
  "./js/diagram.js",
  "./js/engine2.js",
  "./js/options.js",
  "./js/pwa.js",
  "./js/refs.js",
  "./js/seqedit.js",
  "./manifest.webmanifest",
  "./vendor/katex/contrib/auto-render.min.js",
  "./vendor/katex/fonts/KaTeX_AMS-Regular.woff2",
  "./vendor/katex/fonts/KaTeX_Caligraphic-Bold.woff2",
  "./vendor/katex/fonts/KaTeX_Caligraphic-Regular.woff2",
  "./vendor/katex/fonts/KaTeX_Fraktur-Bold.woff2",
  "./vendor/katex/fonts/KaTeX_Fraktur-Regular.woff2",
  "./vendor/katex/fonts/KaTeX_Main-Bold.woff2",
  "./vendor/katex/fonts/KaTeX_Main-BoldItalic.woff2",
  "./vendor/katex/fonts/KaTeX_Main-Italic.woff2",
  "./vendor/katex/fonts/KaTeX_Main-Regular.woff2",
  "./vendor/katex/fonts/KaTeX_Math-BoldItalic.woff2",
  "./vendor/katex/fonts/KaTeX_Math-Italic.woff2",
  "./vendor/katex/fonts/KaTeX_SansSerif-Bold.woff2",
  "./vendor/katex/fonts/KaTeX_SansSerif-Italic.woff2",
  "./vendor/katex/fonts/KaTeX_SansSerif-Regular.woff2",
  "./vendor/katex/fonts/KaTeX_Script-Regular.woff2",
  "./vendor/katex/fonts/KaTeX_Size1-Regular.woff2",
  "./vendor/katex/fonts/KaTeX_Size2-Regular.woff2",
  "./vendor/katex/fonts/KaTeX_Size3-Regular.woff2",
  "./vendor/katex/fonts/KaTeX_Size4-Regular.woff2",
  "./vendor/katex/fonts/KaTeX_Typewriter-Regular.woff2",
  "./vendor/katex/katex.min.css",
  "./vendor/katex/katex.min.js"
];
// ---- fin de la partie générée ----
// Service worker : l'application fonctionne hors connexion après la première visite.
// Stratégie : tout est mis en cache à l'installation (cache versionné par empreinte du contenu) ;
// les requêtes sont servies depuis le cache, sinon par le réseau.
const CACHE = 'rmnv-' + VERSION;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(PRECACHE)));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('rmnv-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// la page demande l'activation quand l'utilisateur accepte la mise à jour
self.addEventListener('message', e => { if (e.data === 'activer') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).then(res => {
      if (res.ok && res.type === 'basic') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match('./')))
  );
});
