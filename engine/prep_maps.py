import json
import math
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def albers(lon, lat, lon0=105.0, lat1=25.0, lat2=47.0):
    p1, p2 = math.radians(lat1), math.radians(lat2)
    p = math.radians(lat)
    l0, l = math.radians(lon0), math.radians(lon)
    n = 0.5 * (math.sin(p1) + math.sin(p2))
    C = math.cos(p1) ** 2 + 2 * n * math.sin(p1)
    rho = math.sqrt(C - 2 * n * math.sin(p)) / n
    theta = n * (l - l0)
    rho0 = math.sqrt(C) / n
    x = rho * math.sin(theta)
    y_north = rho0 - rho * math.cos(theta)
    return x * 1000.0, -y_north * 1000.0


def dp_simplify(pts, eps):
    if len(pts) < 4:
        return pts
    keep = [False] * len(pts)
    keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        a, b = stack.pop()
        ax, ay = pts[a]
        bx, by = pts[b]
        dx, dy = bx - ax, by - ay
        L2 = dx * dx + dy * dy
        dmax, idx = -1.0, -1
        for i in range(a + 1, b):
            px, py = pts[i]
            if L2 == 0:
                d = math.hypot(px - ax, py - ay)
            else:
                d = abs(dy * px - dx * py + bx * ay - by * ax) / math.sqrt(L2)
            if d > dmax:
                dmax, idx = d, i
        if dmax > eps:
            keep[idx] = True
            stack.append((a, idx))
            stack.append((idx, b))
    return [p for p, k in zip(pts, keep) if k]


def rings_of(geom):
    if geom['type'] == 'Polygon':
        return geom['coordinates']
    out = []
    for poly in geom['coordinates']:
        out.extend(poly)
    return out


def ring_to_path(pts):
    if len(pts) < 3:
        return ''
    return 'M' + 'L'.join(f'{x:.1f},{y:.1f}' for x, y in pts) + 'Z'


def edge_boundary_path(all_rings):
    ec = Counter()
    for ring in all_rings:
        n = len(ring)
        for i in range(n - 1):
            p, q = ring[i], ring[i + 1]
            a = (round(p[0], 1), round(p[1], 1))
            b = (round(q[0], 1), round(q[1], 1))
            if a != b:
                ec[(a, b) if a < b else (b, a)] += 1
    segs = []
    for (a, b), c in ec.items():
        if c == 1:
            segs.append(f'M{a[0]},{a[1]}L{b[0]},{b[1]}')
    return ''.join(segs)


# ---------- China ----------
cn = json.load(open(ROOT / 'data/cn_raw.json', encoding='utf-8'))
prov_paths_main = []
prov_paths_inset = []
jd_dash_paths = []
jd_lines = []
all_main_rings = []
tw_path_main = ''

jd_feat = next(f for f in cn['features'] if str(f['properties'].get('adcode')) == '100000_JD')
for ring in rings_of(jd_feat['geometry']):
    # Ring of a dash strip traces A->B->B'->A'; farthest point from ring[0] is far end B
    x0, y0 = ring[0]
    far = max(ring, key=lambda pt: (pt[0]-x0)**2 + (pt[1]-y0)**2)
    p1 = albers(x0, y0)
    p2 = albers(far[0], far[1])
    jd_lines.append([round(p1[0],1), round(p1[1],1), round(p2[0],1), round(p2[1],1)])
    proj = [albers(x, y) for x, y in ring]
    d = ring_to_path(proj)  # no simplification for thin strips
    if d:
        jd_dash_paths.append(d)

for f in cn['features']:
    if str(f['properties'].get('adcode')) == '100000_JD':
        continue
    is_tw = f['properties'].get('adcode') == 710000
    tw_parts = []
    for ring in rings_of(f['geometry']):
        lats = [y for x, y in ring]
        mean_lat = sum(lats) / len(lats)
        proj = [albers(x, y) for x, y in ring]
        simp = dp_simplify(proj, 2.2)
        d = ring_to_path(simp)
        if not d:
            continue
        if mean_lat >= 17.0:
            prov_paths_main.append(d)
            all_main_rings.append(simp)
            if is_tw:
                tw_parts.append(d)
        if max(lats) < 26.5:
            prov_paths_inset.append(d)
    if is_tw:
        tw_path_main = ''.join(tw_parts)

