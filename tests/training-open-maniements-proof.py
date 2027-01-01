"""Independent public-history proof of the free suit-play lessons (all opposing plays).
No external service, and the known hands are checked against the live catalogue.
"""
import json
from pathlib import Path
from functools import lru_cache
from fractions import Fraction
from math import comb
R='23456789TJQKA'; FULL=(1<<13)-1
bit=lambda c:1<<R.index(c)
bits=lambda m:[i for i in range(13) if m>>i&1]
mask=lambda s:sum(bit(c) for c in s)
low=lambda m:min(bits(m)) if m else -1
high=lambda m:max(bits(m)) if m else -1
def evaluate(N,S,W,E,kind):
 @lru_cache(None)
 def visit(hands,seen,voids,leader,pos,current,winner,roundno):
  n,e,s,w=hands
  if not(n or s) and not pos:return 0
  def step(seat,r):
   hs=list(hands);v=voids;ob=seen;top=current;win=winner
   if r>=0:
    assert hs[seat]>>r&1,(kind,hands,seen,voids,leader,pos,seat,r)
    hs[seat]^=1<<r
    if seat%2:ob|=1<<r
    if r>top:top=r;win=seat
   else:
    assert not hs[seat]
    if seat%2:v|=1<<seat
   if pos==3:return int(win%2==0)+visit(tuple(hs),ob,v,0,0,-1,-1,roundno+1)
   return visit(tuple(hs),ob,v,seat if pos==0 else leader,pos+1,top,win,roundno)
  if pos and (leader+pos)%2:
   seat=(leader+pos)%4;return min(step(seat,r) for r in bits(hands[seat]) or [-1])
  seat,r=policy(n,s,seen,voids,leader,pos,current,roundno,kind)
  return step(seat,r)
 return visit((N,E,S,W),0,0,0,0,-1,-1,0)
def policy(n,s,seen,voids,leader,pos,cur,t,kind):
 j,q,k=[bit(x) for x in 'JQK']
 if not pos:
  if kind in ('old091','new091'):
   if t==0:return 2,high(s)
   if t==1:return 0,high(n)
   if t==2 and kind=='new091' and voids&(1<<1) and not seen&j:return 2,low(s)
   return (0,high(n)) if n else (2,high(s))
  if kind=='091b':
   if t==0:return 2,high(s)
   if t==1:return 2,low(s)
   return (0,high(n)) if n else (2,high(s))
  if kind=='132b':
   if t<=1:return 2,low(s)
   return (0,high(n)) if n else (2,high(s))
  if kind=='080':
   if t==0:return 0,high(n)
   if t==1:return 2,high(s)
   if t==2 and not seen&q:return 2,low(s)
   return (0,high(n)) if n else (2,high(s))
  if kind=='132':
   if t==0:return 0,high(n)
   if t==1 and not seen&q:return 2,low(s)
   if t==1:return 0,low(n&mask('KJ'))
   if t==2 and seen&q:return 2,high(s)
   return (0,high(n)) if n else (2,high(s))
  if kind=='079':
   if t==0:return 2,low(s)
   if t==1:return 0,high(n)
   if t==2:return 2,high(s)
   return (0,high(n)) if high(n)>=high(s) else (2,high(s))
  if kind=='088':
   if t<=1:return 2,low(s)
   return (0,high(n)) if n else (2,high(s))
 if not pos:raise AssertionError(kind)
 seat=(leader+pos)%4;hand=n if seat==0 else s
 if seat==0 and leader==2:
  if kind=='new091' and t==2:return seat,low(hand&mask('QT')) if cur<R.index('J') else high(hand)
  if kind=='091b' and t==1:return seat,min((r for r in bits(hand&mask('AQT')) if r>cur),default=high(hand))
  if kind=='132b' and t<=1:return seat,min((r for r in bits(hand&mask('AKJT9')) if r>cur),default=high(hand))
  if kind=='080' and t==2:return seat,low(hand) if cur>=R.index('Q') else high(hand)
  if kind=='132' and t==1:return seat,high(hand) if cur>=R.index('Q') else low(hand&mask('KJ'))
  if kind=='079' and t==0:return seat,high(hand) if cur>=R.index('K') else low(hand&mask('AQ'))
  if kind=='088' and t<=1:
   eligible=hand&mask('AKT')
   return seat,min((r for r in bits(eligible) if r>cur),default=high(eligible))
 return seat,low(hand)
CASES=[('old091','AQT2','K53',4,Fraction(871,1610)),('new091','AQT2','K53',4,Fraction(1961,3220)),('080','AJ42','K65',3,Fraction(2481,3220)),('132','AKJ5','T42',4,Fraction(13,46)),('079','AQ63','J742',4,Fraction(78,575)),('088','AKT2','643',4,Fraction(286,4025)),('091b','AQT2','K5',4,Fraction(2032,4025)),('132b','AKJT9','42',5,Fraction(1391,3220))]
source=(Path(__file__).resolve().parents[1]/'entrainement/training-data-play.js').read_text().strip()
data={e['id']:e for e in json.loads(source[7:-1])}
ids={'old091':'JC-BH-091-P2-1','new091':'JC-BH-091-P2-1','091b':'JC-BH-091-P2-2','080':'JC-BH-080-P2','132':'JC-BH-132-M01','132b':'JC-BH-132-M02','079':'JC-BH-079-P2','088':'JC-BH-088-P2-A'}
worlds=0
for kind,n,s,t,expected in CASES:
 row=data[ids[kind]]
 assert [h['rows'][0]['ranks'].replace('R','K').replace('D','Q').replace('V','J').replace('10','T') for h in row['holdings']]==[n,s]
 assert row.get('exerciseFormat')!='carte_qcm'
 n,s=mask(n),mask(s);m=bits(FULL^n^s);num=0
 for split in range(1<<len(m)):
  worlds+=1;w=sum(1<<r for i,r in enumerate(m) if split>>i&1);e=FULL^n^s^w
  good=evaluate(n,s,w,e,kind)>=t
  if good:num+=comb(26-len(m),13-w.bit_count())
  if kind in ('old091','new091','080','079','088'):
   h=bit('J' if kind in ('old091','new091','088') else 'Q' if kind=='080' else 'K')
   if kind in ('old091','new091'):
    pred=(w if w&h else e).bit_count()<=3 or(kind=='new091' and bool(w&h) and e.bit_count()<=1)
   elif kind=='080':pred=bool(w&h) or (bool(e&h) and e.bit_count()<=2) or w.bit_count()==3
   elif kind=='079':pred=bool(w&h) and w.bit_count()==2
   elif kind=='088':pred=(w&mask('QJ'))==mask('QJ') and w.bit_count()==3
   assert good==pred,(kind,w,e,good,pred)
 exact=Fraction(num,comb(26,13));print(kind,exact,round(float(exact)*100,5),expected,flush=True)
 assert exact==expected

print(worlds,'allocations examined against every legal opposing card.')
