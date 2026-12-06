import sys, json, urllib.request, urllib.parse, time
UA = {'User-Agent': 'FamilySongbookBuilder/1.0 (personal, non-commercial)'}
def api(host, **p):
    p.update(format='json')
    u = f'https://{host}/w/api.php?' + urllib.parse.urlencode(p)
    with urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=25) as r: return json.load(r)
queries = json.load(open(sys.argv[1]))
for sid, host, q in queries:
    try:
        res = api(host, action='query', list='search', srsearch=q, srlimit=6)['query']['search']
        print(f'## {sid} [{host}] {q}')
        for x in res: print(f'   - {x["title"]}  (size {x["size"]})')
    except Exception as e: print(sid, 'ERR', e)
    time.sleep(4)
