"""Independent, public-history suit-play proof for five edited explanations.
No networking, no external engine, no hidden defender information in policy.
Enumerates every allocation and all legal opposing choices with free entries.
"""
import json
from pathlib import Path
from functools import lru_cache
from fractions import Fraction
from math import comb

RANKS = '23456789TJQKA'
bit = lambda r: 1 << RANKS.index(r)
bits = lambda m: [i for i in range(13) if m >> i & 1]
mask = lambda s: sum(bit(c) for c in s)
low = lambda m: min(bits(m)) if m else -1
high = lambda m: max(bits(m)) if m else -1
FULL = (1 << 13) - 1
CASES = (
    ('JC-BH-024-Q01', 'KQJ2', '543', 3, 'A', 'W', Fraction(1091,1610)),
    ('JC-BH-024-Q02', 'Q542', 'KJ3', 3, 'A', 'E2', Fraction(1443,3220)),
    ('JC-BH-024-Q03', 'A543', 'QJ2', 3, 'K', 'E', Fraction(1091,1610)),
    ('JC-BH-036-Q01', 'AKJT86', '975', 6, 'Q', 'Q9', Fraction(333,575)),
    ('JC-BH-036-Q03', 'AQ64', 'KT2', 4, 'J', 'J7', Fraction(883,1610)),
)

def predicted(w,e,hon,kind):
    if kind=='W': return bool(w&hon) or w.bit_count()==3
    if kind=='E': return bool(e&hon) or w.bit_count()==3
    if kind=='E2': return (bool(e&hon) and e.bit_count()<=2) or w.bit_count()==3
    if kind=='Q9': return (w if w&hon else e).bit_count()<=2 or not e
    if kind=='J7': return (w if w&hon else e).bit_count()<=2 or w.bit_count()==3 or not w
    raise AssertionError(kind)

def evaluate(n,s,w,e,hon,kind):
    # State is four physical hands and public observations. The declarer
    # policy below receives N/S and observations only, never actual E/W.
    @lru_cache(None)
    def visit(hands,seen,voids,leader,pos,current,winner):
        n,e,s,w = hands
        if not (n or s) and not pos: return 0
        def step(seat,r):
            hs=list(hands);v=voids;ob=seen;top=current;win=winner
            if r>=0:
                assert hs[seat]>>r&1
                hs[seat]^=1<<r
                if seat%2:ob|=1<<r
                if r>top:top=r;win=seat
            else:
                assert not hs[seat]
                if seat%2:v|=1<<seat
            if pos==3:return int(win%2==0)+visit(tuple(hs),ob,v,0,0,-1,-1)
            return visit(tuple(hs),ob,v,seat if pos==0 else leader,pos+1,top,win)
        if pos and (leader+pos)%2:
            seat=(leader+pos)%4;return min(step(seat,r) for r in bits(hands[seat]) or [-1])
        seat,r=policy(n,s,seen,voids,leader,pos,current,hon,kind)
        return step(seat,r)
    return visit((n,e,s,w),0,0,0,0,-1,-1)

def policy(n,s,seen,voids,leader,pos,current,hon,kind):
    seen_h=bool(seen&hon)
    if kind in ('W','E','E2'):
        finesse_seat=2 if kind=='W' else 0
        receiver=0 if kind=='W' else 2
        honors=mask('KQJ' if kind=='W' else 'QJ' if kind=='E' else 'KJ')
        origin=s if finesse_seat==2 else n
        rec=n if receiver==0 else s
        if pos==0:
            # Repeat the finesse while the key honor is missing and a receiving
            # honor remains. If the key honor has fallen, unblock short-hand honors.
            if not seen_h and origin and rec&honors:
                return finesse_seat,low(origin)
            if kind!='W' and s&honors:return 2,high(s&honors)
            if n:return 0,high(n)
            return 2,high(s)
        seat=(leader+pos)%4;hand=n if seat==0 else s
        if seat==receiver and leader==finesse_seat and not seen_h:
            return seat,low(hand&honors) if hand&honors else low(hand)
        # When the key honor has appeared in the current trick, duck if possible.
        if seat==receiver and leader==finesse_seat and current==high(hon):return seat,low(hand)
        return seat,low(hand)
    if kind=='Q9':
        # A first: if E is void and the queen is still out, finesse twice
        # through W; otherwise continue cashing the master honors.
        if not pos:
            if n&bit('A'):return 0,high(n)
            if voids&(1<<1) and not seen_h and s:return 2,low(s)
            return (0,high(n)) if n else (2,high(s))
        seat=(leader+pos)%4;hand=n if seat==0 else s
        if seat==0 and leader==2 and not seen_h and voids&(1<<1):return seat,low(hand&mask('JT'))
        if seat==0 and leader==2 and current==high(hon):return seat,high(hand)
        return seat,low(hand)
    if kind=='J7':
        if not pos:
            if n&bit('A'):return 0,high(n)
            # All six adverse diamonds in E: use N's small card to finesse J.
            if voids&(1<<3) and not seen_h and s&bit('T') and s&bit('K'):return 0,low(n)
            if s&bit('K'):return 2,high(s)
            if seen_h and s&bit('T'):return 2,high(s)
            return (0,high(n)) if n else (2,high(s))
        seat=(leader+pos)%4;hand=n if seat==0 else s
        if seat==2 and leader==0 and voids&(1<<3) and not (n&bit('A')) and not seen_h and s&bit('T') and s&bit('K'):
            return seat,low(s&mask('KT'))
        if seat==2 and leader==0 and voids&(1<<3) and current==high(hon) and s&bit('K'):return seat,high(s)
        return seat,low(hand)
    raise AssertionError(kind)

def main():
    source=(Path(__file__).resolve().parents[1]/'entrainement/training-data-play.js').read_text()
    data={x['id']:x for x in json.loads(source.strip()[7:-1])}
    total=0
    for id,n,s,t,h,k,expected in CASES:
        row=data[id]
        holdings=[h['rows'][0]['ranks'].replace('R','K').replace('D','Q').replace('V','J').replace('10','T') for h in row['holdings']]
        assert holdings==[n,s] and row['answerIndex']==0,id
        n,s,h=mask(n),mask(s),bit(h)
        missing=bits(FULL^n^s);num=0
        for split in range(1<<len(missing)):
            w=sum(1<<r for i,r in enumerate(missing) if split>>i&1)
            e=FULL^n^s^w
            good=evaluate(n,s,w,e,h,k)>=t
            assert good==predicted(w,e,h,k),(id,[RANKS[r] for r in bits(w)],good,predicted(w,e,h,k))
            if good:num+=comb(26-len(missing),13-w.bit_count())
            total+=1
        exact=Fraction(num,comb(26,13))
        assert exact==expected,(id,exact,expected)
        print(id,exact,round(float(exact)*100,4),'all worlds')
    print(total,'allocations checked; exact public-history policy.')
if __name__=='__main__':main()
