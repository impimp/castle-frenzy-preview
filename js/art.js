/* Castle Frenzy — procedural art: icons for cards/slots, turrets, enemies. Canvas 2D only, no image files. */
(function (G) {
  'use strict';
  var CF = G.CF, D = CF.DATA, TAU = Math.PI * 2;
  var Art = CF.Art = {};

  function circle(c, x, y, r, fill, stroke, lw) {
    c.beginPath(); c.arc(x, y, r, 0, TAU);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.lineWidth = lw || 1; c.strokeStyle = stroke; c.stroke(); }
  }
  function line(c, pts, stroke, lw, cap) {
    c.beginPath(); c.moveTo(pts[0], pts[1]);
    for (var i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.lineWidth = lw; c.strokeStyle = stroke; c.lineCap = cap || 'round'; c.lineJoin = 'round'; c.stroke();
  }
  function poly(c, pts, fill, stroke, lw) {
    c.beginPath(); c.moveTo(pts[0], pts[1]);
    for (var i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.lineWidth = lw || 1; c.strokeStyle = stroke; c.lineJoin = 'round'; c.stroke(); }
  }
  function shade(hex, k) { // k<0 darker, k>0 lighter
    var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    if (k < 0) { r *= 1 + k; g *= 1 + k; b *= 1 + k; } else { r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; }
    return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
  }
  Art.shade = shade;

  // ------------------------------------------------------------------ glyphs (drawn in a 100x100 box)
  var INK = '#2b1d14';
  var GLYPH = {
    longbow: function (c, col) {
      c.beginPath(); c.arc(30, 50, 34, -1.15, 1.15); c.lineWidth = 9; c.strokeStyle = '#8a5a2b'; c.stroke();
      line(c, [43, 19, 43, 81], '#eee', 3);
      line(c, [22, 50, 88, 50], INK, 6); poly(c, [92, 50, 76, 41, 76, 59], '#ddd', INK, 3); poly(c, [22, 50, 12, 42, 16, 50, 12, 58], col, INK, 2);
    },
    crossbow: function (c, col) {
      line(c, [18, 30, 50, 44, 82, 30], '#8a5a2b', 9); line(c, [50, 30, 50, 88], '#6b4423', 11);
      line(c, [18, 30, 50, 52, 82, 30], '#eee', 3); line(c, [50, 14, 50, 60], INK, 6); poly(c, [50, 6, 41, 22, 59, 22], '#ddd', INK, 3);
    },
    volley: function (c, col) {
      [-0.45, 0, 0.45].forEach(function (a) {
        c.save(); c.translate(50, 82); c.rotate(a);
        line(c, [0, 0, 0, -62], INK, 5); poly(c, [0, -72, -8, -58, 8, -58], '#ddd', INK, 3); poly(c, [0, 0, -6, 8, 0, 4, 6, 8], col, INK, 2);
        c.restore();
      });
    },
    ballista: function (c, col) {
      line(c, [10, 90, 86, 14], '#6b4423', 12); poly(c, [96, 4, 74, 14, 86, 26], '#e8e8e8', INK, 4);
      line(c, [14, 60, 40, 86], '#8a5a2b', 8);
    },
    skylance: function (c, col) {
      [-26, 0, 26].forEach(function (dx) { line(c, [50 + dx, 92, 50 + dx, 22], '#fff2b3', 8); poly(c, [50 + dx, 4, 40 + dx, 26, 60 + dx, 26], '#ffd34d', INK, 3); });
    },
    firebolt: function (c, col) {
      poly(c, [8, 70, 40, 46, 30, 62, 58, 40, 46, 64], '#ffb347');
      circle(c, 62, 40, 24, '#ff6b3d', INK, 4); circle(c, 56, 34, 10, '#ffd36b');
    },
    spout: function (c, col) {
      c.beginPath(); c.moveTo(50, 92); c.bezierCurveTo(10, 70, 30, 40, 44, 8); c.bezierCurveTo(52, 30, 66, 30, 66, 44);
      c.bezierCurveTo(74, 38, 76, 30, 74, 22); c.bezierCurveTo(96, 50, 86, 84, 50, 92); c.fillStyle = '#ff6b3d'; c.fill(); c.lineWidth = 4; c.strokeStyle = INK; c.stroke();
      c.beginPath(); c.moveTo(50, 86); c.bezierCurveTo(32, 74, 40, 56, 50, 44); c.bezierCurveTo(56, 60, 68, 64, 62, 80); c.closePath(); c.fillStyle = '#ffd36b'; c.fill();
    },
    orbs: function (c, col) {
      c.beginPath(); c.arc(50, 50, 30, 0, TAU); c.setLineDash([6, 8]); c.lineWidth = 4; c.strokeStyle = '#ffb38a'; c.stroke(); c.setLineDash([]);
      circle(c, 50, 50, 12, '#8f2c12', INK, 3); circle(c, 21, 40, 13, '#ff6b3d', INK, 4); circle(c, 79, 60, 13, '#ff6b3d', INK, 4);
    },
    meteor: function (c, col) {
      poly(c, [12, 12, 50, 38, 36, 50], '#ffb347'); poly(c, [30, 6, 60, 36, 48, 42], '#ff6b3d');
      circle(c, 64, 64, 26, '#6e5a4e', INK, 4); circle(c, 56, 58, 6, '#4f3f36'); circle(c, 72, 72, 5, '#4f3f36');
    },
    inferno: function (c, col) {
      for (var i = 0; i < 10; i++) { var a = i * TAU / 10; c.save(); c.translate(50 + Math.cos(a) * 32, 50 + Math.sin(a) * 32); c.rotate(a + Math.PI / 2); poly(c, [0, -16, -9, 6, 9, 6], '#ff6b3d', INK, 3); c.restore(); }
      circle(c, 50, 50, 18, '#ffd36b', INK, 4);
    },
    shard: function (c, col) {
      poly(c, [50, 4, 76, 50, 50, 96, 24, 50], '#9fe7ff', INK, 4); poly(c, [50, 4, 60, 50, 50, 96], '#5cc6ee'); line(c, [50, 4, 50, 96], '#e8fbff', 2);
    },
    blizzard: function (c, col) {
      for (var i = 0; i < 6; i++) {
        c.save(); c.translate(50, 50); c.rotate(i * Math.PI / 3);
        line(c, [0, 0, 0, -42], INK, 9); line(c, [0, 0, 0, -42], '#c9f3ff', 5);
        line(c, [0, -26, -11, -36], '#c9f3ff', 4); line(c, [0, -26, 11, -36], '#c9f3ff', 4); c.restore();
      }
      circle(c, 50, 50, 8, '#6fd3ff', INK, 3);
    },
    nova: function (c, col) {
      for (var i = 0; i < 8; i++) { var a = i * TAU / 8; poly(c, [50, 50, 50 + Math.cos(a - 0.2) * 22, 50 + Math.sin(a - 0.2) * 22, 50 + Math.cos(a) * 46, 50 + Math.sin(a) * 46, 50 + Math.cos(a + 0.2) * 22, 50 + Math.sin(a + 0.2) * 22], '#9fe7ff', INK, 3); }
      circle(c, 50, 50, 14, '#e8fbff', INK, 3);
    },
    spark: function (c, col) {
      line(c, [30, 92, 30, 60], '#6b6b7a', 14); circle(c, 30, 48, 16, '#7f5fb8', INK, 4);
      line(c, [40, 40, 58, 46, 52, 30, 74, 36, 66, 18, 92, 22], '#fff27a', 6); line(c, [40, 40, 58, 46, 52, 30, 74, 36, 66, 18, 92, 22], '#c79bff', 2);
    },
    ring: function (c, col) {
      circle(c, 50, 50, 40, null, '#c79bff', 6); circle(c, 50, 50, 26, null, '#e3ccff', 5);
      poly(c, [54, 22, 36, 54, 50, 54, 44, 80, 66, 44, 52, 44], '#fff27a', INK, 3);
    },
    cloud: function (c, col) {
      poly(c, [50, 52, 38, 76, 50, 74, 42, 98, 66, 66, 54, 68, 62, 52], '#fff27a', INK, 3);
      c.beginPath(); c.arc(30, 40, 16, 0, TAU); c.arc(52, 30, 22, 0, TAU); c.arc(74, 42, 16, 0, TAU); c.rect(30, 40, 44, 16);
      c.fillStyle = '#5b5a78'; c.fill(); c.lineWidth = 4; c.strokeStyle = INK; c.stroke();
      c.beginPath(); c.arc(30, 40, 13, 0, TAU); c.arc(52, 30, 19, 0, TAU); c.arc(74, 42, 13, 0, TAU); c.fillStyle = '#7d7ca0'; c.fill();
    },
    cannon: function (c, col) {
      c.save(); c.translate(48, 56); c.rotate(-0.5); c.beginPath(); c.roundRect(-14, -14, 56, 28, 10); c.fillStyle = '#3b3b45'; c.fill(); c.lineWidth = 4; c.strokeStyle = INK; c.stroke();
      circle(c, 44, 0, 9, '#1c1c22'); c.restore();
      circle(c, 32, 72, 16, '#8a5a2b', INK, 4); circle(c, 32, 72, 5, '#5e3a1a');
    },
    blades: function (c, col) {
      for (var i = 0; i < 8; i++) { var a = i * TAU / 8; poly(c, [50 + Math.cos(a) * 26, 50 + Math.sin(a) * 26, 50 + Math.cos(a + 0.3) * 44, 50 + Math.sin(a + 0.3) * 44, 50 + Math.cos(a + 0.55) * 26, 50 + Math.sin(a + 0.55) * 26], '#d7dde3', INK, 3); }
      circle(c, 50, 50, 28, '#aab3bb', INK, 4); circle(c, 50, 50, 8, '#5e4026', INK, 3);
    },
    mortar: function (c, col) {
      c.save(); c.translate(50, 64); c.rotate(-0.35); c.beginPath(); c.roundRect(-16, -40, 32, 46, 6); c.fillStyle = '#4a4a55'; c.fill(); c.lineWidth = 4; c.strokeStyle = INK; c.stroke(); c.restore();
      poly(c, [18, 92, 82, 92, 70, 70, 30, 70], '#8a5a2b', INK, 4); circle(c, 66, 14, 9, '#2a2a30', INK, 3);
    },
    mines: function (c, col) {
      for (var i = 0; i < 8; i++) { var a = i * TAU / 8; line(c, [50, 50, 50 + Math.cos(a) * 40, 50 + Math.sin(a) * 40], INK, 7); }
      circle(c, 50, 50, 28, '#3d3d46', INK, 4); circle(c, 50, 50, 9, '#ff4d4d'); circle(c, 47, 47, 3, '#ffd0d0');
    },
    // ---- upgrade icons
    sword: function (c) { line(c, [20, 80, 76, 24], '#dfe6ec', 12); line(c, [20, 80, 76, 24], INK, 2); poly(c, [86, 14, 70, 22, 78, 30], '#dfe6ec', INK, 3); line(c, [24, 60, 40, 76], '#8a5a2b', 10); line(c, [12, 88, 26, 74], '#6b4423', 9); },
    clock: function (c) { circle(c, 50, 54, 36, '#fff3d6', INK, 6); line(c, [50, 54, 50, 30], INK, 6); line(c, [50, 54, 68, 62], INK, 6); line(c, [40, 12, 60, 12], INK, 8); },
    wall: function (c) {
      for (var r = 0; r < 3; r++) for (var k = 0; k < 3; k++) { c.beginPath(); c.roundRect(10 + k * 28 - (r % 2) * 14, 24 + r * 22, 26, 20, 3); c.fillStyle = '#b9b2a6'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); }
    },
    heart: function (c) { c.beginPath(); c.moveTo(50, 86); c.bezierCurveTo(4, 56, 14, 14, 50, 32); c.bezierCurveTo(86, 14, 96, 56, 50, 86); c.fillStyle = '#ff5d73'; c.fill(); c.lineWidth = 5; c.strokeStyle = INK; c.stroke(); circle(c, 34, 40, 7, '#ffb3bf'); },
    coin: function (c) { circle(c, 50, 50, 38, '#ffcc33', INK, 5); circle(c, 50, 50, 27, null, '#c98f00', 4); line(c, [50, 32, 50, 68], '#c98f00', 7); },
    skull: function (c) { circle(c, 50, 44, 32, '#efe9dc', INK, 5); c.beginPath(); c.roundRect(34, 62, 32, 22, 4); c.fillStyle = '#efe9dc'; c.fill(); c.stroke(); circle(c, 38, 44, 9, INK); circle(c, 62, 44, 9, INK); },
    eye: function (c) { c.beginPath(); c.moveTo(6, 50); c.quadraticCurveTo(50, 6, 94, 50); c.quadraticCurveTo(50, 94, 6, 50); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 5; c.strokeStyle = INK; c.stroke(); circle(c, 50, 50, 18, '#4fa3ff', INK, 3); circle(c, 50, 50, 8, INK); },
    hammer: function (c) { line(c, [30, 88, 62, 40], '#8a5a2b', 11); c.save(); c.translate(64, 34); c.rotate(0.6); c.beginPath(); c.roundRect(-26, -12, 52, 24, 4); c.fillStyle = '#9aa7b4'; c.fill(); c.lineWidth = 4; c.strokeStyle = INK; c.stroke(); c.restore(); },
    target: function (c) { circle(c, 50, 50, 40, '#fff', INK, 5); circle(c, 50, 50, 27, '#ff5d5d'); circle(c, 50, 50, 15, '#fff'); circle(c, 50, 50, 6, '#ff5d5d'); },
    spike: function (c) { for (var i = 0; i < 4; i++) poly(c, [12 + i * 21, 82, 22 + i * 21, 20, 32 + i * 21, 82], '#cfd6dc', INK, 4); line(c, [8, 84, 92, 84], INK, 6); },
    chest: function (c) { c.beginPath(); c.roundRect(12, 40, 76, 46, 6); c.fillStyle = '#a0662f'; c.fill(); c.lineWidth = 5; c.strokeStyle = INK; c.stroke(); c.beginPath(); c.moveTo(12, 44); c.quadraticCurveTo(50, 8, 88, 44); c.closePath(); c.fillStyle = '#c07c3a'; c.fill(); c.stroke(); c.beginPath(); c.roundRect(42, 46, 16, 18, 3); c.fillStyle = '#ffcc33'; c.fill(); c.stroke(); },
    plus: function (c) { poly(c, [38, 10, 62, 10, 62, 38, 90, 38, 90, 62, 62, 62, 62, 90, 38, 90, 38, 62, 10, 62, 10, 38, 38, 38], '#7cf08a', INK, 5); },
    axe: function (c) { line(c, [26, 92, 66, 22], '#8a5a2b', 10); c.beginPath(); c.moveTo(58, 18); c.quadraticCurveTo(96, 20, 92, 58); c.lineTo(66, 44); c.closePath(); c.fillStyle = '#dfe6ec'; c.fill(); c.lineWidth = 4; c.strokeStyle = INK; c.stroke(); },
    castle: function (c) { poly(c, [14, 90, 14, 30, 26, 30, 26, 40, 38, 40, 38, 30, 62, 30, 62, 40, 74, 40, 74, 30, 86, 30, 86, 90], '#b9b2a6', INK, 5); c.beginPath(); c.roundRect(40, 60, 20, 30, [10, 10, 0, 0]); c.fillStyle = '#5e4026'; c.fill(); },
    gem: function (c) { poly(c, [26, 20, 74, 20, 94, 42, 50, 92, 6, 42], '#5ce1e6', INK, 5); poly(c, [26, 20, 40, 42, 6, 42], '#a7f3f5'); poly(c, [40, 42, 60, 42, 50, 92], '#3fb9be'); },
    tower: function (c) { c.beginPath(); c.roundRect(28, 30, 44, 62, 4); c.fillStyle = '#b9b2a6'; c.fill(); c.lineWidth = 5; c.strokeStyle = INK; c.stroke(); poly(c, [22, 32, 50, 4, 78, 32], '#4fa3ff', INK, 5); line(c, [50, 60, 50, 80], INK, 6); },
    bomb: function (c) { circle(c, 46, 58, 32, '#2f2f38', INK, 5); circle(c, 36, 48, 8, '#6a6a78'); line(c, [64, 32, 76, 16], '#8a5a2b', 6); circle(c, 80, 12, 8, '#ffcc33'); },
    crown: function (c) { poly(c, [10, 78, 16, 28, 34, 52, 50, 18, 66, 52, 84, 28, 90, 78], '#ffcc33', INK, 5); },
    balloon: function (c) { circle(c, 50, 38, 32, '#ff6b6b', INK, 4); line(c, [26, 58, 40, 80], INK, 3); line(c, [74, 58, 60, 80], INK, 3); c.beginPath(); c.roundRect(38, 78, 24, 16, 3); c.fillStyle = '#a0662f'; c.fill(); c.stroke(); },
    breaker: function (c) { c.beginPath(); c.moveTo(50, 8); c.lineTo(88, 22); c.quadraticCurveTo(88, 70, 50, 94); c.quadraticCurveTo(12, 70, 12, 22); c.closePath(); c.fillStyle = '#9aa7b4'; c.fill(); c.lineWidth = 5; c.strokeStyle = INK; c.stroke(); line(c, [52, 10, 42, 40, 58, 52, 46, 92], INK, 6); },
    book: function (c) { c.beginPath(); c.roundRect(14, 18, 72, 66, 6); c.fillStyle = '#5b2f9a'; c.fill(); c.lineWidth = 5; c.strokeStyle = INK; c.stroke(); line(c, [50, 18, 50, 84], INK, 4); circle(c, 32, 50, 8, '#ffd34d'); circle(c, 68, 50, 8, '#6fd3ff'); },
    dice: function (c) { c.beginPath(); c.roundRect(14, 14, 72, 72, 14); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 5; c.strokeStyle = INK; c.stroke(); [[32, 32], [68, 32], [50, 50], [32, 68], [68, 68]].forEach(function (q) { circle(c, q[0], q[1], 7, INK); }); },
    relic: function (c) { poly(c, [50, 6, 62, 38, 96, 40, 70, 60, 80, 94, 50, 74, 20, 94, 30, 60, 4, 40, 38, 38], '#ffcc33', INK, 5); }
  };
  var FAM_GLYPH = { archery: 'longbow', fire: 'firebolt', frost: 'shard', storm: 'spark', siege: 'cannon' };
  var RELIC_GLYPH = { vampire: 'heart', midas: 'coin', twin: 'volley', glass: 'sword', frozen: 'blizzard', lucky: 'gem', thunder: 'cloud',
    berserk: 'axe', royal: 'chest', phoenix: 'firebolt', giant: 'skull', haste: 'clock', prism: 'nova' };
  var META_GLYPH = { m_hp: 'wall', m_gold: 'chest', m_income: 'coin', m_dmg: 'sword', m_aspd: 'clock', m_tap: 'meteor', m_slot: 'tower', m_bomb: 'bomb', m_crit: 'target', m_luck: 'dice' };

  // Draws an icon into a canvas context at (x,y) with size sz. what: {type:'w'|'u'|'relic'|'meta'|'glyph', id}
  Art.drawIcon = function (c, what, x, y, sz) {
    var g, col = '#ccc';
    if (what.type === 'w') { Art.emblem(c, what.id, x, y, sz); return; }
    if (what.type === 'fam' || (what.type === 'u' && D.U[what.id].icon === 'fam')) { Art.famEmblem(c, what.type === 'fam' ? what.id : D.U[what.id].fam, x, y, sz); return; }
    else if (what.type === 'u') { var u = D.U[what.id]; g = u.icon === 'fam' ? FAM_GLYPH[u.fam] : u.icon; }
    else if (what.type === 'relic') g = RELIC_GLYPH[what.id] || 'relic';
    else if (what.type === 'meta') g = META_GLYPH[what.id] || 'gem';
    else if (what.type === 'fam') g = FAM_GLYPH[what.id];
    else g = what.id;
    var fn = GLYPH[g]; if (!fn) return;
    c.save(); c.translate(x, y); c.scale(sz / 100, sz / 100);
    fn(c, col);
    c.restore();
  };
  var cache = {};
  // Returns a data URL (cached) for use in <img> tags.
  Art.iconURL = function (what, px) {
    px = px || 96;
    var key = what.type + ':' + what.id + ':' + px;
    if (cache[key]) return cache[key];
    var cv = document.createElement('canvas'); cv.width = cv.height = px;
    var c = cv.getContext('2d');
    var m = (what.type === 'w' || what.type === 'fam' || (what.type === 'u' && D.U[what.id].icon === 'fam')) ? 0.02 : 0.1;
    Art.drawIcon(c, what, px * m, px * m, px * (1 - 2 * m));
    cache[key] = cv.toDataURL();
    return cache[key];
  };

  // ------------------------------------------------------------------ weapon emblems (stylised symbols, not drawings of the weapon)
  function rrect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  var MOTIF = {
    archery: function (c) { c.beginPath(); c.moveTo(30, 70); c.lineTo(70, 30); c.moveTo(46, 30); c.lineTo(70, 30); c.lineTo(70, 54); c.stroke(); },
    fire: function (c) { c.beginPath(); c.moveTo(50, 12); c.bezierCurveTo(76, 40, 80, 62, 66, 78); c.bezierCurveTo(58, 88, 42, 88, 34, 78); c.bezierCurveTo(22, 62, 30, 46, 40, 36); c.bezierCurveTo(40, 50, 46, 56, 50, 56); c.bezierCurveTo(46, 40, 50, 24, 50, 12); c.closePath(); c.fill(); },
    frost: function (c) { c.beginPath(); for (var i = 0; i < 3; i++) { var a = i * Math.PI / 3; c.moveTo(50 + Math.cos(a) * 36, 50 + Math.sin(a) * 36); c.lineTo(50 - Math.cos(a) * 36, 50 - Math.sin(a) * 36); } c.stroke(); },
    storm: function (c) { c.beginPath(); c.moveTo(58, 10); c.lineTo(30, 54); c.lineTo(48, 54); c.lineTo(40, 90); c.lineTo(72, 42); c.lineTo(54, 42); c.closePath(); c.fill(); },
    siege: function (c) { c.beginPath(); for (var i = 0; i < 16; i++) { var a = i * Math.PI / 8, r = i % 2 ? 22 : 38; c.lineTo(50 + Math.cos(a) * r, 50 + Math.sin(a) * r); } c.closePath(); c.fill(); }
  };
  function sline(c, pts) { c.beginPath(); c.moveTo(pts[0], pts[1]); for (var i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.stroke(); }
  function head(c, x, y, a, s) { // filled arrowhead pointing along angle a
    c.beginPath(); c.moveTo(x + Math.cos(a) * s, y + Math.sin(a) * s);
    c.lineTo(x + Math.cos(a + 2.5) * s, y + Math.sin(a + 2.5) * s); c.lineTo(x + Math.cos(a - 2.5) * s, y + Math.sin(a - 2.5) * s); c.closePath(); c.fill();
  }
  function ring(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); }
  function dot(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  var SYM = {
    longbow: function (c) { sline(c, [26, 74, 68, 32]); head(c, 72, 28, -Math.PI / 4, 14); sline(c, [26, 74, 22, 64]); sline(c, [26, 74, 36, 78]); },
    crossbow: function (c) { c.lineWidth = 6; sline(c, [40, 26, 40, 74]); sline(c, [58, 26, 58, 74]); c.lineWidth = 8; sline(c, [16, 50, 78, 50]); head(c, 84, 50, 0, 13); },
    volley: function (c) { [-0.5, 0, 0.5].forEach(function (a) { var ang = -Math.PI / 2 + a; sline(c, [50, 84, 50 + Math.cos(ang) * 44, 84 + Math.sin(ang) * 44]); head(c, 50 + Math.cos(ang) * 50, 84 + Math.sin(ang) * 50, ang, 11); }); },
    ballista: function (c) { c.lineWidth = 13; sline(c, [24, 76, 64, 36]); head(c, 74, 26, -Math.PI / 4, 20); c.lineWidth = 6; sline(c, [16, 66, 30, 80]); sline(c, [26, 60, 40, 74]); },
    skylance: function (c) { [30, 50, 70].forEach(function (x, i) { sline(c, [x, 86, x, 34 - (i === 1 ? 8 : 0)]); head(c, x, 26 - (i === 1 ? 8 : 0), -Math.PI / 2, 11); }); },
    firebolt: function (c) { dot(c, 62, 40, 15); c.lineWidth = 6; sline(c, [46, 54, 22, 78]); sline(c, [52, 62, 36, 84]); sline(c, [40, 46, 18, 62]); },
    spout: function (c) { c.lineWidth = 7; [16, 30, 44].forEach(function (r) { c.beginPath(); c.arc(22, 50, r + 10, -0.6, 0.6); c.stroke(); }); dot(c, 22, 50, 7); },
    orbs: function (c) { c.lineWidth = 5; c.setLineDash([8, 7]); ring(c, 50, 50, 28); c.setLineDash([]); dot(c, 22, 50, 10); dot(c, 78, 50, 10); dot(c, 50, 50, 6); },
    meteor: function (c) { dot(c, 62, 62, 17); c.lineWidth = 6; sline(c, [44, 44, 18, 18]); sline(c, [52, 38, 36, 14]); sline(c, [38, 52, 14, 36]); },
    inferno: function (c) { c.lineWidth = 7; ring(c, 50, 50, 20); for (var i = 0; i < 8; i++) { var a = i * TAU / 8; head(c, 50 + Math.cos(a) * 36, 50 + Math.sin(a) * 36, a, 9); } },
    shard: function (c) { c.lineWidth = 7; c.beginPath(); c.moveTo(50, 12); c.lineTo(74, 50); c.lineTo(50, 88); c.lineTo(26, 50); c.closePath(); c.stroke(); c.lineWidth = 5; sline(c, [50, 26, 50, 74]); },
    blizzard: function (c) { c.lineWidth = 6; for (var i = 0; i < 6; i++) { var a = i * Math.PI / 3, ex = 50 + Math.cos(a) * 36, ey = 50 + Math.sin(a) * 36; sline(c, [50, 50, ex, ey]); var mx = 50 + Math.cos(a) * 24, my = 50 + Math.sin(a) * 24; sline(c, [mx, my, mx + Math.cos(a + 0.8) * 10, my + Math.sin(a + 0.8) * 10]); sline(c, [mx, my, mx + Math.cos(a - 0.8) * 10, my + Math.sin(a - 0.8) * 10]); } },
    icicles: function (c) { [[28, 18, 56], [50, 30, 82], [72, 14, 60]].forEach(function (p) { c.beginPath(); c.moveTo(p[0] - 9, p[1]); c.lineTo(p[0] + 9, p[1]); c.lineTo(p[0], p[2]); c.closePath(); c.fill(); }); },
    nova: function (c) { c.lineWidth = 6; ring(c, 50, 50, 14); for (var i = 0; i < 8; i++) { var a = i * TAU / 8 + 0.39; sline(c, [50 + Math.cos(a) * 24, 50 + Math.sin(a) * 24, 50 + Math.cos(a) * 40, 50 + Math.sin(a) * 40]); } },
    glacier: function (c) { c.beginPath(); c.moveTo(10, 50); c.lineTo(62, 38); c.lineTo(92, 50); c.lineTo(62, 62); c.closePath(); c.fill(); c.lineWidth = 5; ring(c, 34, 50, 16); },
    spark: function (c) { c.lineWidth = 7; sline(c, [16, 70, 38, 34, 56, 64, 82, 26]); dot(c, 16, 70, 8); dot(c, 56, 64, 8); dot(c, 82, 26, 8); },
    tesla: function (c) { c.lineWidth = 6; c.beginPath(); for (var i = 0; i <= 60; i++) { var k = i / 60, a = k * TAU * 2.5, r = 8 + k * 22; c.lineTo(50 + Math.cos(a) * r, 58 + Math.sin(a) * r * 0.55); } c.stroke(); sline(c, [50, 30, 42, 16, 56, 18, 48, 4]); },
    ring: function (c) { c.lineWidth = 7; ring(c, 50, 50, 36); c.lineWidth = 6; ring(c, 50, 50, 20); dot(c, 50, 50, 6); },
    cloud: function (c) { c.beginPath(); c.arc(32, 42, 13, 0, TAU); c.arc(52, 34, 18, 0, TAU); c.arc(70, 44, 12, 0, TAU); c.rect(32, 42, 38, 14); c.fill(); c.beginPath(); c.moveTo(54, 54); c.lineTo(42, 76); c.lineTo(52, 74); c.lineTo(46, 94); c.lineTo(64, 66); c.lineTo(54, 68); c.closePath(); c.fill(); },
    hammer: function (c) { c.fillRect(26, 24, 48, 22); c.lineWidth = 11; sline(c, [50, 46, 50, 86]); c.lineWidth = 5; sline(c, [14, 20, 22, 26]); sline(c, [86, 20, 78, 26]); sline(c, [10, 40, 20, 38]); sline(c, [90, 40, 80, 38]); },
    cannon: function (c) { dot(c, 60, 54, 18); c.lineWidth = 6; sline(c, [10, 40, 32, 44]); sline(c, [8, 56, 30, 56]); sline(c, [12, 72, 32, 66]); },
    blades: function (c) { for (var i = 0; i < 4; i++) { var a = i * TAU / 4; c.beginPath(); c.moveTo(50, 50); c.lineTo(50 + Math.cos(a) * 40, 50 + Math.sin(a) * 40); c.lineTo(50 + Math.cos(a + 0.9) * 18, 50 + Math.sin(a + 0.9) * 18); c.closePath(); c.fill(); } },
    mortar: function (c) { c.lineWidth = 6; c.setLineDash([7, 7]); c.beginPath(); c.moveTo(14, 84); c.quadraticCurveTo(46, -4, 78, 64); c.stroke(); c.setLineDash([]); dot(c, 78, 70, 12); },
    mines: function (c) { c.lineWidth = 6; c.beginPath(); for (var i = 0; i < 6; i++) { var a = i * TAU / 6; c.lineTo(50 + Math.cos(a) * 24, 50 + Math.sin(a) * 24); } c.closePath(); c.stroke(); for (i = 0; i < 6; i++) { var b = i * TAU / 6 + Math.PI / 6; sline(c, [50 + Math.cos(b) * 26, 50 + Math.sin(b) * 26, 50 + Math.cos(b) * 38, 50 + Math.sin(b) * 38]); } dot(c, 50, 50, 8); },
    bombard: function (c) { for (var i = 0; i < 10; i++) { var a = i * TAU / 10; head(c, 50 + Math.cos(a) * 38, 50 + Math.sin(a) * 38, a, 8); } dot(c, 50, 50, 22); }
  };
  // The badge: family colour, family motif as a watermark, rarity rim, white symbol with a soft shadow.
  Art.emblem = function (c, id, x, y, sz) {
    var d = D.W[id], f = D.FAMILIES[d.family], rar = D.RARITY[d.rarity];
    c.save(); c.translate(x, y); c.scale(sz / 100, sz / 100);
    rrect(c, 3, 3, 94, 94, 24); c.fillStyle = '#1b1410'; c.fill();
    var g = c.createRadialGradient(42, 32, 6, 50, 50, 64);
    g.addColorStop(0, shade(f.color, 0.35)); g.addColorStop(0.55, f.color); g.addColorStop(1, f.dark);
    rrect(c, 8, 8, 84, 84, 19); c.fillStyle = g; c.fill();
    if (d.rarity !== 'common') { c.lineWidth = 4; c.strokeStyle = rar.color; rrect(c, 9.5, 9.5, 81, 81, 18); c.stroke(); }
    c.save(); rrect(c, 8, 8, 84, 84, 19); c.clip();
    c.globalAlpha = 0.16; c.fillStyle = c.strokeStyle = '#ffffff'; c.lineWidth = 12; c.lineCap = 'round'; c.lineJoin = 'round';
    c.translate(50, 50); c.scale(1.5, 1.5); c.translate(-50, -50); MOTIF[d.family](c);
    c.restore();
    c.globalAlpha = 0.22; c.fillStyle = '#fff'; c.beginPath(); c.ellipse(50, 24, 30, 11, 0, 0, TAU); c.fill(); c.globalAlpha = 1;
    var sym = SYM[id] || SYM.longbow;
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.save(); c.translate(0, 3); c.fillStyle = c.strokeStyle = 'rgba(0,0,0,0.38)'; c.lineWidth = 8; sym(c); c.restore();
    c.fillStyle = c.strokeStyle = '#ffffff'; c.lineWidth = 8; sym(c);
    if (d.rarity === 'legendary') { c.fillStyle = '#ffd34d'; c.strokeStyle = '#1b1410'; c.lineWidth = 2; star5(c, 82, 18, 9); }
    c.restore();
  };
  Art.famEmblem = function (c, fam, x, y, sz) {
    var f = D.FAMILIES[fam];
    c.save(); c.translate(x, y); c.scale(sz / 100, sz / 100);
    c.beginPath(); c.arc(50, 50, 47, 0, TAU); c.fillStyle = '#1b1410'; c.fill();
    var g = c.createRadialGradient(42, 34, 4, 50, 50, 50); g.addColorStop(0, shade(f.color, 0.3)); g.addColorStop(1, f.dark);
    c.beginPath(); c.arc(50, 50, 42, 0, TAU); c.fillStyle = g; c.fill();
    c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = 11;
    c.save(); c.translate(0, 3); c.fillStyle = c.strokeStyle = 'rgba(0,0,0,0.35)'; MOTIF[fam](c); c.restore();
    c.fillStyle = c.strokeStyle = '#ffffff'; MOTIF[fam](c);
    c.restore();
  };
  // Small portrait of an enemy type for the wave preview.
  Art.enemyURL = function (type, px) {
    px = px || 64;
    var key = 'enemy:' + type + ':' + px; if (cache[key]) return cache[key];
    var def = D.ENEMIES[type], cv = document.createElement('canvas'); cv.width = cv.height = px;
    var c = cv.getContext('2d'), s = px * 0.3 / def.r;
    Art.enemy(c, { id: 3, type: type, def: def, r: def.r, color: def.color, flyer: def.flyer, flash: 0, frozenT: 0, burnT: 0 }, px / 2, px * 0.6, s, 0.35);
    cache[key] = cv.toDataURL(); return cache[key];
  };

  // ------------------------------------------------------------------ world pieces
  // "Stone & roof" style: warm stone, a tiled roof on the keep, stone towers with a family banner.
  // Static parts are baked once per scale into offscreen canvases (cheap on phones); only the weapon,
  // flag and stars are drawn every frame. Sizes match the old art exactly: wall r = 7, tower r = 1.55..2.05.
  var CS = { wall: '#c8b08a', wallD: '#8e7656', wallL: '#e6d3ae', mortar: 'rgba(80,55,35,0.35)', yard: '#cdb88c', stone: '#b9a47a', yardL: '#dccaa4',
    roof: '#d9573f', roofD: '#a53a28', roofL: '#ef7b5f', keepD: '#a8916b', trim: '#e9c46a', ink: '#3a2a1c' };
  var RIM = [null, null, '#dfe6ef', '#ffd34d']; // ★★ silver, ★★★ gold
  function seeded(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
  function bake(wCss, hCss, dpr, draw) {
    var cv = document.createElement('canvas'); cv.width = Math.ceil(wCss * dpr); cv.height = Math.ceil(hCss * dpr);
    var c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); draw(c); return cv;
  }
  var castleCache = null, towerCache = {}, towerKey = '';

  // keep's roof tip, in world units from the castle centre (the renderer puts the flag here)
  Art.CASTLE_TIP = { x: 0, y: -2.3 };
  Art.castleSprite = function (s, dpr) {
    var key = s.toFixed(3) + ':' + dpr;
    if (castleCache && castleCache.key === key) return castleCache;
    var half = Math.ceil(s * 9.6), W = half * 2, H = half * 2 + Math.ceil(s * 2);
    var cv = bake(W, H, dpr, function (c) {
      var cx = half, cy = half, R = 7 * s, r = R * 0.78, dp = s * 1.2, lw = Math.max(1.5, s * 0.35), i, a;
      c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.ellipse(cx + s * 1.2, cy + s * 2.2 + dp, s * 8.3, s * 6.9, 0, 0, TAU); c.fill();
      // wall height, then the top with a soft light from the top-left
      circle(c, cx, cy + dp, R, CS.wallD, CS.ink, lw); c.fillStyle = CS.wallD; c.fillRect(cx - R, cy, R * 2, dp);
      var g = c.createRadialGradient(cx - R * 0.4, cy - R * 0.5, R * 0.2, cx, cy, R * 1.05); g.addColorStop(0, CS.wallL); g.addColorStop(1, CS.wall);
      circle(c, cx, cy, R, g, CS.ink, lw);
      // blocks: a mortar ring and staggered joints
      c.strokeStyle = CS.mortar; c.lineWidth = Math.max(0.8, s * 0.12);
      var mid = (R + r) / 2; c.beginPath(); c.arc(cx, cy, mid, 0, TAU); c.stroke();
      for (i = 0; i < 28; i++) {
        a = i * TAU / 28; var a2 = a + TAU / 56;
        line(c, [cx + Math.cos(a) * r, cy + Math.sin(a) * r, cx + Math.cos(a) * mid, cy + Math.sin(a) * mid], CS.mortar, Math.max(0.8, s * 0.12), 'butt');
        line(c, [cx + Math.cos(a2) * mid, cy + Math.sin(a2) * mid, cx + Math.cos(a2) * R, cy + Math.sin(a2) * R], CS.mortar, Math.max(0.8, s * 0.12), 'butt');
      }
      // merlons
      for (i = 0; i < 20; i++) {
        a = i * TAU / 20;
        c.save(); c.translate(cx + Math.cos(a) * (R - s * 0.2), cy + Math.sin(a) * (R - s * 0.2)); c.rotate(a);
        c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(-s * 0.5, -s * 0.3, s * 1.1, s * 1.2);
        c.fillStyle = CS.wallL; c.strokeStyle = CS.ink; c.lineWidth = Math.max(1, s * 0.22);
        c.beginPath(); c.roundRect(-s * 0.55, -s * 0.6, s * 1.1, s * 1.2, s * 0.25); c.fill(); c.stroke();
        c.restore();
      }
      // courtyard: cobbles, a few grass tufts, shade under the wall
      c.save(); c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.clip();
      c.fillStyle = CS.yard; c.fillRect(cx - r, cy - r, r * 2, r * 2);
      var rn = seeded(7);
      for (i = 0; i < 70; i++) { var px = cx + (rn() * 2 - 1) * r, py = cy + (rn() * 2 - 1) * r; c.fillStyle = rn() < 0.5 ? CS.stone : CS.yardL; c.beginPath(); c.ellipse(px, py, s * (0.35 + rn() * 0.3), s * (0.25 + rn() * 0.2), rn() * 3, 0, TAU); c.fill(); }
      for (i = 0; i < 14; i++) { px = cx + (rn() * 2 - 1) * r; py = cy + (rn() * 2 - 1) * r; c.fillStyle = rn() < 0.5 ? '#7fae4e' : '#93c25c'; c.beginPath(); c.ellipse(px, py, s * 0.7, s * 0.45, 0, 0, TAU); c.fill(); }
      var ig = c.createRadialGradient(cx, cy, r * 0.75, cx, cy, r); ig.addColorStop(0, 'rgba(0,0,0,0)'); ig.addColorStop(1, 'rgba(0,0,0,0.3)');
      c.fillStyle = ig; c.fillRect(cx - r, cy - r, r * 2, r * 2);
      c.restore();
      circle(c, cx, cy, r, null, CS.ink, Math.max(1, s * 0.25));
      // keep: front wall with a door, then a four-sided tiled roof
      var kw = s * 4.2, top = cy - kw / 2 - s * 0.8, h = s * 1.4;
      c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(cx - kw / 2 + s * 0.6, top + s * 0.8, kw, kw + h);
      c.fillStyle = CS.keepD; c.strokeStyle = CS.ink; c.lineWidth = Math.max(1, s * 0.25);
      c.fillRect(cx - kw / 2, top + kw - s * 0.2, kw, h); c.strokeRect(cx - kw / 2, top + kw - s * 0.2, kw, h);
      c.fillStyle = '#5e4026'; c.beginPath(); c.roundRect(cx - s * 0.55, top + kw - s * 0.2 + h * 0.15, s * 1.1, h * 0.85, [s * 0.5, s * 0.5, 0, 0]); c.fill(); c.stroke();
      var x0 = cx - kw / 2 - s * 0.3, x1 = cx + kw / 2 + s * 0.3, y0 = top - s * 0.3, y1 = top + kw, tx = cx, ty = (y0 + y1) / 2 - s * 0.4;
      function tri(ax, ay, bx, by, col) { c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.lineTo(tx, ty); c.closePath(); c.fillStyle = col; c.fill(); c.stroke(); }
      tri(x0, y0, x1, y0, CS.roofL); tri(x1, y0, x1, y1, CS.roof); tri(x1, y1, x0, y1, CS.roofD); tri(x0, y1, x0, y0, CS.roof);
      c.save(); c.strokeStyle = 'rgba(0,0,0,0.18)'; c.lineWidth = Math.max(0.7, s * 0.1);
      for (var k = 1; k < 4; k++) { var f = k / 4; c.beginPath();
        c.moveTo(x0 + (tx - x0) * f, y0 + (ty - y0) * f); c.lineTo(x1 + (tx - x1) * f, y0 + (ty - y0) * f);
        c.lineTo(x1 + (tx - x1) * f, y1 + (ty - y1) * f); c.lineTo(x0 + (tx - x0) * f, y1 + (ty - y1) * f); c.closePath(); c.stroke(); }
      c.restore();
      Art.CASTLE_TIP = { x: (tx - cx) / s, y: (ty - cy) / s };
    });
    castleCache = { key: key, cv: cv, ox: half, oy: half, w: W, h: H };
    return castleCache;
  };
  Art.castleFinial = function (c, x, y, s) { circle(c, x, y, s * 0.45, CS.trim, CS.ink, Math.max(1, s * 0.15)); };

  // stone tower base (shadow, height, family banner, top, rim, merlons, coloured floor), baked per family/star/scale
  function towerBase(fam, star, s, dpr) {
    var key = s.toFixed(3) + ':' + dpr;
    if (key !== towerKey) { towerCache = {}; towerKey = key; }
    var id = fam + star; if (towerCache[id]) return towerCache[id];
    var f = D.FAMILIES[fam], R = s * (1.55 + 0.25 * (star - 1)), h = s * 0.9, lw = Math.max(1, s * 0.22);
    var half = Math.ceil(R * 1.5 + s), W = half * 2, H = half * 2 + Math.ceil(h + s);
    var cv = bake(W, H, dpr, function (c) {
      var x = half, y = half;
      circle(c, x + s * 0.4, y + R * 0.3 + h, R * 1.05, 'rgba(0,0,0,0.3)');
      circle(c, x, y + h, R, CS.wallD, CS.ink, lw); c.fillStyle = CS.wallD; c.fillRect(x - R, y, R * 2, h);
      line(c, [x - R, y, x - R, y + h], CS.ink, lw, 'butt'); line(c, [x + R, y, x + R, y + h], CS.ink, lw, 'butt');
      poly(c, [x - R * 0.28, y + R * 0.6, x + R * 0.28, y + R * 0.6, x + R * 0.28, y + R + h * 0.9, x, y + R + h * 0.6, x - R * 0.28, y + R + h * 0.9], f.color, CS.ink, lw * 0.7);
      var g = c.createRadialGradient(x - R * 0.4, y - R * 0.4, R * 0.1, x, y, R); g.addColorStop(0, CS.wallL); g.addColorStop(1, CS.wall);
      circle(c, x, y, R, g, CS.ink, lw);
      if (RIM[star]) circle(c, x, y, R - lw * 0.9, null, RIM[star], lw * 1.4);
      for (var i = 0; i < 6; i++) { var a = i * TAU / 6 + 0.5; circle(c, x + Math.cos(a) * R * 0.8, y + Math.sin(a) * R * 0.8, R * 0.15, CS.wall, CS.ink, lw * 0.5); }
      var fg = c.createRadialGradient(x, y - R * 0.2, 0, x, y, R * 0.62); fg.addColorStop(0, shade(f.color, 0.25)); fg.addColorStop(1, f.dark);
      circle(c, x, y, R * 0.6, fg, CS.ink, lw * 0.6);
    });
    towerCache[id] = { cv: cv, ox: half, oy: half, w: W, h: H };
    return towerCache[id];
  }

  // the weapon on top, one look per family, drawn in local coords rotated to the aim
  var AIMED = { single: 1, pierce: 1, fan: 1, splash: 1, cone: 1 };
  function device(c, d, f, R, s, t, kick) {
    var ink = CS.ink, lw = Math.max(1, s * 0.18), fam = d.family;
    c.lineWidth = lw; c.strokeStyle = ink; c.lineJoin = 'round';
    if (!AIMED[d.kind]) { // emblem: a glowing core on top of the tower
      var pulse = 0.5 + 0.5 * Math.sin(t * 4);
      var gg = c.createRadialGradient(0, 0, 0, 0, 0, R * 0.9); gg.addColorStop(0, 'rgba(255,255,255,0.8)'); gg.addColorStop(0.35, f.color); gg.addColorStop(1, 'rgba(0,0,0,0)');
      c.globalAlpha = 0.5 + 0.3 * pulse; c.fillStyle = gg; c.beginPath(); c.arc(0, 0, R * 0.9, 0, TAU); c.fill(); c.globalAlpha = 1;
      if (fam === 'storm') { circle(c, 0, 0, R * 0.55, '#b87333', ink, lw); circle(c, 0, 0, R * 0.38, '#d9944f', ink, lw * 0.7); circle(c, 0, 0, R * 0.24, shade(f.color, 0.5), ink, lw * 0.7); }
      else if (fam === 'frost') { c.beginPath(); for (var i = 0; i < 6; i++) { var a = i * TAU / 6, rr = i % 2 ? R * 0.3 : R * 0.6; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); c.fillStyle = '#bff0ff'; c.fill(); c.stroke(); }
      else { circle(c, 0, 0, R * 0.45, shade(f.color, 0.2), ink, lw); circle(c, -R * 0.12, -R * 0.12, R * 0.15, 'rgba(255,255,255,0.7)'); }
      return;
    }
    c.translate(-kick * R * 0.35, 0); // recoil
    if (fam === 'archery') { // crossbow: wooden stock, metal bow, string, bolt
      c.fillStyle = '#8b5a2b'; c.beginPath(); c.roundRect(-R * 0.35, -R * 0.16, R * 1.6, R * 0.32, R * 0.1); c.fill(); c.stroke();
      c.lineWidth = lw * 2.2; c.beginPath(); c.arc(R * 0.55, 0, R * 0.75, -1.25, 1.25); c.stroke();
      c.strokeStyle = f.color; c.lineWidth = lw * 1.2; c.stroke();
      var bx = R * 0.55 + Math.cos(1.25) * R * 0.75, by = Math.sin(1.25) * R * 0.75;
      line(c, [bx, -by, R * 0.1, 0, bx, by], 'rgba(255,255,255,0.8)', lw * 0.5);
      poly(c, [R * 1.45, 0, R * 1.15, -R * 0.12, R * 1.15, R * 0.12], '#e9e9e9');
    } else if (fam === 'frost') { // ice crystal lance
      var g2 = c.createLinearGradient(0, -R * 0.3, 0, R * 0.3); g2.addColorStop(0, '#ffffff'); g2.addColorStop(1, f.color);
      poly(c, [R * 1.55, 0, R * 0.4, -R * 0.3, -R * 0.2, 0, R * 0.4, R * 0.3], g2, ink, lw);
      line(c, [R * 1.3, 0, R * 0.3, 0], 'rgba(255,255,255,0.8)', lw * 0.6);
    } else { // fire and siege: banded barrel; fire has a glowing mouth
      var heavy = fam === 'siege', len = R * (heavy ? 1.35 : 1.5), wd = R * (heavy ? 0.72 : 0.5);
      var bg = c.createLinearGradient(0, -wd / 2, 0, wd / 2);
      bg.addColorStop(0, heavy ? '#7d7f8c' : shade(f.color, -0.2)); bg.addColorStop(0.45, heavy ? '#4a4c58' : shade(f.color, -0.45)); bg.addColorStop(1, heavy ? '#2c2d36' : shade(f.color, -0.65));
      c.fillStyle = bg; c.beginPath(); c.roundRect(0, -wd / 2, len, wd, wd * 0.25); c.fill(); c.stroke();
      c.fillStyle = heavy ? '#b88a3a' : f.color; c.fillRect(len * 0.45, -wd / 2, R * 0.16, wd); c.strokeRect(len * 0.45, -wd / 2, R * 0.16, wd);
      c.beginPath(); c.roundRect(len - R * 0.22, -wd / 2 - R * 0.07, R * 0.26, wd + R * 0.14, R * 0.06); c.fill(); c.stroke();
      if (!heavy) { var mg = c.createRadialGradient(len, 0, 0, len, 0, wd); mg.addColorStop(0, 'rgba(255,230,140,0.95)'); mg.addColorStop(1, 'rgba(255,90,30,0)'); c.fillStyle = mg; c.beginPath(); c.arc(len, 0, wd, 0, TAU); c.fill(); }
    }
  }

  // A turret sitting on the castle wall. s = pixels per world unit.
  Art.turret = function (c, wid, copies, x, y, s, aim, fireT, t, dpr) {
    var d = D.W[wid], f = D.FAMILIES[d.family], star = copies >= 9 ? 3 : copies >= 3 ? 2 : 1;
    var R = s * (1.55 + 0.25 * (star - 1));
    var b = towerBase(d.family, star, s, dpr || 1);
    c.drawImage(b.cv, x - b.ox, y - b.oy, b.w, b.h);
    var kick = fireT >= 0 && fireT < 0.12 ? (0.12 - fireT) * 6 : 0;
    c.save(); c.translate(x, y); c.rotate(aim); device(c, d, f, R, s, t, kick); c.restore();
    if (star > 1) {
      c.fillStyle = '#ffd34d'; c.strokeStyle = '#2b1d14'; c.lineWidth = Math.max(1, s * 0.12);
      for (var i = 0; i < star; i++) star5(c, x + (i - (star - 1) / 2) * R * 0.75, y - R * 1.15, R * 0.32);
    }
  };
  function star5(c, x, y, r) {
    c.beginPath();
    for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    c.closePath(); c.fill(); c.stroke();
  }
  Art.star5 = star5;

  // ------------------------------------------------------------------ enemies
  // Same "stone & roof" treatment as the castle: soft top-left light, ink outline, one prop per type.
  // The body + props are baked once per type/size (cheap on phones); feet, wings, tentacles, eyes and
  // sparks are drawn every frame. Sizes are the sim's e.r, unchanged.
  var EINK = '#2a1c12';
  var EYES = {
    def: { y: -0.15, dx: 0.33, r: 0.27 }, archer: { y: -0.02, dx: 0.3, r: 0.24 }, knight: { y: -0.15, dx: 0.3, r: 0.13 },
    splitter: { y: -0.1, dx: 0.32, r: 0.26 }, mini: { y: -0.1, dx: 0.32, r: 0.28 }, ghost: { y: -0.2, dx: 0.32, r: 0.26 },
    yeti: { y: -0.08, dx: 0.3, r: 0.22 }, rockling: { y: -0.08, dx: 0.32, r: 0.23 },
    ogreking: { y: -0.15, dx: 0.33, r: 0.2 }, witch: { y: -0.12, dx: 0.3, r: 0.2 }, kraken: { y: -0.15, dx: 0.36, r: 0.22 },
    golem: { y: -0.22, dx: 0.34, r: 0.15, glow: '#7fe6ff' }, dragon: { y: -0.12, dx: 0.36, r: 0.17, glow: '#ff7a3d' }
  };
  var BROWS = { grunt: 1, brute: 1, ogreking: 1, yeti: 1, rockling: 1, golem: 1, kraken: 1, dragon: 1 };
  var WALKS = { grunt: 1, runner: 1, archer: 1, brute: 1, knight: 1, bomber: 1, shaman: 1, yeti: 1, rockling: 1, ogreking: 1, witch: 1, golem: 1 };
  var ROCK = [1, 0.93, 1.04, 0.95, 1.02, 0.9, 1.05, 0.96, 0.99];

  function bodyPath(c, kind, r) {
    var i, a;
    c.beginPath();
    if (kind === 'splitter' || kind === 'mini') {
      c.moveTo(-r, r * 0.6);
      c.bezierCurveTo(-r * 1.1, -r * 0.6, -r * 0.5, -r * 1.05, 0, -r * 1.05);
      c.bezierCurveTo(r * 0.5, -r * 1.05, r * 1.1, -r * 0.6, r, r * 0.6);
      c.quadraticCurveTo(r * 0.8, r * 0.98, r * 0.45, r * 0.8); c.quadraticCurveTo(r * 0.2, r * 1.02, 0, r * 0.86);
      c.quadraticCurveTo(-r * 0.3, r * 1.02, -r * 0.55, r * 0.82); c.quadraticCurveTo(-r * 0.85, r * 0.98, -r, r * 0.6);
    } else if (kind === 'ghost') {
      c.arc(0, -r * 0.05, r, Math.PI, TAU); c.lineTo(r, r * 0.8);
      for (i = 0; i < 4; i++) { var x0 = r - i * r * 0.5; c.quadraticCurveTo(x0 - r * 0.25, i % 2 ? r * 0.55 : r * 1.2, x0 - r * 0.5, r * 0.8); }
    } else if (kind === 'rockling') {
      for (i = 0; i < 9; i++) { a = i * TAU / 9 - 0.3; c.lineTo(Math.cos(a) * r * ROCK[i], Math.sin(a) * r * ROCK[i]); }
    } else if (kind === 'yeti') {
      for (i = 0; i < 26; i++) { a = i * TAU / 26; var rr = i % 2 ? r * 0.92 : r * 1.07; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    } else if (kind === 'golem') {
      c.roundRect(-r * 0.95, -r * 0.92, r * 1.9, r * 1.86, r * 0.38);
    } else if (kind === 'kraken') {
      c.ellipse(0, -r * 0.1, r, r * 1.05, 0, 0, TAU);
    } else c.ellipse(0, 0, r, r, 0, 0, TAU);
    c.closePath();
  }
  function fillBody(c, kind, r, col, elite) {
    bodyPath(c, kind, r);
    var g = c.createRadialGradient(-r * 0.35, -r * 0.45, r * 0.1, 0, 0, r * 1.15);
    g.addColorStop(0, shade(col, 0.35)); g.addColorStop(0.55, col); g.addColorStop(1, shade(col, -0.3));
    c.fillStyle = g; c.fill();
    var lw = Math.max(1.2, r * 0.12);
    c.lineJoin = 'round'; c.lineWidth = lw; c.strokeStyle = EINK; c.stroke();
    if (elite) { c.lineWidth = lw * 0.6; c.strokeStyle = '#ffd34d'; c.stroke(); }
  }
  function shine(c, r, x, y) { c.fillStyle = 'rgba(255,255,255,0.42)'; c.beginPath(); c.ellipse(x * r, y * r, r * 0.3, r * 0.17, -0.5, 0, TAU); c.fill(); }
  function mouth(c, r, y, w, open) {
    c.strokeStyle = EINK; c.lineWidth = Math.max(1, r * 0.08); c.lineCap = 'round';
    if (open) { c.fillStyle = '#4a1f14'; c.beginPath(); c.arc(0, y * r, w * r, 0.12 * Math.PI, 0.88 * Math.PI); c.closePath(); c.fill(); c.stroke(); }
    else { c.beginPath(); c.arc(0, (y - 0.12) * r, w * r, 0.25 * Math.PI, 0.75 * Math.PI); c.stroke(); }
  }
  function tooth(c, x, y, w, h, up) { poly(c, [x - w, y, x + w, y, x, y + (up ? -h : h)], '#fffbe8', EINK, Math.max(0.6, w * 0.4)); }
  function staff(c, r, x, gem) {
    line(c, [x, r * 1.0, x, -r * 1.2], EINK, r * 0.26, 'round'); line(c, [x, r * 1.0, x, -r * 1.2], '#8a5a2b', r * 0.14, 'round');
    var g = c.createRadialGradient(x, -r * 1.4, 0, x, -r * 1.4, r * 0.75); g.addColorStop(0, gem); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.globalAlpha = 0.55; c.fillStyle = g; c.beginPath(); c.arc(x, -r * 1.4, r * 0.75, 0, TAU); c.fill(); c.globalAlpha = 1;
    poly(c, [x, -r * 1.8, x + r * 0.26, -r * 1.4, x, -r * 1.05, x - r * 0.26, -r * 1.4], gem, EINK, Math.max(1, r * 0.08));
    poly(c, [x, -r * 1.7, x + r * 0.1, -r * 1.42, x, -r * 1.25], 'rgba(255,255,255,0.7)');
  }
  function club(c, r, big) {
    c.save(); c.translate(-r * 0.75, r * 0.45); c.rotate(-0.55);
    var L = r * (big ? 1.75 : 1.5), w0 = r * 0.16, w1 = r * (big ? 0.42 : 0.34);
    poly(c, [-w0, 0, w0, 0, w1, -L, -w1, -L], '#9a6a3a', EINK, Math.max(1, r * 0.09));
    circle(c, 0, -L, w1, '#9a6a3a', EINK, Math.max(1, r * 0.09));
    line(c, [-w0 * 0.3, -r * 0.2, -w1 * 0.4, -L * 0.8], 'rgba(255,255,255,0.25)', Math.max(1, r * 0.06));
    for (var i = 0; i < (big ? 4 : 3); i++) { var a = -Math.PI * 0.85 + i * 0.6; poly(c, [Math.cos(a) * w1 * 0.8, -L + Math.sin(a) * w1 * 0.8, Math.cos(a) * w1 * 1.45, -L + Math.sin(a) * w1 * 1.45, Math.cos(a + 0.3) * w1 * 0.9, -L + Math.sin(a + 0.3) * w1 * 0.9], '#d7dde3', EINK, Math.max(0.6, r * 0.05)); }
    c.restore();
  }
  function crown(c, r, k) { c.save(); c.translate(0, -r * 1.05); c.scale(r / 50 * k, r / 50 * k); c.translate(-50, -60); GLYPH.crown(c); c.restore(); }

  // props behind (back) and in front of (front) the body, in local coords around (0,0)
  var PROPS = {
    grunt: {
      back: function (c, r, col) { for (var sx = -1; sx <= 1; sx += 2) { poly(c, [sx * r * 0.7, -r * 0.5, sx * r * 1.55, -r * 0.88, sx * r * 0.88, -r * 0.02], shade(col, 0.05), EINK, Math.max(1, r * 0.1)); poly(c, [sx * r * 0.86, -r * 0.4, sx * r * 1.3, -r * 0.7, sx * r * 0.92, -r * 0.2], shade(col, -0.3)); } },
      front: function (c, r) { mouth(c, r, 0.22, 0.4, true); tooth(c, -r * 0.16, r * 0.27, r * 0.07, r * 0.12); tooth(c, r * 0.16, r * 0.27, r * 0.07, r * 0.12); circle(c, -r * 0.6, r * 0.2, r * 0.14, 'rgba(255,110,110,0.3)'); circle(c, r * 0.6, r * 0.2, r * 0.14, 'rgba(255,110,110,0.3)'); }
    },
    runner: {
      back: function (c, r, col) {
        c.lineCap = 'round'; c.beginPath(); c.moveTo(r * 0.5, r * 0.5); c.quadraticCurveTo(r * 1.4, r * 0.9, r * 1.32, r * 0.1);
        c.strokeStyle = EINK; c.lineWidth = r * 0.3; c.stroke(); c.strokeStyle = shade(col, -0.2); c.lineWidth = r * 0.16; c.stroke();
        poly(c, [r * 1.32, -r * 0.2, r * 1.55, r * 0.15, r * 1.12, r * 0.18], shade(col, -0.2), EINK, Math.max(1, r * 0.08));
        poly(c, [-r * 0.05, -r * 0.85, r * 0.12, -r * 1.55, r * 0.32, -r * 0.85], '#ff7a3d', EINK, Math.max(1, r * 0.08));
        poly(c, [r * 0.06, -r * 0.88, r * 0.14, -r * 1.25, r * 0.24, -r * 0.88], '#ffe08a');
      },
      front: function (c, r) { for (var sx = -1; sx <= 1; sx += 2) poly(c, [sx * r * 0.3, -r * 0.85, sx * r * 0.68, -r * 1.42, sx * r * 0.68, -r * 0.7], '#fff3c4', EINK, Math.max(1, r * 0.09)); mouth(c, r, 0.3, 0.32, false); tooth(c, r * 0.14, r * 0.3, r * 0.06, r * 0.13); }
    },
    archer: {
      back: function (c, r) {
        c.save(); c.translate(-r * 0.65, -r * 0.45); c.rotate(-0.45);
        rrect(c, -r * 0.2, -r * 0.55, r * 0.4, r * 1.1, r * 0.1); c.fillStyle = '#8a5a2b'; c.fill(); c.strokeStyle = EINK; c.lineWidth = Math.max(1, r * 0.08); c.stroke();
        for (var i = -1; i <= 1; i++) poly(c, [i * r * 0.12, -r * 0.55, i * r * 0.12 - r * 0.1, -r * 0.9, i * r * 0.12 + r * 0.1, -r * 0.9], i ? '#ffffff' : '#ff6b6b', EINK, Math.max(0.6, r * 0.05));
        c.restore();
      },
      front: function (c, r, col) {
        c.beginPath(); c.moveTo(-r * 1.02, r * 0.1);
        c.bezierCurveTo(-r * 1.08, -r * 0.9, -r * 0.4, -r * 1.15, r * 0.1, -r * 1.5);
        c.bezierCurveTo(r * 0.3, -r * 1.1, r * 1.08, -r * 0.95, r * 1.02, r * 0.1);
        c.lineTo(r * 0.76, r * 0.12); c.bezierCurveTo(r * 0.8, -r * 0.72, -r * 0.8, -r * 0.72, -r * 0.76, r * 0.12); c.closePath();
        var g = c.createLinearGradient(0, -r * 1.4, 0, r * 0.1); g.addColorStop(0, shade(col, -0.15)); g.addColorStop(1, shade(col, -0.5));
        c.fillStyle = g; c.fill(); c.strokeStyle = EINK; c.lineWidth = Math.max(1, r * 0.1); c.stroke();
        c.lineCap = 'round'; c.beginPath(); c.arc(r * 0.45, r * 0.15, r * 0.85, -1.05, 1.05);
        c.strokeStyle = EINK; c.lineWidth = r * 0.22; c.stroke(); c.strokeStyle = '#a8743c'; c.lineWidth = r * 0.11; c.stroke();
        var bx = r * 0.45 + Math.cos(1.05) * r * 0.85, by = Math.sin(1.05) * r * 0.85;
        line(c, [bx, r * 0.15 - by, bx, r * 0.15 + by], 'rgba(255,255,255,0.85)', Math.max(0.6, r * 0.05));
        mouth(c, r, 0.38, 0.22, false);
      }
    },
    brute: {
      back: function (c, r) { club(c, r, false); },
      front: function (c, r, col) {
        c.fillStyle = shade(col, 0.2); c.globalAlpha = 0.6; c.beginPath(); c.ellipse(0, r * 0.5, r * 0.55, r * 0.36, 0, 0, TAU); c.fill(); c.globalAlpha = 1;
        circle(c, r * 0.55, -r * 0.55, r * 0.08, shade(col, -0.25)); circle(c, -r * 0.62, r * 0.05, r * 0.06, shade(col, -0.25)); circle(c, r * 0.68, r * 0.15, r * 0.05, shade(col, -0.25));
        line(c, [-r * 0.35, r * 0.3, 0, r * 0.24, r * 0.35, r * 0.3], EINK, Math.max(1, r * 0.08));
        tooth(c, -r * 0.3, r * 0.3, r * 0.09, r * 0.22, true); tooth(c, r * 0.3, r * 0.3, r * 0.09, r * 0.22, true);
      }
    },
    bat: {
      back: function (c, r, col) { for (var sx = -1; sx <= 1; sx += 2) { poly(c, [sx * r * 0.25, -r * 0.75, sx * r * 0.72, -r * 1.5, sx * r * 0.82, -r * 0.45], col, EINK, Math.max(1, r * 0.1)); poly(c, [sx * r * 0.42, -r * 0.72, sx * r * 0.68, -r * 1.2, sx * r * 0.72, -r * 0.6], '#d98fb0'); } },
      front: function (c, r) { mouth(c, r, 0.3, 0.25, false); tooth(c, -r * 0.13, r * 0.3, r * 0.06, r * 0.16); tooth(c, r * 0.13, r * 0.3, r * 0.06, r * 0.16); }
    },
    knight: {
      back: function (c, r) { poly(c, [r * 0.05, -r * 0.95, r * 0.55, -r * 1.75, r * 0.95, -r * 1.55, r * 0.35, -r * 0.85], '#d9473f', EINK, Math.max(1, r * 0.09)); line(c, [r * 0.25, -r * 1.0, r * 0.7, -r * 1.6], 'rgba(255,255,255,0.35)', Math.max(1, r * 0.06)); },
      front: function (c, r) {
        c.beginPath(); c.moveTo(-r * 1.03, r * 0.22); c.lineTo(-r * 1.03, -r * 0.05); c.arc(0, -r * 0.05, r * 1.03, Math.PI, TAU); c.lineTo(r * 1.03, r * 0.22); c.quadraticCurveTo(0, r * 0.36, -r * 1.03, r * 0.22); c.closePath();
        var g = c.createLinearGradient(-r * 0.5, -r * 1.1, r * 0.5, r * 0.3); g.addColorStop(0, '#eef3f7'); g.addColorStop(0.5, '#a9b5c1'); g.addColorStop(1, '#5d6976');
        c.fillStyle = g; c.fill(); c.strokeStyle = EINK; c.lineWidth = Math.max(1, r * 0.11); c.stroke();
        line(c, [0, -r * 1.05, 0, -r * 0.3], 'rgba(40,40,50,0.45)', Math.max(1, r * 0.07));
        rrect(c, -r * 0.68, -r * 0.3, r * 1.36, r * 0.3, r * 0.12); c.fillStyle = '#17110c'; c.fill();
        for (var i = -2; i <= 2; i++) circle(c, i * r * 0.4, r * 0.16 + Math.abs(i) * -r * 0.02, r * 0.06, '#e9edf1', EINK, Math.max(0.5, r * 0.03));
        c.save(); c.translate(-r * 0.78, r * 0.42);
        c.beginPath(); c.moveTo(-r * 0.36, -r * 0.4); c.lineTo(r * 0.36, -r * 0.4); c.lineTo(r * 0.36, r * 0.05); c.quadraticCurveTo(r * 0.3, r * 0.45, 0, r * 0.62); c.quadraticCurveTo(-r * 0.3, r * 0.45, -r * 0.36, r * 0.05); c.closePath();
        c.fillStyle = '#c8483a'; c.fill(); c.strokeStyle = '#e9c46a'; c.lineWidth = Math.max(1, r * 0.1); c.stroke(); c.strokeStyle = EINK; c.lineWidth = Math.max(0.6, r * 0.04); c.stroke();
        line(c, [0, -r * 0.32, 0, r * 0.48], '#f5ead0', Math.max(1, r * 0.09), 'butt'); line(c, [-r * 0.28, -r * 0.1, r * 0.28, -r * 0.1], '#f5ead0', Math.max(1, r * 0.09), 'butt');
        c.restore();
      }
    },
    bomber: {
      back: function (c, r) { c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -r * 1.0); c.quadraticCurveTo(r * 0.05, -r * 1.45, r * 0.42, -r * 1.5); c.strokeStyle = EINK; c.lineWidth = r * 0.2; c.stroke(); c.strokeStyle = '#c9a26a'; c.lineWidth = r * 0.1; c.stroke(); rrect(c, -r * 0.22, -r * 1.12, r * 0.44, r * 0.24, r * 0.06); c.fillStyle = '#6c7884'; c.fill(); c.strokeStyle = EINK; c.lineWidth = Math.max(1, r * 0.07); c.stroke(); },
      front: function (c, r) {
        c.fillStyle = '#4a3020'; c.fillRect(-r * 0.98, -r * 0.24, r * 1.96, r * 0.18);
        for (var sx = -1; sx <= 1; sx += 2) circle(c, sx * r * 0.33, -r * 0.15, r * 0.35, '#c9a14a', EINK, Math.max(1, r * 0.08));
        for (sx = -1; sx <= 1; sx += 2) circle(c, sx * r * 0.33, -r * 0.15, r * 0.27, '#3a4a5a');
        c.fillStyle = '#4a1f14'; c.beginPath(); c.ellipse(0, r * 0.42, r * 0.14, r * 0.11, 0, 0, TAU); c.fill();
        c.strokeStyle = 'rgba(0,0,0,0.18)'; c.lineWidth = Math.max(1, r * 0.1); c.beginPath(); c.arc(0, 0, r * 0.88, 0.25 * Math.PI, 0.75 * Math.PI); c.stroke();
      }
    },
    splitter: {
      front: function (c, r, col) {
        c.fillStyle = shade(col, -0.35); c.globalAlpha = 0.35; c.beginPath(); c.arc(-r * 0.35, r * 0.45, r * 0.22, 0, TAU); c.arc(r * 0.3, r * 0.5, r * 0.18, 0, TAU); c.fill(); c.globalAlpha = 1;
        PROPS.mini.front(c, r, col);
      }
    },
    mini: {
      front: function (c, r) {
        c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = Math.max(1, r * 0.12); c.lineCap = 'round'; c.beginPath(); c.arc(0, -r * 0.05, r * 0.78, 3.6, 4.3); c.stroke();
        circle(c, r * 0.55, r * 0.15, r * 0.1, 'rgba(255,255,255,0.45)'); circle(c, r * 0.4, r * 0.4, r * 0.06, 'rgba(255,255,255,0.45)');
        mouth(c, r, 0.32, 0.2, false);
      }
    },
    shaman: {
      back: function (c, r) { staff(c, r, r * 1.1, '#9fe8ff'); },
      front: function (c, r) {
        var cols = ['#ffd34d', '#4fd1c5', '#ff6b6b'];
        for (var i = -1; i <= 1; i++) { c.save(); c.translate(i * r * 0.42, -r * 0.95); c.rotate(i * 0.45); c.beginPath(); c.ellipse(0, -r * 0.35, r * 0.17, r * 0.45, 0, 0, TAU); c.fillStyle = cols[i + 1]; c.fill(); c.strokeStyle = EINK; c.lineWidth = Math.max(1, r * 0.07); c.stroke(); line(c, [0, -r * 0.05, 0, -r * 0.7], 'rgba(0,0,0,0.35)', Math.max(0.6, r * 0.04)); c.restore(); }
        c.beginPath(); c.arc(0, r * 0.2, r * 0.98, 1.2 * Math.PI, 1.8 * Math.PI); c.strokeStyle = EINK; c.lineWidth = r * 0.2; c.stroke(); c.strokeStyle = '#8a5a2b'; c.lineWidth = r * 0.11; c.stroke();
        for (i = 0; i < 5; i++) { var a = 1.25 * Math.PI + i * 0.12 * Math.PI; circle(c, Math.cos(a) * r * 0.98, r * 0.2 + Math.sin(a) * r * 0.98, r * 0.07, i % 2 ? '#ffd34d' : '#4fd1c5'); }
        for (var sx = -1; sx <= 1; sx += 2) { line(c, [sx * r * 0.48, r * 0.12, sx * r * 0.75, r * 0.12], '#ffffff', Math.max(1, r * 0.07)); line(c, [sx * r * 0.48, r * 0.26, sx * r * 0.72, r * 0.26], '#ffffff', Math.max(1, r * 0.07)); }
        mouth(c, r, 0.4, 0.2, false);
      }
    },
    ghost: {
      back: function (c, r) { var g = c.createRadialGradient(0, 0, r * 0.5, 0, 0, r * 1.6); g.addColorStop(0, 'rgba(200,230,255,0.45)'); g.addColorStop(1, 'rgba(200,230,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * 1.6, 0, TAU); c.fill(); },
      front: function (c, r) { c.fillStyle = '#3a3050'; c.beginPath(); c.ellipse(0, r * 0.3, r * 0.13, r * 0.17, 0, 0, TAU); c.fill(); circle(c, -r * 0.6, r * 0.12, r * 0.13, 'rgba(160,190,255,0.45)'); circle(c, r * 0.6, r * 0.12, r * 0.13, 'rgba(160,190,255,0.45)'); }
    },
    yeti: {
      back: function (c, r) { for (var sx = -1; sx <= 1; sx += 2) { c.beginPath(); c.moveTo(sx * r * 0.3, -r * 0.85); c.quadraticCurveTo(sx * r * 0.5, -r * 1.4, sx * r * 1.18, -r * 1.38); c.quadraticCurveTo(sx * r * 1.0, -r * 0.8, sx * r * 0.85, -r * 0.45); c.closePath(); c.fillStyle = '#f0e6cc'; c.fill(); c.strokeStyle = EINK; c.lineWidth = Math.max(1, r * 0.09); c.stroke(); } },
      front: function (c, r) {
        c.beginPath(); c.ellipse(0, -r * 0.02, r * 0.68, r * 0.55, 0, 0, TAU); c.fillStyle = '#a9c7dd'; c.fill(); c.strokeStyle = 'rgba(42,28,18,0.6)'; c.lineWidth = Math.max(1, r * 0.06); c.stroke();
        line(c, [-r * 0.3, r * 0.32, r * 0.3, r * 0.32], EINK, Math.max(1, r * 0.08));
        tooth(c, -r * 0.18, r * 0.32, r * 0.07, r * 0.16, true); tooth(c, r * 0.18, r * 0.32, r * 0.07, r * 0.16, true);
        for (var i = 0; i < 5; i++) { var a = 0.6 + i * 0.5; line(c, [Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62 + r * 0.1, Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82 + r * 0.05], 'rgba(120,150,180,0.55)', Math.max(1, r * 0.06)); }
      }
    },
    rockling: {
      front: function (c, r) {
        c.save(); bodyPath(c, 'rockling', r); c.clip();
        poly(c, [-r, -r, r * 0.3, -r, -r * 0.15, -r * 0.1, -r, r * 0.2], 'rgba(255,255,255,0.16)');
        poly(c, [r, r * 0.1, r, r, -r * 0.2, r, r * 0.25, r * 0.35], 'rgba(0,0,0,0.16)');
        c.restore();
        line(c, [-r * 0.55, r * 0.45, -r * 0.25, r * 0.2, r * 0.05, r * 0.35], 'rgba(40,30,20,0.55)', Math.max(1, r * 0.07));
        c.beginPath(); c.ellipse(-r * 0.15, -r * 0.82, r * 0.5, r * 0.22, -0.15, 0, TAU); c.fillStyle = '#6fa84a'; c.fill(); c.strokeStyle = 'rgba(42,28,18,0.6)'; c.lineWidth = Math.max(0.6, r * 0.05); c.stroke();
        circle(c, -r * 0.35, -r * 0.88, r * 0.1, '#8fc25c'); circle(c, r * 0.05, -r * 0.92, r * 0.08, '#8fc25c');
        line(c, [-r * 0.22, r * 0.36, r * 0.22, r * 0.36], EINK, Math.max(1, r * 0.08));
      }
    },
    // ---- bosses
    ogreking: {
      back: function (c, r) { club(c, r, true); },
      front: function (c, r, col) { PROPS.brute.front(c, r, col); line(c, [r * 0.15, -r * 0.75, r * 0.6, -r * 0.2], 'rgba(255,220,220,0.6)', Math.max(1, r * 0.06)); for (var i = 0; i < 3; i++) line(c, [r * (0.25 + i * 0.13) - r * 0.06, -r * (0.6 - i * 0.16) - r * 0.06, r * (0.25 + i * 0.13) + r * 0.06, -r * (0.6 - i * 0.16) + r * 0.06], 'rgba(255,220,220,0.6)', Math.max(1, r * 0.04)); }
    },
    witch: {
      back: function (c, r) { staff(c, r, r * 1.1, '#c38bff'); for (var sx = -1; sx <= 1; sx += 2) { c.beginPath(); c.ellipse(sx * r * 0.85, r * 0.15, r * 0.3, r * 0.7, sx * 0.2, 0, TAU); c.fillStyle = '#4a2f6b'; c.fill(); c.strokeStyle = EINK; c.lineWidth = Math.max(1, r * 0.06); c.stroke(); } },
      front: function (c, r) {
        poly(c, [r * 0.0, -r * 0.05, r * 0.42, r * 0.35, r * 0.05, r * 0.22], '#2f8550', EINK, Math.max(1, r * 0.06)); circle(c, r * 0.22, r * 0.18, r * 0.06, '#6fbf6f');
        mouth(c, r, 0.48, 0.3, false); tooth(c, -r * 0.1, r * 0.48, r * 0.05, r * 0.1);
        c.beginPath(); c.ellipse(0, -r * 0.68, r * 1.4, r * 0.32, 0, 0, TAU); c.fillStyle = '#3b2a52'; c.fill(); c.strokeStyle = EINK; c.lineWidth = Math.max(1, r * 0.07); c.stroke();
        c.beginPath(); c.moveTo(-r * 0.72, -r * 0.72); c.quadraticCurveTo(-r * 0.3, -r * 1.6, r * 0.15, -r * 2.25); c.quadraticCurveTo(r * 0.45, -r * 2.3, r * 0.7, -r * 1.95); c.quadraticCurveTo(r * 0.35, -r * 1.85, r * 0.72, -r * 0.72); c.closePath();
        var g = c.createLinearGradient(-r * 0.7, 0, r * 0.7, 0); g.addColorStop(0, '#5a4278'); g.addColorStop(1, '#2c1f3e'); c.fillStyle = g; c.fill(); c.stroke();
        c.beginPath(); c.moveTo(-r * 0.72, -r * 0.72); c.quadraticCurveTo(0, -r * 0.6, r * 0.72, -r * 0.72); c.lineTo(r * 0.64, -r * 0.98); c.quadraticCurveTo(0, -r * 0.86, -r * 0.62, -r * 0.98); c.closePath(); c.fillStyle = '#8f4fd1'; c.fill(); c.stroke();
        rrect(c, -r * 0.14, -r * 0.98, r * 0.28, r * 0.26, r * 0.04); c.strokeStyle = '#ffd34d'; c.lineWidth = Math.max(1, r * 0.06); c.stroke();
      }
    },
    dragon: {
      back: function (c, r) { for (var sx = -1; sx <= 1; sx += 2) { c.beginPath(); c.moveTo(sx * r * 0.4, -r * 0.75); c.quadraticCurveTo(sx * r * 1.0, -r * 1.0, sx * r * 1.35, -r * 1.65); c.quadraticCurveTo(sx * r * 0.85, -r * 1.2, sx * r * 0.72, -r * 0.5); c.closePath(); c.fillStyle = '#efe8d8'; c.fill(); c.strokeStyle = EINK; c.lineWidth = Math.max(1, r * 0.07); c.stroke(); for (var k = 1; k < 4; k++) { var f = k / 4; line(c, [sx * r * (0.5 + 0.55 * f), -r * (0.7 + 0.6 * f), sx * r * (0.68 + 0.45 * f), -r * (0.55 + 0.7 * f)], 'rgba(0,0,0,0.25)', Math.max(0.6, r * 0.04)); } } },
      front: function (c, r) {
        for (var sx = -1; sx <= 1; sx += 2) { c.beginPath(); c.ellipse(sx * r * 0.36, -r * 0.12, r * 0.26, r * 0.22, 0, 0, TAU); c.fillStyle = '#2a1a1a'; c.fill(); }
        circle(c, -r * 0.1, r * 0.25, r * 0.06, '#2a1a1a'); circle(c, r * 0.1, r * 0.25, r * 0.06, '#2a1a1a');
        c.beginPath(); c.moveTo(-r * 0.6, r * 0.5); for (var i = 0; i <= 8; i++) c.lineTo(-r * 0.6 + i * r * 0.15, r * (i % 2 ? 0.72 : 0.52)); c.lineTo(r * 0.6, r * 0.45); c.quadraticCurveTo(0, r * 0.62, -r * 0.6, r * 0.5); c.closePath();
        c.fillStyle = '#fffbe8'; c.fill(); c.strokeStyle = EINK; c.lineWidth = Math.max(1, r * 0.05); c.stroke();
        line(c, [r * 0.62, -r * 0.55, r * 0.45, -r * 0.35, r * 0.55, -r * 0.2], 'rgba(60,40,30,0.5)', Math.max(1, r * 0.04));
      }
    },
    golem: {
      back: function (c, r) { for (var sx = -1; sx <= 1; sx += 2) { circle(c, sx * r * 1.02, r * 0.4, r * 0.42, '#7d8086', EINK, Math.max(1, r * 0.07)); circle(c, sx * r * 0.95, r * 0.3, r * 0.18, 'rgba(255,255,255,0.18)'); } },
      front: function (c, r) {
        c.save(); bodyPath(c, 'golem', r); c.clip();
        c.strokeStyle = 'rgba(30,30,40,0.35)'; c.lineWidth = Math.max(1, r * 0.05);
        [-0.35, 0.3].forEach(function (yy) { c.beginPath(); c.moveTo(-r, yy * r); c.lineTo(r, yy * r); c.stroke(); });
        [[-0.3, -1, -0.35], [0.4, -1, -0.35], [0.05, -0.35, 0.3], [-0.55, 0.3, 1], [0.5, 0.3, 1]].forEach(function (v) { c.beginPath(); c.moveTo(v[0] * r, v[1] * r); c.lineTo(v[0] * r, v[2] * r); c.stroke(); });
        c.restore();
        c.lineCap = 'round';
        [[-0.1, 0.05, 0.15, 0.25, 0.05, 0.6], [0.55, -0.2, 0.7, 0.1]].forEach(function (p) { line(c, p.map(function (v) { return v * r; }), 'rgba(127,230,255,0.35)', Math.max(2, r * 0.16)); line(c, p.map(function (v) { return v * r; }), '#c8f6ff', Math.max(1, r * 0.05)); });
        c.beginPath(); c.ellipse(-r * 0.45, -r * 0.8, r * 0.4, r * 0.16, 0.1, 0, TAU); c.fillStyle = '#6fa84a'; c.fill();
        rrect(c, -r * 0.3, r * 0.18, r * 0.6, r * 0.16, r * 0.05); c.fillStyle = '#1d1a20'; c.fill();
      }
    },
    kraken: {
      front: function (c, r, col) {
        for (var i = 0; i < 6; i++) { var a = i * 1.1 + 0.4, d = 0.35 + (i % 3) * 0.18; circle(c, Math.cos(a) * r * d, -r * 0.5 + Math.sin(a) * r * d * 0.5, r * (0.07 + (i % 2) * 0.04), shade(col, -0.25)); }
        line(c, [-r * 0.6, -r * 0.48, -r * 0.15, -r * 0.35], EINK, Math.max(1, r * 0.09)); line(c, [r * 0.6, -r * 0.48, r * 0.15, -r * 0.35], EINK, Math.max(1, r * 0.09));
        mouth(c, r, 0.35, 0.25, true);
      }
    }
  };

  var ecache = {}, ecount = 0;
  function enemySprite(kind, elite, boss, col, r, dpr) {
    var key = kind + (elite ? '*' : '') + col + ':' + Math.round(r * dpr * 2) + ':' + dpr;
    var spr = ecache[key]; if (spr) return spr;
    if (++ecount > 300) { ecache = {}; ecount = 1; }
    var hw = Math.ceil(r * 2.05), top = Math.ceil(r * (kind === 'witch' ? 2.45 : 2.35)), bot = Math.ceil(r * 1.35);
    var pr = PROPS[kind] || {};
    var cv = bake(hw * 2, top + bot, dpr, function (c) {
      c.translate(hw, top); c.lineJoin = 'round';
      if (pr.back) pr.back(c, r, col);
      fillBody(c, kind, r, col, elite);
      shine(c, r, -0.35, kind === 'archer' || kind === 'knight' ? 0.25 : -0.5);
      if (pr.front) pr.front(c, r, col);
      if ((elite || boss) && kind !== 'witch') crown(c, r, boss ? 1 : 0.8);
    });
    spr = ecache[key] = { cv: cv, ox: hw, oy: top, w: hw * 2, h: top + bot };
    return spr;
  }
  // white (hit flash) / icy (frozen) copies of a sprite, made on first use
  function tinted(spr, which) {
    if (spr[which]) return spr[which];
    var cv = document.createElement('canvas'); cv.width = spr.cv.width; cv.height = spr.cv.height;
    var c = cv.getContext('2d'); c.drawImage(spr.cv, 0, 0);
    c.globalCompositeOperation = 'source-atop'; c.fillStyle = which === 'flash' ? 'rgba(255,255,255,0.88)' : 'rgba(191,239,255,0.6)'; c.fillRect(0, 0, cv.width, cv.height);
    return (spr[which] = cv);
  }
  function wing(c, r, sx, flap, mem, bone) {
    c.save(); c.scale(sx, 1);
    var tipY = -r * (0.75 + flap);
    c.beginPath(); c.moveTo(r * 0.45, -r * 0.25); c.lineTo(r * 2.2, tipY);
    c.quadraticCurveTo(r * 2.0, -r * 0.05 + flap * r * 0.3, r * 1.65, r * 0.35); c.quadraticCurveTo(r * 1.35, r * 0.1, r * 1.05, r * 0.5);
    c.quadraticCurveTo(r * 0.8, r * 0.28, r * 0.45, r * 0.4); c.closePath();
    c.fillStyle = mem; c.fill(); c.strokeStyle = EINK; c.lineWidth = Math.max(1, r * 0.09); c.lineJoin = 'round'; c.stroke();
    line(c, [r * 0.45, -r * 0.25, r * 2.2, tipY], bone, Math.max(1, r * 0.1));
    line(c, [r * 1.1, -r * 0.05 + tipY * 0.45, r * 1.65, r * 0.35], bone, Math.max(1, r * 0.06));
    line(c, [r * 0.85, -r * 0.1 + tipY * 0.3, r * 1.05, r * 0.5], bone, Math.max(1, r * 0.06));
    c.restore();
  }

  // Enemy. e has type/def/r/color/elite/boss/flash/frozenT/burnT. (x, y) = screen pos, s = px per unit, dpr = canvas pixel ratio.
  Art.enemy = function (c, e, x, y, s, t, dpr) {
    var r = e.r * s, col = e.color, kind = e.boss ? e.def.id : e.type;
    var frozen = e.frozenT > 0, ph = t * 10 + e.id;
    var bob = frozen ? 0 : Math.sin(ph) * r * 0.08;
    var fly = e.flyer, hy = fly ? -r * 0.9 + Math.sin(t * 6 + e.id) * r * 0.15 : 0;
    // shadow
    c.fillStyle = 'rgba(0,0,0,0.28)';
    c.beginPath(); c.ellipse(x, y + r * 0.55, r * (fly ? 0.7 : 0.95), r * 0.38, 0, 0, TAU); c.fill();
    var by = y + bob + hy;
    // wings and tentacles (behind the body)
    if (kind === 'bat' || kind === 'dragon') {
      var flap = frozen ? 0 : Math.sin(t * 18 + e.id) * 0.6;
      var mem = kind === 'bat' ? shade(col, -0.2) : 'rgba(86,66,96,0.92)', bone = kind === 'bat' ? shade(col, -0.45) : '#e9e2d0';
      c.save(); c.translate(x, by); wing(c, r, 1, flap, mem, bone); wing(c, r, -1, flap, mem, bone); c.restore();
    }
    if (kind === 'kraken') {
      var tcol = shade(col, -0.12), ol = Math.max(1, r * 0.06), pts = [];
      for (var k = 0; k < 6; k++) {
        var a0 = k * TAU / 6 + 0.25;
        for (var sg = 0; sg <= 9; sg++) {
          var f = sg / 9, a = a0 + Math.sin(t * 2 + k + f * 3) * 0.35 * f, d = r * (0.5 + f * 1.25);
          pts.push(x + Math.cos(a) * d, by + r * 0.35 + Math.sin(a) * d * 0.75, r * (0.3 - f * 0.2), sg);
        }
      }
      for (var q = 0; q < pts.length; q += 4) circle(c, pts[q], pts[q + 1], pts[q + 2] + ol, EINK);
      for (q = 0; q < pts.length; q += 4) circle(c, pts[q], pts[q + 1], pts[q + 2], tcol);
      for (q = 0; q < pts.length; q += 4) if (pts[q + 3] % 2 === 0 && pts[q + 3] > 0) circle(c, pts[q], pts[q + 1] + pts[q + 2] * 0.2, pts[q + 2] * 0.42, '#ffd9e6');
    }
    // feet (walkers): two little feet stepping in turn
    if (WALKS[kind] && !fly) {
      var step = frozen ? 0 : Math.sin(ph * 1.3), fc = shade(col, -0.35), fr = r * 0.26;
      for (var sx = -1; sx <= 1; sx += 2) {
        var lift = Math.max(0, step * sx) * r * 0.18;
        c.beginPath(); c.ellipse(x + sx * r * 0.45, y + r * 0.82 - lift, fr * 1.25, fr, 0, 0, TAU);
        c.fillStyle = fc; c.fill(); c.strokeStyle = EINK; c.lineWidth = Math.max(1, r * 0.08); c.stroke();
      }
    }
    // body
    var spr = enemySprite(kind, e.elite, e.boss, col, r, dpr || 1);
    var img = e.flash > 0 ? tinted(spr, 'flash') : frozen ? tinted(spr, 'frost') : spr.cv;
    var sq = 1 + Math.sin(ph) * 0.05;
    if (e.def && e.def.ghost) c.globalAlpha = 0.85;
    c.drawImage(img, x - spr.ox * sq, by - spr.oy / sq, spr.w * sq, spr.h / sq);
    c.globalAlpha = 1;
    // eyes look at the castle
    var E = EYES[kind] || EYES.def, look = e.x != null && (e.x || e.y), ang = look ? Math.atan2(-e.y, -e.x) : 0;
    var ex = look ? Math.cos(ang) * r * 0.18 : 0, ey = look ? Math.sin(ang) * r * 0.12 : r * 0.04;
    var eyR = r * E.r * (e.elite ? 0.95 : 1), eyY = by + r * E.y;
    for (var side = -1; side <= 1; side += 2) {
      var cx0 = x + side * r * E.dx + ex, cy0 = eyY + ey;
      if (E.glow) {
        c.globalAlpha = 0.45; circle(c, cx0, cy0, eyR * 1.9, E.glow); c.globalAlpha = 1;
        circle(c, cx0, cy0, eyR, '#ffffff'); circle(c, cx0 + ex * 0.4, cy0 + ey * 0.4, eyR * 0.6, E.glow);
      } else {
        circle(c, cx0, cy0, eyR, '#fff', EINK, Math.max(0.8, r * 0.05));
        circle(c, cx0 + ex * 0.6, cy0 + ey * 0.6, eyR * 0.56, '#22170f');
        circle(c, cx0 + ex * 0.6 - eyR * 0.2, cy0 + ey * 0.6 - eyR * 0.22, eyR * 0.18, '#fff');
      }
    }
    if (BROWS[kind] || e.elite) {
      var bw = Math.max(1, r * 0.11), byy = eyY - eyR - r * 0.05;
      line(c, [x - r * (E.dx + 0.24), byy - r * 0.1, x - r * (E.dx - 0.2), byy + r * 0.02], EINK, bw);
      line(c, [x + r * (E.dx + 0.24), byy - r * 0.1, x + r * (E.dx - 0.2), byy + r * 0.02], EINK, bw);
    }
    // little live bits
    if (kind === 'bomber' && !frozen) {
      var sp = r * (0.22 + 0.1 * Math.sin(t * 25)), fx = x + r * 0.42, fy = by - r * 1.5 * (1 / sq);
      c.globalAlpha = 0.5; circle(c, fx, fy, sp * 2, '#ff9a3d'); c.globalAlpha = 1; circle(c, fx, fy, sp, '#ffe27a');
    }
    if (e.burnT > 0) { c.globalAlpha = 0.8; circle(c, x + Math.sin(t * 13 + e.id) * r * 0.5, by - r * 0.9, r * 0.28, '#ff8a3d'); c.globalAlpha = 1; }
    if (frozen) { c.globalAlpha = 0.35; c.beginPath(); c.ellipse(x, by, r * 1.15, r * 1.15, 0, 0, TAU); c.fillStyle = '#d6f6ff'; c.fill(); c.globalAlpha = 1; }
  };

  Art.GLYPH = GLYPH;
})(window);
