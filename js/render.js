/* Castle Frenzy — world renderer (canvas 2D). Reads the sim, never changes it. Turns sim events into particles. */
(function (G) {
  'use strict';
  var CF = G.CF, D = CF.DATA, Art = CF.Art, TAU = Math.PI * 2;
  if (G.CanvasRenderingContext2D && !CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h) { this.rect(x, y, w, h); };
  }
  var VIEW = 64;          // world radius that must fit on screen
  var ISLAND = 60;

  function R(canvas) {
    this.cv = canvas; this.c = canvas.getContext('2d');
    this.parts = []; this.nums = []; this.coins = []; this.flashes = []; this.rings = []; this.bolts = []; this.labels = [];
    this.glows = []; this.decals = [];
    this.shake = 0; this.time = 0; this.hurt = 0; this.dpr = 1;
    this.islandCv = document.createElement('canvas');
    this.coinTarget = { x: 0, y: 0 };
    this.lowFx = false;
    this.decor = makeDecor();
    this.theme = THEMES.green;
  }
  var P = R.prototype;

  // Island looks, one per level (DATA.LEVELS[].theme). Same "stone & roof" treatment as the castle:
  // a raised turf plateau with a soil lip, textured ground, cobbled paths and plaza, outlined props.
  var THEMES = {
    green:  { sea: ['#1f8fb0', '#16708f'], wave: 'rgba(255,255,255,0.13)', foam: 'rgba(255,255,255,0.55)', shallow: '110,214,214',
              sand: ['#f1d9a0', '#e7c98a'], ground: ['#8fd25a', '#6fbf45', '#5aa83a'], edge: 'rgba(60,110,40,0.5)', plaza: '#c9a774', path: 'rgba(201,167,116,0.55)',
              cliff: '#a0744a', pathFill: '#dcc08f', pathEdge: '#b08a58', curb: '#c8b08a', ink: 'rgba(42,30,18,0.62)', berry: '#e2483d', fx: 'clover',
              tuft: 'rgba(70,140,45,0.7)', flowers: ['#ffffff', '#ffd34d', '#ff8fd8'], rock: ['#9b958c', '#b8b2a8'], bush: '#3f8f3a', trunk: '#7a4f2a', leaves: ['#2f7d3a', '#3d8f3f'], tree: 'round' },
    autumn: { sea: ['#2585a3', '#1a6683'], wave: 'rgba(255,255,255,0.13)', foam: 'rgba(255,255,255,0.55)', shallow: '110,200,210',
              sand: ['#ecd3a0', '#dcbf86'], ground: ['#cdb653', '#b59c3f', '#9c8535'], edge: 'rgba(110,80,30,0.5)', plaza: '#b98e5e', path: 'rgba(170,125,80,0.55)',
              cliff: '#8a6238', pathFill: '#c9a273', pathEdge: '#9c7548', curb: '#c2a37c', ink: 'rgba(48,30,14,0.62)', berry: '#ffcf4a', fx: 'leaves',
              tuft: 'rgba(140,100,40,0.7)', flowers: ['#ffd34d', '#ff9a3d', '#d94f2b'], rock: ['#9b958c', '#b8b2a8'], bush: '#b5652e', trunk: '#6b4423', leaves: ['#d9772b', '#c2452a'], tree: 'round' },
    desert: { sea: ['#1fa3b5', '#168596'], wave: 'rgba(255,255,255,0.15)', foam: 'rgba(255,255,255,0.6)', shallow: '120,230,220',
              sand: ['#f6e2ae', '#ecd292'], ground: ['#efcd7c', '#e2b865', '#d1a555'], edge: 'rgba(150,110,50,0.45)', plaza: '#c3965c', path: 'rgba(165,115,60,0.4)',
              cliff: '#c08848', pathFill: '#d6ae74', pathEdge: '#b0844c', curb: '#d1b386', ink: 'rgba(70,42,18,0.6)', berry: '#ff8fb0', fx: 'dunes',
              tuft: 'rgba(150,130,60,0.7)', flowers: ['#ff6b6b', '#ffd34d', '#ffffff'], rock: ['#b4785a', '#cc957a'], bush: '#8a9a3a', trunk: '#6b4423', leaves: ['#4f9a45', '#5fae4f'], tree: 'cactus' },
    snow:   { sea: ['#1d6487', '#144c6b'], wave: 'rgba(255,255,255,0.16)', foam: 'rgba(255,255,255,0.7)', shallow: '170,220,240',
              sand: ['#dfe9ee', '#cddbe2'], ground: ['#f6fbfd', '#e4eff4', '#d0e1e9'], edge: 'rgba(120,150,170,0.5)', plaza: '#b3c3cc', path: 'rgba(150,175,190,0.5)',
              cliff: '#8fa9ba', pathFill: '#c7d5de', pathEdge: '#9fb3c1', curb: '#b9c6cf', ink: 'rgba(40,58,74,0.55)', berry: '#ffffff', fx: 'ice',
              tuft: 'rgba(140,170,185,0.6)', flowers: ['#bfe9ff', '#ffffff', '#9fd3ff'], rock: ['#8d9aa6', '#aab6c0'], bush: '#4c7a6a', trunk: '#5a4030', leaves: ['#2f5d4f', '#3a6b5a'], tree: 'pine' },
    lava:   { sea: ['#6a2310', '#3a1008'], wave: 'rgba(255,150,60,0.25)', foam: 'rgba(255,170,80,0.75)', shallow: '255,110,40',
              sand: ['#4a3a34', '#3a2e2a'], ground: ['#6e5b52', '#574740', '#463832'], edge: 'rgba(255,120,40,0.5)', plaza: '#3b302c', path: 'rgba(255,110,40,0.3)',
              cliff: '#2a201c', pathFill: '#4c3c35', pathEdge: '#2c221e', curb: '#5a4c45', ink: 'rgba(12,6,4,0.7)', berry: '#ff7a3d', fx: 'cracks',
              tuft: 'rgba(130,110,100,0.6)', flowers: ['#ff7a3d', '#ffb347', '#ff4d2e'], rock: ['#3a3330', '#57504c'], bush: '#5a4a3a', trunk: '#2e2420', leaves: ['#4a3d36', '#3d322d'], tree: 'dead' }
  };
  R.THEMES = THEMES;
  P.setTheme = function (name) {
    var th = THEMES[name] || THEMES.green;
    if (th === this.theme) return;
    this.theme = th;
    if (this.w) this.bakeIsland();
  };

  function makeDecor() {
    var rng = CF.Sim.RNG(12345), list = [];
    for (var i = 0; i < 70; i++) {
      var a = rng() * TAU, d = 20 + rng() * 37;
      var kind = rng() < 0.55 ? 'tree' : rng() < 0.6 ? 'bush' : 'rock';
      if (d < 26 && kind === 'tree') kind = 'flower';
      list.push({ x: Math.cos(a) * d, y: Math.sin(a) * d, kind: kind, s: 0.7 + rng() * 0.7, h: rng() });
    }
    for (i = 0; i < 90; i++) { var a2 = rng() * TAU, d2 = 10 + rng() * 48; list.push({ x: Math.cos(a2) * d2, y: Math.sin(a2) * d2, kind: 'tuft', s: 0.6 + rng() * 0.6, h: rng() }); }
    list.sort(function (p, q) { return p.y - q.y; });
    return list;
  }

  P.resize = function (w, h, dpr) {
    this.w = w; this.h = h; this.dpr = dpr;
    this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr);
    this.cv.style.width = w + 'px'; this.cv.style.height = h + 'px';
    this.scale = Math.min(w, h) / (VIEW * 2);
    this.cx = w / 2; this.cy = h / 2;
    this.bakeIsland();
  };
  P.toWorld = function (sx, sy) { return { x: (sx - this.cx) / this.scale, y: (sy - this.cy) / this.scale }; };
  P.toScreen = function (x, y) { return { x: this.cx + x * this.scale, y: this.cy + y * this.scale }; };

  function turfR(a) { return ISLAND - 2 + Math.sin(a * 7) * 0.8 + Math.sin(a * 13) * 0.6; }
  function sandR(a) { return ISLAND + 4.2 + Math.sin(a * 5 + 1) * 0.9 + Math.sin(a * 11 + 2) * 0.5; }
  function ring(c, o, s, fn, dy) { c.beginPath(); for (var i = 0; i <= 144; i++) { var a = i / 144 * TAU, rr = fn(a) * s; var X = o + Math.cos(a) * rr, Y = o + Math.sin(a) * rr + (dy || 0); if (i) c.lineTo(X, Y); else c.moveTo(X, Y); } c.closePath(); }
  function pathPt(o, s, k, f) { // point at fraction f along road k (same curves as before)
    var pa = k * TAU / 4 + 0.4, cx = o + Math.cos(pa + 0.3) * 30 * s, cy = o + Math.sin(pa + 0.3) * 30 * s, ex = o + Math.cos(pa) * 58 * s, ey = o + Math.sin(pa) * 58 * s;
    var u = 1 - f; return { x: u * u * o + 2 * u * f * cx + f * f * ex, y: u * u * o + 2 * u * f * cy + f * f * ey, dx: 2 * u * (cx - o) + 2 * f * (ex - cx), dy: 2 * u * (cy - o) + 2 * f * (ey - cy) };
  }

  P.bakeIsland = function () {
    var cv = this.islandCv, s = this.scale, dpr = this.dpr;
    var size = Math.ceil((ISLAND + 8) * 2 * s);
    cv.width = Math.round(size * dpr); cv.height = Math.round(size * dpr);
    var c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    var o = size / 2, T = this.theme, rn = CF.Sim.RNG(777), i, k, a, d, x, y, z;
    var ink = T.ink, lwI = Math.max(1, s * 0.28);
    function dot(px, py, r, col) { c.fillStyle = col; c.beginPath(); c.arc(px, py, r, 0, TAU); c.fill(); }
    function inDisc(maxR, minR) { var aa = rn() * TAU, dd = (minR || 0) + Math.sqrt(rn()) * (maxR - (minR || 0)); return { x: o + Math.cos(aa) * dd * s, y: o + Math.sin(aa) * dd * s, d: dd }; }
    // shallow water glow
    var g = c.createRadialGradient(o, o, (ISLAND + 2) * s, o, o, (ISLAND + 8) * s);
    g.addColorStop(0, 'rgba(' + T.shallow + ',0.6)'); g.addColorStop(1, 'rgba(' + T.shallow + ',0)');
    c.fillStyle = g; c.beginPath(); c.arc(o, o, (ISLAND + 8) * s, 0, TAU); c.fill();
    // beach: dry sand, a darker wet band at the water, a thin light edge, specks and shells
    ring(c, o, s, sandR);
    g = c.createRadialGradient(o, o, (ISLAND - 4) * s, o, o, (ISLAND + 5) * s); g.addColorStop(0, T.sand[0]); g.addColorStop(1, T.sand[1]);
    c.fillStyle = g; c.fill();
    c.save(); c.clip(); c.strokeStyle = 'rgba(0,0,0,0.1)'; c.lineWidth = 2.4 * s; c.stroke(); c.restore();
    c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = Math.max(1, s * 0.35); c.stroke();
    for (i = 0; i < 160; i++) { var sp = inDisc(ISLAND + 4, ISLAND - 1); dot(sp.x, sp.y, s * (0.15 + rn() * 0.2), rn() < 0.5 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.3)'); }
    for (i = 0; i < 12; i++) { sp = inDisc(ISLAND + 3, ISLAND + 0.5); c.fillStyle = rn() < 0.5 ? '#fff4e6' : '#ffd1c2'; c.beginPath(); c.ellipse(sp.x, sp.y, s * 0.5, s * 0.35, rn() * 3, 0, TAU); c.fill(); c.strokeStyle = 'rgba(0,0,0,0.2)'; c.lineWidth = 1; c.stroke(); }
    // turf plateau: soil lip below, then the top
    ring(c, o, s, turfR, 1.2 * s);
    g = c.createLinearGradient(0, o - ISLAND * s, 0, o + ISLAND * s); g.addColorStop(0, Art.shade(T.cliff, 0.08)); g.addColorStop(1, Art.shade(T.cliff, -0.25));
    c.fillStyle = g; c.fill(); c.strokeStyle = ink; c.lineWidth = lwI; c.stroke();
    ring(c, o, s, turfR);
    var gg = c.createRadialGradient(o - 10 * s, o - 14 * s, 4 * s, o, o, (ISLAND - 2) * s);
    gg.addColorStop(0, T.ground[0]); gg.addColorStop(0.7, T.ground[1]); gg.addColorStop(1, T.ground[2]);
    c.fillStyle = gg; c.fill();
    c.save(); c.clip();
    // soft light/dark patches so the ground isn't flat
    for (i = 0; i < 46; i++) {
      var bp = inDisc(56), br = (3 + rn() * 7) * s, light = rn() < 0.5;
      var bg2 = c.createRadialGradient(bp.x, bp.y, 0, bp.x, bp.y, br);
      bg2.addColorStop(0, light ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)'); bg2.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = bg2; c.beginPath(); c.arc(bp.x, bp.y, br, 0, TAU); c.fill();
    }
    // one detail per island
    if (T.fx === 'clover') for (i = 0; i < 70; i++) { bp = inDisc(56, 12); dot(bp.x, bp.y, s * (0.2 + rn() * 0.15), rn() < 0.6 ? 'rgba(255,255,255,0.75)' : 'rgba(255,211,77,0.8)'); }
    if (T.fx === 'leaves') for (i = 0; i < 150; i++) { bp = inDisc(56, 10); c.fillStyle = ['#d9772b', '#c2452a', '#e8a33a', '#a8562a'][(rn() * 4) | 0]; c.globalAlpha = 0.75; c.beginPath(); c.ellipse(bp.x, bp.y, s * 0.55, s * 0.28, rn() * 3, 0, TAU); c.fill(); c.globalAlpha = 1; }
    if (T.fx === 'dunes') { c.strokeStyle = 'rgba(150,100,40,0.2)'; c.lineWidth = Math.max(1, s * 0.3); c.lineCap = 'round'; for (i = 0; i < 70; i++) { bp = inDisc(55, 10); var dw = (1.5 + rn() * 2.5) * s; c.beginPath(); c.arc(bp.x, bp.y + dw, dw, 1.25 * Math.PI, 1.75 * Math.PI); c.stroke(); } }
    if (T.fx === 'ice') {
      for (i = 0; i < 50; i++) { bp = inDisc(55, 10); c.fillStyle = 'rgba(140,180,210,0.16)'; c.beginPath(); c.ellipse(bp.x, bp.y, (2 + rn() * 4) * s, (0.8 + rn() * 1.2) * s, 0, 0, TAU); c.fill(); }
      for (i = 0; i < 7; i++) { bp = inDisc(50, 16); var iw = (2.5 + rn() * 3) * s; c.fillStyle = '#cfe8f5'; c.beginPath(); c.ellipse(bp.x, bp.y, iw, iw * 0.55, rn(), 0, TAU); c.fill(); c.strokeStyle = 'rgba(120,160,190,0.5)'; c.lineWidth = Math.max(1, s * 0.2); c.stroke(); c.strokeStyle = 'rgba(255,255,255,0.9)'; c.beginPath(); c.moveTo(bp.x - iw * 0.4, bp.y - iw * 0.1); c.lineTo(bp.x - iw * 0.05, bp.y - iw * 0.3); c.stroke(); }
      for (i = 0; i < 90; i++) { bp = inDisc(56); dot(bp.x, bp.y, s * 0.18, 'rgba(255,255,255,0.95)'); }
    }
    if (T.fx === 'cracks') {
      c.lineCap = 'round'; c.lineJoin = 'round';
      for (i = 0; i < 24; i++) {
        bp = inDisc(54, 14); var pts = [bp.x, bp.y], ca = rn() * TAU;
        for (k = 0; k < 4; k++) { ca += (rn() - 0.5) * 1.4; pts.push(pts[pts.length - 2] + Math.cos(ca) * (1.5 + rn() * 2) * s, pts[pts.length - 1] + Math.sin(ca) * (1.5 + rn() * 2) * s); }
        [[3, 'rgba(255,90,20,0.25)'], [1.1, 'rgba(255,120,40,0.85)'], [0.4, '#ffd27a']].forEach(function (p) { c.strokeStyle = p[1]; c.lineWidth = Math.max(1, p[0] * s * 0.5); c.beginPath(); c.moveTo(pts[0], pts[1]); for (var q = 2; q < pts.length; q += 2) c.lineTo(pts[q], pts[q + 1]); c.stroke(); });
      }
    }
    // shade inside the turf edge
    ring(c, o, s, turfR); c.strokeStyle = 'rgba(0,0,0,0.12)'; c.lineWidth = 2 * s; c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.18)'; c.lineWidth = 0.6 * s; ring(c, o, s, function (aa) { return turfR(aa) - 0.9; }); c.stroke();
    c.restore();
    ring(c, o, s, turfR); c.strokeStyle = ink; c.lineWidth = lwI; c.stroke();
    // roads: dark edge, packed earth, pebbles along them
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (k = 0; k < 4; k++) {
      var pa = k * TAU / 4 + 0.4;
      [[5, T.pathEdge], [4, T.pathFill]].forEach(function (p) {
        c.strokeStyle = p[1]; c.lineWidth = p[0] * s; c.beginPath(); c.moveTo(o, o);
        c.quadraticCurveTo(o + Math.cos(pa + 0.3) * 30 * s, o + Math.sin(pa + 0.3) * 30 * s, o + Math.cos(pa) * 57 * s, o + Math.sin(pa) * 57 * s); c.stroke();
      });
      for (i = 0; i < 34; i++) {
        var pp = pathPt(o, s, k, 0.18 + rn() * 0.8), nl = Math.hypot(pp.dx, pp.dy) || 1, off = (rn() - 0.5) * 3 * s;
        x = pp.x - pp.dy / nl * off; y = pp.y + pp.dx / nl * off;
        c.fillStyle = rn() < 0.5 ? Art.shade(T.pathFill, -0.15) : Art.shade(T.pathFill, 0.25); c.beginPath(); c.ellipse(x, y, s * (0.3 + rn() * 0.3), s * (0.22 + rn() * 0.15), rn() * 3, 0, TAU); c.fill();
      }
      for (i = 0; i < 7; i++) { pp = pathPt(o, s, k, 0.25 + i * 0.1 + rn() * 0.04); nl = Math.hypot(pp.dx, pp.dy) || 1; off = (rn() < 0.5 ? -1 : 1) * 2.4 * s; dot(pp.x - pp.dy / nl * off, pp.y + pp.dx / nl * off, s * 0.4, 'rgba(0,0,0,0.12)'); }
    }
    // cobbled plaza with a ring of curb stones
    c.fillStyle = T.pathEdge; c.beginPath(); c.arc(o, o, 11.4 * s, 0, TAU); c.fill();
    c.fillStyle = T.plaza; c.beginPath(); c.arc(o, o, 11 * s, 0, TAU); c.fill();
    c.save(); c.beginPath(); c.arc(o, o, 10.6 * s, 0, TAU); c.clip();
    for (i = 0; i < 140; i++) { bp = inDisc(10.6, 6); c.fillStyle = rn() < 0.5 ? Art.shade(T.pathFill, 0.12) : Art.shade(T.plaza, -0.08); c.beginPath(); c.ellipse(bp.x, bp.y, s * (0.55 + rn() * 0.3), s * (0.4 + rn() * 0.2), rn() * 3, 0, TAU); c.fill(); c.strokeStyle = 'rgba(0,0,0,0.14)'; c.lineWidth = Math.max(0.6, s * 0.1); c.stroke(); }
    c.restore();
    for (i = 0; i < 36; i++) {
      a = i * TAU / 36; c.save(); c.translate(o + Math.cos(a) * 11 * s, o + Math.sin(a) * 11 * s); c.rotate(a);
      c.fillStyle = i % 2 ? T.curb : Art.shade(T.curb, -0.1); c.strokeStyle = ink; c.lineWidth = Math.max(0.8, s * 0.16);
      c.beginPath(); c.roundRect(-s * 0.55, -s * 0.95, s * 1.1, s * 1.9, s * 0.35); c.fill(); c.stroke(); c.restore();
    }
    // props, back to front, with ink outlines and light from the top-left
    function shadowE(px, py, rx, ry) { c.fillStyle = 'rgba(0,0,0,0.2)'; c.beginPath(); c.ellipse(px, py, rx, ry, 0, 0, TAU); c.fill(); }
    function cluster(list, fill, lw) {
      c.fillStyle = ink; list.forEach(function (q) { c.beginPath(); c.arc(q[0], q[1], q[2] + lw, 0, TAU); c.fill(); });
      c.fillStyle = fill; list.forEach(function (q) { c.beginPath(); c.arc(q[0], q[1], q[2], 0, TAU); c.fill(); });
    }
    function outlined(fillCol, lw) { c.strokeStyle = ink; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(); c.fillStyle = fillCol; c.fill(); }
    this.decor.forEach(function (dd) {
      x = o + dd.x * s; y = o + dd.y * s; z = dd.s * s; var lw = Math.max(1, z * 0.3), h = dd.h;
      if (dd.kind === 'tuft') {
        c.lineCap = 'round'; c.lineWidth = Math.max(1, z * 0.35);
        c.strokeStyle = T.tuft; c.beginPath(); c.moveTo(x - z, y); c.lineTo(x - z * 0.4, y - z * 1.4); c.moveTo(x, y); c.lineTo(x, y - z * 1.8); c.moveTo(x + z, y); c.lineTo(x + z * 0.4, y - z * 1.4); c.stroke();
        c.strokeStyle = 'rgba(255,255,255,0.22)'; c.lineWidth = Math.max(1, z * 0.18); c.beginPath(); c.moveTo(x - z * 0.1, y - z * 0.3); c.lineTo(x - z * 0.1, y - z * 1.5); c.stroke();
      } else if (dd.kind === 'flower') {
        for (var fl = 0; fl < 3; fl++) {
          var fx = x + (fl - 1) * z * 1.6, fy = y + ((fl * 7) % 3 - 1) * z, pc = T.flowers[(((h * 3) | 0) + fl) % 3];
          for (var pt = 0; pt < 5; pt++) { var pa2 = pt * TAU / 5 + h * 3; dot(fx + Math.cos(pa2) * z * 0.38, fy + Math.sin(pa2) * z * 0.38, z * 0.3, pc); }
          dot(fx, fy, z * 0.22, T.fx === 'cracks' ? '#ffd27a' : '#e0a12a');
        }
      } else if (dd.kind === 'rock') {
        shadowE(x + z * 0.4, y + z * 0.9, z * 2.2, z * 0.9);
        c.beginPath(); for (var rp = 0; rp < 7; rp++) { var ra = rp * TAU / 7 + h, rr = 1 + Math.sin(rp * 2.3 + h * 9) * 0.12; c.lineTo(x + Math.cos(ra) * z * 2 * rr, y + Math.sin(ra) * z * 1.35 * rr); } c.closePath();
        outlined(T.rock[0], lw);
        c.fillStyle = T.rock[1]; c.beginPath(); c.moveTo(x - z * 1.6, y - z * 0.2); c.lineTo(x - z * 0.6, y - z * 1.15); c.lineTo(x + z * 0.9, y - z * 0.95); c.lineTo(x + z * 0.4, y - z * 0.1); c.closePath(); c.fill();
        c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = Math.max(1, z * 0.15); c.beginPath(); c.moveTo(x + z * 0.4, y - z * 0.1); c.lineTo(x + z * 0.8, y + z * 0.7); c.stroke();
        if (T.fx === 'clover' && h > 0.6) { c.fillStyle = '#6fa84a'; c.beginPath(); c.ellipse(x - z * 0.4, y - z * 0.95, z * 0.8, z * 0.3, 0, 0, TAU); c.fill(); }
        if (T.fx === 'ice') { c.fillStyle = 'rgba(255,255,255,0.95)'; c.beginPath(); c.ellipse(x - z * 0.2, y - z * 1.0, z * 1.1, z * 0.35, 0, 0, TAU); c.fill(); }
      } else if (dd.kind === 'bush') {
        shadowE(x + z * 0.5, y + z, z * 2.3, z * 0.8);
        cluster([[x - z, y, z * 1.25], [x + z, y, z * 1.25], [x, y - z * 0.65, z * 1.4]], T.bush, lw);
        dot(x - z * 0.4, y - z * 0.9, z * 0.75, Art.shade(T.bush, 0.18)); dot(x - z * 0.6, y - z * 1.15, z * 0.3, Art.shade(T.bush, 0.35));
        if (h > 0.45) { for (var bb = 0; bb < 3; bb++) { dot(x + (bb - 1) * z * 0.8, y + z * 0.1 - (bb % 2) * z * 0.6, z * 0.24, T.berry); } }
        if (T.fx === 'ice') { c.fillStyle = 'rgba(255,255,255,0.95)'; c.beginPath(); c.ellipse(x, y - z * 1.6, z * 1.1, z * 0.4, 0, 0, TAU); c.fill(); }
      } else if (dd.kind === 'tree') {
        shadowE(x + z * 1.0, y + z * 1.6, z * 3, z * 1.2);
        var leaf = T.leaves[h < 0.5 ? 0 : 1];
        if (T.tree === 'cactus') {
          c.beginPath(); c.roundRect(x - z * 0.7, y - z * 3.6, z * 1.4, z * 4.6, z * 0.7);
          c.roundRect(x - z * 2, y - z * 2.6, z * 0.9, z * 1.8, z * 0.45); c.roundRect(x + z * 1.1, y - z * 3.1, z * 0.9, z * 1.6, z * 0.45);
          c.rect(x - z * 1.4, y - z * 1.4, z * 0.8, z * 0.6); c.rect(x + z * 0.6, y - z * 2, z * 0.8, z * 0.6);
          c.strokeStyle = ink; c.lineWidth = lw * 2; c.lineJoin = 'round'; c.stroke(); c.fillStyle = leaf; c.fill();
          c.strokeStyle = Art.shade(leaf, 0.3); c.lineWidth = Math.max(1, z * 0.16);
          c.beginPath(); c.moveTo(x - z * 0.25, y - z * 3.2); c.lineTo(x - z * 0.25, y + z * 0.7); c.moveTo(x + z * 0.2, y - z * 3.2); c.lineTo(x + z * 0.2, y + z * 0.7); c.stroke();
          c.fillStyle = 'rgba(255,255,255,0.18)'; c.fillRect(x - z * 0.6, y - z * 3.2, z * 0.25, z * 3.6);
          if (h > 0.7) { for (var cp = 0; cp < 5; cp++) dot(x + Math.cos(cp * 1.26) * z * 0.35, y - z * 3.75 + Math.sin(cp * 1.26) * z * 0.35, z * 0.28, '#ff8fb0'); dot(x, y - z * 3.75, z * 0.2, '#ffd34d'); }
        } else if (T.tree === 'pine') {
          c.fillStyle = ink; c.fillRect(x - z * 0.35 - lw, y - z * 0.2, z * 0.7 + lw * 2, z * 1.4 + lw);
          c.fillStyle = T.trunk; c.fillRect(x - z * 0.35, y - z * 0.2, z * 0.7, z * 1.4);
          var tiers = []; for (var tl = 0; tl < 3; tl++) { var ty = y - z * (0.6 + tl * 1.3), tw = z * (2.4 - tl * 0.6); tiers.push([ty, tw]); }
          c.strokeStyle = ink; c.lineWidth = lw * 2; c.lineJoin = 'round';
          tiers.forEach(function (q) { c.beginPath(); c.moveTo(x - q[1], q[0]); c.lineTo(x, q[0] - z * 2); c.lineTo(x + q[1], q[0]); c.closePath(); c.stroke(); });
          tiers.forEach(function (q) {
            c.fillStyle = leaf; c.beginPath(); c.moveTo(x - q[1], q[0]); c.lineTo(x, q[0] - z * 2); c.lineTo(x + q[1], q[0]); c.closePath(); c.fill();
            c.fillStyle = Art.shade(leaf, -0.25); c.beginPath(); c.moveTo(x, q[0] - z * 2); c.lineTo(x + q[1], q[0]); c.lineTo(x, q[0]); c.closePath(); c.fill();
            c.fillStyle = 'rgba(255,255,255,0.9)'; c.beginPath(); c.moveTo(x - q[1] * 0.45, q[0] - z * 1.1); c.lineTo(x, q[0] - z * 2); c.lineTo(x + q[1] * 0.45, q[0] - z * 1.1); c.quadraticCurveTo(x, q[0] - z * 1.3, x - q[1] * 0.45, q[0] - z * 1.1); c.fill();
          });
        } else if (T.tree === 'dead') {
          var br2 = function (w2, col) {
            c.strokeStyle = col; c.lineCap = 'round'; c.lineWidth = Math.max(1, z * 0.7) + w2;
            c.beginPath(); c.moveTo(x, y + z); c.lineTo(x, y - z * 2.6); c.stroke();
            c.lineWidth = Math.max(1, z * 0.4) + w2;
            c.beginPath(); c.moveTo(x, y - z * 1.2); c.lineTo(x - z * 1.6, y - z * 2.6); c.moveTo(x, y - z * 1.8); c.lineTo(x + z * 1.5, y - z * 3); c.moveTo(x - z * 0.9, y - z * 2); c.lineTo(x - z * 1.1, y - z * 3.2); c.stroke();
          };
          br2(lw * 1.6, ink); br2(0, T.trunk);
          if (h > 0.6) { var eg = c.createRadialGradient(x + z * 0.4, y + z * 0.9, 0, x + z * 0.4, y + z * 0.9, z * 1.4); eg.addColorStop(0, 'rgba(255,170,60,0.9)'); eg.addColorStop(1, 'rgba(255,90,20,0)'); c.fillStyle = eg; c.beginPath(); c.arc(x + z * 0.4, y + z * 0.9, z * 1.4, 0, TAU); c.fill(); dot(x + z * 0.4, y + z * 0.9, z * 0.4, '#ffd27a'); }
        } else {
          c.beginPath(); c.rect(x - z * 0.42, y - z * 0.6, z * 0.84, z * 2.1); outlined(T.trunk, lw);
          var crown2 = [[x - z * 1.05, y - z * 1.4, z * 1.4], [x + z * 1.05, y - z * 1.4, z * 1.4], [x, y - z * 2.3, z * 1.6], [x, y - z * 1.2, z * 1.5]];
          cluster(crown2, Art.shade(leaf, -0.18), lw);
          dot(x - z * 0.35, y - z * 2.2, z * 1.25, leaf); dot(x + z * 0.6, y - z * 1.7, z * 0.8, leaf);
          dot(x - z * 0.7, y - z * 2.6, z * 0.5, Art.shade(leaf, 0.28));
          if (T.fx === 'clover' && h > 0.75) { dot(x + z * 0.8, y - z * 1.2, z * 0.28, T.berry); dot(x - z * 0.9, y - z * 1.0, z * 0.28, T.berry); dot(x + z * 0.1, y - z * 2.9, z * 0.28, T.berry); }
        }
      }
    });
    this.islandSize = size;
  };

  // ------------------------------------------------------------------ events -> particles
  P.addPart = function (p) { if (this.parts.length < (this.lowFx ? 250 : 700)) this.parts.push(p); };
  P.burst = function (x, y, n, color, speed, size, life, grav) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * TAU, v = speed * (0.4 + Math.random() * 0.8);
      this.addPart({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: life * (0.6 + Math.random() * 0.6), max: life, color: color, size: size * (0.6 + Math.random() * 0.8), grav: grav || 0 });
    }
  };
  // Juice helpers. glow = additive soft light; sparks = additive streaks; smoke = growing grey puffs; decal = ground mark.
  P.glow = function (x, y, r, color, d) { if (this.glows.length < (this.lowFx ? 6 : 24)) this.glows.push({ x: x, y: y, r: r, color: color, t: 0, d: d || 0.18 }); };
  P.sparks = function (x, y, n, color, speed, life, grav) {
    if (this.lowFx) n = Math.ceil(n / 3);
    for (var i = 0; i < n; i++) {
      var a = Math.random() * TAU, v = speed * (0.5 + Math.random() * 0.8);
      this.addPart({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: life * (0.5 + Math.random() * 0.7), max: life, color: color, size: 0.45, kind: 'streak', grav: grav || 0 });
    }
  };
  P.smoke = function (x, y, n, r, color) {
    if (this.lowFx) return;
    for (var i = 0; i < n; i++) {
      var a = Math.random() * TAU, d = Math.random() * r * 0.6;
      this.addPart({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, vx: Math.cos(a) * 3, vy: Math.sin(a) * 3 - 4, life: 0.5 + Math.random() * 0.4, max: 0.9, color: color || '#8a8590', size: Math.min(4, r * 0.22 + 0.7), kind: 'smoke', grow: 1.4 });
    }
  };
  P.decal = function (x, y, r, color, d) {
    if (this.lowFx) return;
    if (this.decals.length >= 70) this.decals.shift();
    var blobs = [];
    for (var i = 0; i < 4; i++) { var a = Math.random() * TAU, dd = Math.random() * r * 0.55; blobs.push(Math.cos(a) * dd, Math.sin(a) * dd, r * (0.35 + Math.random() * 0.4)); }
    this.decals.push({ x: x, y: y, color: color, t: 0, d: d || 4, b: blobs });
  };
  P.label = function (x, y, text, color, big) { if (this.labels.length < 16) this.labels.push({ x: x, y: y, text: text, color: color, big: big, t: 0 }); };
  function shade(hex, k) { // darken a #rrggbb colour (k < 1)
    var n = parseInt(hex.slice(1), 16); if (hex.length !== 7 || isNaN(n)) return 'rgb(60,40,30)';
    return 'rgb(' + Math.round((n >> 16 & 255) * k) + ',' + Math.round((n >> 8 & 255) * k) + ',' + Math.round((n & 255) * k) + ')';
  }
  var FAM_FX = { archery: '#fff1c0', fire: '#ff9a4d', frost: '#c8f4ff', storm: '#e6d0ff', siege: '#ffd27a' };
  R.FAM_FX = FAM_FX;

  P.consume = function (sim, audio) {
    var ev = sim.ev, self = this;
    for (var i = 0; i < ev.length; i++) {
      var e = ev[i];
      switch (e.t) {
        case 'death':
          if (e.boss) {
            this.burst(e.x, e.y, 60, e.color, 40, 1.6, 0.6);
            this.glow(e.x, e.y, 30, '#fff3b0', 0.5);
            this.sparks(e.x, e.y, 40, '#ffd34d', 55, 0.8);
            var conf = ['#ff4d6d', '#ffd34d', '#5ab0ff', '#7ef07a', '#ffffff'];
            for (var cf = 0; cf < (this.lowFx ? 12 : 40); cf++) this.burst(e.x, e.y, 1, conf[cf % 5], 45, 1.1, 1.3, 40);
            this.rings.push({ x: e.x, y: e.y, r: 26, t: 0, d: 0.6, color: '#ffd34d' });
            this.decal(e.x, e.y, 10, shade(e.color, 0.45), 8);
          } else {
            this.burst(e.x, e.y, 7, e.color, 18, 0.9, 0.45, 25);
            this.sparks(e.x, e.y, 3, '#ffffff', 22, 0.25);
            this.rings.push({ x: e.x, y: e.y, r: e.r * 1.8, t: 0, d: 0.2, color: '#ffffff' });
            this.decal(e.x, e.y, e.r * 1.3, shade(e.color, 0.5), 3.5);
          }
          if (e.gold > 0 && this.coins.length < 40) this.coins.push({ x: e.x, y: e.y, t: 0, g: e.gold, d: 0.55 + Math.random() * 0.25 });
          if (audio) audio.play(e.boss ? 'bossdie' : 'pop');
          break;
        case 'res':
          // a few per second at most: in big fights they used to cover the island
          if (this.time - (this.lastRes || -9) > 0.3) { this.lastRes = this.time; this.label(e.x, e.y, e.weak ? 'WEAK!' : 'RESIST', e.weak ? '#7cf08a' : '#b8c4cf'); }
          break;
        case 'num':
          if (this.nums.length < (this.w < 600 ? 16 : 30)) this.nums.push({ x: e.x + (Math.random() - 0.5) * 2, y: e.y, v: e.v, crit: e.crit, t: 0, rot: (Math.random() - 0.5) * 0.3 });
          if (e.crit) { this.sparks(e.x, e.y, 5, '#ffd34d', 30, 0.22); this.glow(e.x, e.y, 4, '#ffe9a0', 0.12); }
          break;
        case 'boom':
          var col = e.look === 'fire' ? '#ff7a3d' : e.look === 'bolt' ? '#e2c9ff' : e.look === 'rock' ? '#bfa98a' : e.look === 'ice' ? '#bff1ff' : '#ffcf70';
          this.rings.push({ x: e.x, y: e.y, r: e.r, t: 0, d: 0.32, color: col });
          this.glow(e.x, e.y, e.r * 1.7, e.look === 'rock' ? '#fff0d0' : col, 0.2);
          this.burst(e.x, e.y, this.lowFx ? 5 : 10, col, e.r * 3.2, 1.0, 0.45);
          this.sparks(e.x, e.y, 9, e.look === 'ice' ? '#ffffff' : '#ffe2a0', e.r * 5, 0.3);
          if (e.look === 'bolt') this.bolts.push({ x: e.x, y: e.y, t: 0 });
          if (e.look === 'ice') this.decal(e.x, e.y, e.r * 0.9, 'rgba(225,248,255,0.9)', 2.5);
          else { this.smoke(e.x, e.y, 2, e.r); this.decal(e.x, e.y, e.r * 0.7, 'rgba(40,28,20,0.9)', 2.5); }
          if (e.look === 'rock') {
            this.burst(e.x, e.y, 10, '#8a7a66', e.r * 2.6, 1.0, 0.55, 45);
            this.smoke(e.x, e.y, 3, e.r, '#c9b48f');
            this.shake = Math.max(this.shake, 0.3);
          }
          if (audio) audio.play(e.look === 'bolt' ? 'zap' : e.look === 'rock' ? 'stone' : 'boom');
          break;
        case 'chain':
          this.flashes.push({ pts: e.pts, t: 0, d: 0.16 });
          for (var cp = 1; cp < e.pts.length; cp++) { this.glow(e.pts[cp].x, e.pts[cp].y, 4, '#d9bfff', 0.14); this.sparks(e.pts[cp].x, e.pts[cp].y, 2, '#ffffff', 25, 0.15); }
          if (audio) audio.play('zap');
          break;
        case 'chit':
          this.hurt = Math.min(1, this.hurt + (e.big ? 0.6 : 0.18));
          if (e.big) {
            this.shake = Math.max(this.shake, 0.5);
            var ca = Math.random() * TAU;
            this.burst(Math.cos(ca) * 7, Math.sin(ca) * 7, 8, '#a39c90', 20, 1.0, 0.6, 50);
            this.smoke(Math.cos(ca) * 7, Math.sin(ca) * 7, 2, 5, '#9a948a');
          }
          if (audio) audio.play('thud');
          break;
        case 'melee':
          this.burst(e.x * 0.85, e.y * 0.85, 2, '#d8cfc0', 10, 0.6, 0.25);
          break;
        case 'slam': this.shake = 1; this.rings.push({ x: e.x * 0.5, y: e.y * 0.5, r: 16, t: 0, d: 0.5, color: '#ffffff' }); if (audio) audio.play('slam'); break;
        case 'windup': this.rings.push({ x: e.x, y: e.y, r: e.r, t: 0, d: 1.1, color: '#ff4040', warn: true }); if (audio) audio.play('warn'); break;
        case 'breath': this.burst(e.x * 0.6, e.y * 0.6, 26, '#ff8a3d', 22, 1.3, 0.6); break;
        case 'summon': this.rings.push({ x: e.x, y: e.y, r: 8, t: 0, d: 0.5, color: '#b3ff8a' }); this.burst(e.x, e.y, 16, '#b3ff8a', 16, 0.8, 0.5); break;
        case 'heal': this.rings.push({ x: e.x, y: e.y, r: 13, t: 0, d: 0.4, color: '#ff8fd8' }); break;
        case 'bomb':
          this.shake = 1.2; this.whiteout = 1;
          this.rings.push({ x: 0, y: 0, r: 90, t: 0, d: 0.7, color: '#fff3b0' });
          this.rings.push({ x: 0, y: 0, r: 60, t: 0, d: 0.45, color: '#ff9a3d' });
          this.glow(0, 0, 70, '#fff3b0', 0.5);
          for (var sm = 0; sm < (this.lowFx ? 0 : 16); sm++) { var sa = sm / 16 * TAU, sd = 22 + Math.random() * 25; this.smoke(Math.cos(sa) * sd, Math.sin(sa) * sd, 1, 8, '#7a7470'); }
          this.sparks(0, 0, 40, '#ffe2a0', 90, 0.6);
          if (audio) audio.play('bomb');
          break;
        case 'tap': this.tapFx = { x: e.x, y: e.y, t: 0, d: 0.45 }; if (audio) audio.play('throw'); break;
        case 'revive': this.whiteout = 1; this.rings.push({ x: 0, y: 0, r: 40, t: 0, d: 0.7, color: '#fff3b0' }); this.glow(0, 0, 40, '#fff3b0', 0.6); this.sparks(0, 0, 30, '#fff3b0', 60, 0.7); break;
        case 'phoenix': this.rings.push({ x: 0, y: 0, r: 30, t: 0, d: 0.8, color: '#ff9a3d' }); this.burst(0, 0, 50, '#ffb347', 40, 1.4, 0.8); this.glow(0, 0, 30, '#ffb347', 0.6); break;
        case 'bossdown': this.shake = 1.2; this.whiteout = 0.6; break;
        case 'buy':
          if (e.type === 'w') {
            var p = sim.slotPos(e.slot);
            this.burst(p.x, p.y, e.merged ? 30 : 12, e.merged ? '#ffd34d' : '#ffffff', e.merged ? 26 : 12, 1, 0.6);
            this.glow(p.x, p.y, e.merged ? 12 : 5, e.merged ? '#ffd34d' : '#ffffff', e.merged ? 0.45 : 0.2);
            if (e.merged) {
              this.rings.push({ x: p.x, y: p.y, r: 10, t: 0, d: 0.5, color: '#ffd34d' });
              this.rings.push({ x: p.x, y: p.y, r: 18, t: 0, d: 0.8, color: '#fff3b0' });
              for (var st2 = 0; st2 < (this.lowFx ? 6 : 18); st2++) this.addPart({ x: p.x + (Math.random() - 0.5) * 6, y: p.y + (Math.random() - 0.5) * 4, vx: (Math.random() - 0.5) * 8, vy: -12 - Math.random() * 18, life: 0.7 + Math.random() * 0.5, max: 1.2, color: '#ffd34d', size: 0.9, kind: 'glow' });
              this.label(p.x, p.y - 4, '★'.repeat(e.star || 2) + ' MERGE!', '#ffd34d', true);
            }
          }
          break;
      }
    }
    ev.length = 0;
  };

  // ------------------------------------------------------------------ draw
  P.draw = function (sim, alpha, dt, ui) {
    var c = this.c, s = this.scale, t = (this.time += dt), self = this;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    // camera shake
    var sh = this.shake > 0 ? this.shake * s * 1.2 : 0;
    this.shake = Math.max(0, this.shake - dt * 2.5);
    var ox = sh ? (Math.random() - 0.5) * sh : 0, oy = sh ? (Math.random() - 0.5) * sh : 0;
    // sea
    var g = c.createLinearGradient(0, 0, 0, this.h);
    var T = this.theme;
    g.addColorStop(0, T.sea[0]); g.addColorStop(1, T.sea[1]);
    c.fillStyle = g; c.fillRect(0, 0, this.w, this.h);
    c.save(); c.translate(ox, oy);
    var cx = this.cx, cy = this.cy;
    c.strokeStyle = T.wave; c.lineWidth = Math.max(1, s * 0.4);
    var maxR = Math.hypot(this.w, this.h) / 2 / s;
    for (var k = 0; k < 9; k++) {
      var rr = 66 + ((k * 9 - t * 3) % (maxR - 60) + (maxR - 60)) % (maxR - 60);
      c.beginPath();
      for (var a = 0; a < TAU; a += 0.6) {
        var a2 = a + k * 0.7;
        c.moveTo(cx + Math.cos(a2) * rr * s, cy + Math.sin(a2) * rr * s);
        c.arc(cx, cy, rr * s, a2, a2 + 0.25);
      }
      c.stroke();
    }
    // island
    var is = this.islandSize;
    c.drawImage(this.islandCv, cx - is / 2, cy - is / 2, is, is);
    // shore foam
    c.strokeStyle = T.foam; c.lineWidth = Math.max(1, s * 0.7);
    c.setLineDash([s * 3, s * 2]); c.lineDashOffset = -t * s * 2;
    c.beginPath(); c.arc(cx, cy, (ISLAND + 2.6 + Math.sin(t * 1.3) * 0.6) * s, 0, TAU); c.stroke();
    c.setLineDash([]);
    // ground marks: splats and scorch, fading out
    for (var dc = this.decals.length - 1; dc >= 0; dc--) {
      var dl = this.decals[dc]; dl.t += dt;
      if (dl.t > dl.d) { this.decals.splice(dc, 1); continue; }
      c.globalAlpha = 0.32 * Math.min(1, (dl.d - dl.t) / 1.2) * Math.min(1, dl.t * 12);
      c.fillStyle = dl.color; c.beginPath();
      for (var bb = 0; bb < dl.b.length; bb += 3) { var bpx = cx + (dl.x + dl.b[bb]) * s, bpy = cy + (dl.y + dl.b[bb + 1]) * s; c.moveTo(bpx + dl.b[bb + 2] * s, bpy); c.arc(bpx, bpy, dl.b[bb + 2] * s, 0, TAU); }
      c.fill();
    }
    c.globalAlpha = 1;

    // mines
    for (var i = 0; i < sim.mines.length; i++) {
      var m = sim.mines[i], mp = this.toScreen(m.x, m.y);
      c.fillStyle = '#3d3d46'; c.beginPath(); c.arc(mp.x, mp.y, s * 1.3, 0, TAU); c.fill();
      c.fillStyle = (Math.sin(t * 8 + i) > 0 || m.arm > 0) ? '#ff4d4d' : '#7a2020'; c.beginPath(); c.arc(mp.x, mp.y, s * 0.5, 0, TAU); c.fill();
    }
    // strike telegraphs
    for (i = 0; i < sim.strikes.length; i++) {
      var st = sim.strikes[i], sp = this.toScreen(st.x, st.y), k2 = 1 - st.t / st.t0;
      c.strokeStyle = st.kind === 'bolt' ? 'rgba(226,201,255,0.9)' : st.kind === 'tap' ? 'rgba(255,255,255,0.85)' : 'rgba(255,90,40,0.9)';
      c.lineWidth = Math.max(1, s * 0.35);
      c.beginPath(); c.arc(sp.x, sp.y, st.r * s * (1.25 - k2 * 0.25), 0, TAU); c.stroke();
      c.globalAlpha = 0.18 + 0.2 * k2; c.fillStyle = c.strokeStyle; c.beginPath(); c.arc(sp.x, sp.y, st.r * s * k2, 0, TAU); c.fill(); c.globalAlpha = 1;
      if (st.kind === 'meteor') { var fall = (1 - k2) * 40 * s; c.fillStyle = '#6e5a4e'; c.beginPath(); c.arc(sp.x + fall * 0.5, sp.y - fall, s * 2.2, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,140,60,0.7)'; c.beginPath(); c.arc(sp.x + fall * 0.5 + s, sp.y - fall - s * 1.5, s * 1.6, 0, TAU); c.fill(); }
      if (st.kind === 'tap') { var hgt = Math.sin(k2 * Math.PI) * 14 * s, px = cx + st.x * s * k2, py = cy + st.y * s * k2 - hgt; c.fillStyle = '#8f8476'; c.beginPath(); c.arc(px, py, s * 1.5, 0, TAU); c.fill(); c.strokeStyle = '#3a2f28'; c.lineWidth = 1; c.stroke(); }
    }
    // auras (blizzard) and cones
    for (i = 0; i < sim.weapons.length; i++) {
      var w = sim.weapons[i], wd = D.W[w.id];
      if (wd.kind === 'aura' && sim.phase === 'fight') {
        var ar = sim.weaponRange(w) * s;
        c.fillStyle = 'rgba(180,235,255,0.10)'; c.beginPath(); c.arc(cx, cy, ar, 0, TAU); c.fill();
        c.strokeStyle = 'rgba(200,245,255,0.35)'; c.lineWidth = Math.max(1, s * 0.3); c.setLineDash([s * 2, s * 3]); c.lineDashOffset = t * s * 6;
        c.beginPath(); c.arc(cx, cy, ar, 0, TAU); c.stroke(); c.setLineDash([]);
        if (!this.lowFx && Math.random() < 0.7) { var sa = Math.random() * TAU, sd = 8 + Math.random() * (ar / s - 8); this.addPart({ x: Math.cos(sa) * sd, y: Math.sin(sa) * sd, vx: -Math.sin(sa) * 14, vy: Math.cos(sa) * 14, life: 0.7, max: 0.7, color: '#ffffff', size: 0.5 }); }
      }
      if (wd.kind === 'cone' && sim.t - w.last < 0.25 && w.coneA != null) {
        for (var q = 0; q < (this.lowFx ? 1 : 3); q++) {
          var ca = w.coneA + (Math.random() - 0.5) * w.coneHalf * 2, sp2 = 30 + Math.random() * 20;
          this.addPart({ x: Math.cos(ca) * 5, y: Math.sin(ca) * 5, vx: Math.cos(ca) * sp2, vy: Math.sin(ca) * sp2, life: (w.coneR - 5) / sp2, max: (w.coneR - 5) / sp2, nodrag: true, color: Math.random() < 0.5 ? '#ff7a3d' : '#ffcf5a', size: 1.3, fade: true, grow: 2 });
        }
      }
    }

    // enemies (y-sorted)
    var list = sim.enemies.slice().sort(function (p, q) { return p.y - q.y; });
    for (i = 0; i < list.length; i++) {
      var e = list[i];
      var ex = e.px + (e.x - e.px) * alpha, ey = e.py + (e.y - e.py) * alpha;
      var p = this.toScreen(ex, ey);
      if (p.x < -40 || p.y < -40 || p.x > this.w + 40 || p.y > this.h + 40) continue;
      Art.enemy(c, e, p.x, p.y, s, t, this.dpr);
      if (!e.boss && e.hp < e.maxHp) {
        var bw = e.r * s * 2, bh = Math.max(2, s * 0.45), by = p.y - e.r * s * (e.flyer ? 2.4 : 1.6);
        c.fillStyle = 'rgba(0,0,0,0.55)'; c.fillRect(p.x - bw / 2, by, bw, bh);
        c.fillStyle = e.elite ? '#ffd34d' : '#ff4d4d'; c.fillRect(p.x - bw / 2, by, bw * Math.max(0, e.hp / e.maxHp), bh);
      }
    }

    // castle
    this.drawCastle(sim, t);

    // orbiting weapons
    for (i = 0; i < sim.weapons.length; i++) {
      var ow = sim.weapons[i], od = D.W[ow.id];
      if (od.kind !== 'orbit' || !ow.orbN) continue;
      for (var j = 0; j < ow.orbN; j++) {
        var oa = ow.ang + j * TAU / ow.orbN, opx = cx + Math.cos(oa) * ow.orbR * s, opy = cy + Math.sin(oa) * ow.orbR * s;
        if (ow.id === 'blades') {
          c.save(); c.translate(opx, opy); c.rotate(t * 20);
          c.fillStyle = '#d7dde3'; c.strokeStyle = '#2b1d14'; c.lineWidth = 1;
          c.beginPath(); for (var z = 0; z < 8; z++) { var za = z * TAU / 8, zr = z % 2 ? s * 1.1 : s * 2; c.lineTo(Math.cos(za) * zr, Math.sin(za) * zr); } c.closePath(); c.fill(); c.stroke();
          c.restore();
        } else {
          c.fillStyle = 'rgba(255,140,60,0.35)'; c.beginPath(); c.arc(opx, opy, s * 2.6, 0, TAU); c.fill();
          c.fillStyle = '#ff6b3d'; c.beginPath(); c.arc(opx, opy, s * 1.6, 0, TAU); c.fill();
          c.fillStyle = '#ffd36b'; c.beginPath(); c.arc(opx - s * 0.4, opy - s * 0.4, s * 0.7, 0, TAU); c.fill();
          if (!this.lowFx && Math.random() < 0.5) this.addPart({ x: (opx - cx) / s, y: (opy - cy) / s, vx: 0, vy: -6, life: 0.3, max: 0.3, color: '#ffb347', size: 0.8 });
        }
      }
    }

    // projectiles
    for (i = 0; i < sim.projs.length; i++) {
      var pr = sim.projs[i];
      var prx = pr.px + (pr.x - pr.px) * alpha, pry = pr.py + (pr.y - pr.py) * alpha;
      var pp = this.toScreen(prx, pry);
      this.drawProj(pr, pp, s, t);
    }
    for (i = 0; i < sim.eprojs.length; i++) {
      var ep = sim.eprojs[i], epp = this.toScreen(ep.px + (ep.x - ep.px) * alpha, ep.py + (ep.y - ep.py) * alpha);
      var ecol = ep.look === 'magic' ? '#ff6fe0' : ep.look === 'fire' ? '#ff7a3d' : ep.look === 'rock' ? '#8d8f94' : '#ff5050';
      c.fillStyle = ecol; c.beginPath(); c.arc(epp.x, epp.y, s * (ep.big ? 1.8 : 0.7), 0, TAU); c.fill();
      c.strokeStyle = 'rgba(0,0,0,0.5)'; c.lineWidth = 1; c.stroke();
    }
    // novas
    for (i = 0; i < sim.novas.length; i++) {
      var nv = sim.novas[i]; if (nv.r <= 0) continue;
      var ncol = nv.fam === 'frost' ? '180,240,255' : nv.fam === 'fire' ? '255,130,60' : '210,170,255';
      c.strokeStyle = 'rgba(' + ncol + ',' + (0.9 * (1 - nv.r / nv.max) + 0.1) + ')';
      c.lineWidth = Math.max(2, s * 1.6);
      c.beginPath(); c.arc(cx, cy, nv.r * s, 0, TAU); c.stroke();
    }
    // chain lightning
    for (i = this.flashes.length - 1; i >= 0; i--) {
      var fl = this.flashes[i]; fl.t += dt;
      if (fl.t > fl.d) { this.flashes.splice(i, 1); continue; }
      c.globalAlpha = 1 - fl.t / fl.d;
      for (var pass = 0; pass < 2; pass++) {
        c.strokeStyle = pass ? '#ffffff' : '#c79bff'; c.lineWidth = pass ? Math.max(1, s * 0.3) : Math.max(2, s * 0.9);
        c.beginPath();
        for (var n = 0; n < fl.pts.length; n++) {
          var fp = this.toScreen(fl.pts[n].x, fl.pts[n].y);
          if (n === 0) c.moveTo(fp.x, fp.y);
          else { var prev = this.toScreen(fl.pts[n - 1].x, fl.pts[n - 1].y); c.lineTo((prev.x + fp.x) / 2 + (Math.random() - 0.5) * s * 3, (prev.y + fp.y) / 2 + (Math.random() - 0.5) * s * 3); c.lineTo(fp.x, fp.y); }
        }
        c.stroke();
      }
      c.globalAlpha = 1;
    }
    // lightning bolts from the sky
    for (i = this.bolts.length - 1; i >= 0; i--) {
      var bo = this.bolts[i]; bo.t += dt;
      if (bo.t > 0.18) { this.bolts.splice(i, 1); continue; }
      var bp = this.toScreen(bo.x, bo.y);
      c.globalAlpha = 1 - bo.t / 0.18; c.strokeStyle = '#ffffff'; c.lineWidth = Math.max(2, s * 0.8);
      c.beginPath(); c.moveTo(bp.x + s * 6, bp.y - s * 40);
      for (var bz = 1; bz <= 6; bz++) c.lineTo(bp.x + (Math.random() - 0.5) * s * 5 + s * 6 * (1 - bz / 6), bp.y - s * 40 + bz * s * 40 / 6);
      c.stroke(); c.globalAlpha = 1;
    }
    // rings
    for (i = this.rings.length - 1; i >= 0; i--) {
      var rg = this.rings[i]; rg.t += dt;
      if (rg.t > rg.d) { this.rings.splice(i, 1); continue; }
      var kk = rg.t / rg.d, rp = this.toScreen(rg.x, rg.y);
      if (rg.warn) {
        c.globalAlpha = 0.25 + 0.25 * Math.sin(t * 20); c.fillStyle = rg.color;
        c.beginPath(); c.arc(rp.x, rp.y, rg.r * s, 0, TAU); c.fill();
        c.globalAlpha = 0.9; c.strokeStyle = rg.color; c.lineWidth = Math.max(2, s * 0.5);
        c.beginPath(); c.arc(rp.x, rp.y, rg.r * s * (1 - kk), 0, TAU); c.stroke();
      } else {
        c.globalAlpha = 1 - kk; c.strokeStyle = rg.color; c.lineWidth = Math.max(2, s * (1.4 - kk));
        c.beginPath(); c.arc(rp.x, rp.y, rg.r * s * (0.3 + 0.8 * kk), 0, TAU); c.stroke();
        c.globalAlpha = (1 - kk) * 0.35; c.fillStyle = rg.color; c.beginPath(); c.arc(rp.x, rp.y, rg.r * s * (0.3 + 0.7 * kk), 0, TAU); c.fill();
      }
      c.globalAlpha = 1;
    }
    // particles: pass 1 moves everything and draws the normal ones (squares, smoke); pass 2 draws glow + streaks additively
    var anyAdd = false;
    for (i = this.parts.length - 1; i >= 0; i--) {
      var pa = this.parts[i]; pa.life -= dt;
      if (pa.life <= 0) { this.parts[i] = this.parts[this.parts.length - 1]; this.parts.pop(); continue; }
      pa.x += pa.vx * dt; pa.y += pa.vy * dt; pa.vy += (pa.grav || 0) * dt; if (!pa.nodrag) { var dg = Math.pow(0.96, dt * 60); pa.vx *= dg; pa.vy *= dg; }
      if (pa.kind === 'glow' || pa.kind === 'streak') { anyAdd = true; continue; }
      var lk = pa.life / pa.max, psz = pa.size * s * (pa.grow ? 1 + (1 - lk) * pa.grow : lk);
      var ppp = this.toScreen(pa.x, pa.y);
      if (pa.kind === 'smoke') {
        c.globalAlpha = 0.2 * lk; c.fillStyle = pa.color;
        c.beginPath(); c.arc(ppp.x, ppp.y, psz, 0, TAU); c.fill();
        continue;
      }
      c.globalAlpha = pa.fade ? lk : Math.min(1, lk * 2);
      c.fillStyle = pa.color; c.fillRect(ppp.x - psz / 2, ppp.y - psz / 2, psz, psz);
    }
    c.globalAlpha = 1;
    if (anyAdd || this.glows.length) {
      c.globalCompositeOperation = 'lighter';
      for (i = this.glows.length - 1; i >= 0; i--) {
        var gl = this.glows[i]; gl.t += dt;
        if (gl.t > gl.d) { this.glows.splice(i, 1); continue; }
        var gk = gl.t / gl.d, gp = this.toScreen(gl.x, gl.y), gr = Math.max(2, gl.r * s * (0.6 + 0.5 * gk));
        var gg2 = c.createRadialGradient(gp.x, gp.y, 0, gp.x, gp.y, gr);
        gg2.addColorStop(0, 'rgba(255,255,255,' + (0.85 * (1 - gk)) + ')'); gg2.addColorStop(0.35, gl.color); gg2.addColorStop(1, 'rgba(0,0,0,0)');
        c.globalAlpha = 1 - gk; c.fillStyle = gg2; c.beginPath(); c.arc(gp.x, gp.y, gr, 0, TAU); c.fill();
      }
      for (i = 0; i < this.parts.length; i++) {
        var pg = this.parts[i];
        if (pg.kind !== 'glow' && pg.kind !== 'streak') continue;
        var lg = pg.life / pg.max, gpp = this.toScreen(pg.x, pg.y);
        c.globalAlpha = Math.min(1, lg * 1.6);
        if (pg.kind === 'streak') {
          c.strokeStyle = pg.color; c.lineWidth = Math.max(1, pg.size * s * 0.7);
          c.beginPath(); c.moveTo(gpp.x, gpp.y); c.lineTo(gpp.x - pg.vx * s * 0.035, gpp.y - pg.vy * s * 0.035); c.stroke();
        } else {
          c.fillStyle = pg.color; c.beginPath(); c.arc(gpp.x, gpp.y, Math.max(1, pg.size * s * (0.5 + lg * 0.5)), 0, TAU); c.fill();
        }
      }
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    }
    // balloon
    if (sim.balloon) {
      var bl = sim.balloon, blp = this.toScreen(bl.px + (bl.x - bl.px) * alpha, bl.py + (bl.y - bl.py) * alpha);
      var bob = Math.sin(t * 3) * s;
      c.fillStyle = 'rgba(0,0,0,0.2)'; c.beginPath(); c.ellipse(blp.x + s * 6, blp.y + s * 10, s * 4, s * 1.5, 0, 0, TAU); c.fill();
      Art.drawIcon(c, { type: 'glyph', id: 'balloon' }, blp.x - s * 6, blp.y - s * 8 + bob, s * 12);
      c.strokeStyle = 'rgba(255,255,255,' + (0.5 + 0.5 * Math.sin(t * 6)) + ')'; c.lineWidth = 2;
      c.beginPath(); c.arc(blp.x, blp.y - s * 2 + bob, s * 8.5, 0, TAU); c.stroke();
    }
    // tap reticle
    if (this.tapFx) {
      var tf = this.tapFx; tf.t += dt; if (tf.t > tf.d) this.tapFx = null;
    }
    // floating numbers
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (i = this.nums.length - 1; i >= 0; i--) {
      var nm = this.nums[i]; nm.t += dt;
      if (nm.t > 0.8) { this.nums.splice(i, 1); continue; }
      var np = this.toScreen(nm.x, nm.y - nm.t * 8);
      var fs = Math.max(10, s * (nm.crit ? 4.2 : 3)) * (nm.t < 0.12 ? 1 + (0.12 - nm.t) * (nm.crit ? 8 : 5) : 1);
      c.globalAlpha = nm.t > 0.55 ? (0.8 - nm.t) / 0.25 : 1;
      c.font = '900 ' + fs + 'px system-ui, sans-serif';
      c.save(); c.translate(np.x, np.y); if (nm.crit) c.rotate(nm.rot || 0);
      c.lineWidth = 3; c.strokeStyle = '#2b1d14'; var txt = fmtNum(nm.v) + (nm.crit ? '!' : '');
      c.strokeText(txt, 0, 0); c.fillStyle = nm.crit ? '#ffd34d' : '#ffffff'; c.fillText(txt, 0, 0);
      c.restore();
    }
    for (i = this.labels.length - 1; i >= 0; i--) {
      var lb = this.labels[i], ld = lb.big ? 1.3 : 0.9; lb.t += dt;
      if (lb.t > ld) { this.labels.splice(i, 1); continue; }
      var lp = this.toScreen(lb.x, lb.y - lb.t * 6);
      c.globalAlpha = lb.t > ld - 0.3 ? (ld - lb.t) / 0.3 : 1;
      var lfs = Math.max(lb.big ? 13 : 9, s * (lb.big ? 3.6 : 2.4)) * (lb.big && lb.t < 0.15 ? 1 + (0.15 - lb.t) * 4 : 1);
      c.font = '900 ' + lfs + 'px system-ui, sans-serif';
      c.lineWidth = lb.big ? 4 : 3; c.strokeStyle = '#2b1d14';
      c.strokeText(lb.text, lp.x, lp.y); c.fillStyle = lb.color; c.fillText(lb.text, lp.x, lp.y);
    }
    c.globalAlpha = 1;
    c.restore();
    // coins fly to the HUD gold counter (screen space)
    for (i = this.coins.length - 1; i >= 0; i--) {
      var co = this.coins[i]; co.t += dt;
      var k3 = Math.min(1, co.t / co.d), start = this.toScreen(co.x, co.y);
      var ease = k3 * k3, tx = this.coinTarget.x, ty = this.coinTarget.y;
      var qx = start.x + (tx - start.x) * ease, qy = start.y + (ty - start.y) * ease - Math.sin(k3 * Math.PI) * 30;
      c.fillStyle = '#ffcc33'; c.strokeStyle = '#8a5a00'; c.lineWidth = 1.5;
      c.beginPath(); c.arc(qx, qy, 4.5, 0, TAU); c.fill(); c.stroke();
      if (k3 >= 1) { this.coins.splice(i, 1); if (ui) ui.coinArrived(); }
    }
    // hurt vignette + whiteout
    if (this.hurt > 0) {
      var vg = c.createRadialGradient(this.w / 2, this.h / 2, Math.min(this.w, this.h) * 0.3, this.w / 2, this.h / 2, Math.max(this.w, this.h) * 0.7);
      vg.addColorStop(0, 'rgba(255,0,0,0)'); vg.addColorStop(1, 'rgba(255,0,0,' + (0.45 * this.hurt) + ')');
      c.fillStyle = vg; c.fillRect(0, 0, this.w, this.h);
      this.hurt = Math.max(0, this.hurt - dt * 1.8);
    }
    var lowHp = sim.castle.hp / sim.castle.maxHp;
    if (lowHp < 0.3 && !sim.dead && sim.phase === 'fight') {
      var pulse = (0.3 - lowHp) / 0.3 * (0.5 + 0.5 * Math.sin(t * 6));
      c.strokeStyle = 'rgba(255,40,40,' + (0.5 * pulse) + ')'; c.lineWidth = 14; c.strokeRect(0, 0, this.w, this.h);
    }
    if (this.whiteout > 0) { c.fillStyle = 'rgba(255,250,230,' + this.whiteout * 0.8 + ')'; c.fillRect(0, 0, this.w, this.h); this.whiteout = Math.max(0, this.whiteout - dt * 2); }
  };

  P.drawProj = function (pr, p, s, t) {
    var c = this.c, a = pr.a || 0, look = pr.look;
    if (pr.kind === 'lob') {
      var h = Math.sin(pr.k * Math.PI) * 18 * s;
      c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.ellipse(p.x, p.y, s * 1.6, s * 0.8, 0, 0, TAU); c.fill();
      c.fillStyle = '#2a2a30'; c.beginPath(); c.arc(p.x, p.y - h, s * (1.6 + Math.sin(pr.k * Math.PI) * 0.6), 0, TAU); c.fill();
      c.fillStyle = '#5a5a66'; c.beginPath(); c.arc(p.x - s * 0.4, p.y - h - s * 0.4, s * 0.6, 0, TAU); c.fill();
      return;
    }
    c.save(); c.translate(p.x, p.y); c.rotate(a);
    // motion trail behind fast projectiles
    var trail = TRAIL[look];
    if (trail && !this.lowFx) {
      var tg = c.createLinearGradient(-s * trail[1], 0, 0, 0);
      tg.addColorStop(0, 'rgba(255,255,255,0)'); tg.addColorStop(1, trail[0]);
      c.strokeStyle = tg; c.lineWidth = Math.max(1.5, s * trail[2]); c.lineCap = 'round';
      c.beginPath(); c.moveTo(-s * trail[1], 0); c.lineTo(0, 0); c.stroke(); c.lineCap = 'butt';
    }
    if (look === 'cannon' && !this.lowFx && Math.random() < 0.1) this.addPart({ x: (p.x - this.cx) / s, y: (p.y - this.cy) / s, vx: 0, vy: -2, life: 0.4, max: 0.4, color: '#8a8590', size: 0.8, kind: 'smoke', grow: 1.2 });
    switch (look) {
      case 'longbow': case 'volley':
        c.strokeStyle = '#3a2412'; c.lineWidth = Math.max(1, s * 0.35); c.beginPath(); c.moveTo(-s * 2.4, 0); c.lineTo(s * 1.2, 0); c.stroke();
        c.fillStyle = '#e8e8e8'; c.beginPath(); c.moveTo(s * 1.8, 0); c.lineTo(s * 0.8, -s * 0.6); c.lineTo(s * 0.8, s * 0.6); c.fill(); break;
      case 'crossbow':
        c.strokeStyle = '#3a2412'; c.lineWidth = Math.max(1.5, s * 0.55); c.beginPath(); c.moveTo(-s * 2.2, 0); c.lineTo(s * 1.4, 0); c.stroke();
        c.fillStyle = '#cfd6dc'; c.beginPath(); c.moveTo(s * 2.2, 0); c.lineTo(s * 1, -s * 0.8); c.lineTo(s * 1, s * 0.8); c.fill(); break;
      case 'ballista': case 'skylance':
        c.fillStyle = look === 'skylance' ? 'rgba(255,240,170,0.45)' : 'rgba(255,255,255,0.25)'; c.fillRect(-s * 7, -s * 0.9, s * 7, s * 1.8);
        c.strokeStyle = look === 'skylance' ? '#ffd34d' : '#6b4423'; c.lineWidth = Math.max(2, s * 0.8); c.beginPath(); c.moveTo(-s * 3.5, 0); c.lineTo(s * 2, 0); c.stroke();
        c.fillStyle = '#eeeeee'; c.beginPath(); c.moveTo(s * 3.2, 0); c.lineTo(s * 1.4, -s * 1.1); c.lineTo(s * 1.4, s * 1.1); c.fill(); break;
      case 'shard':
        c.fillStyle = '#bff1ff'; c.strokeStyle = '#2a7fa0'; c.lineWidth = 1;
        c.beginPath(); c.moveTo(s * 1.6, 0); c.lineTo(0, -s * 0.7); c.lineTo(-s * 1.6, 0); c.lineTo(0, s * 0.7); c.closePath(); c.fill(); c.stroke(); break;
      case 'firebolt':
        c.fillStyle = 'rgba(255,120,40,0.35)'; c.beginPath(); c.arc(-s * 1, 0, s * 2, 0, TAU); c.fill();
        c.fillStyle = '#ff6b3d'; c.beginPath(); c.arc(0, 0, s * 1.3, 0, TAU); c.fill();
        c.fillStyle = '#ffe08a'; c.beginPath(); c.arc(s * 0.3, 0, s * 0.6, 0, TAU); c.fill();
        if (!this.lowFx && Math.random() < 0.6) { c.restore(); this.addPart({ x: (p.x - this.cx) / s, y: (p.y - this.cy) / s, vx: (Math.random() - 0.5) * 4, vy: (Math.random() - 0.5) * 4, life: 0.25, max: 0.25, color: '#ffb347', size: 0.9 }); return; }
        break;
      case 'cannon':
        c.fillStyle = '#2a2a30'; c.beginPath(); c.arc(0, 0, s * 1.3, 0, TAU); c.fill();
        c.fillStyle = '#6a6a78'; c.beginPath(); c.arc(-s * 0.35, -s * 0.35, s * 0.45, 0, TAU); c.fill(); break;
      default:
        c.fillStyle = '#ffffff'; c.beginPath(); c.arc(0, 0, s * 0.8, 0, TAU); c.fill();
    }
    c.restore();
  };

  P.drawCastle = function (sim, t) {
    var c = this.c, s = this.scale, cx = this.cx, cy = this.cy, cs = sim.castle;
    var hit = cs.hitT > 0;
    // stone wall, courtyard and roofed keep: baked once per scale (see Art.castleSprite)
    var spr = Art.castleSprite(s, this.dpr);
    c.drawImage(spr.cv, cx - spr.ox, cy - spr.oy, spr.w, spr.h);
    if (hit) { c.fillStyle = 'rgba(255,80,60,0.32)'; c.beginPath(); c.arc(cx, cy, 7.6 * s, 0, TAU); c.fill(); }
    // invulnerability shimmer
    if (cs.invuln > 0) { c.strokeStyle = 'rgba(255,240,170,' + (0.5 + 0.4 * Math.sin(t * 12)) + ')'; c.lineWidth = s; c.beginPath(); c.arc(cx, cy, s * 9.5, 0, TAU); c.stroke(); }
    // turrets on the wall
    var n = sim.weapons.length;
    for (var i = 0; i < n; i++) {
      var w = sim.weapons[i], p = sim.slotPos(i), d = D.W[w.id];
      var tgt = sim.nearestInRange(sim.weaponRange(w));
      var aim = tgt ? Math.atan2(tgt.y - p.y, tgt.x - p.x) : Math.atan2(p.y, p.x);
      if (d.kind === 'cone' && w.coneA != null) aim = w.coneA;
      Art.turret(c, w.id, w.copies, cx + p.x * s, cy + p.y * s, s, aim, sim.t - w.last, t, this.dpr);
      // muzzle flash right after a shot (only for weapons that fire from the turret)
      var since = sim.t - w.last;
      if (since >= 0 && since < 0.07 && MUZZLE[d.kind]) {
        var mx = cx + (p.x + Math.cos(aim) * 2.6) * s, my = cy + (p.y + Math.sin(aim) * 2.6) * s, mk = 1 - since / 0.07;
        c.globalCompositeOperation = 'lighter';
        var mg = c.createRadialGradient(mx, my, 0, mx, my, s * 2.6);
        mg.addColorStop(0, 'rgba(255,255,255,' + (0.9 * mk) + ')'); mg.addColorStop(0.4, FAM_FX[d.family] || '#ffffff'); mg.addColorStop(1, 'rgba(0,0,0,0)');
        c.globalAlpha = mk; c.fillStyle = mg; c.beginPath(); c.arc(mx, my, s * 2.6, 0, TAU); c.fill();
        c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
      }
    }
    // flag on the roof tip, drawn last so the towers never hide it
    var fx = cx + Art.CASTLE_TIP.x * s, fy = cy + Art.CASTLE_TIP.y * s;
    c.strokeStyle = '#3a2a1c'; c.lineWidth = Math.max(1, s * 0.25); c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx, fy - s * 3.4); c.stroke();
    Art.castleFinial(c, fx, fy, s);
    c.fillStyle = '#ff4d6d'; c.beginPath(); c.moveTo(fx, fy - s * 3.4);
    for (var k = 0; k <= 6; k++) c.lineTo(fx + k * s * 0.45, fy - s * 3.4 + Math.sin(t * 6 - k * 0.8) * s * 0.3 + (k === 6 ? s * 0.7 : 0));
    c.lineTo(fx, fy - s * 2.1); c.closePath(); c.fill(); c.lineWidth = Math.max(1, s * 0.15); c.stroke();
  };

  var MUZZLE = { single: 1, pierce: 1, fan: 1, splash: 1, chain: 1, cone: 1 };
  // look -> [colour, length in world units, width]
  var TRAIL = {
    longbow: ['rgba(255,245,210,0.55)', 5, 0.35], volley: ['rgba(255,245,210,0.5)', 4, 0.3], crossbow: ['rgba(230,240,255,0.55)', 5, 0.4],
    ballista: ['rgba(255,255,255,0.45)', 8, 0.7], skylance: ['rgba(255,225,120,0.6)', 10, 0.9],
    shard: ['rgba(190,240,255,0.6)', 6, 0.6], firebolt: ['rgba(255,140,60,0.55)', 5, 1.1]
  };
  function fmtNum(v) {
    if (v >= 1e6) return (v / 1e6).toFixed(1) + 'M';
    if (v >= 1e4) return Math.round(v / 1e3) + 'k';
    if (v >= 1e3) return (v / 1e3).toFixed(1) + 'k';
    return Math.round(v) + '';
  }
  R.fmtNum = fmtNum;
  CF.Renderer = R;
})(window);
