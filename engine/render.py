import argparse
import base64
import json
import math
import multiprocessing as mp
import os
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'tools' / 'pylibs'))

from playwright.sync_api import sync_playwright

CHROME = os.environ.get('CHROME_PATH') or r"C:\Program Files\Google\Chrome\Application\chrome.exe"
HTML_URL = (ROOT / 'engine' / 'index.html').as_uri()

# Representative sample times per shot (richest built state, never inside intentional pure-black gaps)
SAMPLE_T = {
    'J01': 1.95, 'J02': 5.4, 'J03': 9.6, 'J04': 13.8, 'J05': 15.90,
    'J06': 18.8, 'J07': 23.5, 'J08': 28.2, 'J09': 33.45, 'J10': 37.3,
    'J11': 41.8, 'J12': 43.5, 'J13': 48.1, 'J14': 52.6, 'J15': 56.2,
    'J16': 60.6, 'J17': 63.375, 'J18': 66.9, 'J19': 71.6, 'J20': 75.4,
    'J21': 80.3, 'J22': 84.4, 'J23': 88.2, 'J24': 92.4, 'J25': 96.5,
    'J26': 101.4, 'J27': 105.4, 'J28': 110.26, 'J29': 113.6, 'J30': 118.2,
    'J31': 122.6, 'J32': 126.2, 'J33': 130.6, 'J34': 134.8, 'J35': 139.98,
    'J36': 143.6, 'J37': 147.8, 'J38': 152.4, 'J39': 156.95, 'J40': 158.6,
}

EXTRA_SAMPLES = [
    ('J13b', 'J13', 46.5, 'J13 · 前段（同步稳定爬升 δ≈88°）', 46.5),
    ('J22a', 'J22', 83.85, 'J22 · 降压数字平滑递减（滚动中）', 83.85),
    ('J28a', 'J28', 107.4, 'J28 · 前段（6 英寸晶闸管特写）', 107.4),
    ('J35a', 'J35', 137.6, 'J35 · 前段（柔直四星点亮地图）', 137.6),
    ('J39a', 'J39', 156.05, 'J39 · 末次滚奏三束光带对齐三卡', 156.05),
]

AUDIT_JS = '''(args) => {
    const { shotId } = args;
    const texts = Array.from(document.querySelectorAll('#stage text')).map(el => {
        let op = 1;
        let cur = el;
        while (cur && cur.tagName !== 'svg') {
            if (cur.hasAttribute('opacity')) op *= parseFloat(cur.getAttribute('opacity'));
            cur = cur.parentElement;
        }
        const cs = getComputedStyle(el);
        op *= parseFloat(cs.opacity || '1');
        const r = el.getBoundingClientRect();
        const fs = parseFloat(cs.fontSize);
        const isSub = el.classList.contains('sub-zh') || el.classList.contains('sub-en');
        return { text: el.textContent, fs, op, isSub, x0: r.left, y0: r.top, x1: r.right, y1: r.bottom };
    }).filter(t => t.op > 0.12 && t.y1 > t.y0 + 1 && t.x1 > t.x0 + 1);

    const small = texts.filter(t => t.fs < 23.99).map(t => ({ text: t.text, fs: t.fs }));
    const offscreen = texts.filter(t => t.x0 < -2 || t.x1 > 1922 || t.y0 < -2 || t.y1 > 1082).map(t => ({ text: t.text, box: [t.x0|0, t.y0|0, t.x1|0, t.y1|0] }));
    const safeZone = [];
    if (shotId !== 'J40') {
        texts.forEach(t => {
            if (t.isSub) return;
            // subtitle safe zone y=864..1026 (subtitle elements excluded; non-subtitle text must not cross 864)
            if (t.y1 > 865 && t.y0 < 1026) {
                safeZone.push({ text: t.text, y: [Math.round(t.y0), Math.round(t.y1)] });
            }
        });
    }
    const overlaps = [];
    for (let i = 0; i < texts.length; i++) {
        for (let j = i + 1; j < texts.length; j++) {
            const a = texts[i], b = texts[j];
            if (a.isSub || b.isSub) continue; // subtitle pair checked separately by position
            const ox = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
            const oy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
            if (ox > 3 && oy > 3) {
                overlaps.push({ a: a.text, b: b.text, ox: Math.round(ox), oy: Math.round(oy) });
            }
        }
    }
    return { textCount: texts.length, minFs: texts.length ? Math.min(...texts.map(t => t.fs)) : null, small, offscreen, safeZone, overlaps };
}'''


