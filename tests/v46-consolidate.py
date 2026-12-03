#!/usr/bin/env python3
"""Read-only receipt of all 16 PRs, independently checked against the pinned dossiers."""
import collections as C
import json, pathlib, subprocess, sys, re, unicodedata
ROOT=pathlib.Path(__file__).resolve().parents[1]
P=json.loads((ROOT/'audit/v46/inputs.json').read_text())
errata=json.loads((ROOT/'audit/v46/errata.json').read_text())
errata_by_key={(e['lot'],e['course'],e['profile'],e['position']):e for e in errata}
assert len(errata_by_key)==len(errata)
applied=[]
dossiers=pathlib.Path(sys.argv[1])
out=pathlib.Path(sys.argv[2])
out.mkdir(parents=True,exist_ok=True)
def git(*args):
    return subprocess.check_output(['git',*args],cwd=ROOT,text=True).strip()
def norm(s):
    return ''.join(c for c in unicodedata.normalize('NFKD',str(s).lower()) if not unicodedata.combining(c))
def category(k):
    k=norm(k)
    if 'couverture' in k: return 'couverture'
    if any(w in k for w in ('calendrier','enseignee','programmee','prerequis','prematuree')): return 'calendrier_prerequis'
    if any(w in k for w in ('context','justification','induite_par_texte')): return 'texte'
    if any(w in k for w in ('metadata','metadonnee')): return 'metadonnees'
    if 'revision' in k: return 'suivi_revision'
    if 'proximite' in k: return 'ordre'
    if any(w in k for w in ('trivialite','redondance','hors_sujet')): return 'pertinence_rappels'
    return 'autre'
def alt_status(a):
    s=norm(' '.join(str(a.get(k,'')) for k in ('status','verification','eligibility','eligible','statut')))
    if any(x in s for x in ('non verifi','non_verifi','non rejou','not verified','unverified')):return 'non_verifiee'
    if any(x in s for x in ('ineligible','eligible=false','verifie_ineligible')):return 'ineligible_declaree'
    if any(x in s for x in ('verifie_eligible','eligible=true','verifie eligible','verified_eligible')):return 'eligible_declaree'
    if a.get('eligible') is True:return 'eligible_declaree'
    if a.get('eligible') is False:return 'ineligible_declaree'
    return 'statut_a_preciser'
