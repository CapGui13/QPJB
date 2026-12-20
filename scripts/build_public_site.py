#!/usr/bin/env python3
"""Build a Pages directory from an explicit set of public resources.
The input must be the verified checkout, with its generated catalogue.
Do not copy the source repository or development directories wholesale.
"""
import argparse
import re
import runpy
import base64
import hashlib
import gzip
import io
import json
import shutil
import subprocess
from pathlib import Path, PurePosixPath
from urllib.parse import unquote, urlsplit

ROOT=Path(__file__).resolve().parents[1]
LEGACY={
    "Docs/QPJB_V2_REVUE_PEDAGOGIQUE_INTERACTIVE_19_CAS_HOLD_20261120.html":
        "archives/Docs/QPJB_V2_REVUE_PEDAGOGIQUE_INTERACTIVE_19_CAS_HOLD_20261120.html",
    "index A.html": "archives/site/index A.html",
    "apple-touch-icon.png": "archives/visuels/apple-touch-icon.png",
    "favicon-32.png": "archives/visuels/favicon-32.png",
    "favicon.svg": "archives/visuels/favicon.svg",
    "icon-192.png": "archives/visuels/icon-192.png",
    "icon-512.png": "archives/visuels/icon-512.png",
}
CORE={
    "index.html","quizz.html","quizz-parcours.js","quizz-editorial-s1.js","quizz-prerequis.js","quizz-revisions-v17.js","quizz-auction-notes-v17.js","quizz-session-plan.js","quizz-pedagogie-initiation.js","quizz-pedagogie-intermediaire.js","quizz-pedagogie-avancee.js","parcours-recommandations.js","quizz-apprentissage-concepts.js","quizz-diagnostic-erreurs.js","quizz-remediation.js","quizz-professeur.js",
    "quizz-durable-m1-adaptation.js","quizz-durable-m1-guard.js","quizz-durable-m2-data.js","quizz-durable-m2-remediation.js","quizz-durable-m3-maitrise.js","quizz-durable-m4-transfert.js","quizz-durable-m5-lecons.js","quizz-durable-integration.js","quizz-coherence-m3-prerequis.js","quizz-coherence-m2-ordre.js","quizz-coherence-m5-study.js","quizz-coherence-study-ui.js",
    "service-worker.js","site-update.js","qpjb-design-tokens.css","qpjb-bridge-ui.css",
    "manifest.json","catalogue.json","config.json","site-version.json",
    "QPJB App.png","apple-touch-icon-qpjb.png","qpjb-logo-fixed.svg",
    "preview/v2-eleve/parcours-sef-65-r1.html",
}
# Only the exact runtime resources of the validated V55 are public.
# The other audit files, reports and reconstruction tools remain private to the repository.
V55_RUNTIME={
    "quizz-parcours-fixe-preview.html",
    "qpjb-fixed-engine-v55.js",
    "qpjb-fixed-entry-v55.js",
    "qpjb-fixed-nav-v55.js",
    # Reference segments are build inputs, not public runtime resources.
}
TRAINING={
    "entrainement/index.html","entrainement/qp-training-corrige.html","entrainement/originaux.html",
    "entrainement/training-core.css","entrainement/training-integrated.css",
    "entrainement/training-originals.css","entrainement/training-app.js",
    "entrainement/training-originals.js","entrainement/training-originals-data.js",
    "entrainement/training-originals-integration.js",
    "entrainement/training-data-bootstrap.js","entrainement/training-data-bidding.js",
    "entrainement/training-data-play.js",
    # Keep this public URL for older clients; it is also the generator's source.
    "entrainement/training-data.js",
}
IMAGE_EXT={".png",".jpg",".jpeg",".gif",".webp",".svg",".ico"}
def safe_path(p):
    q=PurePosixPath(p)
    if not p or q.is_absolute() or '..' in q.parts or '\\' in p or str(q)!=p:
        raise ValueError("Unsafe path: "+p)
    return q
def local_url(url):
    u=urlsplit(url)
    if u.scheme or u.netloc or u.query or u.fragment:
        raise ValueError("Not a local catalogue URL: "+url)
    return str(safe_path(unquote(u.path.removeprefix('./'))))
def tracked(root):
    return set(subprocess.check_output(["git","ls-files","-z"],cwd=root)
               .decode("utf-8").rstrip("\0").split("\0"))
def mapping(root):
    paths=tracked(root)
    result={p:p for p in CORE|TRAINING|V55_RUNTIME}
    catalogue=json.loads((root/"catalogue.json").read_text(encoding="utf-8"))
    expected_pbn=set()
    for folder in catalogue["seances"]:
        for f in folder["fichiers"]:
            p=local_url(f["download_url"])
            if PurePosixPath(p).suffix.lower()!=".pbn" or PurePosixPath(p).parent.as_posix()!=folder["folder"]:
                raise ValueError("Unexpected PBN path: "+p)
            expected_pbn.add(p)
    actual_pbn={p for p in paths if PurePosixPath(p).suffix.lower()==".pbn"}
    if expected_pbn!=actual_pbn:
        raise ValueError("Catalogue PBN mismatch: "+str(expected_pbn^actual_pbn))
    expected_docs={local_url(f["url"]) for f in catalogue["images"]}
    actual_docs={p for p in paths if PurePosixPath(p).parent==PurePosixPath("Docs")
                 and PurePosixPath(p).suffix.lower() in IMAGE_EXT}
    if expected_docs!=actual_docs:
        raise ValueError("Catalogue images mismatch: "+str(expected_docs^actual_docs))
    for p in expected_pbn|expected_docs:
        result[p]=p
    for p in paths:
        q=PurePosixPath(p)
        if q.suffix.lower() in IMAGE_EXT and (q.parent==PurePosixPath("launch")
                or q.parent==PurePosixPath("entrainement/assets")):
            result[p]=p
    for dst,src in LEGACY.items():
        if dst in result:
            raise ValueError("Alias conflicts with public source: "+dst)
        result[dst]=src
    for dst,src in result.items():
        safe_path(dst);safe_path(src)
        if src not in paths or not (root/src).is_file() or (root/src).is_symlink():
            raise ValueError("Missing or unsafe public source: "+src)
        if any(part.startswith('.') for part in PurePosixPath(dst).parts):
            raise ValueError("Hidden public source: "+dst)
    return result