def make_sheet_html(title, subtitle, items, cols):
    cards = []
    for it in items:
        src = (ROOT / 'stills' / 'frames' / it['file']).as_uri()
        t_str = f"{it['t']:.2f}s"
        cards.append(f'''
        <div class="card">
          <div class="imgwrap"><img src="{src}"/></div>
          <div class="cap">
            <span class="id">{it['label']}</span>
            <span class="t">{t_str}</span>
          </div>
          <div class="subcap">{it['desc']}</div>
        </div>''')
    rows = (len(items) + cols - 1) // cols
    card_w = 560
    page_w = cols * (card_w + 24) + 48
    page_h = 130 + rows * (315 + 84 + 26) + 40
    return f'''<!DOCTYPE html><html><head><meta charset="utf-8"><style>
    @font-face {{ font-family: 'Noto Sans SC'; src: url('{(ROOT/'engine/fonts/NotoSansSC.ttf').as_uri()}'); font-weight: 100 900; }}
    @font-face {{ font-family: 'JetBrains Mono'; src: url('{(ROOT/'engine/fonts/JetBrainsMono.ttf').as_uri()}'); }}
    html, body {{ margin: 0; padding: 0; background: #05080F; color: #ECEAF2; font-family: 'Noto Sans SC', sans-serif; }}
    .header {{ padding: 28px 36px 18px 36px; border-bottom: 2px solid #D9AE62; }}
    .header h1 {{ margin: 0 0 10px 0; font-size: 34px; color: #FFF6E5; letter-spacing: 2px; }}
    .header p {{ margin: 0; font-size: 22px; color: #9AA4B8; }}
    .grid {{ display: grid; grid-template-columns: repeat({cols}, {card_w}px); gap: 24px; padding: 26px 24px; }}
    .card {{ background: #0B1322; border: 1px solid #2B3D58; border-radius: 12px; overflow: hidden; }}
    .imgwrap img {{ display: block; width: 100%; aspect-ratio: 16/9; object-fit: cover; }}
    .cap {{ display: flex; justify-content: space-between; align-items: center; padding: 12px 16px 4px 16px; }}
    .id {{ font-size: 24px; font-weight: 700; color: #D9AE62; }}
    .t {{ font-size: 22px; font-family: 'JetBrains Mono', monospace; color: #9AA4B8; }}
    .subcap {{ font-size: 21px; color: #C8CFDC; padding: 2px 16px 12px 16px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }}
    </style></head><body>
    <div class="header"><h1>{title}</h1><p>{subtitle}</p></div>
    <div class="grid">{''.join(cards)}</div>
    </body></html>'''


