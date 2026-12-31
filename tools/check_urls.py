import re, json, glob, os, urllib.request, urllib.error, concurrent.futures

files = sorted(glob.glob('research/gemini_raw/*.md'))
seen = {}
for f in files:
    txt = open(f, encoding='utf-8').read()
    for title, url in re.findall(r'\[([^\]]+)\]\((https?://[^)\s]+)\)', txt):
        url_clean = url.strip()
        # strip long tracking params on xinhuanet for checking
        check_url = url_clean.split('?f_link_type=')[0] if 'f_link_type=' in url_clean else url_clean
        if check_url not in seen:
            seen[check_url] = {'title': title.strip(), 'orig_url': url_clean, 'sources': [os.path.basename(f)]}
        else:
            src = os.path.basename(f)
            if src not in seen[check_url]['sources']:
                seen[check_url]['sources'].append(src)

def check(item):
    url, info = item
    headers = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36'}
    for method in ('HEAD', 'GET'):
        try:
            req = urllib.request.Request(url, headers=headers, method=method)
            with urllib.request.urlopen(req, timeout=12) as resp:
                info['status'] = resp.getcode()
                info['final_url'] = resp.geturl()
                return info
        except urllib.error.HTTPError as e:
            info['status'] = e.code
            if method == 'HEAD' and e.code in (405, 403, 501, 406):
                continue
            return info
        except Exception as e:
            err = str(e)[:100]
            info['error'] = err
    info.setdefault('status', 'ERR')
    return info

items = list(seen.items())
print(f"Checking {len(items)} unique URLs...")
results = []
with concurrent.futures.ThreadPoolExecutor(max_workers=12) as ex:
    for r in ex.map(check, items):
        results.append(r)

json.dump(results, open('research/url_check_report.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
ok = sum(1 for r in results if isinstance(r.get('status'), int) and r['status'] < 400)
warn = sum(1 for r in results if r.get('status') in (401, 403, 429))
bad = len(results) - ok - warn
print(f"OK(2xx/3xx): {ok}, Restricted(401/403/429, likely anti-bot): {warn}, Bad/Error: {bad}")
for r in results:
    if isinstance(r.get('status'), int) and r['status'] >= 400 and r['status'] not in (401, 403, 429):
        print("BAD:", r['status'], r['title'][:40], r['orig_url'][:90])
    elif not isinstance(r.get('status'), int):
        print("ERR:", r['title'][:40], r['orig_url'][:90], r.get('error'))
