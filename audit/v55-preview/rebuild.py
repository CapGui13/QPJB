#!/usr/bin/env python3
"""Reconstitue le HTML d'essai à l'identique, uniquement dans une copie locale."""
import hashlib
from pathlib import Path
import argparse
ROOT=Path(__file__).resolve().parent
EXPECTED='2f8d7f1770ee9c48d406479ec85213c33ca1d97e561994ef8bc1c1c5181c605e'
p=argparse.ArgumentParser()
p.add_argument('destination',type=Path,help='Nouveau fichier HTML, dans une copie de test distincte')
a=p.parse_args()
data=b''.join((ROOT/'parts'/f'{i:02}.txt').read_bytes() for i in range(14))
if len(data)!=12443538 or hashlib.sha256(data).hexdigest()!=EXPECTED:
    raise SystemExit('Empreinte non conforme')
with a.destination.open('xb') as f:
    f.write(data)
print('HTML V55 reconstitué et vérifié :',a.destination)
