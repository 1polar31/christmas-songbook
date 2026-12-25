/* Christmas Songbook — plain JavaScript, no frameworks, no build step. */
(function () {
  'use strict';

  /* ---------- helpers ---------- */
  var $ = function (sel, el) { return (el || document).querySelector(sel); };
  var ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ESC[c]; }); }
  function norm(s) {
    return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/ß/g, 'ss')
      .replace(/[’‘`']/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function store(key, val) {
    try {
      if (val === undefined) return JSON.parse(localStorage.getItem('songbook.' + key));
      localStorage.setItem('songbook.' + key, JSON.stringify(val));
    } catch (e) { return null; }
  }
  var artCache = {};
  function artImg(key, alt) {
    if (!artCache[key]) artCache[key] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(window.songArt(key));
    return '<img src="' + artCache[key] + '" alt="' + esc(alt || '') + '" width="120" height="120" loading="lazy">';
  }
  function toast(msg) {
    var t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }
  function sortKey(t) {
    var k = String(t).replace(/^\([^)]*\)\s*/, '');
    return norm(k).replace(/^(the|a|an) /, '');
  }

  /* ---------- lyrics parsing for songs your family adds ---------- */
  /* Section labels people paste from lyric sites: [Verse 1], [Pre-Chorus], [Chorus], [Bridge], [Outro] ...
     Also works with "Chorus:" at the start of a verse, or (Chorus) in parentheses. */
  var PARTS = {
    'verse': 'Verse', 'strophe': 'Verse', 'chorus': 'Chorus', 'refrain': 'Chorus', 'kehrvers': 'Chorus',
    'pre-chorus': 'Pre-Chorus', 'prechorus': 'Pre-Chorus', 'pre chorus': 'Pre-Chorus',
    'post-chorus': 'Post-Chorus', 'postchorus': 'Post-Chorus', 'post chorus': 'Post-Chorus',
    'bridge': 'Bridge', 'outro': 'Outro', 'intro': 'Intro', 'hook': 'Hook', 'interlude': 'Interlude',
    'tag': 'Tag', 'coda': 'Coda', 'ending': 'Ending', 'spoken': 'Spoken', 'instrumental': 'Instrumental'
  };
  function partOf(raw, loose) {
    var t = String(raw).toLowerCase().replace(/\s*[x×]\s*\d+\s*$/, '').replace(/\s*\(.*?\)\s*/g, ' ').trim();
    var num = null, m = t.match(/^(.*?)\s*(\d{1,2})$/);
    if (m && m[1]) { t = m[1].trim(); num = +m[2]; }
    t = t.replace(/^(final|last|first|repeat)\s+/, '');
    if (PARTS[t]) return { type: PARTS[t], num: num };
    if (loose) return null;
    return { type: raw.replace(/\s+/g, ' ').trim().replace(/^./, function (c) { return c.toUpperCase(); }), num: null };
  }
  function labelLine(line) {
    var m = line.match(/^\[\s*([^\]:]+?)\s*(?::[^\]]*)?\]\s*$/);            /* [Verse 1] or [Chorus: Mariah] */
    if (m) return { part: partOf(m[1], false), rest: '' };
    m = line.match(/^\(\s*([^):]+?)\s*(?::[^)]*)?\)\s*$/);                   /* (Chorus) */
    if (m) { var p = partOf(m[1], true); if (p) return { part: p, rest: '' }; }
    m = line.match(/^((?:pre-?\s?|post-?\s?)?chorus|refrain|kehrvers|verse\s*\d{0,2}|bridge|outro|intro|hook|strophe\s*\d{0,2})\s*:\s*(.*)$/i); /* Chorus: ... */
    if (m) return { part: partOf(m[1], true), rest: m[2] };
    m = line.match(/^((?:pre-?\s?|post-?\s?)?chorus|refrain|kehrvers|verse\s*\d{1,2}|bridge|outro|intro)(\s*[x×]\s*\d+)?\.?$/i); /* Chorus (alone) */
    if (m) return { part: partOf(m[1], true), rest: '' };
    return null;
  }
  function keyOf(lines) {   /* compare verses ignoring case, spaces and punctuation */
    return lines.map(function (l) { return l.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ''); }).join('\n');
  }
  function parseLyrics(text) {
    var lines = String(text || '').replace(/\r/g, '').split('\n');
    var blocks = [], cur = null, labelled = false, heard = {};
    function close() {
      if (cur && (cur.lines.length || cur.part)) { blocks.push(cur); if (cur.part && cur.lines.length) heard[cur.part.type] = 1; }
      cur = null;
    }
    lines.forEach(function (raw) {
      var line = raw.trim();
      if (/^~~.*$/.test(line) || /^\((additional (verses|lyrics))\)$/i.test(line)) {   /* "~~ Additional verses ~~" */
        close();
        if (!blocks.length || !blocks[blocks.length - 1].divider) blocks.push({ divider: true, lines: [] });
        return;
      }
      var lab = line ? labelLine(line) : null;
      if (lab && lab.part) {
        close(); labelled = true;
        cur = { part: lab.part, lines: lab.rest ? [lab.rest] : [] };
        return;
      }
      if (!line) {                     /* blank line ends a part; a new label waits for its words */
        if (cur && (cur.lines.length || (cur.part && heard[cur.part.type]))) close();
        return;
      }
      if (!cur) cur = { part: null, lines: [] };
      cur.lines.push(line);
    });
    close();
    var out = [], seen = {}, firstLabel = {};
    blocks.forEach(function (b) {
      if (b.divider) { if (out.length) out.push({ d: 1 }); return; }
      var type = b.part ? b.part.type : null;
      if (!b.lines.length) {                       /* a label on its own = repeat that part */
        if (type && type !== 'Verse') out.push(type === 'Chorus' ? { r: 1 } : { r: 1, t: type });
        return;
      }
      var l = b.lines.slice();
      if (!type) l[0] = l[0].replace(/^\(?\d{1,2}[.)]\s*/, '');
      var key = (type === 'Verse' ? '' : (type || '')) + '|' + keyOf(l);
      if (type && type !== 'Verse' && seen[key] != null) { out.push(type === 'Chorus' ? { r: 1 } : { r: 1, t: type }); return; }
      if (!labelled) {                             /* no labels: a stanza sung twice is the chorus */
        var k2 = keyOf(l);
        if (seen[k2] != null) { out[seen[k2]].c = true; out.push({ r: 1 }); return; }
        seen[k2] = out.length;
      } else seen[key] = out.length;
      if (type === 'Chorus') out.push({ c: true, l: l });
      else if (type === 'Verse') out.push(b.part.num ? { l: l, vn: b.part.num } : { l: l });
      else if (type) { out.push({ t: type, l: l }); firstLabel[type] = 1; }
      else out.push({ c: false, l: l });
    });
    /* a last chorus with an extra tag line at the end is still the chorus */
    var ch = out.filter(function (v) { return v.c && v.l; })[0];
    if (ch) out.forEach(function (v, i) {
      if (v.l && !v.c && !v.t && v.l.length > ch.l.length && i > out.indexOf(ch) && keyOf(v.l.slice(0, ch.l.length)) === keyOf(ch.l)) { v.c = true; delete v.vn; }
    });
    if (labelled) out.labelled = true;
    return out;
  }

  /* ---------- state ---------- */
  var S = {
    builtIn: window.SONG_DATA || [], custom: [], mode: 'local', pinRequired: false,
    filter: 'all', q: '', all: [], main: [], de: [], byId: {}, listScroll: 0,
    size: store('size') || 1.15
  };

  function builtInById(id) {
    for (var i = 0; i < S.builtIn.length; i++) if (S.builtIn[i].id === id) return S.builtIn[i];
    return null;
  }
  S.builtIn.forEach(function (b) { if (b.lt && !b.v) b.v = parseLyrics(b.lt); });
  function fromRaw(r) {
    var b = r.base ? builtInById(r.base) : null;
    var art = (r.art && window.ART_KEYS.indexOf(r.art) >= 0) ? r.art : null;
    if (b) { /* our own version of a built-in song: keeps its address, section and picture */
      return {
        id: b.id, rawId: r.id, base: b.id, orig: b, t: r.title || b.t, by: r.by || b.by, de: b.de, en: b.en, adv: b.adv, core: b.core,
        k: b.k, art: art || b.art, v: parseLyrics(r.lyrics), custom: true, edited: true, raw: r
      };
    }
    return {
      id: 'c-' + r.id, rawId: r.id, t: r.title, by: r.by || '', de: !!r.de, core: !r.de && !!r.core, k: r.kind === 's' ? 's' : 'f',
      art: art || window.guessArt(r.title, r.lyrics), v: parseLyrics(r.lyrics), custom: true, raw: r
    };
  }
  /* Turn a song's verses back into plain text for the edit box. */
  function lyricsToText(v) {
    var labelled = (v || []).some(function (b) { return b.t || b.vn; });
    return blocksWithRepeats(v || []).map(function (b) {
      if (b.d) return '~~ Additional verses ~~';
      if (b.r) return '[' + (b.t || 'Chorus') + ']';
      var head = b.c ? '[Chorus]\n' : b.t ? '[' + b.t + ']\n' : b.vn ? '[Verse ' + b.vn + ']\n' : '';
      return head + b.l.join('\n');
    }).join('\n\n') + (labelled ? '' : '');
  }

  function rebuild() {
    var customTitles = {}, overridden = {};
    S.custom.forEach(function (c) { if (c.base) overridden[c.base] = 1; else customTitles[norm(c.t)] = 1; });
    var all = S.builtIn.filter(function (s) { return !overridden[s.id] && !(s.link && customTitles[norm(s.t)]); }).concat(S.custom);
    all.forEach(function (s) { s._k = sortKey(s.t); });
    var cmp = function (a, b) { return a._k < b._k ? -1 : a._k > b._k ? 1 : 0; };
    S.core = all.filter(function (s) { return !s.de && s.core; }).sort(cmp);
    S.more = all.filter(function (s) { return !s.de && !s.core; }).sort(cmp);
    S.de = all.filter(function (s) { return s.de; }).sort(cmp);
    S.main = S.core.concat(S.more);
    var n = 1;
    S.main.forEach(function (s) { s.n = n++; });
    S.de.forEach(function (s) { s.n = n++; });
    S.all = S.main.concat(S.de);
    S.byId = {};
    S.all.forEach(function (s) {
      S.byId[s.id] = s;
      s._t = norm(s.t + ' ' + (s.en || ''));
      s._by = norm(s.by);
      s._l = s.v ? norm(s.v.filter(function (v) { return v.l; }).map(function (v) { return v.l.join(' '); }).join(' ')) : '';
    });
    S.de.forEach(function (s) {
      if (!s.en) return;
      var en = norm(s.en);
      var match = S.main.filter(function (m) { return norm(m.t) === en || norm(m.t).indexOf(en) === 0; })[0];
      s.enId = match ? match.id : null;
    });
    var c = $('#count'); if (c) c.textContent = S.all.length;
    Array.prototype.forEach.call(document.querySelectorAll('.chip[data-filter] .n'), function (el) {
      var f = FILTERS[el.parentNode.getAttribute('data-filter')];
      el.textContent = f ? S.all.filter(f).length : '';
    });
  }

  /* ---------- custom songs: server API, or this device as a fallback ---------- */
  function loadCustom() {
    return fetch('api/songs', { cache: 'no-store' }).then(function (r) {
      if (!r.ok || (r.headers.get('content-type') || '').indexOf('json') < 0) throw new Error('no api');
      return r.json();
    }).then(function (j) {
      S.mode = 'server'; S.pinRequired = !!j.pinRequired;
      S.custom = (j.songs || []).map(fromRaw);
    }).catch(function () {
      S.mode = 'local'; S.pinRequired = false;
      S.custom = (store('local') || []).map(fromRaw);
    });
  }
  function apiCall(method, path, body) {
    var pin = store('pin') || S.pendingPin || '';
    return fetch(path, {
      method: method, headers: { 'Content-Type': 'application/json', 'X-Songbook-Pin': pin },
      body: body ? JSON.stringify(body) : undefined
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (r.status === 401) throw new Error('That family PIN is not right.');
        if (!r.ok) throw new Error(j.error || 'Could not save the song (error ' + r.status + ').');
        return j;
      });
    });
  }
  function saveSong(raw, rawId) {
    if (S.mode === 'server') {
      return apiCall(rawId ? 'PUT' : 'POST', rawId ? 'api/songs/' + encodeURIComponent(rawId) : 'api/songs', raw)
        .then(function (j) { return j.song; });
    }
    var list = store('local') || [];
    var now = new Date().toISOString();
    if (rawId) {
      list = list.map(function (x) { return x.id === rawId ? Object.assign({}, x, raw, { updated: now }) : x; });
      store('local', list);
      return Promise.resolve(list.filter(function (x) { return x.id === rawId; })[0]);
    }
    var song = Object.assign({ id: 'l' + Date.now().toString(36), created: now }, raw);
    list.push(song); store('local', list);
    return Promise.resolve(song);
  }
  function deleteSong(rawId) {
    if (S.mode === 'server') return apiCall('DELETE', 'api/songs/' + encodeURIComponent(rawId));
    store('local', (store('local') || []).filter(function (x) { return x.id !== rawId; }));
    return Promise.resolve();
  }

  /* ---------- Advent candles ---------- */
  function adventInfo(today) {
    var DAY = 864e5;
    var t = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    function calc(yr) {
      var xmas = new Date(yr, 11, 25), dow = xmas.getDay();
      var a4 = new Date(yr, 11, 25 - (dow === 0 ? 7 : dow));
      var sundays = [3, 2, 1, 0].map(function (i) { return new Date(yr, 11, a4.getDate() - 7 * i); });
      return { xmas: xmas, sundays: sundays };
    }
    var fmt = function (d) { return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }); };
    var yr = t.getFullYear();
    if (t.getMonth() === 0 && t.getDate() <= 6) return { lit: 5, title: 'Merry Christmas!', sub: 'Happy New Year from our songbook.' };
    var c = calc(yr);
    if (t > c.xmas) return { lit: 5, title: 'Merry Christmas!', sub: 'Thanks for singing with us this year.' };
    if (t.getTime() === c.xmas.getTime()) return { lit: 5, title: 'Merry Christmas!', sub: 'Christ is born. Sing it out!' };
    var a1 = c.sundays[0];
    if (t < a1) {
      var d = Math.round((a1 - t) / DAY);
      return { lit: 0, title: 'Advent begins ' + fmt(a1), sub: d + (d === 1 ? ' day' : ' days') + ' to go' };
    }
    var ord = ['First', 'Second', 'Third', 'Fourth'];
    var lit = c.sundays.filter(function (s) { return s <= t; }).length;
    var toX = Math.round((c.xmas - t) / DAY);
    var todayIdx = -1;
    c.sundays.forEach(function (s, i) { if (s.getTime() === t.getTime()) todayIdx = i; });
    var daysTxt = toX + (toX === 1 ? ' day' : ' days') + ' until Christmas';
    if (todayIdx >= 0) return { lit: lit, title: 'Today is the ' + ord[todayIdx] + ' Sunday of Advent', sub: daysTxt };
    var nextIdx = lit < 4 ? lit : -1;
    if (nextIdx >= 0) return { lit: lit, title: ord[nextIdx] + ' Sunday of Advent: ' + fmt(c.sundays[nextIdx]), sub: daysTxt };
    return { lit: 4, title: t.getDate() === 24 ? 'It\'s Christmas Eve!' : 'Christmas is almost here', sub: daysTxt };
  }
  function treeSVG() {
    var spots = [[12, 17], [28, 17], [8, 29], [32, 29], [20, 26], [5, 40], [35, 40], [20, 37]];
    var candles = spots.map(function (p) {
      return '<rect x="' + (p[0] - 1) + '" y="' + (p[1] - 5) + '" width="2" height="5" rx=".6" fill="#fff6e6" stroke="#5b3a2e" stroke-width=".5"/>' +
        '<ellipse class="flame" cx="' + p[0] + '" cy="' + (p[1] - 7) + '" rx="1.3" ry="2.1"/>';
    }).join('');
    return '<svg class="treeimg" viewBox="0 0 40 50" aria-hidden="true">' +
      '<rect x="17.5" y="41" width="5" height="8" rx="1" fill="#8a5a32"/>' +
      '<path class="boughs" d="M20 5 L31 18 L26 18 L35 30 L29 30 L39 41 L1 41 L11 30 L5 30 L14 18 L9 18 Z" fill="#1f7a4a" stroke="#0f4a2c" stroke-width="1" stroke-linejoin="round"/>' +
      candles + '<polygon class="tstar" points="20,0.5 21.6,4 25.2,4.2 22.4,6.4 23.4,9.8 20,7.8 16.6,9.8 17.6,6.4 14.8,4.2 18.4,4"/></svg>';
  }
  function renderAdvent() {
    var a = adventInfo(new Date());
    var html = '<div class="candles" aria-hidden="true">';
    for (var i = 0; i < 4; i++) html += '<span class="c' + (a.lit > i ? ' lit' : '') + '"></span>';
    html += '<span class="tree' + (a.lit >= 5 ? ' lit' : '') + '" title="Christmas Day">' + treeSVG() + '</span>';
    html += '</div><div class="txt"><b>' + esc(a.title) + '</b><span>' + esc(a.sub) + '</span></div>';
    $('#advent').innerHTML = html;
  }


  /* ---------- search ---------- */
  function score(s, qn, toks) {
    if (/^\d+$/.test(qn)) {
      if (s.n === +qn) return 1000;
      return String(s.n).indexOf(qn) === 0 ? 400 - s.n / 1000 : 0;
    }
    var t = s._t, sc = 0;
    if (t === qn) sc = 320;
    else if (t.indexOf(qn) === 0) sc = 260;
    else if ((' ' + t).indexOf(' ' + qn) >= 0) sc = 200;
    else if (t.indexOf(qn) >= 0) sc = 160;
    else if (toks.every(function (w) { return (' ' + t).indexOf(' ' + w) >= 0; })) sc = 140;
    if (!sc) {
      if (s._l.indexOf(qn) >= 0) sc = 90;
      else {
        var hay = ' ' + t + ' ' + s._by + ' ' + s._l;
        if (toks.every(function (w) { return hay.indexOf(' ' + w) >= 0; })) sc = 50;
      }
    }
    return sc;
  }
  function snippetFor(s, qn, toks) {
    if (!s.v || s._t.indexOf(toks[0] || qn) >= 0) return '';
    var lines = [];
    s.v.forEach(function (v) { if (v.l) lines = lines.concat(v.l); });
    var hit = lines.filter(function (l) { return norm(l).indexOf(qn) >= 0; })[0] ||
      lines.filter(function (l) { return norm(l).indexOf(toks[0]) >= 0; })[0];
    return hit ? highlight(hit, toks) : '';
  }
  function highlight(text, toks) {
    var out = esc(text);
    var rx = function (w) { return w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); };
    var phrase = toks.join(' ');
    var re = new RegExp('(^|[^A-Za-z\u00C0-\u024F])(' + rx(phrase) + ')', 'i');
    if (phrase.length > 1 && re.test(out)) return out.replace(new RegExp('(^|[^A-Za-z\u00C0-\u024F])(' + rx(phrase) + ')', 'ig'), '$1<mark>$2</mark>');
    toks.filter(function (w) { return w.length > 2; }).forEach(function (w) {
      out = out.replace(new RegExp('(^|[^A-Za-z\u00C0-\u024F])(' + rx(w) + ')', 'ig'), '$1<mark>$2</mark>');
    });
    return out;
  }

  /* ---------- list view ---------- */
  var FILTERS = {
    all: function () { return true; },
    core: function (s) { return !!s.core; },
    lyrics: function (s) { return !!(s.v && s.v.length); },
    link: function (s) { return !(s.v && s.v.length); },
    s: function (s) { return s.k === 's'; },
    f: function (s) { return s.k !== 's'; },
    adv: function (s) { return !!s.adv; },
    ours: function (s) { return !!s.custom; }
  };
  function badge(s) {
    if (s.edited) return '<span class="badge ours">Edited</span>';
    if (s.custom) return '<span class="badge ours">Ours</span>';
    if (!(s.v && s.v.length)) return '<span class="badge link">Website ↗</span>';
    return '<span class="badge has-lyrics">Lyrics</span>';
  }
  function row(s, extra, toks) {
    var title = toks && toks.length ? highlight(s.t, toks) : esc(s.t);
    var sub = s.de && s.en ? s.en : s.by;
    return '<li><a class="song' + (s.de ? ' de' : '') + '" href="#/s/' + encodeURIComponent(s.id) + '">' +
      '<span class="art">' + artImg(s.art) + '</span>' +
      '<span class="meta"><span class="title"><span class="num">' + s.n + '</span>' + title + '</span>' +
      (extra ? '<span class="snippet">“' + extra + '”</span>' : (sub ? '<span class="sub">' + esc(sub) + '</span>' : '')) +
      '</span>' + badge(s) + '</a></li>';
  }
  function renderList() {
    var el = $('#list');
    var f = FILTERS[S.filter] || FILTERS.all;
    var qn = norm(S.q), toks = qn ? qn.split(' ') : [];
    var html = '';
    if (qn) {
      var hits = S.all.filter(f).map(function (s) { return { s: s, sc: score(s, qn, toks) }; })
        .filter(function (h) { return h.sc > 0; })
        .sort(function (a, b) { return b.sc - a.sc || a.s.n - b.s.n; });
      html += '<div class="section-head"><h2>' + hits.length + (hits.length === 1 ? ' match' : ' matches') + '</h2></div>';
      if (!hits.length) {
        html += '<div class="empty"><p>No songs match “' + esc(S.q) + '”.</p>' +
          '<a class="btn green" href="#/add?title=' + encodeURIComponent(S.q) + '">＋ Add “' + esc(S.q) + '”</a></div>';
      } else {
        html += '<ul class="list">' + hits.map(function (h) { return row(h.s, snippetFor(h.s, qn, toks), toks); }).join('') + '</ul>';
      }
    } else {
      var core = S.core.filter(f), more = S.more.filter(f), de = S.de.filter(f), main = core.concat(more);
      var section = function (list, title, note) {
        var out = '<div class="section-head"><h2>' + title + '</h2><span class="count">' + list.length + ' songs</span></div>' +
          (note ? '<p class="section-note">' + note + '</p>' : '') + '<ul class="list">';
        var last = '';
        list.forEach(function (s) {
          var L = (s._k[0] || '#').toUpperCase(); if (/[0-9]/.test(L)) L = '#';
          if (L !== last && list.length > 12) { out += '<li class="letter" aria-hidden="true">' + L + '</li>'; last = L; }
          out += row(s);
        });
        return out + '</ul>';
      };
      if (core.length) html += section(core, '<span class="star">★</span> The Classics', 'The Christmas songs everyone knows.');
      if (more.length) html += section(more, 'More Christmas Songs', 'Other carols, hymns, Primary songs and newer favorites.');
      if (de.length) {
        html += '<div class="section-head"><h2>German Carols <small>Deutsche Weihnachtslieder</small></h2><span class="count">' + de.length + '</span></div>' +
          '<ul class="list">' + de.map(function (s) { return row(s); }).join('') + '</ul>';
      }
      if (!main.length && !de.length) {
        html += '<div class="empty"><p>' + (S.filter === 'ours' ? 'Your family hasn\'t added any songs yet.' : 'No songs here yet.') + '</p>' +
          '<a class="btn green" href="#/add">＋ Add a song</a></div>';
      }
    }
    html += '<p class="foot">Lyrics shown here are public-domain texts (sources listed on each song). Newer songs open their lyrics on another site.</p>';
    el.innerHTML = html;
  }

  /* ---------- song view ---------- */
  function blocksWithRepeats(v) {
    /* Old-style songs print the chorus once; show "↻ Chorus" after each later verse.
       Songs with [labels] already spell out their structure, so leave them alone. */
    var chorusCount = v.filter(function (b) { return b.c; }).length;
    if (chorusCount !== 1 || v.some(function (b) { return b.r || b.t; })) return v;
    var chorusIdx = -1;
    v.forEach(function (b, i) { if (b.c && chorusIdx < 0) chorusIdx = i; });
    if (chorusIdx < 0) return v;
    var out = [];
    v.forEach(function (b, i) {
      out.push(b);
      var nxt = v[i + 1];
      if (b.l && !b.c && i > chorusIdx && !(nxt && (nxt.c || nxt.r))) out.push({ r: 1, auto: 1 });
      if (b.l && !b.c && chorusIdx === 0 && i > 0 && !(nxt && (nxt.c || nxt.r)) && out[out.length - 1].r !== 1) out.push({ r: 1, auto: 1 });
    });
    return out;
  }
  function lyricsHTML(v, de) {
    var plainCount = v.filter(function (b) { return b.l && !b.c && !b.t; }).length;
    var showNums = plainCount > 1 || v.some(function (b) { return b.vn; });
    var n = 0, html = '';
    var word = de ? 'Refrain' : 'Chorus';
    blocksWithRepeats(v).forEach(function (b) {
      if (b.r) { html += '<span class="repeat">↻ ' + esc(b.t || word) + '</span>'; return; }
      if (b.d) { html += '<div class="divider"><span>' + (de ? 'Weitere Strophen' : 'Additional verses') + '</span></div>'; return; }
      var lines = b.l.map(esc).join('<br>');
      if (b.c) html += '<div class="verse chorus"><span class="label">' + word + '</span><p>' + lines + '</p></div>';
      else if (b.t) html += '<div class="verse part"><span class="label">' + esc(b.t) + '</span><p>' + lines + '</p></div>';
      else {
        n = b.vn || n + 1;
        html += '<div class="verse">' + (showNums ? '<span class="vn">' + n + '</span>' : '') + '<p>' + lines + '</p></div>';
      }
    });
    return html;
  }
  function lyricsLink(s) {
    if (s.link === 'church') return 'https://www.churchofjesuschrist.org/search?lang=eng&query=' + encodeURIComponent(s.t);
    return 'https://www.google.com/search?q=' + encodeURIComponent('"' + s.t.replace(/\s*\(.*?\)\s*/g, ' ').trim() + '" lyrics');
  }
  function videoLink(s) {
    return 'https://www.youtube.com/results?search_query=' + encodeURIComponent(s.t + ' sing along lyrics');
  }
  function renderSong(id) {
    var s = S.byId[id];
    var el = $('#page');
    if (!s) { el.innerHTML = '<div class="formwrap"><h1>Song not found</h1><p class="lead">It may have been removed.</p><a class="btn" href="#/">Back to songs</a></div>'; return; }
    var i = S.all.indexOf(s), prev = S.all[i - 1], next = S.all[i + 1];
    document.title = s.n + '. ' + s.t + ' · Christmas Songbook';
    var html = '<div class="songbar"><div class="songbar-inner">' +
      '<a class="iconbtn" href="#/" data-back>← Songs</a><span class="spacer"></span>' +
      '<button class="iconbtn" data-size="-1" aria-label="Smaller text">A−</button>' +
      '<button class="iconbtn" data-size="1" aria-label="Bigger text">A+</button>' +
      '<a class="iconbtn" ' + (prev ? 'href="#/s/' + encodeURIComponent(prev.id) + '"' : 'aria-disabled="true"') + ' aria-label="Previous song">‹</a>' +
      '<a class="iconbtn" ' + (next ? 'href="#/s/' + encodeURIComponent(next.id) + '"' : 'aria-disabled="true"') + ' aria-label="Next song">›</a>' +
      '</div></div>';
    html += '<article><div class="hero' + (s.de ? ' de' : '') + '"><div class="art">' + artImg(s.art, s.t) + '</div>' +
      '<span class="num">No. ' + s.n + '</span><h1>' + esc(s.t) + '</h1>';
    if (s.de && s.en) html += '<p class="alt">' + (s.enId ? 'English: <a href="#/s/' + encodeURIComponent(s.enId) + '">' + esc(s.en) + ' (No. ' + S.byId[s.enId].n + ')</a>' : esc(s.en)) + '</p>';
    if (s.by) html += '<p class="by">' + esc(s.by) + '</p>';
    html += '</div>';
    if (s.v && s.v.length) {
      html += '<div class="lyrics">' + lyricsHTML(s.v, s.de) + '</div>';
    } else if (s.link) {
      html += '<div class="linkcard"><p>' + (s.link === 'church'
        ? 'This song is in the Church\'s music library. Tap below to open the words and music there.'
        : s.pd ? 'The words for this one aren\'t in the songbook yet. Tap below to open them, or add them yourself.'
          : 'This song is still under copyright, so its lyrics aren\'t stored here. Tap below to open them.') + '</p>' +
        '<div class="btns"><a class="btn" target="_blank" rel="noopener" href="' + esc(lyricsLink(s)) + '">' +
        (s.link === 'church' ? 'Open on ChurchofJesusChrist.org ↗' : 'Open the lyrics ↗') + '</a>' +
        '<a class="btn ghost" target="_blank" rel="noopener" href="' + esc(videoLink(s)) + '">Sing-along video ↗</a>' +
        '<a class="btn green" href="#/edit/' + encodeURIComponent(s.id) + '">✎ Write our own lyrics</a></div></div>';
    }
    var hasLyrics = !!(s.v && s.v.length);
    html += '<div class="songfoot">';
    if (hasLyrics) {
      html += '<div class="btns"><a class="btn ghost small" target="_blank" rel="noopener" href="' + esc(videoLink(s)) + '">▶ Sing-along video ↗</a>' +
        '<a class="btn ghost small" href="#/edit/' + encodeURIComponent(s.id) + '">✎ Edit lyrics</a>';
      if (s.edited) html += '<button class="btn ghost small" data-reset="' + esc(s.id) + '">↺ Restore original</button>';
      else if (s.custom) html += '<button class="btn ghost small" data-delete="' + esc(s.id) + '">🗑 Delete</button>';
      html += '</div>';
    }
    if (s.edited) {
      html += 'Our family\'s version' + (s.raw && (s.raw.updated || s.raw.created) ? ', saved ' + new Date(s.raw.updated || s.raw.created).toLocaleDateString() : '') + '.';
      if (s.orig && s.orig.src) html += ' Original words from <a target="_blank" rel="noopener" href="' + esc(s.orig.src.u) + '">' + esc(s.orig.src.n) + '</a>.';
    } else if (s.src) html += 'Words from <a target="_blank" rel="noopener" href="' + esc(s.src.u) + '">' + esc(s.src.n) + '</a> (public domain).';
    else if (s.custom) html += 'Added by our family' + (s.raw && s.raw.created ? ' on ' + new Date(s.raw.created).toLocaleDateString() : '') + '.';
    html += '</div>';
    html += '<nav class="pager">' +
      (prev ? '<a class="prev" href="#/s/' + encodeURIComponent(prev.id) + '"><small>‹ No. ' + prev.n + '</small>' + esc(prev.t) + '</a>' : '<span></span>') +
      (next ? '<a class="next" href="#/s/' + encodeURIComponent(next.id) + '"><small>No. ' + next.n + ' ›</small>' + esc(next.t) + '</a>' : '<span></span>') +
      '</nav></article>';
    el.innerHTML = html;
    window.scrollTo(0, 0);
  }

  /* ---------- add / edit form ---------- */
  function renderForm(editId, preset) {
    var s = editId ? S.byId[editId] : null;
    if (editId && !s) { location.hash = '#/'; return; }
    /* baseId = the built-in song this edit replaces (first edit of a built-in song, or our saved version of one) */
    var baseId = s ? (s.base || (!s.custom ? s.id : null)) : null;
    var hasLyrics = !!(s && s.v && s.v.length);
    var r = !s ? { title: preset || '', lyrics: '', by: '', art: '', de: false, kind: 'f' }
      : s.custom ? s.raw
      : { title: s.t, lyrics: lyricsToText(s.v), by: s.by || '', art: '', de: !!s.de, kind: s.k };
    var heading = !s ? 'Add a song' : baseId ? (hasLyrics ? 'Edit lyrics' : 'Write our own lyrics') : 'Edit song';
    var lead = !s ? 'Type the title and paste the lyrics. The songbook puts it in alphabetical order and gives it a number automatically.'
      : baseId ? (hasLyrics ? 'Change any words you like. Your version replaces this song in the songbook, keeping its number, and you can always restore the original.'
        : 'Type or paste the words you sing. They\'ll show right on the song\'s page for everyone, and you can remove them later.')
      : 'Change the title, words, or picture.';
    document.title = heading + ' · Christmas Songbook';
    var picks = '<button type="button" class="pick auto" data-art="" aria-pressed="' + (!r.art) + '">Auto</button>' +
      window.ART_KEYS.map(function (k) { return '<button type="button" class="pick" data-art="' + k + '" aria-pressed="' + (r.art === k) + '" title="' + k + '">' + artImg(k, k) + '</button>'; }).join('');
    var note = S.mode === 'server'
      ? '<div class="note">Changes are saved on the family server, so everyone who opens the songbook will see them.</div>'
      : '<div class="note">This copy of the songbook isn\'t connected to the family server, so changes are saved <b>only on this device</b>.</div>';
    var pinField = (S.mode === 'server' && S.pinRequired)
      ? '<div class="field"><label for="f-pin">Family PIN</label><input type="password" id="f-pin" autocomplete="current-password" value="' + esc(store('pin') || '') + '">' +
        '<label class="check" style="margin-top:8px"><input type="checkbox" id="f-remember" checked> Remember on this device</label></div>'
      : '';
    $('#page').innerHTML =
      '<div class="songbar"><div class="songbar-inner"><a class="iconbtn" href="' + (s ? '#/s/' + encodeURIComponent(s.id) : '#/') + '">← ' + (s ? 'Back to song' : 'Songs') + '</a></div></div>' +
      '<div class="formwrap"><h1>' + esc(heading) + '</h1>' +
      '<p class="lead">' + esc(lead) + '</p>' + note +
      '<div id="f-err"></div>' +
      '<form id="songform" novalidate>' +
      '<div class="field"><label for="f-title">Song title</label><input type="text" id="f-title" maxlength="120" required value="' + esc(r.title) + '" placeholder="e.g. Mary, Did You Know?"></div>' +
      '<div class="field"><label for="f-lyrics">Lyrics</label><textarea id="f-lyrics" maxlength="20000" required placeholder="Paste the lyrics here.">' + esc(r.lyrics) + '</textarea>' +
      '<p class="hint">Leave a blank line between verses. You can label parts like <b>[Verse 1]</b>, <b>[Pre-Chorus]</b>, <b>[Chorus]</b>, <b>[Bridge]</b> or <b>[Outro]</b>; a label with no words under it repeats that part.</p></div>' +
      '<div class="field"><label for="f-by">Written by <span style="font-weight:600;color:var(--ink-soft)">(optional)</span></label><input type="text" id="f-by" maxlength="160" value="' + esc(r.by) + '"></div>' +
      '<div class="field"' + (baseId ? ' hidden' : '') + '><label for="f-sec">Section</label><select id="f-sec"><option value="core"' + (r.core && !r.de ? ' selected' : '') + '>★ The Classics</option><option value="main"' + (!r.core && !r.de ? ' selected' : '') + '>More Christmas Songs</option><option value="de"' + (r.de ? ' selected' : '') + '>German Carols</option></select></div>' +
      '<div class="field"' + (baseId ? ' hidden' : '') + '><label for="f-kind">Kind of song</label><select id="f-kind"><option value="f">Festive / fun</option><option value="s"' + (r.kind === 's' ? ' selected' : '') + '>Sacred / Nativity</option></select></div>' +
      '<div class="field"><label>Picture</label><div class="picks" id="f-picks">' + picks + '</div></div>' +
      pinField +
      '<div class="formbtns"><button class="btn green" type="submit">' + (s ? 'Save changes' : '＋ Add to songbook') + '</button>' +
      '<a class="btn ghost" href="' + (s ? '#/s/' + encodeURIComponent(s.id) : '#/') + '">Cancel</a></div>' +
      '</form><div class="preview-title">Preview</div><div class="lyrics" id="f-preview"></div></div>';
    var art = r.art || '';
    var update = function () {
      var lyr = $('#f-lyrics').value;
      $('#f-preview').innerHTML = lyr.trim() ? lyricsHTML(parseLyrics(lyr), $('#f-sec').value === 'de') : '<p class="hint" style="text-align:center">Your verses will show up here.</p>';
    };
    $('#f-lyrics').addEventListener('input', update);
    $('#f-sec').addEventListener('change', update);
    update();
    $('#f-picks').addEventListener('click', function (e) {
      var b = e.target.closest('.pick'); if (!b) return;
      art = b.getAttribute('data-art');
      Array.prototype.forEach.call(this.querySelectorAll('.pick'), function (p) { p.setAttribute('aria-pressed', String(p === b)); });
    });
    $('#songform').addEventListener('submit', function (e) {
      e.preventDefault();
      var title = $('#f-title').value.trim(), lyrics = $('#f-lyrics').value.replace(/\s+$/, '');
      var err = function (m) { $('#f-err').innerHTML = '<div class="note err">' + esc(m) + '</div>'; window.scrollTo(0, 0); };
      if (!title) return err('Please type the song title.');
      if (!lyrics.trim()) return err('Please paste the lyrics.');
      var base = baseId, rawId = s && s.custom ? s.rawId : null;
      if (!s) {
        var same = S.all.filter(function (x) { return norm(x.t) === norm(title); })[0];
        if (same && same.v && same.v.length) return err('There\'s already a song called “' + title + '” in the songbook. Open it and tap “Edit lyrics” to change it.');
        if (same) { base = same.base || same.id; rawId = same.custom ? same.rawId : null; } /* fills in a website-only song */
      }
      if ($('#f-pin')) {
        S.pendingPin = $('#f-pin').value;
        if ($('#f-remember').checked) store('pin', S.pendingPin);
      }
      var btn = this.querySelector('button[type=submit]'); btn.disabled = true; btn.textContent = 'Saving…';
      var raw = { title: title, lyrics: lyrics, by: $('#f-by').value.trim(), art: art, de: $('#f-sec').value === 'de', core: $('#f-sec').value === 'core', kind: $('#f-kind').value };
      if (base) raw.base = base;
      saveSong(raw, rawId).then(function (saved) {
        return loadCustom().then(function () {
          rebuild();
          var id = base || 'c-' + saved.id, ns = S.byId[id];
          location.hash = '#/s/' + encodeURIComponent(id);
          toast(base || s ? 'Saved!' : 'Added as No. ' + (ns ? ns.n : '?'));
        });
      }).catch(function (x) {
        err(x.message || 'Something went wrong.');
        btn.disabled = false; btn.textContent = s ? 'Save changes' : '＋ Add to songbook';
      });
    });
    window.scrollTo(0, 0);
  }

  /* ---------- router ---------- */
  function showView(name) {
    $('#view-list').hidden = name !== 'list';
    $('#page').hidden = name === 'list';
  }
  function route() {
    var h = location.hash.replace(/^#/, '') || '/';
    var m;
    if ((m = h.match(/^\/s\/(.+)$/))) { showView('page'); renderSong(decodeURIComponent(m[1])); return; }
    if ((m = h.match(/^\/n\/(\d+)$/))) { var s = S.all[+m[1] - 1]; location.replace('#/s/' + (s ? encodeURIComponent(s.id) : '')); return; }
    if ((m = h.match(/^\/edit\/(.+)$/))) { showView('page'); renderForm(decodeURIComponent(m[1])); return; }
    if ((m = h.match(/^\/add(?:\?title=(.*))?$/))) { showView('page'); renderForm(null, m[1] ? decodeURIComponent(m[1]) : ''); return; }
    showView('list');
    document.title = 'Christmas Songbook';
    renderList();
    window.scrollTo(0, S.listScroll || 0);
  }

  /* ---------- events ---------- */
  function setSize(d) {
    S.size = Math.max(0.95, Math.min(2.4, +(S.size + d * 0.15).toFixed(2)));
    document.documentElement.style.setProperty('--lyric-size', S.size + 'rem');
    store('size', S.size);
  }
  function bind() {
    var input = $('#q'), wrap = $('#searchwrap'), timer;
    input.addEventListener('input', function () {
      wrap.classList.toggle('has-text', !!input.value);
      clearTimeout(timer);
      timer = setTimeout(function () { S.q = input.value; S.listScroll = 0; renderList(); }, 90);
    });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { clearTimeout(timer); S.q = input.value; renderList(); var a = $('#list .song'); if (a) { S.listScroll = window.scrollY; location.hash = a.getAttribute('href'); } }
      if (e.key === 'Escape') { input.value = ''; input.dispatchEvent(new Event('input')); }
    });
    $('#clear').addEventListener('click', function () { input.value = ''; input.dispatchEvent(new Event('input')); input.focus(); });
    $('#chips').addEventListener('click', function (e) {
      var c = e.target.closest('.chip'); if (!c) return;
      if (c.hasAttribute('data-random')) {
        var pool = S.all.filter(function (s) { return s.v; });
        var pick = pool[Math.floor(Math.random() * pool.length)];
        if (pick) { S.listScroll = window.scrollY; location.hash = '#/s/' + encodeURIComponent(pick.id); }
        return;
      }
      S.filter = c.getAttribute('data-filter');
      Array.prototype.forEach.call(this.querySelectorAll('.chip[data-filter]'), function (x) { x.setAttribute('aria-pressed', String(x === c)); });
      renderList();
    });
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a.song');
      if (a) S.listScroll = window.scrollY;
      var sz = e.target.closest('[data-size]');
      if (sz) setSize(+sz.getAttribute('data-size'));
      var reset = e.target.closest('[data-reset]');
      if (reset) {
        var o = S.byId[reset.getAttribute('data-reset')];
        if (o && o.edited && window.confirm('Go back to the original “' + o.orig.t + '”? Your family\'s version will be removed.')) {
          if (S.mode === 'server' && S.pinRequired && !store('pin')) {
            var pp = window.prompt('Family PIN:'); if (pp == null) return; S.pendingPin = pp;
          }
          deleteSong(o.rawId).then(loadCustom).then(function () { rebuild(); route(); toast('Original restored'); })
            .catch(function (x) { toast(x.message || 'Could not restore'); });
        }
      }
      var del = e.target.closest('[data-delete]');
      if (del) {
        var s = S.byId[del.getAttribute('data-delete')];
        if (s && window.confirm('Delete “' + s.t + '” from the songbook?')) {
          if (S.mode === 'server' && S.pinRequired && !store('pin')) {
            var p = window.prompt('Family PIN:'); if (p == null) return; S.pendingPin = p;
          }
          deleteSong(s.rawId).then(loadCustom).then(function () { rebuild(); location.hash = '#/'; toast('Deleted'); })
            .catch(function (x) { toast(x.message || 'Could not delete'); });
        }
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.target.closest('input, textarea, select')) return;
      if (e.key === '/' && !$('#view-list').hidden) { e.preventDefault(); input.focus(); }
      if (!$('#page').hidden && /^#\/s\//.test(location.hash)) {
        var link = e.key === 'ArrowLeft' ? $('.pager .prev') : e.key === 'ArrowRight' ? $('.pager .next') : null;
        if (link) location.hash = link.getAttribute('href');
      }
    });
    window.addEventListener('hashchange', route);
  }
  function snow() {
    var box = $('#snow'), html = '';
    for (var i = 0; i < 34; i++) {
      var size = (2 + Math.random() * 5).toFixed(1);
      html += '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;width:' + size + 'px;height:' + size + 'px;animation-duration:' +
        (6 + Math.random() * 9).toFixed(1) + 's;animation-delay:-' + (Math.random() * 12).toFixed(1) + 's;--drift:' + Math.round(Math.random() * 60 - 30) + 'px"></i>';
    }
    box.innerHTML = html;
  }

  /* ---------- start ---------- */
  document.documentElement.style.setProperty('--lyric-size', S.size + 'rem');
  $('#holly').innerHTML = artImg('holly', '');
  snow();
  renderAdvent();
  bind();
  rebuild();
  route();
  loadCustom().then(function () { rebuild(); route(); });
})();
