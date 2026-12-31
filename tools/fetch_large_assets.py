"""Fetch large open-source fonts (and optionally Natural Earth raw geojsons) for local rendering.

Usage:
    python tools/fetch_large_assets.py            # download the 2 large CJK fonts required by index.html
    python tools/fetch_large_assets.py --with-ne  # also download raw Natural Earth geojsons (only needed to re-run engine/prep_maps.py)
"""
import argparse
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

FONT_FILES = {
    'engine/fonts/NotoSerifSC.ttf': 'https://raw.githubusercontent.com/google/fonts/main/ofl/notoserifsc/NotoSerifSC%5Bwght%5D.ttf',
    'engine/fonts/NotoSansSC.ttf': 'https://raw.githubusercontent.com/google/fonts/main/ofl/notosanssc/NotoSansSC%5Bwght%5D.ttf',
}

NE_FILES = {
    'engine/data/ne_10m.geojson': 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_0_countries.geojson',
    'engine/data/ne_10m_lakes.geojson': 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_lakes.geojson',
}


def download(url, dest):
    dest.parent.mkdir(parents=True, exist_ok=True)
    if dest.exists() and dest.stat().st_size > 1024 * 1024:
        print(f'Already exists, skip: {dest.relative_to(ROOT)}')
        return
    tmp = dest.with_suffix(dest.suffix + '.part')
    req = urllib.request.Request(url, headers={'User-Agent': 'three-courses-one-grid-setup'})
    with urllib.request.urlopen(req, timeout=120) as r, open(tmp, 'wb') as f:
        total = 0
        while True:
            chunk = r.read(1024 * 256)
            if not chunk:
                break
            f.write(chunk)
            total += len(chunk)
            print(f'\r  {dest.name}: {total/1024/1024:.1f} MB', end='', flush=True)
    print()
    tmp.replace(dest)
    print(f'Saved: {dest.relative_to(ROOT)}')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--with-ne', action='store_true')
    args = ap.parse_args()
    for rel, url in FONT_FILES.items():
        download(url, ROOT / rel)
    if args.with_ne:
        for rel, url in NE_FILES.items():
            download(url, ROOT / rel)
    print('Done. Fonts are SIL OFL 1.1; Natural Earth data is public domain.')
    sys.exit(0)


if __name__ == '__main__':
    main()
