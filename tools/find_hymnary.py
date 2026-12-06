"""Find hymnary.org text pages by first line; saves HTML of pages that have a full (public-domain) text."""
import re, sys, json, time, urllib.request, unicodedata, os
OUT = sys.argv[2]
songs = json.load(open(sys.argv[1]))
def slug(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()
    s = re.sub(r"['’]", '', s)
    return re.sub(r'[^a-z0-9]+', '_', s).strip('_')
def cands(first):
    w = slug(first).split('_'); out = []
    for lim in (40, 39, 41, 45, 35, 50, 30, 60, 200):
        acc = ''
        for x in w:
            nxt = (acc + '_' + x) if acc else x
            if len(nxt) > lim: break
            acc = nxt
        if acc and acc not in out: out.append(acc)
    return out
def get(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (songbook builder)'})
    try:
        with urllib.request.urlopen(req, timeout=25) as r: return r.status, r.read().decode('utf-8', 'ignore')
    except urllib.error.HTTPError as e: return e.code, ''
    except Exception as e: return 0, str(e)
report = {}
for s in songs:
    sid = s['id']; done = False
    if os.path.exists(f'{OUT}/{sid}.html'): report[sid] = 'cached'; continue
    tried = []
    for first in s['first']:
        for c in cands(first):
            if c in tried: continue
            tried.append(c)
            code, body = get('https://hymnary.org/text/' + c); time.sleep(0.6)
            if 'bunny-shield' in body: print('CHALLENGE -> stopping'); json.dump(report, open(f'{OUT}/_report.json','w'), indent=1); sys.exit(2)
            if code == 200 and "id='at_fulltext'" in body:
                open(f'{OUT}/{sid}.html', 'w').write(body); report[sid] = c; done = True; break
            elif code == 200:
                report.setdefault(sid + ':nofulltext', []).append(c)
        if done: break
    if not done: report[sid] = None
    print(sid, '->', report[sid], flush=True)
json.dump(report, open(f'{OUT}/_report.json', 'w'), indent=1)
