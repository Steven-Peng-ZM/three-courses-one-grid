import json
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'tools' / 'pylibs'))

from playwright.sync_api import sync_playwright

CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
HTML_URL = (ROOT / 'engine' / 'index.html').as_uri()
OUT_DIR = ROOT / 'stills'
OUT_DIR.mkdir(exist_ok=True)

STILLS = [
    ('J06', 18.80, 'J06_片名卡.png'),
    ('J10', 37.30, 'J10_晶闸管.png'),
    ('J23', 88.20, 'J23_日本特高压地图.png'),
    ('J25', 96.50, 'J25_中国特高压地图.png'),
]

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=CHROME, headless=True, args=['--allow-file-access-from-files', '--force-color-profile=srgb'])
    page = browser.new_page(viewport={'width': 1920, 'height': 1080}, device_scale_factor=1)
    page.goto(HTML_URL, wait_until='load')
    page.wait_for_function('window.READY === true')
    page.evaluate('document.fonts.ready')

    for sid, t, fname in STILLS:
        t_start = time.time()
        page.evaluate(f'window.renderScene("{sid}", {t})')
        # Audit font sizes & positions before screenshot
        audit = page.evaluate('''() => {
            const texts = Array.from(document.querySelectorAll('#stage text'));
            let minSize = 999;
            const small = [];
            texts.forEach(el => {
                const fs = parseFloat(getComputedStyle(el).fontSize);
                if (fs < minSize) minSize = fs;
                if (fs < 24) small.push({text: el.textContent, size: fs});
            });
            return {count: texts.length, minSize, small};
        }''')
        out = OUT_DIR / fname
        page.screenshot(path=str(out), clip={'x': 0, 'y': 0, 'width': 1920, 'height': 1080})
        dt = time.time() - t_start
        print(f'{sid} t={t}s -> {out.name} ({out.stat().st_size/1024:.0f} KB), render+shot {dt:.2f}s, text audit: {json.dumps(audit, ensure_ascii=False)}')

    browser.close()
