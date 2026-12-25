"""Builds public/js/songs-data.js from public-domain sources (hymnary.org pages + Wikipedia/Wikisource wikitext)
plus the list of songs that only link out. Run: python3 -I build_data.py"""
import json, re, html, os, sys, unicodedata
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wclean import poems, clean

HERE = os.path.dirname(os.path.abspath(__file__))
HY = os.environ.get('HYMNARY_DIR', '/tmp/src/hy')
WK = os.environ.get('WIKI_DIR', '/tmp/src/wiki')
OUT = os.path.join(HERE, '..', 'public', 'js', 'songs-data.js') if os.path.isdir(os.path.join(HERE, '..', 'public')) \
    else os.path.join(HERE, '..', 'christmas-songbook', 'public', 'js', 'songs-data.js')

meta = {s['id']: s for s in json.load(open(os.path.join(HERE, 'pd_songs.json')))}
linked = json.load(open(os.path.join(HERE, 'linked_songs.json')))
hy_report = json.load(open(os.path.join(HY, '_report.json')))


def tidy_line(l):
    l = html.unescape(l).replace('\xa0', ' ')
    l = re.sub(r'\s+', ' ', l).strip()
    return l


def stanzas_from_text(text):
    out = []
    for block in re.split(r'\n\s*\n', text.strip()):
        lines = [tidy_line(x) for x in block.split('\n')]
        lines = [x for x in lines if x]
        if lines:
            out.append(lines)
    return out


def from_hymnary(sid):
    h = open(f'{HY}/{sid}.html', encoding='utf-8', errors='ignore').read()
    i = h.find("id='at_fulltext'")
    j = h.find("<div property='text'>", i)
    seg = h[j:]
    end = seg.find('</div></div>')
    seg = seg[:end]
    cite = re.findall(r'Sources?:\s*(?:<[^>]+>\s*)*([^<]+)', seg)
    cite = {tidy_line(c) for c in cite}
    paras = [x.split('</p>')[0] for x in seg.split('<p>')[1:]]
    st = []
    for p in paras:
        p = re.split(r'(?:<br\s*/?>\s*)*Source:', p)[0]
        p = re.sub(r'<br\s*/?>', '\n', p)
        p = re.sub(r'<[^>]+>', '', p)
        p = re.split(r'\bSources?:', p)[0]
        lines = [tidy_line(x) for x in p.split('\n')]
        lines = [x for x in lines if x and x not in cite]
        if lines:
            st.append(lines)
    if st and len(st[-1]) == 1 and len(st[-1][0]) <= 48 and re.search(r'\d{4}|Hymn|Psalter|Timeless Truths|Glory to God|Worship|Songs? of|Book', st[-1][0]):
        st = st[:-1]
    return st, f'https://hymnary.org/text/{hy_report[sid]}', 'Hymnary.org'


def wiki_file(sid, host):
    for cand in (f'{WK}/{sid}__{host}.txt', f'{WK}/{sid}__{host.split(".")[0]}.txt'):
        if os.path.exists(cand):
            return cand
    return None


def wiki_url(host, title):
    return f'https://{host}.org/wiki/' + title.replace(' ', '_')


def from_wiki(sid, host, how):
    fn = wiki_file(sid, host)
    if not fn:
        return None
    raw = open(fn).read()
    title, body = raw.split('\n', 1)
    st = []
    if how[0] == 'poems':
        ps = poems(body)
        for k in how[1]:
            if k < len(ps):
                part = stanzas_from_text(ps[k].replace(' / ', '\n'))
                if part and len(part[0]) == 1 and len(part) > 1 and part[0][0].endswith('.') and len(part[0][0]) < 30:
                    part = part[1:]  # drop a heading line like "Der Tannenbaum."
                st += part
    elif how[0] == 'afterheader':
        b = re.sub(r'^.*?\{\{header.*?\n\}\}', '', body, count=1, flags=re.S)
        b = re.split(r'\n==|\{\{PD|\{\{authority|\[\[Category', b)[0]
        b = re.sub(r'<br\s*/?>\s*\n', '\n', b)
        b = '\n'.join(l for l in b.split('\n') if not re.match(r'^[a-z]{2,3}:', l))
        st = stanzas_from_text(clean(b))
    elif how[0] == 'blockquote':
        m = re.search(r'<blockquote>(.*?)</blockquote>', body, flags=re.S)
        if m:
            st = stanzas_from_text(clean(m.group(1)))
    if not st:
        return None
    return st, wiki_url(host, title), ('Wikisource' if 'wikisource' in host else 'Wikipedia')


