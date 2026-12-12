#!/usr/bin/env python3
"""Henter terrenghøyder (Kartverket, Nasjonal høydemodell DTM, CC BY 4.0) for bykartet
og lagrer dem som data/terrain.png + data/terrain.json.

PNG-en er et rutenett i spillets koordinater (meter, x øst, z sør, origo Torvet):
høyde i centimeter = R * 256 + G. Havet og alt under 0 er 0.
Kjøres én gang:  python3 tools/terrain.py [--tif eksisterende.tif]
Krever numpy, Pillow og tifffile. Ingen nøkkel trengs.
"""
import sys, os, json, math, urllib.request
import numpy as np, tifffile
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
LAT0, LON0 = 58.14628, 7.99695            # samme som tools/city.py
KX = 111320 * math.cos(math.radians(LAT0)); KY = 110574
X0, Z0, X1, Z1 = -830, -665, 930, 2120     # dekker bbox i city.json med margin
STEP = 4.0                                 # meter per rute
SUF = ''
if '--flekk' in sys.argv: X0, Z0, X1, Z1, SUF = -1120, 6130, 1520, 8270, '_flekk'   # akt 2: Flekkerøya (samme som --flekk i city.py)

def main():
    W = round((X1 - X0) / STEP); H = round((Z1 - Z0) / STEP)
    lon0 = LON0 + X0 / KX; lon1 = LON0 + X1 / KX; latN = LAT0 - Z0 / KY; latS = LAT0 - Z1 / KY
    tif = sys.argv[sys.argv.index('--tif') + 1] if '--tif' in sys.argv else None
    if not tif:
        url = ('https://wcs.geonorge.no/skwms1/wcs.hoyde-dtm-nhm-25833?service=WCS&version=1.0.0&request=GetCoverage'
               f'&coverage=nhm_dtm_topo_25833&crs=EPSG:4326&bbox={lon0:.6f},{latS:.6f},{lon1:.6f},{latN:.6f}&width={W}&height={H}&format=GeoTIFF')
        tif = os.path.join(ROOT, 'data', '_dtm.tif')
        print('henter', url); urllib.request.urlretrieve(url, tif)
    t = tifffile.TiffFile(tif); a = t.pages[0].asarray().astype(np.float64); tags = {g.name: g.value for g in t.pages[0].tags.values()}
    sx, sy = tags['ModelPixelScaleTag'][:2]; tlon, tlat = tags['ModelTiepointTag'][3:5]
    h, w = a.shape
    a[~np.isfinite(a)] = 0; a[a < -100] = 0; a = np.clip(a, 0, 600)
    cm = np.round(a * 100).astype(np.uint16)
    rgb = np.zeros((h, w, 3), np.uint8); rgb[..., 0] = cm >> 8; rgb[..., 1] = cm & 255
    Image.fromarray(rgb, 'RGB').save(os.path.join(ROOT, 'data', 'terrain' + SUF + '.png'), optimize=True)
    meta = {'x0': round((tlon + sx / 2 - LON0) * KX, 3), 'z0': round(-(tlat - sy / 2 - LAT0) * KY, 3),
            'dx': round(sx * KX, 5), 'dz': round(sy * KY, 5), 'w': w, 'h': h,
            'kilde': 'Kartverket, Nasjonal høydemodell DTM (CC BY 4.0)'}
    json.dump(meta, open(os.path.join(ROOT, 'data', 'terrain' + SUF + '.json'), 'w'), ensure_ascii=False)
    def at(x, z):
        i = (x - meta['x0']) / meta['dx']; j = (z - meta['z0']) / meta['dz']; return a[int(round(j)), int(round(i))]
    print(meta)
    print('maks %.1f' % a.max()) if SUF else print('Torvet %.1f  maks %.1f' % (at(-50, 0), a.max()))
    if tif.endswith('_dtm.tif'): os.remove(tif)

main()
