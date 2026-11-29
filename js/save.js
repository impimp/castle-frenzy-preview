/* Castle Frenzy — save data. localStorage by default (wrapped: private windows and blocked storage just play without saving).
   On CrazyGames the SDK's Data module (same API as localStorage, synced to the player's account) is plugged in as S.cloud;
   an older localStorage save is migrated into it the first time. */
(function (G) {
  'use strict';
  var CF = G.CF, KEY = 'castlefrenzy_v1';
  function fresh() {
    return { v: 1, gems: 0, meta: {}, unlocked: [], unlockedUpg: [], best: 0, bestKills: 0, wins: 0, runs: 0, totalKills: 0,
      sound: true, music: true, tutorial: 0, daily: { day: '', streak: 0 }, seenWeapons: {},
      tapCount: 0, tapLearned: false, pname: '', board: [],
      level: 1, levelMax: 1, lvBest: {}, lvWins: {} };
  }
  var S = CF.Save = { data: fresh(), cloud: null };
  function readLocal() { try { return G.localStorage.getItem(KEY); } catch (e) { return null; } }
  S.load = function () {
    try {
      var raw = null;
      if (S.cloud) { try { raw = S.cloud.getItem(KEY); } catch (e) { raw = null; } }
      var migrate = S.cloud && !raw;
      if (!raw) raw = readLocal();
      if (raw) { var d = JSON.parse(raw), f = fresh(); for (var k in f) if (d[k] == null) d[k] = f[k]; S.data = d;
        if (d.wins > 0 && d.levelMax < 2) { d.levelMax = 2; d.lvWins[1] = d.lvWins[1] || d.wins; d.lvBest[1] = Math.max(d.lvBest[1] || 0, d.best); } }
      if (migrate && raw) S.save();
    } catch (e) { S.data = fresh(); }
    return S.data;
  };
  S.save = function () {
    var json = JSON.stringify(S.data);
    if (S.cloud) { try { S.cloud.setItem(KEY, json); } catch (e) { /* data module off or over its 1 MB limit */ } }
    try { G.localStorage.setItem(KEY, json); } catch (e) { /* storage blocked */ }
  };
  S.reset = function () { S.data = fresh(); S.save(); };
  S.today = function () { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  S.unlockedWeapons = function () {
    var D = CF.DATA, list = [];
    D.WEAPONS.forEach(function (w) { if (!w.locked || S.data.unlocked.indexOf(w.id) >= 0) list.push(w.id); });
    return list;
  };
  S.unlockedUpgrades = function () {
    var list = [];
    CF.DATA.UPGRADES.forEach(function (u) { if (!u.locked || S.data.unlockedUpg.indexOf(u.id) >= 0) list.push(u.id); });
    return list;
  };
  S.metaCost = function (m) { var lvl = S.data.meta[m.id] || 0; return Math.round(m.base * Math.pow(m.growth, lvl)); };
})(window);
