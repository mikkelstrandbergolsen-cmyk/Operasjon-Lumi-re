"""Kandidater for manuell kontroll. Krever Shapely 2."""
import json
from pathlib import Path
from shapely import Polygon, STRtree
for region in ['city','flekk']:
    bs=json.load(open('data/'+region+'.json'))['bld']
    ids=[i for i,b in enumerate(bs) if not b.get('pt') and not b.get('m') and b.get('t') not in ('roof','carport')]
    polys=[Polygon(bs[i]['r'],bs[i].get('i') or []).buffer(0) for i in ids]
    tree=STRtree(polys)
    hits=[]
    for i,p in enumerate(polys):
        for j in tree.query(p):
            if j<=i: continue
            a=p.intersection(polys[j],grid_size=.001).area
            if a>1: hits.append(dict(bygg=[ids[i],ids[j]],m2=round(a,2),x=round(p.centroid.x,1),z=round(p.centroid.y,1)))
    print(region,len(ids),len(hits))
    Path('docs/overlapp-'+region+'.json').write_text(json.dumps(sorted(hits,key=lambda h:-h['m2']),indent=2))
