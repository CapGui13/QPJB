#!/bin/bash
set -euo pipefail
python3 scripts/build_catalogue.py
python3 scripts/build_public_site.py --output _public_site
mkdir -p pilote-local
mv _public_site pilote-local/QPJB
node <<'NODE'
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=fs.readFileSync('tests/rappels-espaces-browser.cjs','utf8');
const prefix=source.split('const mime=')[0]
  .replace("const {chromium,webkit,devices}=require('playwright');","")
  .replace("process.argv[2]||'_public_site'","'pilote-local/QPJB'")
  .replace('Date.UTC(2026,10,28,12)+(s-1)*86400000','Date.now()-(30-s)*86400000');
const result=new Function('require','process',prefix+'return {complete10,complete20,complete30,expected};')(require,process);
fs.writeFileSync('pilote-local/QPJB/pilote-fixtures.js','window.PILOT_FIXTURES='+JSON.stringify(result)+';');
NODE
cat > pilote-local/QPJB/pilote.html <<'HTML'
<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><meta name="viewport" content="width=device-width, initial-scale=1"><title>QPJB — Pilote de démonstration</title>
<style>body{font:17px/1.5 system-ui;background:#17141e;color:#eee;max-width:720px;margin:40px auto;padding:20px}button,a{display:block;color:white;background:#6550a0;padding:12px 18px;border:0;border-radius:8px;margin:12px 0;font:inherit;cursor:pointer;text-decoration:none}small{color:#bbb}button:focus,a:focus{outline:2px solid white}</style>
<h1>QPJB — test des rappels espacés</h1>
<p>Copie de démonstration du quiz, indépendante de ton compte et du site public. Les réponses déjà enregistrées sont fictives.</p>
<a href="quizz.html?rappels-pilote=1">Reprendre le test en cours</a>
<button data-session="10">Après S10 — aucune proposition attendue</button>
<button data-session="20">Après S20 — essayer les quatre rappels</button>
<button data-session="30">Après S30 — essayer ou refuser les rappels</button>
<p>Changer de scénario efface uniquement la progression de cette démonstration. Pour vérifier une reprise, recharge le quiz sans changer de scénario.</p>
<small>Version de référence : 71273a7. Ne contient aucune donnée personnelle. Ne pas utiliser comme parcours réel.</small>
<script src="pilote-fixtures.js"></script>
<script>
document.querySelectorAll('[data-session]').forEach(button=>button.onclick=()=>{
  if(!confirm('Remplacer la progression de cette démonstration par le scénario choisi ?'))return;
  localStorage.setItem('qpjb-sef-parcours-01',PILOT_FIXTURES['complete'+button.dataset.session]);
  localStorage.removeItem('qpjb-sef-rappels-pilote-01');
  location.href='quizz.html?rappels-pilote=1';
});
</script></html>
HTML
cat > pilote-local/index.html <<'HTML'
<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><meta http-equiv="refresh" content="0;url=/QPJB/pilote.html"><a href="/QPJB/pilote.html">Ouvrir la démonstration</a>
HTML
