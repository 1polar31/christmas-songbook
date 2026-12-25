"""Turn ah-ha-moment.com song pages (public-domain songs only) into the songbook's lyrics format.
Input: /tmp/aha/lyrics.json (raw page text per song id). Output: /tmp/aha/clean.json {id: lyrics text}."""
import json, re
L = json.load(open('/tmp/aha/lyrics.json'))
LANG = re.compile(r'^(english|german|deutsch|spanish|español|tongan)\s*$', re.I)
NOTE = re.compile(r'^(source|songwriters?|text|words|music|original title|lyrics)\s*:', re.I)
INFO = re.compile(r'^\((choose which|originally written|here we come a-caroling is also)|^henry longfellow wrote|^johannes daniel falk', re.I)
END = re.compile(r'^(~~\s*end\s*~*|\(additional (verses|lyrics)\))$', re.I)
ROLE = re.compile(r'^\([^()]{1,24}:\)$')
NUM = re.compile(r'^\(?(\d{1,2})[.)]\s+')
LABEL = re.compile(r'^(\[[^\]]+\]|\((chorus|refrain)\)|chorus|refrain)$', re.I)
DIVIDER = '~~ Additional verses ~~'

def sections(text):
    secs, cur = [], {'lang': None, 'lines': []}
    for line in text.split('\n'):
        if LANG.match(line.strip()):
            if cur['lines'] or cur['lang']:
                secs.append(cur)
            cur = {'lang': line.strip().lower(), 'lines': []}
            continue
        cur['lines'].append(line.strip())
    secs.append(cur)
    return secs

def tidy(lines):
    out, skipping = [], False
    for s in lines:
        if NOTE.match(s):
            break                      # credits/notes end the song
        if skipping:                   # rest of an information paragraph
            if not s: skipping = False
            continue
        if INFO.match(s):
            skipping = True; continue
        if 'http' in s or len(s) > 110:
            continue
        if END.match(s):
            if DIVIDER not in [x for x in out[-3:]]:
                out += ['', DIVIDER, '']
            continue
        out.append(re.sub(r'^[—–-]\s+', '', re.sub(r'\s{2,}', ' ', s)))
    return out

def blocks_of(lines):
    blocks = [[]]
    for l in lines:
        if not l:
            if blocks[-1]: blocks.append([])
        elif l == DIVIDER:
            if blocks[-1]: blocks.append([])
            blocks[-1].append(l); blocks.append([])
        else:
            blocks[-1].append(l)
    return [b for b in blocks if b]

def restructure(lines):
    blocks = blocks_of(lines)
    singles = sum(1 for b in blocks if len(b) == 1) / max(1, len(blocks))
    if singles > 0.6:                  # page puts a blank line after every line: regroup by verse numbers / labels
        flat, blocks = [l for b in blocks for l in b], []
        for l in flat:
            if not blocks or NUM.match(l) or LABEL.match(l) or l == DIVIDER or ROLE.match(l) or (blocks[-1] and (blocks[-1][-1] == DIVIDER or LABEL.match(blocks[-1][-1]) is None and ROLE.match(blocks[-1][0] or '') is None and False)):
                blocks.append([l])
            else:
                blocks[-1].append(l)
    out = []
    for b in blocks:
        b = list(b)
        # a role line like "(Gaspar:)" stays at the top; a "2." number becomes a [Verse 2] label
        i = 1 if ROLE.match(b[0]) and len(b) > 1 else 0
        m = NUM.match(b[i])
        if m:
            b[i] = re.sub(r'^[—–-]\s+', '', NUM.sub('', b[i]))
            b = ['[Verse %s]' % m.group(1)] + b
        out.append('\n'.join(b))
    return out

# per-song touch-ups: label blocks the page doesn't mark (block index -> label)
LABELS = {'jingle-bells': {1: 'Chorus', 3: 'Chorus'}}
def finish(sid, blocks):
    for idx, lab in LABELS.get(sid, {}).items():
        if idx < len(blocks) and not blocks[idx].startswith('['):
            blocks[idx] = '[%s]\n' % lab + blocks[idx]
    return '\n\n'.join(blocks)

PICK = {'silent-night': ('english', None), 'stille-nacht': ('german', 'silent-night'), 'o-tannenbaum': ('german', None),
        'kling-glockchen': ('german', None), 'o-du-frohliche': ('german', None), 'ihr-kinderlein': (None, None)}
clean = {}
for sid, text in L.items():
    if not text:
        continue
    src = sid
    want = None
    if sid in PICK: want, alt = PICK[sid]
    secs = sections(text)
    if sid == 'ihr-kinderlein':        # German verses come first, then an English version starting "Come Ye Little Children"
        lines = secs[0]['lines']
        cut = next((k for k, l in enumerate(lines) if l.lower().startswith('come ye little children')), len(lines))
        clean[sid] = finish(sid, restructure(tidy(lines[:cut]))); continue
    if want:
        sec = next((s for s in secs if s['lang'] == want), None)
    else:
        sec = secs[0] if secs[0]['lines'] and any(secs[0]['lines']) else next(s for s in secs if s['lines'])
    clean[sid] = finish(sid, restructure(tidy(sec['lines'])))
# German Stille Nacht comes from the Silent Night page
sec = next((s for s in sections(L['silent-night']) if s['lang'] == 'german'), None)
if sec: clean['stille-nacht'] = finish('stille-nacht', restructure(tidy(sec['lines'])))
json.dump(clean, open('/tmp/aha/clean.json', 'w'), ensure_ascii=False, indent=0)
for sid, t in clean.items():
    bl = t.split('\n\n')
    print(f"{sid:20s} {len(bl):2d} | " + ' || '.join(' '.join(b.split()[:2]) for b in bl[:12]))