def run_sheet():
    out_dir = ROOT / 'stills' / 'frames'
    out_dir.mkdir(parents=True, exist_ok=True)
    meta_list = json.loads(__import__('re').sub(r'^window\.SHOTS_META = |;\s*$', '', (ROOT / 'engine/data/subs.js').read_text(encoding='utf-8').splitlines()[1]))
    meta_map = {m['id']: m for m in meta_list}

    items_main = []
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=CHROME, headless=True, args=['--allow-file-access-from-files', '--force-color-profile=srgb'])
        page = browser.new_page(viewport={'width': 1920, 'height': 1080}, device_scale_factor=1)
        page.goto(HTML_URL, wait_until='load')
        page.wait_for_function('window.READY === true')
        page.evaluate('document.fonts.ready')
        # Verify all 40 shots registered
        reg = page.evaluate('Object.keys(window.SHOTS).sort()')
        missing = [m['id'] for m in meta_list if m['id'] not in reg]
        print('Registered shots:', len(reg), 'Missing:', missing)
        if missing:
            raise RuntimeError(f'Missing shot renderers: {missing}')

        audit_report = {}
        for m in meta_list:
            sid = m['id']
            t = SAMPLE_T[sid]
            page.evaluate(f'window.renderScene("{sid}", {t})')
            rep = page.evaluate(AUDIT_JS, {'shotId': sid})
            audit_report[sid] = rep
            fname = f'{sid}_t{t:.2f}.png'
            page.screenshot(path=str(out_dir / fname), clip={'x': 0, 'y': 0, 'width': 1920, 'height': 1080})
            issues = []
            if rep['small']: issues.append(f"small({rep['small'][:3]})")
            if rep['offscreen']: issues.append(f"offscreen({rep['offscreen'][:3]})")
            if rep['safeZone']: issues.append(f"safeZone({rep['safeZone'][:3]})")
            if rep['overlaps']: issues.append(f"overlap({rep['overlaps'][:4]})")
            print(f"{sid} t={t:.2f} texts={rep['textCount']} minFs={rep['minFs']} -> " + ('; '.join(issues) if issues else 'OK'))
            items_main.append({'id': sid, 't': t, 'file': fname, 'label': f"{sid} · {m['t0']:.2f}–{m['t1']:.2f}s", 'desc': m['name'], 't0': m['t0']})

        # Extra phase samples
        extra_items = []
        for key, sid, t, label, _ in EXTRA_SAMPLES:
            page.evaluate(f'window.renderScene("{sid}", {t})')
            rep = page.evaluate(AUDIT_JS, {'shotId': sid})
            fname = f'{key}_t{t:.2f}.png'
            page.screenshot(path=str(out_dir / fname), clip={'x': 0, 'y': 0, 'width': 1920, 'height': 1080})
            m = meta_map[sid]
            print(f"EXTRA {key} ({sid}) t={t:.2f} overlaps={len(rep['overlaps'])} small={len(rep['small'])} safe={len(rep['safeZone'])}")
            extra_items.append({'t': t, 'file': fname, 'label': label, 'desc': m['name'], 't0': m['t0'], 'key': key})

        # Pure black vacuum gap verification
        for gb_t, label in [(16.75, 'J05_black'), (93.29, 'J24_black')]:
            page.evaluate(f'window.renderScene("J05", {gb_t})' if gb_t < 50 else f'window.renderScene("J24", {gb_t})')
            rep = page.evaluate(AUDIT_JS, {'shotId': label})
            fname = f'{label}_t{gb_t:.2f}.png'
            page.screenshot(path=str(out_dir / fname), clip={'x': 0, 'y': 0, 'width': 1920, 'height': 1080})
            print(f'BLACK GAP t={gb_t}: textCount={rep["textCount"]} (must be 0)')

        browser.close()

    # Build 3 contact sheets covering t0 segments [0,33), [33,76), [76,159.9]
    seg1 = [x for x in items_main if x['t0'] < 33]  # 9 shots J01..J09
    seg2 = [x for x in items_main if 33 <= x['t0'] < 76]  # 11 shots J10..J20
    seg2_extra = [e for e in extra_items if e['t0'] < 76]  # J13b -> 12th cell
    seg3_main = [x for x in items_main if x['t0'] >= 76]  # 20 shots J21..J40
    # Keep chronological order by sample time t for seg3 mixing extras? Put main 20 then 4 extras in remaining slots -> 24 cells 4x6
    seg3_all = seg3_main + [e for e in extra_items if e['t0'] >= 76]
    # For seg2 chronological with J13b inserted right after J13
    seg2_all = []
    for x in seg2:
        seg2_all.append(x)
        seg2_all.extend([e for e in seg2_extra if e['label'].startswith(x['id'] + ' ')])

    sheets = [
        ('《三门课，一张网》 · V5 分镜联络表 Sheet 1 / 3', '时间段 0–33s · J01–J09（9 个镜头原尺寸抽帧，点击单帧可看 1080p 原图）', seg1, 3, 'sheet_0-33s.png', 1920),
        ('《三门课，一张网》 · V5 分镜联络表 Sheet 2 / 3', '时间段 33–76s · J10–J20（含 J13 稳定爬升前段补充帧，共 12 格）', seg2_all, 4, 'sheet_33-76s.png', 2560),
        ('《三门课，一张网》 · V5 分镜联络表 Sheet 3 / 3', '时间段 76–159.9s · J21–J40（含 J22/J28/J35/J39 前段补充帧，共 24 格）', seg3_all, 4, 'sheet_76-159.9s.png', 2560),
    ]

    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=CHROME, headless=True, args=['--allow-file-access-from-files', '--force-color-profile=srgb'])
        for title, sub, items, cols, fname, vw in sheets:
            html = make_sheet_html(title, sub, items, cols)
            hp = out_dir / f'{fname}.html'
            hp.write_text(html, encoding='utf-8')
            page = browser.new_page(viewport={'width': vw, 'height': 1080}, device_scale_factor=1)
            page.goto(hp.as_uri(), wait_until='load')
            page.evaluate('document.fonts.ready')
            page.wait_for_timeout(200)
            out_p = ROOT / 'stills' / fname
            page.screenshot(path=str(out_p), full_page=True)
            print('Wrote contact sheet:', out_p, f'({out_p.stat().st_size/1024:.0f} KB)')
            page.close()
        browser.close()

    (ROOT / 'stills/qc_report.json').write_text(json.dumps(audit_report, ensure_ascii=False, indent=2), encoding='utf-8')
    n_clean = sum(1 for r in audit_report.values() if not r['small'] and not r['offscreen'] and not r['safeZone'] and not r['overlaps'])
    print(f'QC clean shots: {n_clean}/40')


