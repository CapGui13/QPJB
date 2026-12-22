/* QPJB — contrôle léger des versions publiées par GitHub Pages.
   Une requête vers un fichier statique local au lieu de l'API GitHub. */
(function () {
  'use strict';
  if (location.protocol === 'file:') return;

  // Ce fichier est régénéré après chaque mise à jour du dépôt,
  // puis publié sur le même domaine que l'application (sans quota API).
  const URL = '/QPJB/site-version.json';
  const VERSION_KEY = 'qpjb-pages-release-v2';
  const RELOAD_KEY = 'qpjb-pages-reloaded-v2';
  const EXPECTED_RUNTIME_KEY='qpjb-pages-runtime-expected-v1';
  const RUNTIME_KEY='qpjb-pages-runtime-v1';
  const AUTO_RELOAD_KEY = 'qpjb-auto-refresh';
  const CHECK_MS = 180000;
  const MIN_GAP_MS = 60000;
  let checking = false;
  let activating = false;
  let lastCheck = -MIN_GAP_MS;
  let pending = null;

  function get(key) {
    try { return sessionStorage.getItem(key); } catch (_) { return null; }
  }
  function set(key, value) {
    try { sessionStorage.setItem(key, value); } catch (_) {}
  }
  function inExercise() {
    const quiz = document.getElementById?.('vquizz');
    const loading = quiz?.querySelector('#quizz-loading');
    return !!document.body?.classList.contains('qpjb-training-in-quiz') ||
      !!(quiz && quiz.style.display !== 'none' && (quiz.classList.contains('is-session') || (loading && !loading.hidden)));
  }

  async function publishedRelease() {
    const abort = new AbortController();
    const watchdog = setTimeout(() => abort.abort(), 8000);
    try {
      const response = await fetch(URL, {cache: 'no-store', signal: abort.signal});
      if (!response.ok) return null;
      const payload = await response.json();
      const revision = payload && payload.revision;
      if(typeof revision!=='string'||! /^[a-f0-9]{40}$/i.test(revision))return null;
      const runtime=typeof payload.runtime==='string'&&/^[a-f0-9]{64}$/i.test(payload.runtime)?payload.runtime.toLowerCase():null;
      return {revision:revision.toLowerCase(),runtime};
    } catch (_) {
      return null; // hors ligne : conserver le contenu et la progression
    } finally {
      clearTimeout(watchdog);
    }
  }

  function rememberExpected(runtime){
    if((get(EXPECTED_RUNTIME_KEY)||null)===(runtime||null))return;
    set(EXPECTED_RUNTIME_KEY,runtime||'');
    window.dispatchEvent?.(new Event('qpjb-runtime-expected'));
  }
  function workerRuntime(){
    const worker=navigator.serviceWorker?.controller;
    if(!worker?.postMessage||typeof MessageChannel==='undefined')return Promise.resolve(null);
    return new Promise(resolve=>{
      const channel=new MessageChannel();
      const finish=value=>{clearTimeout(timer);channel.port1.close();resolve(value)};
      const timer=setTimeout(()=>finish(null),1500);
      channel.port1.onmessage=e=>finish(e.data?.type==='QPJB_RUNTIME_VERSION'?e.data.runtime:null);
      try{worker.postMessage({type:'QPJB_RUNTIME_VERSION'},[channel.port2])}catch(_){finish(null)}
    });
  }
  async function updateWorker(expected) {
    if (!('serviceWorker' in navigator)) return !expected;
    const sw=navigator.serviceWorker;
    const registration=await sw.getRegistration('/QPJB/');
    if (!registration) return !expected;
    const previous=sw.controller;
    await registration.update();
    const target=registration.installing||registration.waiting||registration.active;
    if (!target || (target===previous&&target.state==='activated')) return !expected||await workerRuntime()===expected;
    // update() resolves before an installing worker necessarily controls this
    // client. Do not mark the new release or reload against the old cache.
    for (let i=0;i<200;i++) {
      if (target.state==='redundant') return false;
      if (target.state==='activated'&&sw.controller===target) return !expected||await workerRuntime()===expected;
      if (navigator.onLine===false) return false;
      await new Promise(resolve=>setTimeout(resolve,100));
    }
    return false;
  }

  async function activate(release) {
    const revision=release?.revision,runtime=release?.runtime;
    if (activating || !revision || inExercise()) {
      if (revision) pending = release;
      return;
    }
    if (get(RELOAD_KEY) === revision && (!runtime || get(RUNTIME_KEY)===runtime) && !release.forceRuntime) { pending=null; return; }
    activating = true;
    pending = release;
    try {
      if (!await updateWorker(runtime)) { activating=false; return; }
    } catch (_) { activating=false; return; }
    // La navigation a pu commencer pendant le téléchargement du worker.
    if (inExercise() || document.hidden || navigator.onLine === false) {
      activating = false;
      return;
    }
    pending = null;
    set(RELOAD_KEY, revision);
    set(VERSION_KEY, revision);
    if(runtime)set(RUNTIME_KEY,runtime);
    set(AUTO_RELOAD_KEY, '1'); // permet de restaurer l'écran en cours
    // Le service worker charge HTML/CSS/JS/JSON en réseau d'abord (no-store).
    try { location.reload(); }
    finally { activating = false; }
  }

  async function check() {
    if (activating || checking || document.hidden || navigator.onLine === false) return;
    const now=Date.now();
    if (!(pending&&!inExercise()) && now-lastCheck<MIN_GAP_MS) return;
    checking=true;
    lastCheck=now;
    try {
      const release=await publishedRelease();
      if(!release)return;
      const {revision,runtime}=release;
      rememberExpected(runtime);
      const previous=get(VERSION_KEY);
      const controllerMatches=!runtime||await workerRuntime()===runtime;
      if(!previous){
        set(VERSION_KEY,revision);
        if(!runtime||!navigator.serviceWorker?.controller||controllerMatches){
          if(runtime&&controllerMatches)set(RUNTIME_KEY,runtime);
          return;
        }
      }
      if((previous&&previous!==revision)||!controllerMatches){
        pending={...release,forceRuntime:!controllerMatches};
        if(!inExercise())await activate(pending);
      }else{
        pending=null;
        if(runtime)set(RUNTIME_KEY,runtime);
      }
    }finally{checking=false;}
  }

  check();
  setInterval(check, CHECK_MS);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) check();
  });
  window.addEventListener('focus', check);
  window.addEventListener('online', check);
  window.addEventListener('qpjb-training-safe-update', check);
})();