valid={'pertinent','repetition_justifiee','anomalie','incertain'}
tot=C.Counter(); cats=C.Counter(); kinds=C.Counter(); severity=C.Counter(); alt=C.Counter()
lotrows=[]; findings=[]; issues=[]; hard=[]; classified=[]; seen_all=set()
by_course=C.defaultdict(C.Counter); by_profile=C.defaultdict(C.Counter); by_card=C.defaultdict(list); by_target=C.defaultdict(list)
for pin in P['lots']:
    lot=pin['lot']; sha=pin['sha']; filename='audit/v43-v44/'+lot+'.json'
    if git('merge-base',P['base'],sha)!=P['base']: hard.append([lot,'wrong base'])
    changed=git('diff','--name-status',P['base'],sha).splitlines()
    if changed!=['A\t'+filename]:hard.append([lot,'unexpected diff',changed])
    r=json.loads(git('show',sha+':'+filename))
    d=json.loads((dossiers/(lot+'.json')).read_text())
    if d['info']['commit']!=P['reference'] or d['info']['htmlSha256']!=P['htmlSha256']:hard.append([lot,'wrong dossier identity'])
    source={(c['course'],p['profile'],e['position']):e for c in d['courseRows'] for p in c['profiles'] for e in p['entries']}
    objectives={c['course']:c['objective'] for c in d['courseRows']}
    exp=(pin['last']-pin['first']+1)*80
    if r['baseSha']!=P['base'] or r['lot']!=lot or r['expectedCount']!=exp or r['reviewedCount']!=exp or len(source)!=exp:hard.append([lot,'contract fields'])
    if len(r['coverage'])!=exp//10:hard.append([lot,'coverage rows'])
    got={}; counts=C.Counter(); local=C.Counter()
    for c in r['coverage']:
        es=c.get('entries',c.get('occurrences',[]))
        if len(es)!=10:hard.append([lot,'row size',c['course'],c['profile']])
        for e in es:
            k=(c['course'],c['profile'],e['position'])
            if k in got or k in seen_all:hard.append([lot,'duplicate occurrence',k])
            got[k]=e;seen_all.add(k)
            s=source.get(k)
            correction=errata_by_key.get((lot,*k))
            if correction:
                field=correction['field']
                if not s or e.get('id')!=correction['id'] or e.get(field)!=correction['original'] or s.get(field)!=correction['corrected']:
                    hard.append([lot,'erratum source mismatch',k,correction])
                else:
                    e[field]=correction['corrected'];applied.append(correction)
            if not s or e.get('id')!=s['id'] or e.get('concept')!=s['concept'] or e.get('result')!=s['result']:hard.append([lot,'source mismatch',k,e.get('id'),s])
            v=e.get('verdict')
            if v not in valid or not str(e.get('reason','')).strip():hard.append([lot,'missing verdict/reason',k])
            counts[v]+=1;tot[v]+=1;by_course[k[0]][v]+=1;by_profile[k[1]][v]+=1
            if s and v=='anomalie':
                local['anomalies_alertees' if s['flags'] else 'anomalies_hors_alertes']+=1
                local['anomalies_protegees']+=int(k[0]<=3)
            classified.append({'lot':lot,'course':k[0],'profile':k[1],'position':k[2],'id':e.get('id'),'concept':e.get('concept'),'verdict':v,'reason':e.get('reason'),'source':s})
    if set(got)!=set(source):hard.append([lot,'missing or extra keys',len(set(source)-set(got)),len(set(got)-set(source))])
    findingkeys=set()
    for idx,f in enumerate(r['findings'],1):
        k=(f['course'],f['profile'],f['position']);s=source.get(k)
        if not s or f['id']!=s['id'] or f['concept']!=s['concept']:hard.append([lot,'finding source mismatch',idx,k])
        if f['protected']!=(k[0]<=3):hard.append([lot,'protected flag',idx,k])
        if not f.get('evidence') or not f.get('recommendation') or not f.get('cause'):hard.append([lot,'empty finding fields',idx])
        if f['severity'] not in ('blocking','major','minor'):hard.append([lot,'severity',idx])
        if got.get(k,{}).get('verdict')!='anomalie':issues.append([lot,'finding not classified anomaly',idx,k,got.get(k,{}).get('verdict')])
        findingkeys.add(k)
        cat=category(f['kind']);cats[cat]+=1;kinds[f['kind']]+=1;severity[f['severity']]+=1
        fid=f'{lot}-{idx:03d}'
        for a in f.get('alternatives',[]):alt[alt_status(a)]+=1
        row={**f,'findingRef':fid,'lot':lot,'category':cat,'sourceOccurrence':s,'objective':objectives[k[0]]}
        findings.append(row)
        # A course-level coverage complaint is never a card defect. Keep its actual target
        # and every original finding, rather than deduplicating by the anchor ID.
        if cat in ('texte','metadonnees'):by_card[(cat,f['id'])].append(fid)
        elif cat in ('couverture','calendrier_prerequis'):by_target[(cat,k[0])].append(fid)
        else:by_target[(cat,k[0])].append(fid)
    for k,e in got.items():
        if e['verdict']=='anomalie' and k not in findingkeys:issues.append([lot,'anomaly without finding',k])
    lotrows.append({'lot':lot,'pr':pin['pr'],'sha':sha,'count':len(got),'verdicts':dict(counts),'findings':len(r['findings']),'alertCoverage':dict(local),'limitations':r['limitations']})
if len(applied)!=len(errata):hard.append(['errata','not all applied',len(applied),len(errata)])
summary={'errataApplied':applied,'base':P['base'],'reference':P['reference'],'lots':lotrows,'occurrences':len(seen_all),'verdicts':dict(tot),'findings':len(findings),'categories':dict(cats),'kinds':dict(kinds),'severity':dict(severity),'alternatives':dict(alt),'alerts':{k:sum(l['alertCoverage'].get(k,0) for l in lotrows) for k in ('anomalies_alertees','anomalies_hors_alertes','anomalies_protegees')},'hardErrors':hard,'reconciliationIssues':issues,'byCourse':dict(by_course),'byProfile':dict(by_profile),'cardGroups':[{'category':c,'id':i,'refs':rs} for (c,i),rs in sorted(by_card.items())],'courseGroups':[{'category':c,'course':i,'refs':rs} for (c,i),rs in sorted(by_target.items())]}
assert len(seen_all)==5200, len(seen_all)
for name,value in [('summary.json',summary),('findings.json',findings),('occurrences.json',classified)]:
    (out/name).write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n')
brief={k:summary[k] for k in ('occurrences','verdicts','findings','categories','severity','alternatives','alerts','hardErrors','reconciliationIssues','errataApplied')}
brief['lots']=[{k:l[k] for k in ('lot','pr','count','verdicts','findings')} for l in lotrows]
brief['textOrMetadataGroups']=len(by_card)
brief['courseGroups']=len(by_target)
print(json.dumps(brief,ensure_ascii=False,indent=2))
if hard:sys.exit(1)
