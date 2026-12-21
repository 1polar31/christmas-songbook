/* Cute hand-drawn style illustrations for every song (pure SVG, no image files needed). */
(function () {
  var O = '#5b3a2e';
  var S = 'stroke="' + O + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
  var S2 = 'stroke="' + O + '" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"';

  function face(x, y, s, opt) {
    s = s || 1; opt = opt || {};
    if (!opt.char) return '';          /* objects get no face */
    opt.smile = false; opt.noCheeks = true;
    var dx = 7 * s, r = 2.6 * s, out = '';
    if (opt.sleepy) {
      out += '<path d="M' + (x - dx - 3 * s) + ' ' + y + ' Q' + (x - dx) + ' ' + (y + 3 * s) + ' ' + (x - dx + 3 * s) + ' ' + y + '" fill="none" stroke="' + O + '" stroke-width="' + (1.8 * s) + '" stroke-linecap="round"/>';
      out += '<path d="M' + (x + dx - 3 * s) + ' ' + y + ' Q' + (x + dx) + ' ' + (y + 3 * s) + ' ' + (x + dx + 3 * s) + ' ' + y + '" fill="none" stroke="' + O + '" stroke-width="' + (1.8 * s) + '" stroke-linecap="round"/>';
    } else {
      out += '<circle cx="' + (x - dx) + '" cy="' + y + '" r="' + r + '" fill="' + O + '"/><circle cx="' + (x + dx) + '" cy="' + y + '" r="' + r + '" fill="' + O + '"/>';
      out += '<circle cx="' + (x - dx + 0.9 * s) + '" cy="' + (y - 0.9 * s) + '" r="' + (0.9 * s) + '" fill="#fff"/><circle cx="' + (x + dx + 0.9 * s) + '" cy="' + (y - 0.9 * s) + '" r="' + (0.9 * s) + '" fill="#fff"/>';
    }
    var cy = opt.cheekY != null ? opt.cheekY : y + 5 * s;
    if (!opt.noCheeks) out += '<ellipse cx="' + (x - dx - 4 * s) + '" cy="' + cy + '" rx="' + (3.4 * s) + '" ry="' + (2.2 * s) + '" fill="#ff8fa3" opacity=".8"/>';
    if (!opt.noCheeks) out += '<ellipse cx="' + (x + dx + 4 * s) + '" cy="' + cy + '" rx="' + (3.4 * s) + '" ry="' + (2.2 * s) + '" fill="#ff8fa3" opacity=".8"/>';
    if (opt.smile !== false) {
      var sy = opt.smileY != null ? opt.smileY : y + 4 * s;
      out += '<path d="M' + (x - 3 * s) + ' ' + sy + ' Q' + x + ' ' + (sy + 3 * s) + ' ' + (x + 3 * s) + ' ' + sy + '" fill="none" stroke="' + O + '" stroke-width="' + (2 * s) + '" stroke-linecap="round"/>';
    }
    return out;
  }
  function bg(c) { return '<circle cx="60" cy="60" r="58" fill="' + c + '"/>'; }
  function starPts(cx, cy, R, r, n, rot) {
    n = n || 5; rot = rot == null ? -90 : rot;
    var p = [];
    for (var i = 0; i < n * 2; i++) {
      var a = (rot + i * 180 / n) * Math.PI / 180, rad = i % 2 ? r : R;
      p.push((cx + rad * Math.cos(a)).toFixed(1) + ',' + (cy + rad * Math.sin(a)).toFixed(1));
    }
    return p.join(' ');
  }
  function star(cx, cy, R, fill, stroke) {
    return '<polygon points="' + starPts(cx, cy, R, R * 0.48) + '" fill="' + (fill || '#ffd23f') + '" ' + (stroke === false ? '' : S2) + '/>';
  }
  function sparkle(x, y, s, c) {
    s = s || 1; c = c || '#fff';
    return '<path d="M' + x + ' ' + (y - 6 * s) + ' L' + (x + 1.6 * s) + ' ' + (y - 1.6 * s) + ' L' + (x + 6 * s) + ' ' + y + ' L' + (x + 1.6 * s) + ' ' + (y + 1.6 * s) + ' L' + x + ' ' + (y + 6 * s) + ' L' + (x - 1.6 * s) + ' ' + (y + 1.6 * s) + ' L' + (x - 6 * s) + ' ' + y + ' L' + (x - 1.6 * s) + ' ' + (y - 1.6 * s) + 'Z" fill="' + c + '"/>';
  }
  function dots(list, c, r) {
    return list.map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (r || 1.8) + '" fill="' + (c || '#fff') + '"/>'; }).join('');
  }
  function snowGround(c) { return '<ellipse cx="60" cy="104" rx="44" ry="9" fill="' + (c || '#fff') + '"/>'; }
  function hollyLeaf(x, y, rot, scale) {
    scale = scale || 1;
    return '<g transform="translate(' + x + ' ' + y + ') rotate(' + rot + ') scale(' + scale + ')">' +
      '<path d="M0 0 Q4 -7 10 -6 L12 -10 L15 -5 L20 -8 L21 -3 L27 -3 L24 0 L27 3 L21 3 L20 8 L15 5 L12 10 L10 6 Q4 7 0 0Z" fill="#2e8b57" ' + S2 + '/>' +
      '<path d="M2 0 L22 0" stroke="#1f6b41" stroke-width="1.4" stroke-linecap="round"/></g>';
  }
  function berry(x, y, r) {
    r = r || 4;
    return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#e63946" ' + S2 + '/><circle cx="' + (x - r * 0.35) + '" cy="' + (y - r * 0.35) + '" r="' + (r * 0.28) + '" fill="#fff" opacity=".8"/>';
  }
  function bell(x, y, rot, s) {
    s = s || 1;
    return '<g transform="translate(' + x + ' ' + y + ') rotate(' + rot + ') scale(' + s + ')">' +
      '<circle cx="0" cy="-18" r="3.5" fill="none" ' + S + '/>' +
      '<circle cx="0" cy="18" r="4.5" fill="#c8912e" ' + S2 + '/>' +
      '<path d="M-14 10 C-14 -4 -10 -16 0 -16 C10 -16 14 -4 14 10 L19 16 L-19 16 Z" fill="#f7c548" ' + S + '/>' +
      '<path d="M-8 -6 Q-7 -11 -3 -12" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".8"/>' +
      face(0, 2, 0.55) + '</g>';
  }
  // "Merge" outline trick: draw stroked shapes, then the same shapes unstroked on top.
  function blob(shapes, fill) {
    return shapes.map(function (sh) { return sh.replace('/>', ' fill="' + fill + '" stroke="' + O + '" stroke-width="6"/>'); }).join('') +
      shapes.map(function (sh) { return sh.replace('/>', ' fill="' + fill + '"/>'); }).join('');
  }

  var ART = {
    tree: function () {
      return bg('#dcefe0') + snowGround() +
        '<rect x="53" y="86" width="14" height="14" rx="2" fill="#9b6a43" ' + S + '/>' +
        '<path d="M60 20 L84 52 L74 52 L92 74 L80 74 L96 90 L24 90 L40 74 L28 74 L46 52 L36 52 Z" fill="#3fa34d" ' + S + '/>' +
        '<path d="M40 74 Q60 82 80 74 M46 52 Q60 58 74 52" stroke="#f7c548" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
        star(60, 20, 11) +
        berry(44, 84, 3.6) + '<circle cx="77" cy="84" r="3.6" fill="#4cc9f0" ' + S2 + '/>' + '<circle cx="55" cy="45" r="3" fill="#f7c548" ' + S2 + '/>' + '<circle cx="66" cy="37" r="2.6" fill="#e63946" ' + S2 + '/>' +
        face(60, 64, 0.85) + sparkle(22, 30, 0.9) + sparkle(98, 36, 0.7);
    },
    snowman: function () {
      return bg('#dbeefa') + snowGround() +
        '<path d="M38 78 L22 66 M27 70 L22 72 M82 78 L98 64 M93 68 L98 70" stroke="#7a4b2a" stroke-width="3" stroke-linecap="round" fill="none"/>' +
        '<circle cx="60" cy="84" r="22" fill="#fff" ' + S + '/>' +
        '<circle cx="60" cy="48" r="17" fill="#fff" ' + S + '/>' +
        '<rect x="48" y="12" width="24" height="22" rx="3" fill="#2d2d3a" ' + S + '/>' +
        '<rect x="48" y="26" width="24" height="5" fill="#e63946"/>' +
        '<rect x="41" y="31" width="38" height="6" rx="3" fill="#2d2d3a" ' + S + '/>' +
        face(60, 45, 0.85, { char: true }) +
        '<path d="M60 49 L74 52 L60 54 Z" fill="#ff8c1a" ' + S2 + '/>' +
        '<rect x="42" y="61" width="36" height="8" rx="4" fill="#e63946" ' + S + '/>' +
        '<rect x="64" y="65" width="9" height="17" rx="3" fill="#e63946" ' + S + '/>' +
        '<circle cx="60" cy="80" r="2.6" fill="' + O + '"/><circle cx="60" cy="91" r="2.6" fill="' + O + '"/>' +
        dots([[20, 30], [30, 18], [96, 26], [104, 48], [16, 52], [88, 12]], '#fff', 2.2);
    },
    bells: function () {
      return bg('#fbe9d2') +
        '<path d="M60 38 L44 50 M60 38 L76 50" stroke="#e63946" stroke-width="3" stroke-linecap="round"/>' +
        bell(44, 68, -18) + bell(78, 68, 18) +
        '<ellipse cx="50" cy="32" rx="10" ry="6" transform="rotate(-20 50 32)" fill="#e63946" ' + S + '/>' +
        '<ellipse cx="70" cy="32" rx="10" ry="6" transform="rotate(20 70 32)" fill="#e63946" ' + S + '/>' +
        '<circle cx="60" cy="35" r="5" fill="#e63946" ' + S + '/>' +
        hollyLeaf(62, 30, -60, 0.6) + hollyLeaf(58, 30, -120, 0.6) + berry(60, 27, 3) +
        sparkle(20, 34, 0.8, '#f7c548') + sparkle(100, 40, 0.8, '#f7c548') + sparkle(96, 96, 0.6, '#f7c548');
    },
    star: function () {
      return bg('#23396b') + dots([[22, 40], [34, 20], [92, 22], [102, 60], [20, 78], [86, 100], [40, 100]], '#fff', 1.6) +
        '<polygon points="' + starPts(60, 62, 40, 19) + '" fill="#ffd23f" ' + S + '/>' +
        face(60, 64, 1) + sparkle(24, 26, 1) + sparkle(98, 34, 0.8) + sparkle(96, 92, 0.9) + sparkle(26, 92, 0.7);
    },
    manger: function () {
      return bg('#efe3c6') +
        '<path d="M60 18 L40 54 M60 18 L80 54 M60 18 L60 50" stroke="#ffe48a" stroke-width="3" opacity=".9" stroke-linecap="round"/>' +
        star(60, 18, 10) +
        '<path d="M38 84 L30 100 M44 84 L50 100 M82 84 L90 100 M76 84 L70 100" stroke="#7a4b2a" stroke-width="4" stroke-linecap="round"/>' +
        '<path d="M28 64 L92 64 L84 86 L36 86 Z" fill="#b07a4a" ' + S + '/>' +
        '<path d="M40 72 L80 72 M42 79 L78 79" stroke="#8a5a32" stroke-width="2" stroke-linecap="round"/>' +
        '<path d="M26 64 L32 56 L38 64 L44 55 L50 64 L56 54 L62 64 L68 55 L74 64 L80 56 L86 64 L90 58 L94 64 Z" fill="#f2c14e" ' + S2 + '/>' +
        '<ellipse cx="64" cy="56" rx="18" ry="9" fill="#fffaf0" ' + S + '/>' +
        '<path d="M56 52 Q64 58 74 52" stroke="#e8dcc6" stroke-width="2" fill="none"/>' +
        '<ellipse cx="44" cy="42" rx="9" ry="2.6" fill="none" stroke="#f7c548" stroke-width="2.6"/>' +
        '<circle cx="44" cy="54" r="8.5" fill="#ffdcc0" ' + S + '/>' + face(44, 54, 0.5, { sleepy: true, char: true });
    },
    angel: function () {
      return bg('#efe6ff') +
        '<ellipse cx="38" cy="66" rx="16" ry="23" transform="rotate(-28 38 66)" fill="#fff" ' + S + '/>' +
        '<ellipse cx="82" cy="66" rx="16" ry="23" transform="rotate(28 82 66)" fill="#fff" ' + S + '/>' +
        '<path d="M60 52 L84 100 Q60 108 36 100 Z" fill="#cfe8ff" ' + S + '/>' +
        '<path d="M48 76 L72 76" stroke="#f7c548" stroke-width="3" stroke-linecap="round"/>' +
        '<circle cx="60" cy="44" r="14" fill="#ffdcc0" ' + S + '/>' +
        '<path d="M46 43 Q47 29 60 29 Q73 29 74 43 Q67 36 60 37 Q53 36 46 43Z" fill="#f7c548" ' + S2 + '/>' +
        '<ellipse cx="60" cy="22" rx="13" ry="4" fill="none" stroke="#f7c548" stroke-width="4"/>' +
        face(60, 46, 0.72, { char: true }) + sparkle(20, 30, 0.9, '#f7c548') + sparkle(100, 28, 0.8, '#f7c548') + sparkle(102, 92, 0.6, '#f7c548');
    },
    candle: function () {
      return bg('#ffe9e0') +
        '<circle cx="60" cy="30" r="17" fill="#fff3b0" opacity=".75"/>' +
        '<ellipse cx="60" cy="96" rx="30" ry="7" fill="#f7c548" ' + S + '/>' +
        '<rect x="47" y="46" width="26" height="48" rx="5" fill="#e63946" ' + S + '/>' +
        '<path d="M47 52 Q47 46 53 46 L67 46 Q73 46 73 52 Q70 58 67 52 Q64 62 60 52 Q56 56 52 52 Q50 58 47 52Z" fill="#fff5f0" ' + S2 + '/>' +
        '<path d="M60 46 L60 40" stroke="' + O + '" stroke-width="2.5" stroke-linecap="round"/>' +
        '<path d="M60 18 Q71 31 60 40 Q49 31 60 18Z" fill="#ffb020" ' + S2 + '/>' +
        '<path d="M60 26 Q65 33 60 37 Q55 33 60 26Z" fill="#ffe066"/>' +
        face(60, 70, 0.85) +
        hollyLeaf(36, 94, 190, 0.7) + hollyLeaf(84, 94, -10, 0.7) + berry(34, 92, 3) + berry(86, 92, 3);
    },
    gift: function () {
      return bg('#e3f6f1') +
        '<rect x="30" y="56" width="60" height="42" rx="5" fill="#e63946" ' + S + '/>' +
        dots([[40, 66], [48, 88], [76, 68], [82, 88], [42, 80], [80, 78]], '#ffffff', 2.4) +
        '<rect x="54" y="56" width="12" height="42" fill="#ffd23f" ' + S2 + '/>' +
        '<rect x="26" y="46" width="68" height="13" rx="4" fill="#ff5a6a" ' + S + '/>' +
        '<rect x="54" y="46" width="12" height="13" fill="#ffd23f" ' + S2 + '/>' +
        '<ellipse cx="49" cy="38" rx="11" ry="7" transform="rotate(-25 49 38)" fill="#ffd23f" ' + S + '/>' +
        '<ellipse cx="71" cy="38" rx="11" ry="7" transform="rotate(25 71 38)" fill="#ffd23f" ' + S + '/>' +
        '<circle cx="60" cy="43" r="5.5" fill="#ffd23f" ' + S + '/>' +
        sparkle(20, 30, 0.9, '#ffd23f') + sparkle(100, 26, 0.8, '#ffd23f') + sparkle(102, 84, 0.6, '#ffd23f');
    },
    wreath: function () {
      var leaves = '', i;
      for (i = 0; i < 12; i++) {
        var a = i * 30, rad = a * Math.PI / 180, x = 60 + 30 * Math.cos(rad), y = 58 + 30 * Math.sin(rad);
        leaves += '<ellipse cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" rx="11" ry="6" transform="rotate(' + (a + 60) + ' ' + x.toFixed(1) + ' ' + y.toFixed(1) + ')" fill="' + (i % 2 ? '#3fa34d' : '#2e8b57') + '" ' + S2 + '/>';
      }
      var berries = '';
      [20, 100, 160, 230, 300].forEach(function (a) { var r = a * Math.PI / 180; berries += berry(60 + 30 * Math.cos(r), 58 + 30 * Math.sin(r), 3.6); });
      return bg('#fdf0d5') + '<circle cx="60" cy="58" r="30" fill="none" stroke="#2e8b57" stroke-width="16"/>' + leaves + berries +
        '<path d="M56 90 L48 108 L54 106 L56 112 L60 94 M64 90 L72 108 L66 106 L64 112 L60 94" fill="#e63946" ' + S2 + '/>' +
        '<ellipse cx="50" cy="88" rx="10" ry="6" transform="rotate(-20 50 88)" fill="#e63946" ' + S + '/>' +
        '<ellipse cx="70" cy="88" rx="10" ry="6" transform="rotate(20 70 88)" fill="#e63946" ' + S + '/>' +
        '<circle cx="60" cy="89" r="5" fill="#e63946" ' + S + '/>';
    },
    ornament: function () {
      return bg('#e7f0ff') +
        '<path d="M60 6 L60 22" stroke="' + O + '" stroke-width="2.4"/>' +
        '<circle cx="60" cy="22" r="3.5" fill="none" ' + S2 + '/>' +
        '<rect x="51" y="24" width="18" height="11" rx="2" fill="#f7c548" ' + S + '/>' +
        '<circle cx="60" cy="68" r="33" fill="#e63946" ' + S + '/>' +
        '<path d="M29 80 Q44 72 60 80 T91 80" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>' +
        '<path d="M31 86 Q44 80 60 87 T89 86" stroke="#ffd23f" stroke-width="3" fill="none" stroke-linecap="round"/>' +
        '<ellipse cx="45" cy="52" rx="7" ry="4" transform="rotate(-35 45 52)" fill="#fff" opacity=".65"/>' +
        face(60, 62, 0.95) + sparkle(22, 40, 0.8, '#ffd23f') + sparkle(100, 48, 0.9, '#ffd23f');
    },
    reindeer: function () {
      return bg('#fff1e0') +
        '<path d="M46 40 L36 18 M41 30 L28 26 M38 24 L42 12 M74 40 L84 18 M79 30 L92 26 M82 24 L78 12" stroke="#9b6a43" stroke-width="5" stroke-linecap="round" fill="none"/>' +
        '<ellipse cx="36" cy="48" rx="10" ry="5" transform="rotate(-25 36 48)" fill="#c48a5a" ' + S + '/>' +
        '<ellipse cx="84" cy="48" rx="10" ry="5" transform="rotate(25 84 48)" fill="#c48a5a" ' + S + '/>' +
        '<ellipse cx="60" cy="62" rx="22" ry="25" fill="#c48a5a" ' + S + '/>' +
        '<ellipse cx="60" cy="76" rx="14" ry="10" fill="#f1d3b3" ' + S + '/>' +
        face(60, 56, 0.9, { char: true }) +
        '<ellipse cx="60" cy="71" rx="6" ry="4.5" fill="#6b3e26" ' + S2 + '/>' +
        '<path d="M42 92 Q60 100 78 92 L76 100 Q60 106 44 100Z" fill="#3fa34d" ' + S2 + '/>' +
        sparkle(20, 70, 0.7, '#f7c548') + sparkle(100, 72, 0.7, '#f7c548');
    },
    santa: function () {
      return bg('#ffe3e3') +
        '<circle cx="60" cy="64" r="20" fill="#ffdcc0" ' + S + '/>' +
        '<path d="M38 66 Q37 100 60 104 Q83 100 82 66 Q72 78 60 76 Q48 78 38 66 Z" fill="#fff" ' + S + '/>' +
        '<ellipse cx="53" cy="75" rx="8" ry="4.5" fill="#fff" ' + S2 + '/><ellipse cx="67" cy="75" rx="8" ry="4.5" fill="#fff" ' + S2 + '/>' +
        '<circle cx="60" cy="70" r="4" fill="#ff9a9a" ' + S2 + '/>' +
        face(60, 61, 0.8, { char: true }) +
        '<path d="M36 46 Q46 16 72 18 Q90 20 94 40 L86 42 Q82 32 74 30 Q80 40 82 46 Z" fill="#e63946" ' + S + '/>' +
        '<rect x="33" y="42" width="54" height="11" rx="5.5" fill="#fff" ' + S + '/>' +
        '<circle cx="92" cy="45" r="7" fill="#fff" ' + S + '/>' +
        dots([[20, 30], [102, 70], [22, 88], [98, 98]], '#fff', 2.4);
    },
    holly: function () {
      return bg('#e8f5e9') +
        hollyLeaf(58, 62, -150, 1.5) + hollyLeaf(62, 62, -30, 1.5) + hollyLeaf(60, 64, 90, 1.35) +
        berry(52, 58, 7) + berry(68, 58, 7) + berry(60, 70, 7) +
        sparkle(22, 26, 0.9) + sparkle(98, 30, 0.8) + sparkle(98, 96, 0.7) + sparkle(24, 94, 0.6);
    },
    sheep: function () {
      var wool = ['<circle cx="40" cy="70" r="14"/>', '<circle cx="52" cy="58" r="14"/>', '<circle cx="68" cy="58" r="14"/>', '<circle cx="80" cy="70" r="14"/>', '<circle cx="68" cy="82" r="14"/>', '<circle cx="52" cy="82" r="14"/>', '<circle cx="60" cy="70" r="18"/>'];
      var tuft = ['<circle cx="53" cy="44" r="6"/>', '<circle cx="60" cy="41" r="7"/>', '<circle cx="67" cy="44" r="6"/>'];
      return bg('#e6f4ea') + '<ellipse cx="60" cy="104" rx="44" ry="9" fill="#bfe3c6"/>' +
        '<rect x="45" y="86" width="7" height="16" rx="3" fill="#4a3530"/><rect x="68" y="86" width="7" height="16" rx="3" fill="#4a3530"/>' +
        blob(wool, '#ffffff') +
        '<ellipse cx="44" cy="56" rx="8" ry="4.5" transform="rotate(-30 44 56)" fill="#f8dccb" ' + S + '/>' +
        '<ellipse cx="76" cy="56" rx="8" ry="4.5" transform="rotate(30 76 56)" fill="#f8dccb" ' + S + '/>' +
        '<ellipse cx="60" cy="60" rx="13" ry="14" fill="#f8dccb" ' + S + '/>' +
        blob(tuft, '#ffffff') + face(60, 60, 0.75, { char: true }) + sparkle(22, 30, 0.8, '#f7c548');
    },
    crown: function () {
      return bg('#fff4d6') +
        '<path d="M28 84 L28 46 L44 64 L60 34 L76 64 L92 46 L92 84 Z" fill="#f7c548" ' + S + '/>' +
        '<rect x="26" y="78" width="68" height="13" rx="4" fill="#e0a92f" ' + S + '/>' +
        '<circle cx="42" cy="84.5" r="4" fill="#e63946" ' + S2 + '/><circle cx="60" cy="84.5" r="4" fill="#4cc9f0" ' + S2 + '/><circle cx="78" cy="84.5" r="4" fill="#3fa34d" ' + S2 + '/>' +
        '<circle cx="28" cy="44" r="5" fill="#fff3b0" ' + S2 + '/><circle cx="60" cy="32" r="5" fill="#fff3b0" ' + S2 + '/><circle cx="92" cy="44" r="5" fill="#fff3b0" ' + S2 + '/>' +
        face(60, 64, 0.9) + sparkle(20, 24, 0.9, '#e0a92f') + sparkle(100, 24, 0.8, '#e0a92f') + sparkle(100, 100, 0.6, '#e0a92f');
    },
    church: function () {
      return bg('#dfe9f7') + snowGround() + dots([[22, 34], [36, 18], [96, 22], [104, 44], [16, 60]], '#fff', 2) +
        '<rect x="50" y="24" width="20" height="38" fill="#f4e1c1" ' + S + '/>' +
        '<path d="M47 26 L60 8 L73 26 Z" fill="#c0392b" ' + S + '/>' +
        '<path d="M54 40 C54 33 56 30 60 30 C64 30 66 33 66 40 L68 43 L52 43 Z" fill="#f7c548" ' + S2 + '/>' +
        '<rect x="32" y="60" width="56" height="40" fill="#f4e1c1" ' + S + '/>' +
        '<path d="M28 62 L60 44 L92 62 Z" fill="#fff" ' + S + '/>' +
        '<path d="M54 100 L54 84 Q60 76 66 84 L66 100 Z" fill="#7a4b2a" ' + S + '/>' +
        '<rect x="38" y="70" width="9" height="12" rx="4" fill="#ffe066" ' + S2 + '/><rect x="73" y="70" width="9" height="12" rx="4" fill="#ffe066" ' + S2 + '/>' +
        '<circle cx="60" cy="68" r="4.5" fill="#ffe066" ' + S2 + '/>';
    },
    snowflake: function () {
      var arms = '', i;
      for (i = 0; i < 6; i++) {
        var a = i * 60;
        arms += '<g transform="rotate(' + a + ' 60 60)"><path d="M60 60 L60 22 M60 36 L50 28 M60 36 L70 28 M60 48 L52 42 M60 48 L68 42" stroke="' + O + '" stroke-width="9" stroke-linecap="round" fill="none"/></g>';
      }
      var armsW = '';
      for (i = 0; i < 6; i++) {
        armsW += '<g transform="rotate(' + (i * 60) + ' 60 60)"><path d="M60 60 L60 22 M60 36 L50 28 M60 36 L70 28 M60 48 L52 42 M60 48 L68 42" stroke="#fff" stroke-width="4.5" stroke-linecap="round" fill="none"/></g>';
      }
      return bg('#7ec4ef') + dots([[22, 30], [100, 34], [96, 96], [26, 92], [16, 62], [104, 66]], '#fff', 2.2) + arms + armsW +
        '<circle cx="60" cy="60" r="14" fill="#fff" ' + S + '/>' + face(60, 59, 0.6);
    },
    sleigh: function () {
      return bg('#fde8e8') + snowGround() +
        '<rect x="44" y="40" width="18" height="20" rx="2" fill="#4cc9f0" ' + S + '/><path d="M53 40 L53 60" stroke="#ffd23f" stroke-width="3"/>' +
        '<rect x="62" y="46" width="15" height="14" rx="2" fill="#3fa34d" ' + S + '/><path d="M62 53 L77 53" stroke="#ffd23f" stroke-width="3"/>' +
        '<path d="M53 40 Q48 33 53 34 Q58 33 53 40" fill="#ffd23f" ' + S2 + '/>' +
        '<path d="M20 92 L92 92 Q104 92 102 82" stroke="#9b6a43" stroke-width="4" fill="none" stroke-linecap="round"/>' +
        '<path d="M38 92 L38 82 M78 92 L78 82" stroke="#9b6a43" stroke-width="4" stroke-linecap="round"/>' +
        '<path d="M26 82 L26 50 Q26 42 34 44 L40 60 L80 60 Q86 60 90 50 Q96 44 100 48 Q98 56 94 64 Q90 82 76 82 Z" fill="#e63946" ' + S + '/>' +
        '<path d="M32 72 L86 72" stroke="#f7c548" stroke-width="3" stroke-linecap="round"/>' +
        '<circle cx="96" cy="48" r="3" fill="#f7c548" ' + S2 + '/>' +
        sparkle(20, 28, 0.9, '#f7c548') + sparkle(100, 24, 0.7, '#f7c548');
    },
    drum: function () {
      return bg('#fff0d9') +
        '<path d="M46 50 L22 24 M74 50 L98 24" stroke="#9b6a43" stroke-width="4.5" stroke-linecap="round"/>' +
        '<circle cx="21" cy="23" r="4.5" fill="#f1d3b3" ' + S2 + '/><circle cx="99" cy="23" r="4.5" fill="#f1d3b3" ' + S2 + '/>' +
        '<path d="M30 56 L30 88 Q60 100 90 88 L90 56 Z" fill="#e63946" ' + S + '/>' +
        '<path d="M30 62 L40 88 L50 66 L60 92 L70 66 L80 88 L90 62" fill="none" stroke="#f7c548" stroke-width="3" stroke-linejoin="round"/>' +
        '<ellipse cx="60" cy="56" rx="30" ry="9" fill="#fff6e5" ' + S + '/>' +
        '<path d="M30 84 Q60 96 90 84" stroke="#f7c548" stroke-width="5" fill="none"/>' +
        sparkle(22, 92, 0.7, '#f7c548') + sparkle(100, 94, 0.7, '#f7c548') +
        '<path d="M94 58 L94 44 L104 42 L104 56" stroke="' + O + '" stroke-width="2.4" fill="none"/><circle cx="91" cy="58" r="3" fill="' + O + '"/><circle cx="101" cy="56" r="3" fill="' + O + '"/>';
    },
    ship: function () {
      return '<defs><clipPath id="clipShip"><circle cx="60" cy="60" r="58"/></clipPath></defs>' + bg('#dbeefa') +
        star(26, 26, 8) + dots([[44, 16], [92, 24], [104, 46]], '#fff', 2) +
        '<path d="M60 76 L60 24" ' + S + '/>' +
        '<path d="M62 28 L62 70 L90 70 Z" fill="#fff" ' + S + '/>' +
        '<path d="M58 34 L58 70 L34 70 Z" fill="#fff8ee" ' + S + '/>' +
        '<path d="M60 24 L72 27 L60 31 Z" fill="#e63946"/>' +
        '<path d="M28 74 L92 74 L84 90 L36 90 Z" fill="#9b6a43" ' + S + '/>' +
        face(60, 81, 0.55) +
        '<g clip-path="url(#clipShip)"><path d="M0 92 Q15 86 30 92 T60 92 T90 92 T120 92 L120 120 L0 120 Z" fill="#4a90d9"/>' +
        '<path d="M0 92 Q15 86 30 92 T60 92 T90 92 T120 92" fill="none" stroke="#fff" stroke-width="3"/></g>';
    },
    rose: function () {
      return bg('#fde8ef') +
        '<path d="M60 72 Q57 90 60 106" stroke="#2e8b57" stroke-width="4" fill="none" stroke-linecap="round"/>' +
        '<ellipse cx="48" cy="90" rx="10" ry="5" transform="rotate(-30 48 90)" fill="#3fa34d" ' + S2 + '/>' +
        '<ellipse cx="72" cy="84" rx="10" ry="5" transform="rotate(30 72 84)" fill="#3fa34d" ' + S2 + '/>' +
        '<circle cx="60" cy="52" r="23" fill="#e63946" ' + S + '/>' +
        '<path d="M48 50 Q60 36 72 50 M44 58 Q60 72 76 58 M54 48 Q60 44 66 48 Q64 56 56 54" stroke="#a61e2c" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
        dots([[22, 30], [34, 18], [98, 26], [104, 52], [18, 66], [96, 98], [28, 100]], '#fff', 2.4);
    },
    house: function () {
      return bg('#e1eefc') + snowGround() + dots([[18, 40], [30, 22], [100, 52], [104, 30]], '#fff', 2) +
        '<circle cx="84" cy="18" r="5" fill="#fff" opacity=".9"/><circle cx="90" cy="10" r="4" fill="#fff" opacity=".8"/>' +
        '<rect x="76" y="26" width="11" height="22" fill="#c0392b" ' + S + '/>' +
        '<rect x="32" y="58" width="56" height="42" fill="#f2c48d" ' + S + '/>' +
        '<path d="M24 62 L60 30 L96 62 Z" fill="#fff" ' + S + '/>' +
        '<rect x="54" y="76" width="14" height="24" rx="3" fill="#9b4a2a" ' + S + '/>' +
        '<circle cx="61" cy="83" r="4" fill="none" stroke="#2e8b57" stroke-width="2.6"/>' +
        '<rect x="38" y="68" width="12" height="12" fill="#ffe066" ' + S2 + '/><path d="M44 68 L44 80 M38 74 L50 74" stroke="' + O + '" stroke-width="1.8"/>' +
        '<rect x="72" y="68" width="12" height="12" fill="#ffe066" ' + S2 + '/><path d="M78 68 L78 80 M72 74 L84 74" stroke="' + O + '" stroke-width="1.8"/>';
    },
    mug: function () {
      return bg('#f5e6da') +
        '<path d="M48 34 Q44 26 48 20 Q52 14 48 8 M62 32 Q58 24 62 18 Q66 12 62 6" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round"/>' +
        '<path d="M82 58 Q98 58 96 72 Q94 84 80 84" stroke="' + O + '" stroke-width="11" fill="none" stroke-linecap="round"/>' +
        '<path d="M82 58 Q98 58 96 72 Q94 84 80 84" stroke="#e63946" stroke-width="5.5" fill="none" stroke-linecap="round"/>' +
        '<rect x="32" y="44" width="52" height="54" rx="9" fill="#fff6e5" ' + S + '/>' +
        '<rect x="33.5" y="84" width="49" height="8" fill="#e63946"/>' +
        '<ellipse cx="58" cy="46" rx="23" ry="6" fill="#7a4b2a" ' + S2 + '/>' +
        '<rect x="46" y="38" width="9" height="8" rx="2" fill="#fff" ' + S2 + '/><rect x="57" y="36" width="9" height="8" rx="2" fill="#fff" ' + S2 + '/><rect x="66" y="40" width="8" height="7" rx="2" fill="#fff" ' + S2 + '/>' +
        face(58, 66, 1) + sparkle(20, 50, 0.7, '#e63946') + sparkle(22, 92, 0.6, '#e63946');
    },
    stocking: function () {
      return bg('#e8f5e9') +
        '<path d="M60 18 Q60 6 68 8" stroke="' + O + '" stroke-width="2.4" fill="none"/>' +
        '<path d="M44 26 L78 26 L78 70 Q78 84 66 92 L52 102 Q38 108 32 96 Q28 86 40 80 L44 76 Z" fill="#e63946" ' + S + '/>' +
        '<path d="M44 50 L78 50 M44 62 L78 62" stroke="#3fa34d" stroke-width="4"/>' +
        '<path d="M33 96 Q30 86 40 82 Q44 92 40 102 Q35 102 33 96Z" fill="#fff" ' + S2 + '/>' +
        '<rect x="39" y="16" width="44" height="15" rx="6" fill="#fff" ' + S + '/>' +
        hollyLeaf(74, 22, -20, 0.6) + berry(74, 22, 3) +
        sparkle(20, 34, 0.8, '#f7c548') + sparkle(100, 40, 0.8, '#f7c548') + sparkle(98, 96, 0.6, '#f7c548');
    },
    gingerbread: function () {
      var body = ['<circle cx="60" cy="32" r="15"/>', '<rect x="45" y="42" width="30" height="34" rx="11"/>', '<rect x="27" y="47" width="66" height="15" rx="7.5"/>',
        '<rect x="44" y="66" width="14" height="32" rx="7" transform="rotate(12 51 70)"/>', '<rect x="62" y="66" width="14" height="32" rx="7" transform="rotate(-12 69 70)"/>'];
      return bg('#fff1e0') + blob(body, '#c98a4b') +
        '<path d="M31 50 L33 54 L31 58 M89 50 L87 54 L89 58 M42 92 L46 94 L50 92 M70 92 L74 94 L78 92" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<circle cx="60" cy="54" r="3.2" fill="#e63946" ' + S2 + '/><circle cx="60" cy="65" r="3.2" fill="#4cc9f0" ' + S2 + '/>' +
        face(60, 31, 0.8, { char: true }) + sparkle(20, 24, 0.8, '#e63946') + sparkle(100, 30, 0.7, '#3fa34d') + sparkle(100, 96, 0.6, '#e63946');
    },
    dove: function () {
      return bg('#e3f2fd') + dots([[24, 30], [98, 24], [22, 90], [100, 96]], '#fff', 2.4) +
        '<path d="M98 56 Q104 62 108 68" stroke="#2e8b57" stroke-width="2.6" fill="none" stroke-linecap="round"/>' +
        '<ellipse cx="104" cy="60" rx="4.5" ry="2.4" transform="rotate(40 104 60)" fill="#3fa34d"/><ellipse cx="102" cy="68" rx="4.5" ry="2.4" transform="rotate(-20 102 68)" fill="#3fa34d"/>' +
        '<path d="M32 66 L16 56 L20 68 L14 76 L36 72 Z" fill="#fff" ' + S + '/>' +
        '<path d="M30 66 Q40 46 62 50 Q78 40 88 50 L98 54 L89 60 Q84 76 64 80 Q48 82 30 66Z" fill="#fff" ' + S + '/>' +
        '<path d="M46 62 Q58 34 80 46 Q66 50 60 66 Z" fill="#eef4fb" ' + S + '/>' +
        '<circle cx="85" cy="53" r="2.4" fill="' + O + '"/>';
    },
    notes: function () {
      return bg('#fdf2e9') +
        '<path d="M50 80 L50 36 L84 28 L84 72" stroke="' + O + '" stroke-width="4" fill="none" stroke-linejoin="round"/>' +
        '<path d="M50 36 L84 28 L84 38 L50 46 Z" fill="' + O + '"/>' +
        '<ellipse cx="42" cy="82" rx="10" ry="7.5" transform="rotate(-20 42 82)" fill="#e63946" ' + S + '/>' +
        '<ellipse cx="76" cy="74" rx="10" ry="7.5" transform="rotate(-20 76 74)" fill="#3fa34d" ' + S + '/>' +
        face(42, 81, 0.42) + face(76, 73, 0.42) +
        hollyLeaf(26, 34, -160, 0.7) + hollyLeaf(28, 36, -60, 0.7) + berry(27, 36, 3) +
        sparkle(100, 96, 0.8, '#f7c548') + sparkle(20, 100, 0.6, '#f7c548') + sparkle(100, 46, 0.6, '#f7c548');
    },
    moon: function () {
      return bg('#1f3b6e') + dots([[30, 30], [92, 84], [100, 40], [22, 70], [44, 100]], '#fff', 1.6) +
        star(96, 24, 7, '#ffe066') + star(90, 100, 5, '#ffe066') + star(24, 96, 5, '#ffe066') +
        '<path d="M70 24 A36 36 0 1 0 70 96 A46 46 0 0 1 70 24 Z" fill="#ffe9a8" ' + S + '/>' +
        face(46, 58, 0.55, { sleepy: true, smileY: 64 }) +
        '<path d="M58 12 Q66 2 76 8 L70 24 Z" fill="#e63946" ' + S2 + ' transform="rotate(-10 66 14)"/><circle cx="78" cy="8" r="3.5" fill="#fff" ' + S2 + '/>';
    }
  };

  var KEYS = Object.keys(ART);
  var uid = 0;
  window.ART_KEYS = KEYS;
  window.songArt = function (key, label) {
    var fn = ART[key] || ART.star, id = 'artclip' + (uid++);
    return '<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + (label || key || 'picture') + '">' +
      '<defs><clipPath id="' + id + '"><circle cx="60" cy="60" r="58"/></clipPath></defs>' +
      '<g clip-path="url(#' + id + ')">' + fn() + '</g>' +
      '<circle cx="60" cy="60" r="58" fill="none" stroke="rgba(91,58,46,.12)" stroke-width="2"/></svg>';
  };
  /* Pick a picture for a song that doesn't name one (used for songs your family adds). */
  window.guessArt = function (title, text) {
    var t = ((title || '') + ' ' + (text || '').slice(0, 400)).toLowerCase();
    var rules = [
      ['snowman', /snowman|frosty/], ['reindeer', /reindeer|rudolph/], ['santa', /santa|saint nick|st\.? nick|claus/],
      ['tree', /tree|tannenbaum|pine|fir/], ['bells', /bell|jingle|glöck|glock/], ['sleigh', /sleigh/],
      ['angel', /angel|herald|gloria/], ['manger', /manger|stable|baby|bethlehem|child|cradle|jesus|krippe|kindlein/],
      ['sheep', /shepherd|sheep|lamb|flock/], ['crown', /king|kings|wise men|magi/], ['star', /star|stern/],
      ['candle', /candle|light|kerze/], ['gift', /gift|present|wish|toy/], ['snowflake', /snow|winter|cold|frost|schnee/],
      ['holly', /holly|ivy|mistletoe/], ['mug', /cocoa|chocolate|cozy|warm/], ['house', /home|house/],
      ['dove', /peace|dove/], ['moon', /night|nacht|sleep|lullaby/], ['notes', /sing|carol|song|noel|nowell/]
    ];
    for (var i = 0; i < rules.length; i++) if (rules[i][1].test(t)) return rules[i][0];
    var h = 0; for (var j = 0; j < (title || '').length; j++) h = (h * 31 + title.charCodeAt(j)) >>> 0;
    return KEYS[h % KEYS.length];
  };
})();