_WORKER = {}


def load_timeline():
    sb = json.loads((ROOT / 'storyboard' / 'storyboard.json').read_text(encoding='utf-8'))
    vw = sb['meta']['visual_world']
    fps = int(vw.get('fps', 30))
    total_frames = int(vw.get('total_frames', 4797))
    shots = sorted([(s['id'], float(s['t0']), float(s['t1'])) for s in sb['shots']], key=lambda x: x[1])
    return fps, float(vw.get('duration_s', 159.895)), total_frames, shots


def _shot_id_at(t, shots):
    for sid, t0, t1 in shots:
        if t0 <= t < t1:
            return sid
    return shots[-1][0]


def _open_render_session(chrome_path):
    pw = sync_playwright().start()
    launch_args = [
        '--allow-file-access-from-files',
        '--force-color-profile=srgb',
        '--disable-background-timer-throttling',
        '--disable-renderer-backgrounding',
    ]
    exe = chrome_path if chrome_path and Path(chrome_path).exists() else None
    browser = pw.chromium.launch(executable_path=exe, headless=True, args=launch_args)
    page = browser.new_page(viewport={'width': 1920, 'height': 1080}, device_scale_factor=1)
    page.goto(HTML_URL, wait_until='load')
    page.wait_for_function('window.READY === true')
    n_shots = page.evaluate('Object.keys(window.SHOTS).length')
    if n_shots != 40:
        raise RuntimeError(f'Expected 40 registered shots, got {n_shots}')
    _warmup_fonts_and_shots(page)
    cdp = page.context.new_cdp_session(page)
    return pw, browser, page, cdp


def _warmup_fonts_and_shots(page):
    _, _, _, shots = load_timeline()
    sample_times = {s[0]: SAMPLE_T[s[0]] for s in shots if s[0] in SAMPLE_T}
    page.evaluate('''async ({sampleTimes}) => {
        const fontPromises = Array.from(document.fonts).map(f => f.load());
        const specs = [
            '500 32px "JetBrains Mono"', '700 32px "JetBrains Mono"',
            '400 32px "Noto Sans SC"', '700 32px "Noto Sans SC"', '900 32px "Noto Sans SC"',
            '700 32px "Noto Serif SC"', '900 32px "Noto Serif SC"',
            '400 32px "EB Garamond"', '700 32px "EB Garamond"',
            '400 24px "Noto Sans JP Local"', '500 24px "Noto Sans JP Local"', '700 24px "Noto Sans JP Local"'
        ];
        const sampleText = '三门课一张网0123456789Hz±δωαμΦπθΔ√∠°—–·≈≤≥QuébecÖstersjönСССРРоссияКостанайКокшетауЭкибастузЧелябинскРоссияКазахстан日本東京電力设计输电线新潟县福岛县群马县关东首都圈旧通商产业省南磐城柏崎刈羽核电站南新潟幹線西群馬幹線東群馬幹線南いわき幹線柏崎刈羽原子力発電所SCRmisacbus';
        for (const sp of specs) {
            fontPromises.push(document.fonts.load(sp, sampleText));
        }
        await Promise.all(fontPromises);
        await document.fonts.ready;
        // Prime lazy CJK glyph sets & font-matching caches across every shot renderer once
        for (const [sid, t] of Object.entries(sampleTimes)) {
            window.renderScene(sid, t);
            await document.fonts.ready;
        }
        await Promise.all(Array.from(document.fonts).map(f => f.load()));
        await document.fonts.ready;
        window.renderScene('J01', 0.5);
        const bad = Array.from(document.fonts).filter(f => f.status !== 'loaded').map(f => f.family + ':' + f.status);
        if (bad.length) throw new Error('Unloaded font faces: ' + bad.join(', '));
    }''', {'sampleTimes': sample_times})


