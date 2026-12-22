// QPJB — ressources essentielles disponibles sans réseau après la première installation.
// Le cache dynamique reste réseau-d'abord afin que les documents et séances publiés
// soient actualisés dès qu'une connexion est disponible.
const CACHE = 'qpjb-v132-v55-offline';
const BASE = '/QPJB/';
// Les documents inchangés restent disponibles lors des mises à jour de l'application.
const MEDIA_CACHE = 'qpjb-media-v1';
const TRAINING_SHELL = [
  BASE,
  BASE + 'site-update.js?v=1',
  BASE + 'qpjb-progress-backup.js?v=1',
  BASE + 'manifest.json?v=8',
  BASE + 'qpjb-logo-fixed.svg?v=1',
  BASE + 'qpjb-design-tokens.css?v=20261029e',
  BASE + 'entrainement/',
  BASE + 'entrainement/qp-training-corrige.html',
  BASE + 'entrainement/training-core.css?v=20261113bh039m01',
  BASE + 'entrainement/training-integrated.css?v=20261030z',
  BASE + 'entrainement/training-data-bootstrap.js?v=20261219-integrated',
  BASE + 'entrainement/training-originals-integration.js?v=20261219-integrated',
  BASE + 'entrainement/training-app.js?v=20261219-integrated'
];
// Les modules pédagogiques volumineux ne doivent plus bloquer l'installation.
// Ils restent chargés à la demande et sont sauvegardés en arrière-plan
// pour que les deux espaces soient ensuite disponibles sans connexion.
const TRAINING_MODULES = [
  BASE + 'entrainement/training-data-bidding.js?v=20261219-integrated',
  BASE + 'entrainement/training-bidding-presentation.js?v=20261222-bidding',
  BASE + 'entrainement/training-data-play.js?v=20261219-integrated',
  BASE + 'entrainement/training-originals-data.js?v=20261219-integrated'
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
// Les scripts du quiz sont intégrés dans quizz.html à la publication : ne pas les retélécharger.
const BACKGROUND_QUIZZ = [BASE + 'quizz.html', BASE + 'qpjb-design-tokens.css?v=20261113b', BASE + 'qpjb-bridge-ui.css?v=20261113e'];
// Parcours fixe V55 : préchargement en arrière-plan, jamais bloquant pour l'installation.
const BACKGROUND_FIXED = [
  BASE + 'quizz-parcours-fixe-preview.html?v=55-ui3',
  BASE + 'qpjb-fixed-engine-v55.js?v=55-fast1',
  BASE + 'qpjb-fixed-entry-v55.js',
  BASE + 'qpjb-fixed-nav-v55.js?v=55-fast1'
];
let warmPromise = null;
async function cacheOfflineResources() {
  const cache = await caches.open(CACHE);
  for (const resource of [...BACKGROUND_TRAINING, ...BACKGROUND_QUIZZ, ...BACKGROUND_FIXED]) {
    if (await cache.match(resource)) continue;
    const response = await fetch(resource, {cache: 'no-cache'});
    if (!response.ok) throw new Error('Cache QPJB incomplet: ' + resource);
    await cache.put(resource, response);
  }
  return true;
}
function mediaKind(url) {
  if (url.origin !== self.location.origin) return '';
  if (/^\/QPJB\/media\/thumbs\/v1-[a-f0-9]{64}\.webp$/.test(url.pathname) && !url.search) return 'thumb';
  if (/^\/QPJB\/media\/splash\/v1-[a-f0-9]{40}\.js$/.test(url.pathname) && !url.search) return 'splash';
  if (url.pathname.startsWith(`${BASE}Docs/`) &&
      /\.(?:png|jpe?g|webp|gif|svg)$/i.test(url.pathname) &&
      /^[a-f0-9]{64}$/.test(url.searchParams.get('v') || '') &&
      url.search === '?v=' + url.searchParams.get('v')) return 'original';
  return '';
}
async function verifiedMedia(response, url, kind) {
  if (!response.ok || response.status !== 200) return false;
  const type = response.headers.get('content-type') || '';
  if (kind === 'thumb') return /^image\/webp(?:;|$)/i.test(type);
  if (kind === 'splash') return /(?:javascript|ecmascript)/i.test(type);
  if (kind !== 'original') return false;
  try {
    const bytes = new Uint8Array(await response.clone().arrayBuffer());
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    const hex = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2,'0')).join('');
    return hex === url.searchParams.get('v');
  } catch (_) { return false; }
}
async function mediaHit(cache, legacy, key) {
  const hit = await cache.match(key);
  if (hit && hit.ok && hit.status === 200) return hit;
  const previous = await legacy.match(key);
  if (previous && previous.ok && previous.status === 200) {
    const url = new URL(typeof key === 'string' ? key : key.url,self.location.origin);
    if (await verifiedMedia(previous,url,mediaKind(url))) {
      try { await cache.put(key,previous.clone()); } catch (_) {}
      return previous;
    }
  }
  return null;
}
function documentResources(data) {
  const images = data?.images;
  if (!Array.isArray(images) || !images.length || images.length > 200) return null;
  const thumbs=[], originals=[];
  const toUrl = value => new URL(value,self.location.origin+BASE);
  try {
    for (const img of images) {
      const original=toUrl(img.fullUrl);
      if (mediaKind(original)!=='original') return null;
      const digest=original.searchParams.get('v');
      originals.push(original.href);
      if (img.thumb) {
        const thumb=toUrl(img.thumb);
        if (mediaKind(thumb)!=='thumb' || !thumb.pathname.endsWith('/v1-'+digest+'.webp')) return null;
        thumbs.push(thumb.href);
      }
    }
    const splash=toUrl(data.splash);
    if (mediaKind(splash)!=='splash') return null;
    return [...new Set([splash.href,...thumbs,...originals])];
  } catch (_) { return null; }
}
const documentWarm = new Map();
async function cacheOfflineDocuments(resources, download) {
  const cache=await caches.open(MEDIA_CACHE);
  const legacy=await caches.open(CACHE);
  let ready=0;
  for (const resource of resources) {
    try {
      if (await mediaHit(cache,legacy,resource)) { ready++; continue; }
      if (!download) continue;
      const url=new URL(resource);
      const response=await fetch(resource,{cache:'no-store',signal:AbortSignal.timeout(30000)});
      if (!await verifiedMedia(response,url,mediaKind(url))) continue;
      await cache.put(resource,response);
      ready++;
    } catch (_) { /* La prochaine ouverture reprend uniquement les fichiers manquants. */ }
  }
  return {type:'QPJB_DOCUMENTS_READY',ok:ready===resources.length,ready,total:resources.length};
}
self.addEventListener('message', event => {
  if (event.data?.type === 'QPJB_PREFETCH_DOCUMENTS') {
    const resources=documentResources(event.data);
    const download=event.data.download!==false;
    if (!resources) {
      event.ports?.[0]?.postMessage({type:'QPJB_DOCUMENTS_READY',ok:false,ready:0,total:0});
      return;
    }
    const key=JSON.stringify([resources,download]);
    if (!documentWarm.has(key)) {
      documentWarm.set(key,cacheOfflineDocuments(resources,download)
        .catch(()=>({type:'QPJB_DOCUMENTS_READY',ok:false,ready:0,total:resources.length}))
        .finally(()=>documentWarm.delete(key)));
    }
    const task=documentWarm.get(key).then(result=>{
      try { event.ports?.[0]?.postMessage(result); } catch (_) {}
    });
    event.waitUntil(task);
    return;
  }
  if (event.data?.type === 'QPJB_CHECK_OFFLINE') {
    // Status query only: never download data on an unknown or metered connection.
    const task=(async()=>{
      const cache=await caches.open(CACHE);
      const required=[...TRAINING_SHELL,...BACKGROUND_TRAINING,...BACKGROUND_QUIZZ,...BACKGROUND_FIXED];
      for(const path of required)if(!await cache.match(path))return false;
      return true;
    })().catch(()=>false).then(ok=>{try{event.ports?.[0]?.postMessage({type:'QPJB_OFFLINE_READY',ok})}catch(_){}});
    event.waitUntil(task);return;
  }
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
      .filter(key => key.startsWith('qpjb-') && key !== CACHE && key !== MEDIA_CACHE)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

// A short-lived, single-use warm response, never used for explicit reloads.
const quizWarm=new Map();
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin ||
      request.cache === 'no-store') return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    // Quiz HTML is mutable even when its URL has a version parameter.
    // Always check the network first; retain cached copies for offline use.
    const fixedKey=null;
    const isFixed=/\/quizz-parcours-fixe-preview\.html$/.test(url.pathname);
    const warmRequest=isFixed&&(request.headers.get('X-QPJB-Prewarm')==='1'||/prefetch/i.test((request.headers.get('Sec-Purpose')||'')+' '+(request.headers.get('Purpose')||'')));
    if(isFixed&&!warmRequest&&request.mode==='navigate'&&request.cache!=='reload'&&request.cache!=='no-cache'){
      const warm=quizWarm.get(url.href);
      quizWarm.delete(url.href);
      if(warm&&Date.now()-warm.time<30000){
        const hit=await warm.promise;
        if(hit)return hit.clone();
      }
    }
    if(warmRequest){
      const existing=quizWarm.get(url.href);
      if(existing&&Date.now()-existing.time<30000){
        const hit=await existing.promise;if(hit)return hit.clone();
      }
      const promise=fetch(url.href,{cache:'no-cache',signal:AbortSignal.timeout(30000)}).then(async response=>{
        if(!response.ok)return null;
        try{await cache.put(url.href,response.clone())}catch(_){}
        return response;
      }).catch(()=>null);
      quizWarm.set(url.href,{time:Date.now(),promise});
      const hit=await promise;
      return hit?hit.clone():((await cache.match(request)) || (await cache.match(url.pathname,{ignoreSearch:true})) || new Response(null,{status:503}));
    }
    const kind = mediaKind(url);
    const immutableMedia = !!kind;
    const mediaCache = immutableMedia ? await caches.open(MEDIA_CACHE) : null;
    if (immutableMedia && request.cache !== 'reload') {
      const hit = await mediaHit(mediaCache,cache,request);
      if (hit) return hit;
    }
    try {
      // Ne jamais réutiliser une ancienne réponse HTTP pour l'interface ou les exercices.
      const freshTraining = url.pathname === BASE || url.pathname === BASE + 'index.html' ||
        url.pathname.startsWith(BASE + 'entrainement/');
      // Un reload automatique doit récupérer des fichiers nouveaux, même quand
      // leurs URL ne contiennent pas de nouveau numéro de version.
      const freshCode = /\.(?:html?|css|js|json|webmanifest)$/i.test(url.pathname);
      const response = await fetch(request, {
        cache: freshTraining || freshCode ? 'no-cache' : 'default',
        signal: AbortSignal.timeout(/\/quizz(?:-parcours-fixe-preview)?\.html$/.test(url.pathname)?30000:6500)
      });
      if (response.ok && response.status !== 204) {
        try {
          if (immutableMedia) {
            if (await verifiedMedia(response,url,kind)) await mediaCache.put(request,response.clone());
          } else await cache.put(fixedKey || request,response.clone());
        } catch (_) {}
      }
      return response;
    } catch (error) {
      const cached = immutableMedia ? await mediaHit(mediaCache,cache,request) :
        (await cache.match(request) || await cache.match(url.pathname, {ignoreSearch: true}));
      if (cached) return cached;
      // L'écran de lancement optimisé est facultatif. En cas de cache manquant,
      // son callback onload active le dessin de secours. Ne jamais mémoriser
      // cette réponse; le vrai asset sera récupéré dès le retour en ligne.
      if (kind === 'splash' && request.destination === 'script') {
        return new Response('', {status:200, headers:{'Content-Type':'application/javascript; charset=utf-8','Cache-Control':'no-store'}});
      }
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