xs = [x for d in all_main_rings for x, y in d]
ys = [y for d in all_main_rings for x, y in d]
minx, maxx, miny, maxy = min(xs), max(xs), min(ys), max(ys)

w_lons = [107.0 + i * (16.6 / 16) for i in range(17)]
w_lats = [2.0 + i * (22.8 / 23) for i in range(24)]
inset_pts = [albers(lon, lat) for lon in w_lons for lat in w_lats]
ix0, ix1 = min(p[0] for p in inset_pts), max(p[0] for p in inset_pts)
iy0, iy1 = min(p[1] for p in inset_pts), max(p[1] for p in inset_pts)

print('CN main bbox (x,y,w,h):', [round(minx, 1), round(miny, 1), round(maxx - minx, 1), round(maxy - miny, 1)])
print('CN main aspect w/h:', round((maxx - minx) / (maxy - miny), 3))
print('CN inset view:', [round(ix0, 1), round(iy0, 1), round(ix1 - ix0, 1), round(iy1 - iy0, 1)], 'aspect:', round((ix1 - ix0) / (iy1 - iy0), 3))
print('CN main prov paths:', len(prov_paths_main), 'inset polys:', len(prov_paths_inset), 'JD dashes:', len(jd_dash_paths))

# ---------- Japan + neighbors ----------
ne = json.load(open(ROOT / 'data/ne_10m.geojson', encoding='utf-8'))


def eq_proj(lon, lat):
    return ((lon - 136.5) * math.cos(math.radians(37.0)) * 1000.0, -(lat - 37.2) * 1000.0)


def land_paths_for(iso_set, eps=1.6):
    out = []
    for f in ne['features']:
        p = f['properties']
        code = p.get('ADM0_A3') or p.get('ISO_A3')
        if code not in iso_set:
            continue
        for ring in rings_of(f['geometry']):
            lons = [pt[0] for pt in ring]
            lats = [pt[1] for pt in ring]
            if max(lons) - min(lons) < 0.08 and max(lats) - min(lats) < 0.08:
                continue
            if max(lons) < 124 or min(lons) > 149 or max(lats) < 29 or min(lats) > 47:
                continue
            pts = [eq_proj(x, y) for x, y in ring]
            pts_s = dp_simplify(pts, eps)
            d = ring_to_path(pts_s)
            if d:
                out.append(d)
    return out


jp_land = land_paths_for({'JPN'}, eps=1.4)
nb_land = land_paths_for({'KOR', 'PRK', 'RUS', 'CHN', 'TWN'}, eps=2.5)
print('Japan land paths:', len(jp_land), 'neighbor paths:', len(nb_land))


# ---------- Extra regional maps for J14, J19, J21, J22 ----------
lakes_raw = json.load(open(ROOT / 'data/ne_10m_lakes.geojson', encoding='utf-8'))

def region_proj(lon, lat, lon_ref, lat_ref):
    k = math.cos(math.radians(lat_ref))
    return ((lon - lon_ref) * k * 1000.0, -(lat - lat_ref) * 1000.0)

def country_rings(code):
    out = []
    for f in ne['features']:
        p = f['properties']
        c = p.get('ADM0_A3') or p.get('ISO_A3')
        if c == code:
            for ring in rings_of(f['geometry']):
                out.append(ring)
    return out

def land_proj_paths(codes, bbox, lon_ref, lat_ref, eps=2.0):
    bx0, by0, bx1, by1 = bbox
    out = []
    for code in codes:
        for ring in country_rings(code):
            lons = [pt[0] for pt in ring]
            lats = [pt[1] for pt in ring]
            if max(lons) < bx0 or min(lons) > bx1 or max(lats) < by0 or min(lats) > by1:
                continue
            pts = [region_proj(x, y, lon_ref, lat_ref) for x, y in ring]
            d = ring_to_path(dp_simplify(pts, eps))
            if d:
                out.append(d)
    return out