def _close_render_session(sess):
    pw, browser, page, cdp = sess
    try:
        browser.close()
    finally:
        pw.stop()


def _capture_png(cdp, page, sid, t):
    page.evaluate('([sid, t]) => window.renderScene(sid, t)', [sid, float(t)])
    res = cdp.send('Page.captureScreenshot', {'format': 'png', 'optimizeForSpeed': True})
    return base64.b64decode(res['data'])


def _init_worker(frames_dir_str, chrome_path, shots, fps, overwrite):
    import atexit
    atexit.register(_close_worker)
    _WORKER['frames_dir'] = Path(frames_dir_str)
    _WORKER['frames_dir'].mkdir(parents=True, exist_ok=True)
    _WORKER['shots'] = shots
    _WORKER['fps'] = fps
    _WORKER['overwrite'] = overwrite
    _WORKER['sess'] = _open_render_session(chrome_path)


def _close_worker():
    if 'sess' in _WORKER:
        _close_render_session(_WORKER.pop('sess'))


def _worker_batch(indices):
    frames_dir = _WORKER['frames_dir']
    shots = _WORKER['shots']
    fps = _WORKER['fps']
    overwrite = _WORKER['overwrite']
    pw, browser, page, cdp = _WORKER['sess']
    done = 0
    for i in indices:
        out_p = frames_dir / f'frame_{i:05d}.png'
        if not overwrite and out_p.exists() and out_p.stat().st_size > 10000:
            continue
        t = i / fps
        sid = _shot_id_at(t, shots)
        png_bytes = _capture_png(cdp, page, sid, t)
        tmp_p = frames_dir / f'.tmp_{os.getpid()}_{i:05d}.png'
        with open(tmp_p, 'wb') as f:
            f.write(png_bytes)
        os.replace(tmp_p, out_p)
        done += 1
    return done


def run_det(chrome_path, shots, fps):
    import hashlib
    sess = _open_render_session(chrome_path)
    try:
        pw, browser, page, cdp = sess
        times = [0.5, 16.8, 16.95, 34.955, 93.29, 93.5, 110.40, 110.4333, 139.98, 158.6]
        first = {}
        for t in times:
            sid = _shot_id_at(t, shots)
            b = _capture_png(cdp, page, sid, t)
            first[t] = hashlib.sha256(b).hexdigest()
        for k in range(60):
            t = (k * 2.61803398875) % 159.8
            sid = _shot_id_at(t, shots)
            page.evaluate('([sid, t]) => window.renderScene(sid, t)', [sid, t])
        mismatches = []
        for t in reversed(times):
            sid = _shot_id_at(t, shots)
            b = _capture_png(cdp, page, sid, t)
            h = hashlib.sha256(b).hexdigest()
            if h != first[t]:
                mismatches.append(t)
            print(f'DET t={t:.4f} ({sid}) hash_match={h == first[t]}')
        if mismatches:
            raise RuntimeError(f'Determinism check failed at t={mismatches}')
        print('DET PASS: all repeat renders byte-identical')
    finally:
        _close_render_session(sess)


def run_stills_times(times, out_dir, chrome_path, shots, fps):
    out_dir.mkdir(parents=True, exist_ok=True)
    sess = _open_render_session(chrome_path)
    try:
        pw, browser, page, cdp = sess
        for t in times:
            sid = _shot_id_at(t, shots)
            b = _capture_png(cdp, page, sid, t)
            p = out_dir / f't_{t:07.3f}_{sid}.png'
            p.write_bytes(b)
            print(f'STILL t={t:.4f} ({sid}) -> {p}')
    finally:
        _close_render_session(sess)