WIKI = {
    'coventry-carol': ('en.wikisource', ('poems', [0])),
    'kling-glockchen': ('de.wikipedia', ('poems', [0])),
    'o-holy-night': ('en.wikisource', ('poems', [0])),
    'once-in-royal': ('en.wikipedia', ('poems', [0])),
    'patapan': ('en.wikipedia', ('poems', [2])),
    'wassail': ('en.wikipedia', ('poems', [0, 1])),
    'come-thou-long-expected': ('en.wikisource', ('afterheader',)),
    'christmas-is-coming': ('en.wikipedia', ('blockquote',)),
    'o-christmas-tree': ('en.wikisource', ('poems', [1])),
    'hark-herald': ('en.wikipedia', ('poems', [2, 7, 12])),
    'stille-nacht': ('de.wikipedia', ('poems', [3, 10, 5])),
    'o-tannenbaum': ('de.wikipedia', ('poems', [1])),
    'o-come-all-ye': ('en.wikisource', ('afterheader',)),
    'mary-had-a-baby': ('en.wikipedia', ('poems', [0])),
}

REFRAIN_RE = re.compile(r'^\(?\s*(refrain|chorus|kehrreim|refr\.)\s*[:.)]?\s*', re.I)
NUM_RE = re.compile(r'^\(?\d{1,2}(?:[.)]\s*|\s+)')


def normalize(st):
    """Strip verse numbers, find refrains, merge number-only stanzas, collapse repeated refrains."""
    merged, pending_num = [], False
    for s in st:
        if re.fullmatch(r'\d{1,2}\.?', s[0]):
            pending_num = True
            merged.append(list(s[1:]))
            continue
        if pending_num and merged:
            merged[-1] += s
        else:
            merged.append(list(s))
    st = [s for s in merged if s]
    verses = []
    for s in st:
        lines = list(s)
        chorus = False
        lines[0] = NUM_RE.sub('', lines[0])
        if REFRAIN_RE.match(lines[0]):
            chorus = True
            rest = REFRAIN_RE.sub('', lines[0]).strip()
            lines = ([rest] if rest else []) + lines[1:]
        # inline "Refrain:" in the middle of a stanza -> split
        for idx in range(1, len(lines)):
            if REFRAIN_RE.match(lines[idx]):
                head, tail = lines[:idx], lines[idx:]
                tail[0] = REFRAIN_RE.sub('', tail[0]).strip()
                tail = [x for x in tail if x]
                verses.append({'c': chorus, 'l': head})
                lines, chorus = tail, True
                break
        lines = [l for l in lines if l and not re.match(r'^(source|quelle)\s*:', l, re.I) and not re.match(r'^\(text\b', l, re.I)]
        add_marker = False
        clean_lines = []
        for l in lines:
            m2 = re.search(r'\s*\[?\s*(refrain|chorus)\s*\]?\.?\s*$', l, re.I)
            if m2 and m2.start() > 0:
                l = l[:m2.start()].rstrip(); add_marker = True
            l = re.sub(r'^\[(.*)\]$', r'\1', l)
            if l:
                clean_lines.append(l)
        if clean_lines:
            verses.append({'c': chorus, 'l': clean_lines})
            if add_marker:
                verses.append({'r': 1})
    # repeated identical stanzas -> first is the chorus, later ones become a marker
    seen = {}
    out = []
    for v in verses:
        if 'r' in v:
            if not out or 'r' not in out[-1]:
                out.append(v)
            continue
        key = '\n'.join(v['l']).lower()
        if key in seen:
            out[seen[key]]['c'] = True
            out.append({'r': 1})
        else:
            seen[key] = len(out)
            out.append(v)
    return out


def norm_key(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9 ]+', '', s)


