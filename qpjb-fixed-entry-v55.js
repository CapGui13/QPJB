/* V55: route the guided entry to the validated fixed programme, keeping V37 archive access. */
(() => {
  const params=new URLSearchParams(location.search);
  const legacy=params.get('legacy')==='1';
  const card=document.getElementById('parcours-card');
  if(!card)return;
  const href=(file,archive=false)=>{
    const u=new URL(file,location.href);
    if(params.get('embedded')==='1')u.searchParams.set('embedded','1');
    if(file==='quizz-parcours-fixe-preview.html')u.searchParams.set('v','55-ui3');
    if(archive)u.searchParams.set('legacy','1');
    return u.href;
  };
  const entry=document.getElementById('qpjb-fixed-preview-link');
  if(legacy){
    if(entry){const a=entry.querySelector('a');a.href=href('quizz-parcours-fixe-preview.html');a.removeAttribute('target');a.textContent='Accéder au nouveau parcours guidé';}
    return;
  }
  // Preserve the existing runtime and its nodes for the free-quiz code, but hide the old guided UI.
  card.hidden=true;
  const section=document.createElement('section');
  section.className='parcours-card';
  section.id='qpjb-fixed-entry';
  section.setAttribute('aria-label','Mon parcours guidé');
  const h=document.createElement('h2');h.textContent='Mon parcours guidé';
  const p=document.createElement('p');p.textContent='65 séances, 13 révisions générales et des révisions personnalisées de tes erreurs.';
  const open=document.createElement('button');open.id='qpjb-fixed-start';open.className='primary';open.type='button';open.textContent='Accéder à mon parcours →';
  const destination=href('quizz-parcours-fixe-preview.html');
  // Warm the destination using browser-managed prefetch so the complete response
  // can enter the HTTP cache. Cancelling a streaming fetch after headers does not.
  let warmed=false;
  const prewarm=()=>{
    if(warmed||navigator.connection?.saveData)return;
    warmed=true;
    const link=document.createElement('link');
    link.rel='prefetch';
    link.as='document';
    link.href=destination;
    document.head.appendChild(link);
  };
  open.addEventListener('pointerenter',prewarm,{once:true});
  open.addEventListener('focus',prewarm,{once:true});
  // Allow the browser to prefetch after the user reaches the guided-quiz entry,
  // including touch-only devices without hover. Respect data-saver settings.
  const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
    if(entries.some(entry=>entry.isIntersecting)){prewarm();observer.disconnect();}
  },{rootMargin:'180px'}):null;
  observer?.observe(section);
  open.onclick=()=>{open.disabled=true;open.textContent='Chargement du parcours…';open.setAttribute('aria-busy','true');if(parent!==window)parent.postMessage({type:'qpjb-quizz-loading-fixed'},location.origin);location.assign(destination);};
  const archive=document.createElement('a');archive.href=href('quizz.html',true);archive.textContent='Ancien parcours : consulter ou exporter ma progression';archive.style.cssText='display:inline-flex;align-items:center;min-height:44px;max-width:100%;';
  const note=document.createElement('p');note.append(archive);
  section.append(h,p,open,note);card.before(section);
  const skip=document.querySelector('.qpjb-quiz-skip');
  const update=()=>{
    section.hidden=document.body.classList.contains('session-mode');
    // Le moteur V37 rétablit #parcours-start à chaque sortie de séance.
    // Ce bouton est masqué dans l'interface V55 : restaurer le vrai raccourci.
    if(skip&&!section.hidden)skip.setAttribute('href','#qpjb-fixed-start');
  };
  new MutationObserver(update).observe(document.body,{attributes:true,attributeFilter:['class']});update();
})();

