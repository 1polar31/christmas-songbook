import sys, json, urllib.request, urllib.parse, time, os
UA = {'User-Agent': 'FamilySongbookBuilder/1.0 (personal, non-commercial)'}
OUT = '/tmp/src/wiki'
items = json.load(open(sys.argv[1]))
last = {}
for sid, host, page in items:
    fn = f'{OUT}/{sid}__{host.replace(".org","")}.txt'
    if os.path.exists(fn): print(sid, 'cached'); continue
    wait = 12 - (time.time() - last.get(host, 0))
    if wait > 0: time.sleep(wait)
    u = f'https://{host}/w/api.php?' + urllib.parse.urlencode(dict(action='parse', page=page, prop='wikitext', format='json', formatversion=2, redirects=1))
    d = {'error': 'rate limited'}
    for attempt in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=25) as r: d = json.load(r)
            break
        except urllib.error.HTTPError as e:
            if e.code == 429: time.sleep(45 * (attempt + 1)); continue
            d = {'error': str(e)}; break
    last[host] = time.time()
    if 'parse' in d:
        open(fn, 'w').write(d['parse']['title'] + '\n' + d['parse']['wikitext'])
        print(sid, 'OK', d['parse']['title'], len(d['parse']['wikitext']))
    else: print(sid, 'FAIL', page, d.get('error'))