songs, missing = [], []
for sid, m in meta.items():
    got = None
    if hy_report.get(sid) and os.path.exists(f'{HY}/{sid}.html'):
        _h = open(f'{HY}/{sid}.html', encoding='utf-8', errors='ignore').read()
        _i = _h.find("id='at_fulltext'")
        if 'copyrighted' not in _h[_i:_i + 600]:
            got = from_hymnary(sid)
    if sid in WIKI and (not got or not got[0]):
        host, how = WIKI[sid]
        got = from_wiki(sid, host, how) or got
    rec = {'id': sid, 't': m['t'], 'by': m['by'], 'art': m['art'], 'k': m['k']}
    for opt in ('adv', 'de', 'en', 'core'):
        if opt in m:
            rec[opt] = m[opt]
    if got and got[0]:
        words = set(norm_key(' '.join(m['first'])).split()) - {'the', 'a', 'o', 'of', 'and', 'in', 'on', 'to', 'all', 'ye'}
        firstline = norm_key(' '.join(got[0][0][:2]))
        if not any(w in firstline.split() for w in words):
            print('  !! source text does not match', sid, '-> link instead'); got = None
    if got and got[0]:
        rec['v'] = normalize(got[0])
        rec['src'] = {'n': got[2], 'u': got[1]}
    else:
        rec['link'] = m.get('fallback', 'web')
        if sid != 'people-look-east':
            rec['pd'] = 1
        missing.append(sid)
    songs.append(rec)

for L in linked:
    rec = {'id': 'x-' + re.sub(r'[^a-z0-9]+', '-', norm_key(L['t'])).strip('-'), 't': L['t'], 'by': L.get('by', ''),
           'art': L['art'], 'k': L.get('k', 'f'), 'link': L.get('link', 'web')}
    if L.get('q'):
        rec['q'] = L['q']
    if L.get('core'):
        rec['core'] = 1
    songs.append(rec)

# --- Prefer the versions from the family's old songbook site (public-domain songs only; see tools/clean_aha.py) ---
AHA = os.environ.get('AHA_CLEAN', '/tmp/aha/clean.json')
if os.path.exists(AHA):
    aha = json.load(open(AHA))
    amap = json.load(open(os.path.join(HERE, 'aha_map.json')))
    url_of = {sid: 'https://www.ah-ha-moment.com/items/' + html.unescape(slug) for slug, sid in amap.items()}
    url_of['stille-nacht'] = url_of.get('silent-night')
    by_id = {r['id']: r for r in songs}
    for sid, text in aha.items():
        r = by_id.get(sid)
        if not r or not text.strip():
            continue
        for k in ('v', 'link', 'pd'):
            r.pop(k, None)
        r['lt'] = text
        r['src'] = {'n': 'our old songbook site (ah-ha-moment.com)', 'u': url_of.get(sid, 'https://www.ah-ha-moment.com/christmas-songs')}
    print('using ah-ha-moment versions for', len(aha), 'songs')

ids = [s['id'] for s in songs]
assert len(ids) == len(set(ids)), 'duplicate ids'
os.makedirs(os.path.dirname(OUT), exist_ok=True)
with open(OUT, 'w', encoding='utf-8') as f:
    f.write('/* Generated by tools/build_data.py. Lyrics are public-domain texts; each song lists its source. */\n')
    f.write('window.SONG_DATA = ')
    json.dump(songs, f, ensure_ascii=False, separators=(',', ':'))
    f.write(';\n')

# --- report (no full lyrics printed) ---
for s in songs:
    if 'v' in s:
        verses = [v for v in s['v'] if 'l' in v]
        if not verses: continue
        flags = ''.join('C' if v.get('c') else ('r' if 'r' in v else 'v') for v in s['v'])
        print(f"{s['id']:24s} {len(verses):2d} blocks [{flags}]  first: {verses[0]['l'][0][:34]!r}  src={s['src']['n']}")
print('\nWITH LYRICS:', sum(1 for s in songs if 'v' in s or 'lt' in s), ' LINK ONLY:', sum(1 for s in songs if 'link' in s), ' TOTAL:', len(songs))
print('PD songs without a source yet (link for now):', missing)