def compile_quizz(root):
    """Keep the original script execution order without 27 blocking network requests."""
    source=(root/"quizz.html").read_text(encoding="utf-8")
    pattern=r'<script src="\./([^"?]+)(?:\?[^"]*)?"></script>'
    def inline(match):
        name=match.group(1)
        if name not in CORE|V55_RUNTIME or not name.endswith(".js"):
            raise ValueError("Unexpected quiz script: "+name)
        code=(root/name).read_text(encoding="utf-8")
        if re.search(r"</script",code,re.IGNORECASE):
            raise ValueError("Unsafe inline script: "+name)
        return "<script>\n"+code+"\n</script>"
    result,count=re.subn(pattern,inline,source)
    if count!=27:
        raise ValueError("Unexpected number of quiz dependencies: "+str(count))
    return result.encode("utf-8")

def compile_v55(root, *, packed=True):
    """Assemble the validated candidate at build time, never in the browser."""
    raw=b"".join((root/f"audit/v55-preview/parts/{i:02}.txt").read_bytes() for i in range(14))
    expected="2f8d7f1770ee9c48d406479ec85213c33ca1d97e561994ef8bc1c1c5181c605e"
    if len(raw)!=12443538 or hashlib.sha256(raw).hexdigest()!=expected:
        raise ValueError("V55 reference payload integrity failure")
    html=raw.decode("utf-8")
    a=html.index("function createFixedEngine(program, cards) {")
    b=html.index("const fixedData=JSON.parse(document.getElementById('fixed-data').textContent);",a)
    script=html.rindex("<script>",0,a)
    if "</script>" in html[script:a]:
        raise ValueError("Unexpected V55 script boundary")
    engine=html[a:b].encode("utf-8")
    if engine!=(root/"qpjb-fixed-engine-v55.js").read_bytes():
        raise ValueError("V55 engine integrity failure")
    sri=base64.b64encode(hashlib.sha256(engine).digest()).decode("ascii")
    tag=f'<script src="./qpjb-fixed-engine-v55.js?v=55-fast1" integrity="sha256-{sri}"></script>\n'
    modular=html[:script]+tag+html[script:a]+html[b:]
    end=modular.rindex("</body></html>")
    if modular[end+len("</body></html>"):].strip():
        raise ValueError("Unexpected V55 document ending")
    nav='<script src="./qpjb-fixed-nav-v55.js?v=55-fast1"></script>'
    result=modular[:end]+nav+modular[end:]
    # Reversibility: only the verified externalisation and navigation tag differ.
    inverse=result.replace(nav,"",1).replace(tag,"",1)
    inverse=inverse[:a]+engine.decode("utf-8")+inverse[a:]
    if inverse.encode("utf-8")!=raw:
        raise ValueError("V55 compilation changed reference content")
    # Explicit UI-only correction after verifying the pristine reference and reversible extraction.
    # Publish the approved title immediately; the immutable candidate banner must
    # never flash while its external engine and navigation script are loading.
    old_title="<title>QPJB V55 — candidat non homologué</title>"
    candidate_banner=r'<div id="qpjb-build-identification"[^>]*>QPJB V55 — ESSAI ISOLÉ — NON HOMOLOGUÉ</div>'
    if result.count(old_title)!=1 or len(re.findall(candidate_banner,result))!=1:
        raise ValueError("Unexpected V55 candidate identification")
    result=result.replace(old_title,"<title>QPJB — Parcours guidé V55</title>",1)
    result=re.sub(candidate_banner,"",result,count=1)
    old_parser="function normalizeBid(input){\n const raw=String(input||'').trim();if(!raw)return null;\n const value=raw.normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').replace(/œ/gi,'oe').toUpperCase().replace(/[\\s.'’_\\-]/g,'');\n if(['P','PAS','PASS','PASSE'].includes(value))return 'Passe';\n if(['X','DBL','DOUBLE','CONTRE','CTRE'].includes(value))return 'Contre';\n if(['XX','RDBL','REDOUBLE','SURCONTRE'].includes(value))return 'Surcontre';\n const m=value.match(/^([1-7])(.+)$/);if(!m)return null;\n const aliases={'♣':'♣',T:'♣',TREFLE:'♣',TREFLES:'♣',CLUB:'♣',CLUBS:'♣','♦':'♦',K:'♦',D:'♦',CARREAU:'♦',CARREAUX:'♦',DIAMOND:'♦',DIAMONDS:'♦','♥':'♥',C:'♥',H:'♥',COEUR:'♥',COEURS:'♥',HEART:'♥',HEARTS:'♥','♠':'♠',P:'♠',S:'♠',PIQUE:'♠',PIQUES:'♠',SPADE:'♠',SPADES:'♠',SA:'SA',NT:'SA',SANSATOUT:'SA',SANSATOUTS:'SA',NOTRUMP:'SA'};\n const suit=aliases[m[2]];return suit?m[1]+suit:null;\n}\n"
    french_parser="function normalizeBid(input){\n const raw=String(input||'').trim();if(!raw)return null;\n const value=raw.normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').replace(/œ/gi,'oe').toUpperCase().replace(/[\\s.'’_\\-]/g,'');\n if(['P','PAS','PASSE'].includes(value))return 'Passe';\n if(['X','CONTRE','CTRE'].includes(value))return 'Contre';\n if(['XX','SURCONTRE'].includes(value))return 'Surcontre';\n const m=value.match(/^([1-7])(.+)$/);if(!m)return null;\n const aliases={'♣':'♣',T:'♣',TREFLE:'♣',TREFLES:'♣','♦':'♦',K:'♦',CARREAU:'♦',CARREAUX:'♦','♥':'♥',C:'♥',COEUR:'♥',COEURS:'♥','♠':'♠',P:'♠',PIQUE:'♠',PIQUES:'♠',SA:'SA',SANSATOUT:'SA',SANSATOUTS:'SA'};\n const suit=aliases[m[2]];return suit?m[1]+suit:null;\n}\n"
    if result.count(old_parser)!=1:
        raise ValueError("Unexpected V55 keyboard parser")
    result=result.replace(old_parser,french_parser,1)
    # Summary categories must be exclusive, as in the journal/dashboard.
    # A correct QCM after an incorrect free bid is an error, not also a success.
    old_summary_count="fixedSave();const f=fixedEngine.facts(fixedState),outcomes=Object.values(sessionResults),ind=outcomes.filter(r=>r.result==='correct'&&!r.assisted&&!r.hadFreeError).length,help=outcomes.filter(r=>r.result==='correct'&&r.assisted).length,wrong=outcomes.filter(r=>r.result==='wrong'||r.hadFreeError).length;"
    new_summary_count="fixedSave();const f=fixedEngine.facts(fixedState),outcomes=a.answers.map(r=>fixedEngine.outcome(r)),ind=outcomes.filter(r=>r==='correct').length,help=outcomes.filter(r=>r==='help').length,wrong=outcomes.filter(r=>r==='wrong').length,skipped=outcomes.filter(r=>r==='skip').length;"
    old_summary_row="<div><dt>Erreurs (première enchère comprise)</dt><dd>${wrong}</dd></div></dl><p>${f.pending.length} carte(s) en erreur.</p>"
    new_summary_row="<div><dt>Erreurs (première enchère comprise)</dt><dd>${wrong}</dd></div><div><dt>Passées</dt><dd>${skipped}</dd></div></dl><p>${f.pending.length} carte(s) en erreur.</p>"
    if result.count(old_summary_count)!=1 or result.count(old_summary_row)!=1:
        raise ValueError("Unexpected V55 summary structure")
    result=result.replace(old_summary_count,new_summary_count,1).replace(old_summary_row,new_summary_row,1)
    # Apply the same UI changes to the actual published HTML.
    ui_edits = [[" <p id='bid-key-help' class='bid-key-help' role='status'>Choisis un palier puis une couleur, ou une action.</p>\n <button type='button' id='bid-key-close' class='bid-key-close'>Terminé</button>",""],["   $('bid-key-close').onclick=()=>setBidKeyboardOpen(false);",""],["return `<button type='button' id='bid-key-toggle' class='bid-key-toggle' aria-controls='bid-keypad' aria-expanded='false'>♠ Clavier bridge</button>","return `<div class='quiz-bid-actions'><button type='button' id='bid-key-toggle' class='bid-key-toggle' aria-controls='bid-keypad' aria-expanded='false'>♠ Clavier bridge</button><button type='button' id='show-choices' class='free-reveal'>Voir les 4 propositions</button></div>"],["<button type=\"button\" id=\"show-choices\" class=\"free-reveal\">Voir les 4 propositions</button></form>`:'';","</form>`:!answered&&displayChoices?`<div class=\"quiz-bid-actions\"><button type=\"button\" class=\"bid-key-toggle\" disabled>♠ Clavier bridge</button><button type=\"button\" class=\"free-reveal\" disabled>Voir les 4 propositions</button></div>`:'';"],["     if(delta>0)page.scrollBy({top:delta,behavior:reduceMotion?'instant':'smooth'});","     if(delta>0)page.scrollBy({top:delta,behavior:reduceMotion?'instant':'smooth'});\n     setTimeout(()=>{if(token!==bidKeyboardMotionToken||!bidKeyboardOpen)return;const nav=$('next')?.closest('.nextrow');if(!nav)return;let offset=0;try{if(page!==window)offset=window.frameElement.getBoundingClientRect().top}catch(_){}const d=nav.getBoundingClientRect().bottom+offset-page.innerHeight+16;if(d>2)page.scrollBy({top:d,behavior:reduceMotion?'instant':'smooth'});},550);"],["let bidKeyboardMotionToken=0;","let bidKeyboardMotionToken=0, bidKeyboardScrollOrigin=null;"],[" const token=++bidKeyboardMotionToken;\n bidKeyboardOpen=Boolean(open);"," const token=++bidKeyboardMotionToken;\n if(open&&!bidKeyboardOpen){let page=window;try{if(quizParentScroll)page=window.parent}catch(_){}bidKeyboardScrollOrigin={page,top:page.scrollY};}\n bidKeyboardOpen=Boolean(open);"],["   if(afterClose)afterClose();\n };","   if(afterClose)afterClose();\n   else if(bidKeyboardScrollOrigin){const {page,top}=bidKeyboardScrollOrigin;requestAnimationFrame(()=>requestAnimationFrame(()=>{if(token===bidKeyboardMotionToken&&!bidKeyboardOpen)page.scrollTo({top,behavior:reduceMotion?'instant':'smooth'})}));}\n   bidKeyboardScrollOrigin=null;\n };"],[" if(answered)return;\n const stage=stageAt(position),bid=normalizeBid(stage.draft);"," if(answered||stageAt(position).choicesShown)return;\n const stage=stageAt(position),bid=normalizeBid(stage.draft);"],["function showChoices(){if(answered)return;const stage=stageAt(position);stage.choicesShown=true;stage.error='';","function showChoices(){if(answered)return;const stage=stageAt(position);stage.choicesShown=true;stage.error='';\n if(sessionType==='fixed'){try{localStorage.setItem(fixedRevealKey(),'1')}catch(_){}}"],["function fixedStart(kind='main'){","function fixedRevealKey(){const a=fixedState.active;return fixedKey+':revealed:'+JSON.stringify([fixedState.history.length,a.kind,a.ids,position]);}\nfunction fixedStart(kind='main'){"],[" fixedSave();enterSession();render();focusQuizQuestion();"," try{if(!answered&&localStorage.getItem(fixedRevealKey())==='1')stageAt(position).choicesShown=true}catch(_){}\n fixedSave();enterSession();render();focusQuizQuestion();"],[" fixedSave();\n}\nfunction fixedFinish(){"," try{localStorage.removeItem(fixedRevealKey())}catch(_){}\n fixedSave();\n}\nfunction fixedFinish(){"]]
    for before, after in ui_edits:
        if result.count(before)!=1:
            raise ValueError("Unexpected V55 UI patch target: "+before[:100])
        result=result.replace(before,after,1)
    result=result.replace("</head>","<style>.quiz-bid-actions{display:grid;grid-template-columns:2fr 3fr;gap:8px;margin:0}.quiz-bid-actions button{width:100%;min-width:0;min-height:44px;align-self:stretch;font-size:13px;border-radius:12px}.quiz-bid-actions button:disabled{opacity:.45;cursor:default}@media(min-width:768px) and (pointer:fine){body.session-mode .app-shell{padding-bottom:12px}}</style>"+"</head>",1)
    motion_edits = [["     // Mesurer la hauteur finale, et non le clavier encore replié.\n     let page=window,bottom=keypad.getBoundingClientRect().top+keypad.scrollHeight+14;\n     try{\n       if(quizEmbedded&&window.parent.matchMedia('(min-width: 768px) and (pointer: fine)').matches){\n         page=window.parent;bottom+=window.frameElement.getBoundingClientRect().top;\n       }\n     }catch(_){}\n     const viewport=page===window&&window.visualViewport?window.visualViewport.height:page.innerHeight;\n     const delta=Math.max(0,Math.round(bottom-viewport));\n     if(delta>0)page.scrollBy({top:delta,behavior:reduceMotion?'instant':'smooth'});\n     setTimeout(()=>{if(token!==bidKeyboardMotionToken||!bidKeyboardOpen)return;const nav=$('next')?.closest('.nextrow');if(!nav)return;let offset=0;try{if(page!==window)offset=window.frameElement.getBoundingClientRect().top}catch(_){}const d=nav.getBoundingClientRect().bottom+offset-page.innerHeight+16;if(d>2)page.scrollBy({top:d,behavior:reduceMotion?'instant':'smooth'});},550);","     // Follow the growing layout and iframe height in one continuous motion.\n     let page=window;try{if(quizParentScroll)page=window.parent}catch(_){}\n     const nav=$('next')?.closest('.nextrow')||keypad;\n     const start=performance.now();\n     const follow=now=>{\n       if(token!==bidKeyboardMotionToken||!bidKeyboardOpen||!keypad.isConnected)return;\n       let offset=0;try{if(page!==window)offset=window.frameElement.getBoundingClientRect().top}catch(_){}\n       const viewport=page===window&&window.visualViewport?window.visualViewport.height:page.innerHeight;\n       const delta=nav.getBoundingClientRect().bottom+offset-viewport+16;\n       if(delta>1)page.scrollBy({top:delta,behavior:'instant'});\n       if(!reduceMotion&&now-start<360)requestAnimationFrame(follow);\n     };\n     follow(start);"],["else timer=setTimeout(complete,540)","else timer=setTimeout(complete,340)"],["function showChoices(){","function transitionToChoices(){\n const old=$('bid-keypad'),body=$('body'),reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;\n const before=body.getBoundingClientRect().height;\n ++bidKeyboardMotionToken;bidKeyboardOpen=false;bidKeyboardScrollOrigin=null;\n renderChoicesWithFocus();\n if(!reduce&&old&&body.animate){\n   const after=body.getBoundingClientRect().height;\n   if(Math.abs(before-after)>1)body.animate([{minHeight:before+'px'},{minHeight:after+'px'}],{duration:280,easing:'cubic-bezier(.22,1,.36,1)'});\n }\n quizReportHeight();\n}\nfunction showChoices(){"],["if(bidKeyboardOpen&&$('bid-keypad'))setBidKeyboardOpen(false,renderChoicesWithFocus);\n else renderChoicesWithFocus();","transitionToChoices();"],["if(!level){if(help)help.textContent='Choisis d’abord un chiffre de 1 à 7.';return}","if(!level){const keys=$('bid-keypad')?.querySelectorAll('[data-bid-key]');keys?.forEach(btn=>{if(/^[1-7]$/.test(btn.dataset.bidKey)){btn.classList.add('bid-key-invalid');setTimeout(()=>btn.classList.remove('bid-key-invalid'),350)}});return}"]]
    for before, after in motion_edits:
        if before not in result:
            raise ValueError("Unexpected V55 motion target: "+before[:100])
        result=result.replace(before,after)
    result=result.replace("</head>","<style>.quiz-bid-actions button{background:#43344f;color:#f6ebff;border:1px solid #8e72a5;font:750 13px var(--qpjb-font-ui);padding:6px 10px}.quiz-bid-actions button:not(:disabled):hover{background:#554062}.quiz-bid-actions button:disabled{background:#43344f;opacity:.45}.bid-keypad{transition-duration:.28s,.22s,.28s,.28s,.28s}.bid-keypad .bid-key-invalid{outline:2px solid #e6a66b;outline-offset:-2px}</style>"+"</head>",1)
    preference_edits = [["let bidKeyboardOpen=false;","let bidKeyboardOpen=false,bidKeyboardPreferred=false;"],["function enterSession(){","function enterSession(){\n bidKeyboardPreferred=false;"],["$('bid-key-toggle').onclick=()=>setBidKeyboardOpen(!bidKeyboardOpen);","$('bid-key-toggle').onclick=()=>{bidKeyboardPreferred=!bidKeyboardOpen;setBidKeyboardOpen(bidKeyboardPreferred)};"],["if(isTouch)setBidKeyboardOpen(true)","if(isTouch){bidKeyboardPreferred=true;setBidKeyboardOpen(true)}"],["setBidKeyboardOpen(bidKeyboardOpen);","setBidKeyboardOpen(bidKeyboardPreferred);"],["else if(bidKeyboardScrollOrigin){const {page,top}=bidKeyboardScrollOrigin;requestAnimationFrame(()=>requestAnimationFrame(()=>{if(token===bidKeyboardMotionToken&&!bidKeyboardOpen)page.scrollTo({top,behavior:reduceMotion?'instant':'smooth'})}));}",""],[" closing.classList.remove('is-open');"," closing.classList.remove('is-open');"]]
    for before, after in preference_edits:
        if before not in result:
            raise ValueError("Unexpected V55 keypad preference target: "+before[:100])
        result=result.replace(before,after)
    unified_motion_edits = [["function revealQuizFeedback(){\n const feedback=$('answer-feedback'),next=$('next');\n if(!feedback||!next)return;\n feedback.focus({preventScroll:true});\n quizReportHeight();\n const reveal=()=>{\n   if($('next')!==next||next.disabled)return;\n   let page=window,rect=next.getBoundingClientRect(),offset=0;\n   try{if(quizParentScroll){page=window.parent;offset=window.frameElement.getBoundingClientRect().top;}}catch(_){}\n   const bottom=rect.bottom+offset,top=rect.top+offset;\n   const distance=bottom>page.innerHeight-24?bottom-page.innerHeight+24:top<0?top-24:0;\n   if(Math.abs(distance)>2)page.scrollBy({top:distance,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});\n };\n requestAnimationFrame(()=>requestAnimationFrame(()=>{reveal();setTimeout(reveal,550);}));\n}","function quizFollowTarget(target, duration=320){\n const token=++bidKeyboardMotionToken;\n const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;\n const start=performance.now();\n const tick=now=>{\n   if(token!==bidKeyboardMotionToken||!target?.isConnected)return;\n   quizReportHeight();\n   let page=window,offset=0;\n   try{if(quizParentScroll){page=window.parent;offset=window.frameElement.getBoundingClientRect().top}}catch(_){}\n   const viewport=page===window&&window.visualViewport?window.visualViewport.height:page.innerHeight;\n   const delta=target.getBoundingClientRect().bottom+offset-viewport+16;\n   if(delta>2)page.scrollBy({top:reduced?delta:Math.min(delta,Math.max(3,delta*.22)),behavior:'instant'});\n   if(!reduced&&now-start<duration)requestAnimationFrame(tick);\n };\n requestAnimationFrame(tick);\n}\nfunction revealQuizFeedback(){\n const feedback=$('answer-feedback'),next=$('next');\n if(!feedback||!next)return;\n feedback.focus({preventScroll:true});\n quizFollowTarget(next,420);\n}"],["function transitionToChoices(){\n const old=$('bid-keypad'),body=$('body'),reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;\n const before=body.getBoundingClientRect().height;\n ++bidKeyboardMotionToken;bidKeyboardOpen=false;bidKeyboardScrollOrigin=null;\n renderChoicesWithFocus();\n if(!reduce&&old&&body.animate){\n   const after=body.getBoundingClientRect().height;\n   if(Math.abs(before-after)>1)body.animate([{minHeight:before+'px'},{minHeight:after+'px'}],{duration:280,easing:'cubic-bezier(.22,1,.36,1)'});\n }\n quizReportHeight();\n}\n","function quizReplaceContent(renderContent,target){\n const body=$('body'),reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;\n // A collapsed keypad may retain a minimum height to protect scroll position.\n // Release that reservation when replacing the question content.\n body.style.minHeight='';\n const before=body.getBoundingClientRect().height;\n ++bidKeyboardMotionToken;bidKeyboardOpen=false;bidKeyboardScrollOrigin=null;\n body.getAnimations?.().forEach(a=>a.cancel());\n renderContent();\n const after=body.getBoundingClientRect().height;\n if(!reduced&&body.animate&&Math.abs(before-after)>1){\n   body.animate([{height:before+'px'},{height:after+'px'}],{duration:280,easing:'cubic-bezier(.22,1,.36,1)'});\n }\n quizReportHeight();\n const node=target?.();if(node)quizFollowTarget(node,420);\n}\nfunction transitionToChoices(){\n quizReplaceContent(renderChoicesWithFocus,()=>$('answers'));\n}\n"],["if(bidKeyboardOpen&&$('bid-keypad'))setBidKeyboardOpen(false,finish);\n else finish();","quizReplaceContent(finish,()=>$('next'));"],["setBidKeyboardOpen(bidKeyboardPreferred);","if(bidKeyboardPreferred){bidKeyboardOpen=true;const keypad=$('bid-keypad');keypad.hidden=false;keypad.classList.add('is-open');keypad.style.setProperty('--bid-keypad-open-height','none');$('bid-key-toggle').setAttribute('aria-expanded','true');field.setAttribute('aria-expanded','true');}else setBidKeyboardOpen(false);"],["render();$('free-answer')?.focus();return","render();$('free-answer')?.focus({preventScroll:true});return"],[" closing.classList.remove('is-open');"," closing.style.setProperty('--bid-keypad-open-height',Math.ceil(closing.getBoundingClientRect().height)+'px');\n void closing.offsetHeight;\n closing.classList.remove('is-open');"]]
    for before, after in unified_motion_edits:
        if before not in result:
            raise ValueError("Unexpected V55 unified motion target: "+before[:100])
        result=result.replace(before,after,1)
    result=result.replace(" closing.classList.remove('is-open');"," closing.classList.remove('is-open');\n if(!reduceMotion){\n   const sync=()=>{if(token!==bidKeyboardMotionToken||finished||!closing.isConnected)return;quizReportHeight();requestAnimationFrame(sync)};\n   requestAnimationFrame(sync);\n }",1)
    result=result.replace("</head>","<style>.free-answer-form{gap:0}.free-answer-form>*+*{margin-top:9px}.free-answer-form>.bid-keypad{flex:none;min-height:0;margin-top:0;transition-property:max-height,opacity,transform,padding,border-width,margin-top;transition-duration:.28s,.22s,.28s,.28s,.28s,.28s}.free-answer-form>.bid-keypad.is-open{margin-top:9px}.free-answer-form>.bid-keypad[hidden]{display:none!important}.free-answer-form>.bid-keypad:not(.is-open){min-height:0;max-height:0}.free-answer-form>.bid-keypad:not(.is-open)+*{margin-top:9px}</style>"+"</head>",1)
    result=result.replace("quizScrollTo(0);focusQuizQuestion();","quizScrollTo(0);focusQuizQuestion();\n   if(bidKeyboardPreferred&&$('bid-keypad')?.classList.contains('is-open'))quizFollowTarget($('next')?.closest('.nextrow')||$('bid-keypad'),500);",1)
    if not packed:
        result=result.replace("</head>","<style>html.qpjb-fixed-boot body{visibility:hidden}html.qpjb-fixed-boot:after{content:'Chargement du parcours…';position:fixed;inset:0;display:grid;place-items:center;color:#e5d4f4;font:600 14px system-ui;pointer-events:none}</style><script>document.documentElement.classList.add('qpjb-fixed-boot');window.addEventListener('DOMContentLoaded',()=>document.documentElement.classList.remove('qpjb-fixed-boot'),{once:true})</script></head>",1)
    result=result.replace("   const sync=()=>{if(token!==bidKeyboardMotionToken||finished||!closing.isConnected)return;quizReportHeight();requestAnimationFrame(sync)};\n   requestAnimationFrame(sync);","   let page=window,frame=null;\n   try{if(quizParentScroll){page=window.parent;frame=window.frameElement}}catch(_){}\n   const initialY=page.scrollY,initialHeight=closing.getBoundingClientRect().height+9;\n   const sync=()=>{\n     if(token!==bidKeyboardMotionToken||!closing.isConnected)return;\n     const remaining=finished?0:closing.getBoundingClientRect().height+parseFloat(getComputedStyle(closing).marginTop||0);\n     if(frame){\n       const shell=document.querySelector('.app-shell');\n       if(shell)frame.style.height=Math.max(page.innerHeight,Math.ceil(shell.getBoundingClientRect().bottom+window.scrollY)+2)+'px';\n     }\n     if(!afterClose)page.scrollTo({top:Math.max(0,initialY-Math.max(0,initialHeight-remaining)),behavior:'instant'});\n     quizReportHeight();\n     if(!finished)requestAnimationFrame(sync);\n   };\n   requestAnimationFrame(sync);",1)
    # Shared motion policy: one frame loop, no direct parent iframe writes.
    motion_start=result.index("function setBidKeyboardOpen(")
    motion_end=result.index("function pressBidKey(",motion_start)
    result=result[:motion_start]+"function setBidKeyboardOpen(open,afterClose){\n const token=++bidKeyboardMotionToken;\n bidKeyboardOpen=Boolean(open);\n const keypad=$('bid-keypad'),toggle=$('bid-key-toggle'),input=$('free-answer');\n if(!keypad){if(!open&&afterClose)afterClose();return}\n const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;\n toggle?.setAttribute('aria-expanded',String(bidKeyboardOpen));\n input?.setAttribute('aria-expanded',String(bidKeyboardOpen));\n if(!open&&keypad.hidden){if(afterClose)afterClose();return}\n const current=keypad.hidden?0:keypad.getBoundingClientRect().height;\n // The keypad itself animates the document extent. Never leave a minimum-height spacer behind.\n const shell=$('body');if(shell)shell.style.minHeight='';\n if(!open&&keypad.contains(document.activeElement))toggle?.focus({preventScroll:true});\n keypad.hidden=false;\n keypad.style.setProperty('--bid-keypad-open-height',Math.ceil(open?keypad.scrollHeight+22:current)+'px');\n void keypad.offsetHeight;\n keypad.classList.toggle('is-open',Boolean(open));\n const start=performance.now();\n const tick=now=>{\n   if(token!==bidKeyboardMotionToken||!keypad.isConnected)return;\n   quizReportHeight();\n   if(open){\n     let page=window,offset=0;\n     try{if(quizParentScroll){page=window.parent;offset=window.frameElement.getBoundingClientRect().top}}catch(_){}\n     const nav=$('next')?.closest('.nextrow')||keypad;\n     const delta=nav.getBoundingClientRect().bottom+offset-(page.visualViewport?.height||page.innerHeight)+16;\n     if(delta>2)page.scrollBy({top:reduced?delta:Math.min(delta,12),behavior:'instant'});\n   }\n   if(!reduced&&now-start<360){requestAnimationFrame(tick);return}\n   if(!open){keypad.hidden=true;bidKeyboardScrollOrigin=null;if(afterClose)afterClose()}\n   quizReportHeight();\n };\n requestAnimationFrame(tick);\n}\n"+result[motion_end:]
    result=result.replace("</head>","<style>html,body{overflow-anchor:none}.free-answer-form>.bid-keypad{transition-timing-function:ease-in-out!important}</style></head>",1)
    result=result.replace("Math.min(delta,Math.max(3,delta*.22))","Math.min(delta,12)").replace("now-start<duration","now-start<duration+160")
    start=result.index("function quizReplaceContent(")
    end=result.index("function transitionToChoices(",start)
    result=result[:start]+"function quizReplaceContent(renderContent,target){\n const body=$('body'),reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;\n body.style.minHeight='';\n const before=body.getBoundingClientRect().height;\n ++bidKeyboardMotionToken;bidKeyboardOpen=false;bidKeyboardScrollOrigin=null;\n body.getAnimations?.().forEach(a=>a.cancel());\n renderContent();\n const after=body.getBoundingClientRect().height;\n if(!reduced&&body.animate&&Math.abs(before-after)>1){\n   body.animate([{minHeight:before+'px'},{minHeight:after+'px'}],{duration:280,easing:'ease-in-out'});\n }\n quizReportHeight();\n const node=target?.();if(node)quizFollowTarget(node,420);\n}\n"+result[end:]
    if packed:
        # Notify the parent only after the compressed runtime and navigation are ready.
        ready="window.parent.postMessage({type:'qpjb-quizz-ready'},location.origin);"
        if result.count(ready)!=1:
            raise ValueError('Unexpected V55 ready signal')
        result=result.replace(ready,'',1)
        return pack_v55(result)
    return result.encode("utf-8")


