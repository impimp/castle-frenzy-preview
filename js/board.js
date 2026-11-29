/* Castle Frenzy — leaderboard ("Hall of Heroes").
   Local: the player's 10 best runs mixed with fictional LEGEND knights (clearly tagged) to climb past. Works offline.
   Names: picked from preset word lists (no free text: Poki is a kids' platform and forbids unfiltered names).
   Global (optional): Poki AUDS (developers.poki.com/guide/auds), only usable once the game is live on Poki.
   It stays off until a build sets window.CF_AUDS_GAME = '<poki game id>' (and only runs on the Poki provider). Untested. */
(function (G) {
  'use strict';
  var CF = G.CF, S = CF.Save;
  var B = CF.Board = {};

  B.ADJ = ['Brave', 'Swift', 'Mighty', 'Clever', 'Lucky', 'Jolly', 'Bold', 'Noble', 'Sneaky', 'Fierce', 'Golden', 'Iron',
    'Stormy', 'Frosty', 'Fiery', 'Happy', 'Royal', 'Wild', 'Tiny', 'Grand', 'Silver', 'Dizzy', 'Mossy', 'Rusty'];
  B.NOUN = ['Knight', 'Archer', 'Dragon', 'Otter', 'Badger', 'Falcon', 'Wizard', 'Bear', 'Fox', 'Squire', 'Baron', 'Paladin',
    'Griffin', 'Tortoise', 'Wolf', 'Owl', 'Pirate', 'Duke', 'Hedgehog', 'Lion', 'Goose', 'Yeti', 'Pancake', 'Turnip'];
  B.randomName = function () {
    return B.ADJ[(Math.random() * B.ADJ.length) | 0] + ' ' + B.NOUN[(Math.random() * B.NOUN.length) | 0];
  };
  B.name = function () {
    if (!S.data.pname) { S.data.pname = B.randomName(); S.save(); }
    return S.data.pname;
  };
  B.rename = function () { S.data.pname = B.randomName(); S.save(); return S.data.pname; };

  // Fictional champions, spaced so a new player passes the first ones in a few runs and the top ones need the meta grind.
  // lv: island. The Hall ranks by wave x island difficulty.
  B.LEGENDS = [
    { name: 'Squire Pip', wave: 5, kills: 120 }, { name: 'Old Grizzle', wave: 7, kills: 190 },
    { name: 'Dame Clover', wave: 9, kills: 260 }, { name: 'Sir Bramble', wave: 11, kills: 340 },
    { name: 'Lady Ember', wave: 13, kills: 420 }, { name: 'Baron Ash', wave: 17, kills: 560 },
    { name: 'Captain Gull', wave: 21, kills: 760 }, { name: 'The Iron Duke', wave: 25, kills: 960 },
    { name: 'Queen Marigold', wave: 30, kills: 1250, won: true },
    { name: 'Sir Thunderbeard', lv: 2, wave: 22, kills: 900 }, { name: 'Frost Queen Ilsa', lv: 2, wave: 30, kills: 1300, won: true },
    { name: 'Lady Sandstorm', lv: 3, wave: 30, kills: 1350, won: true }, { name: 'The Kraken Slayer', lv: 4, wave: 30, kills: 1400, won: true },
    { name: 'The Dragon Queen', lv: 5, wave: 30, kills: 1500, won: true }
  ];
  // score: wave weighted by the island's difficulty (its gem multiplier), so a deep run on an easy island can still rank high
  function score(r) { var L = CF.DATA.LEVELS[(r.lv || 1) - 1] || CF.DATA.LEVELS[0]; return r.wave * L.gems + (r.won ? 0.5 : 0); }
  function better(a, b) { return score(b) - score(a) || b.kills - a.kills || (a.d || 0) - (b.d || 0); }

  // Records a finished run. Returns { rank, entered, total } for the Hall (own runs + legends).
  B.record = function (su) {
    var e = { lv: su.level || 1, wave: su.round, kills: su.kills, time: Math.round(su.time), won: !!su.won, d: Date.now() };
    var list = (S.data.board || []).slice();
    list.push(e); list.sort(better);
    var entered = list.indexOf(e) < 10;
    S.data.board = list.slice(0, 10);
    S.save();
    var hall = B.hall(), rank = 0;
    for (var i = 0; i < hall.length; i++) if (hall[i].e === e) { rank = i + 1; break; }
    return { rank: entered ? rank : 0, entered: entered, total: hall.length };
  };
  // Combined, sorted list: { name, wave, kills, won, legend, you, e }.
  B.hall = function () {
    var me = B.name(), rows = [];
    (S.data.board || []).forEach(function (e) { rows.push({ name: me, lv: e.lv || 1, wave: e.wave, kills: e.kills, won: e.won, you: true, d: e.d, e: e }); });
    B.LEGENDS.forEach(function (l) { rows.push({ name: l.name, lv: l.lv || 1, wave: l.wave, kills: l.kills, won: !!l.won, legend: true, d: 0 }); });
    rows.sort(better);
    return rows;
  };

  // ---------------------------------------------------------------- global (Poki AUDS), off by default
  var AUDS = 'https://auds.poki.io/v0/';
  B.globalOn = function () { return !!G.CF_AUDS_GAME && CF.Ads && CF.Ads.name === 'poki' && typeof fetch === 'function'; };
  B.submitGlobal = function (su) {
    if (!B.globalOn() || !su || su.round < 3) return Promise.resolve(false);
    var body = { data: {}, values: { name: B.name(), lv: su.level || 1, wave: su.round, kills: su.kills, score: (su.level || 1) * 1e8 + su.round * 100000 + su.kills } };
    return fetch(AUDS + encodeURIComponent(G.CF_AUDS_GAME) + '/userdata/hall', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    }).then(function (r) { return r.ok; }).catch(function () { return false; });
  };
  B.fetchGlobal = function () {
    if (!B.globalOn()) return Promise.resolve(null);
    return fetch(AUDS + encodeURIComponent(G.CF_AUDS_GAME) + '/userdata/hall?sort=-score&limit=50')
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        var items = j && (j.items || j.data || j.results || (Array.isArray(j) ? j : null));
        if (!items) return null;
        return items.map(function (it) {
          var v = it.values || it;
          var nm = String(v.name || '');
          // only names built from our own word lists are shown (no unfiltered text from the network)
          var parts = nm.split(' ');
          if (parts.length !== 2 || B.ADJ.indexOf(parts[0]) < 0 || B.NOUN.indexOf(parts[1]) < 0) nm = 'Unknown Knight';
          return { name: nm, lv: +v.lv || 1, wave: +v.wave || 0, kills: +v.kills || 0 };
        });
      }).catch(function () { return null; });
  };
})(window);