def run_video_frames(frames_dir, clip, jobs, chrome_path, batch_size, overwrite):
    fps, dur, total_frames, shots = load_timeline()
    frames_dir.mkdir(parents=True, exist_ok=True)
    if clip is not None:
        t0, t1 = clip
        i0 = max(0, int(math.ceil(t0 * fps - 1e-6)))
        i1 = min(total_frames - 1, int(math.ceil(t1 * fps - 1e-6)) - 1)
    else:
        i0, i1 = 0, total_frames - 1
    all_idx = list(range(i0, i1 + 1))
    if not overwrite:
        todo = [i for i in all_idx if not ((frames_dir / f'frame_{i:05d}.png').exists() and (frames_dir / f'frame_{i:05d}.png').stat().st_size > 10000)]
    else:
        todo = all_idx
    print(f'Frame range [{i0}, {i1}] ({len(all_idx)} frames), todo={len(todo)}, jobs={jobs}, fps={fps}, frames_dir={frames_dir}', flush=True)
    if not todo:
        print('All frames already rendered.', flush=True)
        return
    batches = [todo[k:k + batch_size] for k in range(0, len(todo), batch_size)]
    t_start = time.perf_counter()
    n_done = 0
    ctx = mp.get_context('spawn')
    pool = ctx.Pool(processes=jobs, initializer=_init_worker,
                    initargs=(str(frames_dir), chrome_path, shots, fps, overwrite))
    try:
        for _ in pool.imap_unordered(_worker_batch, batches, chunksize=1):
            n_done += 1
            if n_done % 10 == 0 or n_done == len(batches):
                elapsed = time.perf_counter() - t_start
                frames_done_est = min(len(todo), n_done * batch_size)
                rate = frames_done_est / max(elapsed, 1e-6)
                eta = (len(todo) - frames_done_est) / max(rate, 1e-6)
                print(f'PROGRESS batches {n_done}/{len(batches)} (~{frames_done_est}/{len(todo)} frames) '
                      f'elapsed={elapsed:.1f}s rate={rate:.1f}fps ETA={eta:.0f}s', flush=True)
        pool.close()
        pool.join()
    except Exception:
        pool.terminate()
        pool.join()
        raise
    missing = [i for i in all_idx if not (frames_dir / f'frame_{i:05d}.png').exists()]
    if missing:
        raise RuntimeError(f'Missing {len(missing)} frames after render, first={missing[:10]}')
    dt = time.perf_counter() - t_start
    print(f'RENDER COMPLETE: {len(all_idx)} frames in {dt:.1f}s ({len(todo)/max(dt,1e-6):.1f} fps render throughput)', flush=True)


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--sheet', action='store_true', help='Render all shot sample frames and 3 contact sheets')
    ap.add_argument('--video', action='store_true', help='Render full video PNG frame sequence (or --clip range)')
    ap.add_argument('--clip', nargs=2, type=float, metavar=('T0', 'T1'), help='Render only frames in [T0, T1) seconds')
    ap.add_argument('--jobs', type=int, default=min(12, os.cpu_count() or 4), help='Parallel worker processes')
    ap.add_argument('--frames', type=Path, default=ROOT / 'build' / 'frames', help='Output directory for PNG frames')
    ap.add_argument('--batch-size', type=int, default=15, help='Frames per scheduling batch')
    ap.add_argument('--overwrite', action='store_true', help='Re-render frames even if PNG already exists')
    ap.add_argument('--det', action='store_true', help='Run determinism check (same t rendered twice must hash-match)')
    ap.add_argument('--stills', type=str, default=None, help='Comma-separated timestamps (seconds) to render as stills')
    ap.add_argument('--stills-out', type=Path, default=ROOT / 'build' / 'stills_check', help='Output dir for --stills')
    args = ap.parse_args()
    fps, dur, total_frames, shots = load_timeline()
    if args.sheet:
        run_sheet()
    if args.det:
        run_det(CHROME, shots, fps)
    if args.stills:
        ts = [float(x.strip()) for x in args.stills.split(',') if x.strip()]
        run_stills_times(ts, args.stills_out, CHROME, shots, fps)
    if args.video or args.clip is not None:
        run_video_frames(args.frames, args.clip, args.jobs, CHROME, args.batch_size, args.overwrite)