def pack_v55(html):
    """Lossless gzip of the contiguous V55 runtime, including historical data.

    Keep JSON and JS sources byte-for-byte, execute classic scripts in their
    original order (including the SRI-protected engine). No extra data request
    or change to localStorage keys; the service worker caches the same URL.
    """
    start = html.index('<script id="training-data" type="application/json">')
    end = html.rindex('</body></html>')
    original = html[start:end]
    pattern = r'<script([^>]*)>([\s\S]*?)</script>'
    matches = list(re.finditer(pattern, original))
    if len(matches) != 31 or re.sub(pattern, '', original).strip():
        raise ValueError('Unexpected V55 runtime script layout')
    payload = []
    for match in matches:
        attrs = dict(re.findall(r'([\w-]+)="([^"]*)"', match[1]))
        if set(attrs) - {'id', 'type', 'src', 'integrity'}:
            raise ValueError('Unsupported V55 runtime attribute')
        if ''.join(' '+k+'="'+v+'"' for k,v in attrs.items()) != match[1]:
            raise ValueError('Unrecognised V55 script attribute syntax')
        payload.append([attrs, match[2]])
    data = json.dumps(payload, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
    compressed = gzip.compress(data, compresslevel=9, mtime=0)
    if json.loads(gzip.decompress(compressed)) != payload:
        raise ValueError('V55 gzip round-trip failed')
    encoded = base64.b64encode(compressed).decode('ascii')
    boot = """<style>html.qpjb-fixed-boot body{visibility:hidden}html.qpjb-fixed-boot:after{content:'Chargement du parcours…';position:fixed;inset:0;display:grid;place-items:center;color:#e5d4f4;font:600 14px system-ui;pointer-events:none}html.qpjb-fixed-boot{overflow:hidden!important}</style><script>document.documentElement.classList.add('qpjb-fixed-boot')</script>"""
    loader = """<script>(async()=>{
      const marker=document.getElementById('qpjb-packed-runtime');
      try {
        const bytes=Uint8Array.from(atob(marker.textContent),c=>c.charCodeAt(0));
        const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
        const scripts=JSON.parse(await new Response(stream).text());
        for(const [attrs,source] of scripts){
          const node=document.createElement('script');
          for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value);
          node.textContent=source;
          if(attrs.src){await new Promise((ok,fail)=>{node.onload=ok;node.onerror=()=>fail(new Error(attrs.src));marker.before(node)});}
          else marker.before(node);
        }
        if(!window.QPJBFixedPilot)throw new Error('Initialisation V55 incomplète');
        marker.remove();document.documentElement.classList.remove('qpjb-fixed-boot');
        performance.mark('qpjb-v55-ready');
        if(parent!==window)parent.postMessage({type:'qpjb-quizz-ready'},location.origin);
      }catch(error){
        console.error('QPJB V55 runtime',error);
        document.documentElement.classList.remove('qpjb-fixed-boot');
        const box=document.createElement('section');box.setAttribute('role','alert');
        box.style.cssText='max-width:520px;margin:2rem auto;padding:1rem';
        box.textContent='Impossible de charger le parcours. Tes sauvegardes sont intactes. Réessaie avec un navigateur récent.';
        const retry=document.createElement('button');retry.textContent='Réessayer';retry.onclick=()=>location.reload();box.append(retry);
        document.body.replaceChildren(box);
      }
    })()</script>"""
    result=html[:start]+'<script type="application/octet-stream" id="qpjb-packed-runtime">'+encoded+'</script>'+loader+html[end:]
    result=result.replace('</head>',boot+'</head>',1).encode('utf-8')
    before=len(html.encode('utf-8'))
    if len(result)>before*.4:
        raise ValueError('V55 packed size regression')
    print(f'V55_PACKED: {before} -> {len(result)} bytes; full runtime round-trip verified')
    return result

def build_thumbnails(root, out):
    """Generate only content-addressed derivatives of the verified public documents."""
    from PIL import Image, ImageOps
    catalogue = json.loads((root / "catalogue.json").read_text(encoding="utf-8"))
    generated = set()
    for entry in catalogue["images"]:
        if "thumb" not in entry:
            continue
        source = root / local_url(entry["url"])
        digest = hashlib.sha256(source.read_bytes()).hexdigest()
        relative = local_url(entry["thumb"])
        if relative != "media/thumbs/v1-" + digest + ".webp":
            raise ValueError("Invalid thumbnail identity: " + relative)
        target = out / relative
        target.parent.mkdir(parents=True, exist_ok=True)
        if relative not in generated:
            with Image.open(source) as image:
                # Match object-fit:cover and preserve the original document for zoom.
                thumb = ImageOps.fit(ImageOps.exif_transpose(image).convert("RGB"),
                                     (270, 270), Image.Resampling.LANCZOS)
                thumb.save(target, "WEBP", quality=83, method=6)
            generated.add(relative)
    print("DOCUMENT_THUMBS:", len(generated), "files;",
          sum((out / p).stat().st_size for p in generated), "bytes")
    return generated

def build_splash(root, out):
    """Precompute the original browser canvas operation, including its centering."""
    from PIL import Image
    with Image.open(root / "QPJB App.png") as original:
        ratio = min(1, 700 / max(original.size))
        w, h = (max(1, int(n * ratio + .5)) for n in original.size)
        image = original.convert("RGB").resize((w,h), Image.Resampling.BILINEAR)
    bg = image.getpixel((0,0))
    fg = (94,37,157)
    if any(a == b for a,b in zip(bg,fg)):
        raise ValueError("Invalid splash source background")
    alpha = Image.new("L", (w,h))
    values = []
    for pixel in image.getdata():
        a = max(0, min(1, sum((b-p)/(b-f) for b,p,f in zip(bg,pixel,fg))/3))
        values.append(0 if a < .015 else int(a*255+.5))
    alpha.putdata(values)
    bounds = alpha.point(lambda a: 255 if a >= 105 else 0).getbbox()
    if not bounds:
        raise ValueError("Empty splash logo")
    x0,y0,x1,y1 = bounds
    def layer(color):
        rgba = Image.new("RGBA", (w,h), (*color,255))
        rgba.putalpha(alpha)
        buffer = io.BytesIO()
        rgba.save(buffer,"PNG",optimize=True)
        return "data:image/png;base64,"+base64.b64encode(buffer.getvalue()).decode("ascii")
    payload = {
        "background": list(bg), "x": round((w-x0-x1+1)/(2*w)*100,2),
        "y": round((h-y0-y1+1)/(2*h)*100,2),
        "purple": layer(fg), "blue": layer((91,147,210))
    }
    source = (root / "QPJB App.png").read_bytes()
    blob = hashlib.sha1(f"blob {len(source)}\0".encode()+source).hexdigest()
    relative = "media/splash/v1-" + blob + ".js"
    if "./"+relative not in (root/"index.html").read_text(encoding="utf-8"):
        raise ValueError("Update the versioned splash path in index.html for the new source")
    target = out / relative
    target.parent.mkdir(parents=True,exist_ok=True)
    target.write_text("window.QPJB_SPLASH_V1="+json.dumps(payload,separators=(",",":"))+";\n",encoding="ascii")
    print("SPLASH_PRECOMPUTED:",target.stat().st_size,"bytes; background",bg,"offsets",payload["x"],payload["y"])
    return {relative}

def build(root,out):
    root=root.resolve();out=out.resolve()
    if out==root or out in root.parents or out.exists():
        raise ValueError("Output must be a new directory outside the source root or a new subdirectory")
    files=mapping(root)
    out.mkdir(parents=True)
    for dst,src in sorted(files.items()):
        target=out/dst
        target.parent.mkdir(parents=True,exist_ok=True)
        if dst=="quizz.html":
            target.write_bytes(compile_quizz(root))
        elif dst=="quizz-parcours-fixe-preview.html":
            target.write_bytes(compile_v55(root))
        else:
            shutil.copyfile(root/src,target)
    generated = build_thumbnails(root, out) | build_splash(root, out)
    # Generate DUP files from the same catalogue and exact verified PBN sources.
    dup = runpy.run_path(str(root / "scripts/build_dup.py"))
    generated |= dup["build"](root, out)
    dup["verify"](root, out)
    (out/".nojekyll").touch()
    count=len(files)+len(generated)+1
    size=sum(p.stat().st_size for p in out.rglob("*") if p.is_file())
    print(f"PUBLIC_SITE: {count} files, {size} bytes; {len(LEGACY)} historical URL aliases")
    return files
if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--output",type=Path,required=True)
    args=parser.parse_args()
    build(ROOT,args.output)