def lake_paths(bbox, lon_ref, lat_ref, eps=1.5):
    bx0, by0, bx1, by1 = bbox
    out = []
    for f in lakes_raw['features']:
        for ring in rings_of(f['geometry']):
            lons = [pt[0] for pt in ring]
            lats = [pt[1] for pt in ring]
            if max(lons) < bx0 or min(lons) > bx1 or max(lats) < by0 or min(lats) > by1:
                continue
            pts = [region_proj(x, y, lon_ref, lat_ref) for x, y in ring]
            d = ring_to_path(dp_simplify(pts, eps))
            if d:
                out.append(d)
    return out

# MAP-1 Gotland: Sweden land + separate Gotland island highlight paths
swe_bb = (14.0, 55.4, 21.5, 59.6)
swe_all = land_proj_paths(['SWE'], swe_bb, 17.5, 57.4, 1.5)
gotland_paths = []
swe_other = []
for ring in country_rings('SWE'):
    lons = [pt[0] for pt in ring]; lats = [pt[1] for pt in ring]
    cx, cy = sum(lons)/len(lons), sum(lats)/len(lats)
    d = ring_to_path(dp_simplify([region_proj(x, y, 17.5, 57.4) for x, y in ring], 1.2))
    if not d: continue
    if 56.8 < cy < 58.1 and 17.7 < cx < 19.3:
        gotland_paths.append(d)
    else:
        swe_other.append(d)

# MAP-2 1965 Blackout: US East + SE Canada + Great Lakes
na_e_bb = (-86.0, 37.0, -66.0, 49.5)
na_e_land = land_proj_paths(['USA', 'CAN'], na_e_bb, -76.0, 42.5, 2.5)
na_e_lakes = lake_paths(na_e_bb, -76.0, 42.5, 1.5)

# MAP-3 North America full
na_full_bb = (-129.0, 25.0, -60.0, 59.0)
na_full_land = land_proj_paths(['USA', 'CAN', 'MEX'], na_full_bb, -96.0, 41.0, 5.0)
na_full_lakes = lake_paths(na_full_bb, -96.0, 41.0, 3.0)

# MAP-4 USSR 1150 kV: Southern Siberia - N Kazakhstan - Urals
su_bb = (52.0, 43.0, 88.0, 60.5)
su_land = land_proj_paths(['RUS', 'KAZ', 'MNG', 'CHN', 'KGZ', 'UZB', 'BLR'], su_bb, 70.0, 51.0, 4.0)
su_rus_only = land_proj_paths(['RUS'], su_bb, 70.0, 51.0, 3.5)

extra_maps = {
    'swe_main': swe_other, 'gotland': gotland_paths, 'swe_bb': swe_bb, 'swe_ref': [17.5, 57.4],
    'na_e_land': na_e_land, 'na_e_lakes': na_e_lakes, 'na_e_bb': na_e_bb, 'na_e_ref': [-76.0, 42.5],
    'na_full_land': na_full_land, 'na_full_lakes': na_full_lakes, 'na_full_bb': na_full_bb, 'na_full_ref': [-96.0, 41.0],
    'su_land': su_land, 'su_rus_only': su_rus_only, 'su_bb': su_bb, 'su_ref': [70.0, 51.0],
}
print('extra maps paths:', {k: len(v) for k, v in extra_maps.items() if isinstance(v, list)})

out = (
    '// Auto-generated map paths (Albers 105E 25N/47N scale x1000 for China; local cos(37) scale x1000 for Japan)\n'
    'window.MAPDATA = ' + json.dumps({
        'cn_main_provinces': prov_paths_main,
        'cn_main_outline': edge_boundary_path(all_main_rings),
        'cn_taiwan': tw_path_main,
        'cn_inset_polys': prov_paths_inset,
        'cn_jd_dashes': jd_dash_paths,
        'cn_jd_lines': jd_lines,
        'cn_main_bbox': [round(minx, 1), round(miny, 1), round(maxx - minx, 1), round(maxy - miny, 1)],
        'cn_inset_view': [round(ix0, 1), round(iy0, 1), round(ix1 - ix0, 1), round(iy1 - iy0, 1)],
        'jp_land': jp_land,
        'jp_neighbors': nb_land,
        'extra_maps': extra_maps,
    }, ensure_ascii=False) + ';\n'
)
(ROOT / 'data/mapdata.js').write_text(out, encoding='utf-8')
print('mapdata.js size:', len(out))
