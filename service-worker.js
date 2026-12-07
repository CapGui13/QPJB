// QPJB — ressources essentielles disponibles sans réseau après la première installation.
// Le cache dynamique reste réseau-d'abord afin que les documents et séances publiés
// soient actualisés dès qu'une connexion est disponible.
const CACHE = 'qpjb-v126-quizz-recovery1';
const BASE = '/QPJB/';
const TRAINING_SHELL = [
  BASE,
  BASE + 'site-update.js?v=1',
  BASE + 'manifest.json?v=8',
  BASE + 'qpjb-logo-fixed.svg?v=1',
  BASE + 'qpjb-design-tokens.css?v=20261029e',
  BASE + 'entrainement/',
  BASE + 'entrainement/qp-training-corrige.html',
  BASE + 'entrainement/training-core.css?v=20261113bh039m01',
  BASE + 'entrainement/training-integrated.css?v=20261030z',
  BASE + 'entrainement/training-data-bootstrap.js?v=20261113bh039m01',
  BASE + 'entrainement/training-app.js?v=20261113bh039m01'
];
// Les modules pédagogiques volumineux ne doivent plus bloquer l'installation.
// Ils restent chargés à la demande et sont sauvegardés en arrière-plan
// pour que les deux espaces soient ensuite disponibles sans connexion.
const TRAINING_MODULES = [
  BASE + 'entrainement/training-data-bidding.js?v=20261113bh039m01',
  BASE + 'entrainement/training-data-play.js?v=20261113bh039m01'
];
// Ces fac-similés sont petits mais indispensables quand un exercice est ouvert
// hors ligne pour la première fois. Conserver les 23 fichiers, sans retoucher
// le PDF ou le contenu pédagogique.
const TRAINING_FACSIMILES = Array.from({length:23}, (_,i)=>
  BASE + 'entrainement/assets/JC-' + String(i+1).padStart(3,'0') + '.webp'
);
// L'installation ne récupère que le squelette, pas les ~1,1 Mo de QCM
// ni les 23 images d'origine. Ils seront téléchargés après l'affichage.
const BACKGROUND_TRAINING = [...TRAINING_MODULES, ...TRAINING_FACSIMILES];
const BACKGROUND_QUIZZ = [BASE + 'quizz.html?rev=55-recovery1', BASE + 'quizz.html', BASE + 'qpjb-design-tokens.css?v=20261113b', BASE + 'qpjb-bridge-ui.css?v=20261113e', BASE + 'quizz-prerequis.js?v=5', BASE + 'quizz-pedagogie-initiation.js?v=1', BASE + 'quizz-pedagogie-intermediaire.js?v=1', BASE + 'quizz-pedagogie-avancee.js?v=1', BASE + 'quizz-session-plan.js?v=2', BASE + 'quizz-parcours.js?v=37-20261130', BASE + 'quizz-editorial-s1.js?v=33-20261130', BASE + 'quizz-revisions-v17.js?v=37-20261130', BASE + 'quizz-auction-notes-v17.js?v=38-20261201', BASE + 'quizz-coherence-m3-prerequis.js?v=1', BASE + 'quizz-coherence-m2-ordre.js?v=2', BASE + 'quizz-coherence-m5-study.js?v=1', BASE + 'quizz-coherence-study-ui.js?v=1', BASE + 'parcours-recommandations.js?v=1', BASE + 'quizz-apprentissage-concepts.js?v=1', BASE + 'quizz-diagnostic-erreurs.js?v=1', BASE + 'quizz-remediation.js?v=1', BASE + 'quizz-professeur.js?v=1', BASE + 'quizz-durable-m1-adaptation.js?v=2', BASE + 'quizz-durable-m1-guard.js?v=2', BASE + 'quizz-durable-m2-data.js?v=2', BASE + 'quizz-durable-m2-remediation.js?v=2', BASE + 'quizz-durable-m3-maitrise.js?v=2', BASE + 'quizz-durable-m4-transfert.js?v=2', BASE + 'quizz-durable-m5-lecons.js?v=2', BASE + 'quizz-durable-integration.js?v=2'];
// Parcours fixe V55 : préchargement en arrière-plan, jamais bloquant pour l'installation.
const BACKGROUND_FIXED = [
  BASE + 'quizz-parcours-fixe-preview.html?v=55-fast1',
  BASE + 'qpjb-fixed-engine-v55.js?v=55-fast1',
  BASE + 'qpjb-fixed-entry-v55.js',
  BASE + 'qpjb-fixed-nav-v55.js?v=55-fast1'
];
let warmPromise = null;
async function cacheOfflineResources() {
  const cache = await caches.open(CACHE);
  for (const resource of [...BACKGROUND_TRAINING, ...BACKGROUND_QUIZZ, ...BACKGROUND_FIXED]) {
    if (await cache.match(resource)) continue;
    const response = await fetch(resource, {cache: 'no-store'});
    if (!response.ok) throw new Error('Cache QPJB incomplet: ' + resource);
    await cache.put(resource, response);
  }
  return true;
}
self.addEventListener('message', event => {
  if (event.data?.type !== 'QPJB_PREFETCH_OFFLINE') return;
  if (!warmPromise) {
    warmPromise = cacheOfflineResources().catch(() => false).finally(() => {
      warmPromise = null;
    });
  }
  const task = warmPromise;
  event.waitUntil(task);
  // Permet aux tests de vérifier la fin du téléchargement sans minuterie.
  if (event.ports?.[0]) {
    event.waitUntil(task.then(ok => {
      try { event.ports[0].postMessage({type:'QPJB_OFFLINE_READY',ok}); } catch (_) {}
    }));
  }
});
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(TRAINING_SHELL);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await Promise.all((await caches.keys())
      .filter(key => key.startsWith('qpjb-') && key !== CACHE)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin ||
      request.cache === 'no-store') return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    // Immutable, explicitly versioned V55 runtime: reuse the already verified release.
    const fixedVersion=url.searchParams.get('v')==='55-fast1' &&
      ['quizz-parcours-fixe-preview.html','qpjb-fixed-engine-v55.js','qpjb-fixed-nav-v55.js'].some(name=>url.pathname===BASE+name);
    const quizzVersion=url.pathname===BASE+'quizz.html' && url.searchParams.get('rev')==='55-recovery1' && !url.searchParams.has('retry');
    const fixedKey=fixedVersion?url.pathname+'?v=55-fast1':quizzVersion?url.pathname+'?rev=55-recovery1':null;
    if(fixedKey){
      const ready=await cache.match(fixedKey);
      if(ready)return ready;
    }
    // Seules les images identifiées par leur contenu peuvent être servies
    // directement du cache. Les pages, scripts et catalogues restent frais.
    const immutableMedia = /^\/QPJB\/media\/thumbs\/v1-[a-f0-9]{64}\.webp$/.test(url.pathname) ||
      /^\/QPJB\/media\/splash\/v1-[a-f0-9]{40}\.js$/.test(url.pathname) ||
      (url.pathname.startsWith(`${BASE}Docs/`) &&
       /\.(?:png|jpe?g|webp|gif|svg)$/i.test(url.pathname) &&
       /^[a-f0-9]{64}$/.test(url.searchParams.get('v') || ''));
    if (immutableMedia && request.cache !== 'reload') {
      const hit = await cache.match(request);
      if (hit && hit.ok && hit.status !== 204) return hit;
    }
    try {
      // Ne jamais réutiliser une ancienne réponse HTTP pour l'interface ou les exercices.
      const freshTraining = url.pathname === BASE || url.pathname === BASE + 'index.html' ||
        url.pathname.startsWith(BASE + 'entrainement/');
      // Un reload automatique doit récupérer des fichiers nouveaux, même quand
      // leurs URL ne contiennent pas de nouveau numéro de version.
      const freshCode = /\.(?:html?|css|js|json|webmanifest)$/i.test(url.pathname);
      const response = await fetch(request, {
        cache: freshTraining || freshCode ? 'no-store' : 'default',
        signal: AbortSignal.timeout(request.mode==='navigate'&&url.pathname===BASE+'quizz.html'?20000:6500)
      });
      if (response.ok && response.status !== 204) {
        // A stale catalogue may request an old hash at a stable original URL.
        // Never poison that immutable cache key with the newly published file.
        let cacheable = true;
        if (immutableMedia && url.pathname.startsWith(`${BASE}Docs/`)) {
          try {
            const digest = await crypto.subtle.digest('SHA-256', await response.clone().arrayBuffer());
            const hex = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2,'0')).join('');
            cacheable = hex === url.searchParams.get('v');
          } catch (_) { cacheable = false; }
        }
        if (cacheable) {
          try { await cache.put(fixedKey || request, response.clone()); } catch (_) {}
        }
      }
      return response;
    } catch (error) {
      const cached = await cache.match(request) ||
        (!immutableMedia && await cache.match(url.pathname, {ignoreSearch: true}));
      if (cached) return cached;
      // Les images facultatives (vignettes des documents, logos secondaires)
      // peuvent ne pas avoir été vues avant la déconnexion. Ne pas laisser
      // le fetch rejeté produire une erreur JavaScript globale dans WebKit.
      if (request.destination === 'image' ||
          /\.(?:png|jpe?g|webp|gif|svg)$/i.test(url.pathname)) {
        return new Response(null, {status: 204});
      }
      // La page intégrée contient mode et rev dans sa query string : elle doit
      // pouvoir s'ouvrir hors ligne même si ce mode n'a jamais été visité.
      if (request.mode === 'navigate' &&
          (url.pathname === BASE + 'entrainement/' ||
           url.pathname === BASE + 'entrainement/index.html' ||
           url.pathname === BASE + 'entrainement/qp-training-corrige.html')) {
        const shell = await cache.match(BASE + 'entrainement/');
        if (shell) return shell;
      }
      throw error;
    }
  })());
});
