/* Castle Frenzy — app controller: screens, HUD, shop, tutorial, rewarded-ad placements, meta progression, main loop. */
(function (G) {
  'use strict';
  var CF = G.CF, D = CF.DATA, Sim = CF.Sim, Art = CF.Art, A = CF.Audio, Ads = CF.Ads, S = CF.Save;
  var DT = 1 / 30;
  var $ = function (id) { return document.getElementById(id); };
  var Q = {}; (location.search || '').slice(1).split('&').forEach(function (kv) { if (!kv) return; var p = kv.split('='); Q[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || '1'); });

  var KIND = { single: 'Single shot', pierce: 'Piercing', fan: 'Multi-shot', splash: 'Splash', chain: 'Chain', orbit: 'Orbit', aura: 'Aura', strike: 'Sky strike', nova: 'Shockwave', cone: 'Cone', mine: 'Mines' };
  var RANGE_NAME = { short: 'Short', mid: 'Medium', long: 'Long', max: 'Whole island' };

  var app = $('app'), field = $('field'), cv = $('cv');
  var R = new CF.Renderer(cv);
  var sim = null, bot = null, demo = null, demoBot = null;
  var state = 'title', paused = false, modalOpen = false, speed = 1, acc = 0, lastTs = 0;
  var run = null; // per-run UI flags
  var dpr = Math.min(2, G.devicePixelRatio || 1);
  if (Q.lowfx) { R.lowFx = true; dpr = 1; }

  // ------------------------------------------------------------------ boot
  function boot() {
    // Portal builds: no test/cheat URL parameters (portals ask for debug code to be removed).
    if (G.CF_PORTAL) { var keep = { seed: 1, lowfx: 1 }; for (var qk in Q) if (!keep[qk]) delete Q[qk]; }
    Ads.onPause = function () { A.setAdMuted(true); };
    Ads.onResume = function () { A.setAdMuted(false); };
    Ads.onPortalMute = function (m) { A.setPortalMuted(m); };
    Ads.onNoFill = function () { if (state === 'run' || state === 'title' || state === 'over') toast('No video right now', 'Try again in a bit', 'small'); };
    Ads.init({ provider: Q.ads || 'mock', mockMs: Q.adms ? parseInt(Q.adms, 10) : 3000, disabled: !!Q.noads }).then(function () {
      if (Ads.storage) S.cloud = Ads.storage;
      start();
      Ads.loadingFinished();
    });
  }
  function start() {
    S.load();
    if (Q.reset) S.reset();
    if (Q.gems) { S.data.gems += parseInt(Q.gems, 10) || 0; S.save(); }
    A.sound = S.data.sound; A.music = S.data.music;
    bindUI();
    onResize();
    G.addEventListener('resize', onResize);
    G.addEventListener('orientationchange', function () { setTimeout(onResize, 200); });
    document.addEventListener('visibilitychange', function () { if (document.hidden && state === 'run' && !modalOpen) openPause(); });
    $('btnBomb').querySelector('img').src = Art.iconURL({ type: 'glyph', id: 'bomb' }, 80);
    showTitle();
    if (Q.autostart || Q.bot) startRun();
    requestAnimationFrame(frame);
  }

  function onResize() {
    var w = G.innerWidth, h = G.innerHeight;
    var land = w > h * 1.15 && w >= 640;
    app.className = land ? 'landscape' : 'portrait';
    var r = field.getBoundingClientRect();
    R.resize(Math.max(50, r.width), Math.max(50, r.height), dpr);
    updateCoinTarget();
  }
  function updateCoinTarget() {
    var g = $('goldBox').getBoundingClientRect(), f = field.getBoundingClientRect();
    R.coinTarget.x = g.left - f.left + 16; R.coinTarget.y = g.top - f.top + 14;
  }

  // ------------------------------------------------------------------ input binding
  function bindUI() {
    var unlock = function () { A.unlock(); A.startMusic(); };
    document.addEventListener('pointerdown', unlock, { once: false, passive: true });
    document.addEventListener('keydown', unlock, { passive: true });

    $('btnPlay').onclick = function () { A.play('click'); playFromTitle(); };
    $('lvPrev').onclick = function () { pickLevel(S.data.level - 1, true); };
    $('lvNext').onclick = function () { pickLevel(S.data.level + 1, true); };
    // Portals: arrows/space/wheel must not scroll the page around the game iframe (space still presses a focused button).
    document.addEventListener('keydown', function (e) {
      var k = e.key, onBtn = e.target && e.target.tagName === 'BUTTON';
      if (k === 'ArrowUp' || k === 'ArrowDown' || k === 'ArrowLeft' || k === 'ArrowRight' || (k === ' ' && !onBtn)) e.preventDefault();
    });
    G.addEventListener('wheel', function (e) { if (!e.target.closest || !e.target.closest('.mlist, .mbox')) e.preventDefault(); }, { passive: false });
    $('btnMeta').onclick = function () { A.play('click'); openMeta(); };
    $('btnBoard').onclick = function () { A.play('click'); openBoard(); };
    $('btnSound').onclick = function () { S.data.sound = !S.data.sound; A.setSound(S.data.sound); S.save(); syncToggles(); A.play('click'); };
    $('btnMusic').onclick = function () { S.data.music = !S.data.music; A.setMusic(S.data.music); S.save(); syncToggles(); A.play('click'); };
    $('metaBack').onclick = function () { A.play('click'); closeMeta(); };
    // hidden reset: hold the logo for 2.5 s (lets anyone replay as a brand-new player, e.g. to see the tutorial)
    (function () {
      var logo = document.querySelector('#title .logo'), hold = null;
      var stop = function () { clearTimeout(hold); hold = null; logo.classList.remove('holding'); };
      logo.addEventListener('pointerdown', function () {
        if (state !== 'title' || modalOpen) return;
        logo.classList.add('holding');
        hold = setTimeout(function () { stop(); A.play('warn'); openReset(); }, 2500);
      });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) { logo.addEventListener(ev, stop); });
      logo.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    })();
    Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (t) {
      t.onclick = function () { A.play('click'); metaTab = t.getAttribute('data-tab'); renderMeta(); };
    });
    $('btnPause').onclick = function () { A.play('click'); if (state === 'run' && !modalOpen) openPause(); };
    $('btnSpeed').onclick = function () { A.play('click'); speed = speed === 1 ? 2 : 1; $('btnSpeed').textContent = speed + 'x'; };
    $('btnReroll').onclick = function () {
      if (!canAct()) return;
      if (sim.reroll()) { A.play('reroll'); renderCards(true); }
      else { A.play('nogold'); flashGold(); }
    };
    $('btnBomb').onclick = onBomb;
    $('btnGo').onclick = function () { if (sim && sim.phase === 'prep') { sim.prepT = 0; A.play('click'); } };

    // battlefield taps: balloon first, then catapult
    cv.addEventListener('pointerdown', function (ev) {
      if (!canAct()) return;
      var r = cv.getBoundingClientRect(), wpt = R.toWorld(ev.clientX - r.left, ev.clientY - r.top);
      if (sim.balloon && sim.tapBalloon(wpt.x, wpt.y)) { A.play('balloon'); openBalloon(); return; }
      if (sim.tap(wpt.x, wpt.y)) {
        run.taps++;
        if (!S.data.tapLearned) {
          S.data.tapCount++;
          if (S.data.tapCount >= 2) {
            S.data.tapLearned = true; $('tapHint').hidden = true;
            toast('Nice shot!', 'Stones are free · tap anytime', 'small');
            if (S.data.tutorial < 1 && !run.boughtW) teachShop(1.4, 8);
          } else $('tapHint').querySelector('.th-txt').textContent = 'Great! One more!';
          S.save();
        }
        var ring = $('catRing'); ring.hidden = false; ring.style.left = (ev.clientX - r.left) + 'px'; ring.style.top = (ev.clientY - r.top) + 'px';
        if (run.tipKey === 'tap') hideTip();
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.repeat) return;
      var k = e.key.toLowerCase();
      if (state !== 'run') { if ((k === 'enter' || k === ' ') && state === 'title' && !modalOpen && $('meta').hidden && !Ads.playing) playFromTitle(); return; }
      if (k === 'escape' || k === 'p' || (k === ' ' && !modalOpen)) { e.preventDefault(); if (modalOpen && paused) closePause(); else if (!modalOpen) openPause(); return; }
      if (!canAct()) return;
      if (k >= '1' && k <= '4') tryBuy(+k - 1);
      else if (k === 'r') $('btnReroll').onclick();
      else if (k === 'b') onBomb();
      else if (k === 'f') $('btnSpeed').onclick();
      else if (k === 'enter' && sim.phase === 'prep') sim.prepT = 0;
    });
  }
  function canAct() { return state === 'run' && sim && !sim.dead && !modalOpen && !Ads.playing; }
  function syncToggles() { $('btnSound').classList.toggle('off', !S.data.sound); $('btnMusic').classList.toggle('off', !S.data.music); }

  // ------------------------------------------------------------------ title + demo
  function showTitle() {
    state = 'title'; paused = false;
    $('title').hidden = false;
    $('dock').hidden = true; $('hud').style.visibility = 'hidden'; onResize(); $('btnBomb').hidden = true; $('startBtnWrap').hidden = true; $('catRing').hidden = true; $('tapHint').hidden = true;
    hideTip();
    newDemo();
    syncToggles();
    var d = S.data;
    drawLevels();
    $('metaBadge').hidden = !anyMetaAffordable();
    Ads.gameplayStop();
    setTimeout(maybeDaily, 400);
  }
  // ------------------------------------------------------------------ islands (levels)
  function curLevel() { return D.LEVELS[Math.max(1, Math.min(S.data.levelMax, S.data.level || 1)) - 1]; }
  function pickLevel(n, sound) {
    if (n < 1 || n > D.LEVELS.length) return;
    if (n > S.data.levelMax) {
      A.play('nogold');
      var tg = $('lvTag'), dot = $('lvDots').querySelector('[data-lv="' + n + '"]');
      tg.textContent = '🔒 Locked: beat the Kraken on ' + D.LEVELS[S.data.levelMax - 1].name + ' first'; tg.className = 'lockmsg';
      if (dot) { dot.classList.remove('shake'); void dot.offsetWidth; dot.classList.add('shake'); }
      clearTimeout(pickLevel.t); pickLevel.t = setTimeout(function () { if (state === 'title') drawLevels(); }, 2200);
      return;
    }
    if (sound) A.play('click');
    S.data.level = n; S.save(); drawLevels();
  }
  function drawLevels() {
    var d = S.data, L = curLevel(), html = '';
    D.LEVELS.forEach(function (lv, i) {
      var n = lv.n, lock = n > d.levelMax, done = (d.lvWins[n] || 0) > 0;
      if (i) html += '<span class="ln' + (n <= d.levelMax ? ' on' : '') + '"></span>';
      html += '<button type="button" class="lvdot' + (lock ? ' lock' : done ? ' done' : '') + (n === L.n ? ' sel' : '') + '" data-lv="' + n + '" aria-label="' + lv.name + (lock ? ' (locked)' : '') + '">' +
        (lock ? '🔒' : n) + (done ? '<i>👑</i>' : '') + '</button>';
    });
    var box = $('lvDots'); box.innerHTML = html;
    Array.prototype.forEach.call(box.querySelectorAll('.lvdot'), function (b) { b.onclick = function () { pickLevel(+b.getAttribute('data-lv'), true); }; });
    $('lvPrev').disabled = L.n <= 1; $('lvNext').disabled = L.n >= D.LEVELS.length;
    $('lvName').textContent = 'Island ' + L.n + ': ' + L.name;
    $('lvTag').textContent = L.n > 1 ? L.tag + ' · gems x' + L.gems : L.tag; $('lvTag').className = '';
    R.setTheme(L.theme);
    var b = d.lvBest[L.n] || (L.n === 1 ? d.best : 0), w = d.lvWins[L.n] || 0;
    $('titleStats').innerHTML = d.runs ? ((b ? 'Best here: Wave <b>' + b + '</b>' : 'Not played yet') + (w ? ' · Victories: <b>' + w + '</b>' : '') + ' · <i class="gem" style="vertical-align:-3px"></i> ' + d.gems) : 'Survive 30 waves. Beat the Kraken.';
  }
  function newDemo() {
    demo = new Sim({ seed: (Math.random() * 1e9) | 0, unlocked: D.WEAPONS.map(function (w) { return w.id; }) });
    demo.castle.invuln = 1e9; demo.gold = 2500; demo.prepT = 0.5;
    demoBot = new CF.Bot(demo, 1);
  }
  function maybeDaily() {
    if (state !== 'title' || modalOpen || !$('meta').hidden) return; // shown when the player is back on the title
    var d = S.data, today = S.today();
    if (d.daily.day === today || !d.runs) return;
    var y = new Date(Date.now() - 864e5), yk = y.getFullYear() + '-' + (y.getMonth() + 1) + '-' + y.getDate();
    var streak = d.daily.day === yk ? Math.min(7, d.daily.streak + 1) : 1;
    var g = 10 + 5 * (streak - 1);
    var claim = function (mult) { d.daily = { day: today, streak: streak }; d.gems += g * mult; S.save(); closeModal(); showTitle(); };
    showModal('<h2 class="gold">Daily Chest</h2><p>Day ' + streak + ' streak — come back tomorrow for more!</p>' +
      '<div class="gemline"><i class="gem"></i>+' + g + '</div>' +
      adPair('take', 'Collect', 'x2', '🎬 Collect x2'), {
      x2: function () { Ads.rewarded('daily').then(function (ok) { claim(ok ? 2 : 1); }); },
      take: function () { claim(1); }
    }, true);
  }

  // ------------------------------------------------------------------ run lifecycle
  function playFromTitle() {
    if (Ads.playing || state !== 'title') return;
    Ads.interstitial('play').then(function () { if (state === 'title') startRun(); });
  }
  function startRun() {
    if (modalOpen) closeModal();
    $('title').hidden = true; $('meta').hidden = true;
    $('dock').hidden = false; $('hud').style.visibility = ''; $('btnBomb').hidden = false;
    var seed = Q.seed ? parseInt(Q.seed, 10) : (Math.random() * 1e9) | 0;
    var LV = curLevel();
    R.setTheme(LV.theme);
    sim = new Sim({ seed: seed, level: LV.n, meta: S.data.meta, unlocked: S.unlockedWeapons(), unlockedUpg: S.unlockedUpgrades() });
    bot = Q.bot ? new CF.Bot(sim, 1) : null;
    run = { bombAd: false, gemsDoubled: false, victoryShown: false, victoryPending: false, deathT: 0, taps: 0, tipKey: '', tipT: 0, shopSig: '', slotSig: '', boughtW: 0, firstFight: true, revivePrompted: false };
    state = 'run'; paused = false; acc = 0; speed = 1; $('btnSpeed').textContent = '1x';
    R.parts.length = 0; R.coins.length = 0; R.nums.length = 0; R.rings.length = 0;
    $('bossBar').hidden = true;
    renderCards(true); renderSlots();
    onResize();
    A.setTempo(false);
    if (LV.n > 1 || S.data.levelMax > 1) setTimeout(function () { if (state === 'run') toast('ISLAND ' + LV.n, LV.name, ''); }, 300);
    // first run ever: stones first (short countdown, the hand shows up when the wave starts), the shop right after.
    // Someone who already knows the stones but never bought a weapon gets the shop tip during the countdown.
    // Until the first weapon is bought the castle can't fall below half HP, so a slow learner doesn't lose in wave 1.
    if (S.data.tutorial < 1 && !S.data.tapLearned) { sim.prepT = Math.min(sim.prepT, 4); sim.guard = 99; }
    else if (S.data.tutorial < 1) setTimeout(function () { if (state === 'run' && sim.phase === 'prep') tipOnCard('Tap a card to buy your first weapon!', firstAffordableWeapon(), 'buy1'); }, 500);
  }
  function endRun(victory) {
    if (state !== 'run') return;
    state = 'over';
    var su = sim.summary(), d = S.data;
    var LV = D.LEVELS[(su.level || 1) - 1];
    var gems = Math.round((su.round * 4 + su.bosses * 20 + Math.floor(su.kills / 30) + (su.won ? 100 : 0)) * LV.gems);
    var newBest = su.round > (d.lvBest[LV.n] || 0) && (LV.n > 1 || su.round > d.best);
    d.runs++; d.totalKills += su.kills; if (su.round > d.best) d.best = su.round; if (su.won) d.wins++;
    d.lvBest[LV.n] = Math.max(d.lvBest[LV.n] || 0, su.round);
    var nextLv = null, nextFresh = false;
    if (su.won) {
      d.lvWins[LV.n] = (d.lvWins[LV.n] || 0) + 1;
      if (LV.n < D.LEVELS.length) { nextLv = D.LEVELS[LV.n]; if (d.levelMax < nextLv.n) { d.levelMax = nextLv.n; nextFresh = true; } }
    }
    d.gems += gems; d.tutorial = 3;
    S.save();
    var hall = CF.Board.record(su);
    CF.Board.submitGlobal(su);
    Ads.gameplayStop();
    A.setTempo(false);
    A.play(su.won ? 'victory' : 'defeat');
    var top = su.top.filter(function (t) { return D.W[t.id]; }).slice(0, 3);
    var mins = Math.floor(su.time / 60), secs = Math.floor(su.time % 60);
    var html = (su.won ? '<h2 class="gold">VICTORY!</h2><p>' + LV.name + ' is safe. ' + (nextLv ? 'Next stop: ' + nextLv.name + '!' : 'You conquered every island!') + '</p>' : '<h2 class="red">The castle fell</h2><p>Reached wave ' + su.round + (anyMetaAffordable() ? ' · spend your gems to get stronger!' : '') + '</p>') +
      (nextFresh ? '<div class="newbest">NEW ISLAND UNLOCKED!</div>' : newBest ? '<div class="newbest">NEW BEST!</div>' : '') +
      (hall.entered ? '<button type="button" class="hallrank" data-act="hall">🏆 #' + hall.rank + ' in the Hall of Heroes <small>see ›</small></button>' : '') +
      '<div class="stats"><div><b>' + su.round + '</b><span>Wave</span></div><div><b>' + su.kills + '</b><span>Kills</span></div>' +
      '<div><b>' + su.bosses + '</b><span>Bosses</span></div><div><b>' + mins + ':' + (secs < 10 ? '0' : '') + secs + '</b><span>Time</span></div></div>' +
      (top.length ? '<div class="topw">' + top.map(function (t) { return '<div><img src="' + Art.iconURL({ type: 'w', id: t.id }, 80) + '" alt="">' + D.W[t.id].name + '</div>'; }).join('') + '</div>' : '') +
      '<div class="gemline"><i class="gem"></i><span id="gemGain">+' + gems + '</span></div>' +
      (nextLv ? '<button class="btn gold" data-act="next">NEXT ISLAND ▶ <small>' + nextLv.name + '</small></button>' : '<button class="btn gold" data-act="again">PLAY AGAIN</button>') +
      (Ads.hasRewarded() ? '<button class="btn vid" data-act="double">🎬 Double gems <small>watch a video · +' + gems + ' more</small></button>' : '') +
      '<div style="display:flex;gap:8px"><button class="btn blue" data-act="meta">Upgrades' + (anyMetaAffordable() ? ' !' : '') + '</button><button class="btn gray" data-act="menu">Menu</button></div>';
    var endActs = {
      double: function (btn) {
        if (run.gemsDoubled) return;
        Ads.rewarded('double_gems').then(function (ok) {
          if (!ok) return;
          run.gemsDoubled = true; S.data.gems += gems; S.save();
          $('gemGain').textContent = '+' + (gems * 2); btn.remove(); A.play('relic');
        });
      },
      again: function () { afterRunAd('replay', startRun); },
      next: function () { S.data.level = nextLv.n; S.save(); afterRunAd('replay', startRun); },
      meta: function () { closeModal(); afterRunAd('menu', function () { showTitle(); openMeta(); }); },
      menu: function () { afterRunAd('menu', function () { closeModal(); showTitle(); }); },
      hall: function () { openBoard(showEnd); }
    };
    function showEnd() {
      showModal(html, endActs, true);
      if (run.gemsDoubled) { $('gemGain').textContent = '+' + (gems * 2); var db = $('mbox').querySelector('[data-act=double]'); if (db) db.remove(); }
    }
    showEnd();
  }

  // ------------------------------------------------------------------ Hall of Heroes (leaderboard)
  function openBoard(back) {
    var tab = 'hall', global = null, loading = false;
    var close = function () { if (back) back(); else closeModal(); };
    var rowHTML = function (r, i) {
      return '<div class="hr' + (r.you ? ' you' : '') + (r.legend ? ' legend' : '') + '"><span class="rk">' + (i + 1) + '</span>' +
        '<span class="hn">' + r.name + (r.legend ? ' <i>LEGEND</i>' : r.you ? ' <i class="y">YOU</i>' : '') + '</span>' +
        '<span class="hw"><span class="il">Island ' + (r.lv || 1) + '</span>' + (r.won ? '👑 ' : '') + 'Wave ' + r.wave + '<small>' + fmt(r.kills) + ' kills</small></span></div>';
    };
    var draw = function () {
      var rows = tab === 'hall' ? CF.Board.hall() : (global || []);
      var mine = (S.data.board || []).length;
      var html = '<h2 class="gold">Hall of Heroes</h2>' +
        '<div class="pname">You are <b>' + CF.Board.name() + '</b> <button type="button" class="dice" data-act="rename" aria-label="New name">🎲</button></div>' +
        (CF.Board.globalOn() ? '<div class="tabs"><button class="tab' + (tab === 'hall' ? ' on' : '') + '" data-act="t_hall" type="button">Hall</button><button class="tab' + (tab === 'global' ? ' on' : '') + '" data-act="t_global" type="button">World</button></div>' : '') +
        (tab === 'hall' && !mine ? '<p class="hnote">Finish a run to enter the Hall. Can you beat the Legends?</p>' : '') +
        '<div class="hall">' + (tab === 'global' && !rows.length ? '<p class="hnote">' + (loading ? 'Loading…' : 'No scores yet.') + '</p>' : rows.map(rowHTML).join('')) + '</div>' +
        '<button class="btn gray" data-act="close">Back</button>';
      showModal(html, acts, true);
      var me = $('mbox').querySelector('.hr.you'); if (me && me.scrollIntoView) me.scrollIntoView({ block: 'center' });
    };
    var acts = {
      rename: function () { CF.Board.rename(); draw(); },
      t_hall: function () { tab = 'hall'; draw(); },
      t_global: function () {
        tab = 'global'; loading = true; draw();
        CF.Board.fetchGlobal().then(function (g) { global = g || []; loading = false; if (tab === 'global' && modalOpen) draw(); });
      },
      close: close
    };
    draw();
  }
  function afterRunAd(spot, next) {
    // Interstitial only at this natural break; js/ads.js decides per portal whether this spot and moment qualify.
    var ctx = { runSecs: sim ? sim.t : 0, continueOffered: !!(run && run.continueOffered) };
    Ads.interstitial(spot, ctx).then(function () { next(); });
  }

  // ------------------------------------------------------------------ main loop
  function frame(ts) {
    var dt = Math.min(0.1, Math.max(0, (ts - lastTs) / 1000)); lastTs = ts;
    if (state === 'title' && demo) {
      acc += dt;
      var n = 0; while (acc >= DT && n < 4) { demoBot.update(DT); demo.step(DT); acc -= DT; n++; }
      if (demo.round > 16 || demo.dead) newDemo();
      R.consume(demo, null); R.draw(demo, acc / DT, dt, null);
    } else if (sim) {
      var active = state === 'run' && !paused && !modalOpen && !Ads.playing && !sim.dead && !sim.pendingRelics && !sim.pendingPerk;
      if (active) {
        acc += dt * speed;
        var k = 0;
        while (acc >= DT && k < 10) { if (bot) bot.update(DT); sim.step(DT); acc -= DT; k++; if (sim.dead || sim.pendingRelics || sim.pendingPerk) break; }
        if (k >= 10) acc = 0;
      }
      handleEvents();
      R.consume(sim, state === 'run' ? A : null);
      R.draw(sim, active ? Math.min(1, acc / DT) : 1, dt, uiHooks);
      updateHud(dt);
      updateTapHint(dt);
      checkFlow(dt);
    }
    syncGameplay();
    requestAnimationFrame(frame);
  }
  var uiHooks = { coinArrived: function () { A.play('coin'); var g = $('goldBox'); g.classList.remove('bump'); void g.offsetWidth; g.classList.add('bump'); } };
  var wasPlaying = false;
  function syncGameplay() {
    var playing = state === 'run' && !paused && !modalOpen && !Ads.playing && sim && !sim.dead;
    if (playing !== wasPlaying) { wasPlaying = playing; if (playing) Ads.gameplayStart(); else Ads.gameplayStop(); }
  }

  function handleEvents() {
    var ev = sim.ev;
    for (var i = 0; i < ev.length; i++) {
      var e = ev[i];
      switch (e.t) {
        case 'round':
          var wv = sim.waveAt(e.round), bz = sim.bossAt(e.round), tr = traitsFor(e.round);
          toast('WAVE ' + e.round, (bz ? bz.name + ' + ' : '') + wv.name + traitIcons(tr, true), e.boss ? 'boss' : '');
          A.play('round');
          renderCards(true);
          A.setTempo(e.round >= 10 || e.boss);
          if (e.round === 2 && S.data.tutorial < 3) setTimeout(function () { tipOnCard('Buy the same weapon 3 times to merge it into ★★ and pick an upgrade!', $('cards').firstChild, 'merge', 6); }, 600);
          break;
        case 'boss': $('bossBar').hidden = false; $('bossName').textContent = e.name; A.play('boss'); break;
        case 'bossdown': $('bossBar').hidden = true; toast('BOSS DEFEATED!', 'Choose a relic', ''); break;
        case 'victory': run.victoryPending = true; break;
        case 'defeat': run.deathT = 0.9; break;
        case 'balloonIn': if (!run.balloonTipped && S.data.runs < 3) { run.balloonTipped = true; tipAt('A supply balloon! Tap it for gold!', 0.5, 0.3, 'balloon', 4); } A.play('balloon'); break;
        case 'interest': toast('+' + e.gold + ' interest', '', 'small'); break;
        case 'phoenix': toast('PHOENIX!', 'The castle rises again', 'small'); break;
        case 'enrage': toast('ENRAGED!', '', 'boss'); break;
      }
    }
  }
  function checkFlow(dt) {
    if (state !== 'run') return;
    if (sim.pendingRelics && !modalOpen) openRelics();
    if (sim.pendingPerk && !modalOpen) openPerk();
    if (!sim.pendingRelics && run.victoryPending && !run.victoryShown && !modalOpen) { run.victoryShown = true; openVictory(); }
    if (sim.dead && !modalOpen) {
      run.deathT -= dt;
      if (run.deathT <= 0) {
        if (!sim.revived && Ads.hasRewarded() && !run.revivePrompted) openRevive();
        else endRun(false);
      }
    }
    if (run.tipT > 0) { run.tipT -= dt; if (run.tipT <= 0) hideTip(); }
  }

  // ------------------------------------------------------------------ tap-to-throw tutorial
  // Until the player has thrown 2 stones (ever), a hand keeps tapping the enemy closest to the castle.
  // Right after that (first run), a tip points at the shop and the cards glow until the first weapon is bought.
  function teachShop(delay, tries) {
    setTimeout(function () {
      if (state !== 'run' || sim.dead || run.boughtW) return;
      if (modalOpen || paused || Ads.playing || run.tipKey) { if (tries > 0) teachShop(1, tries - 1); return; }
      tipOnCard('Now build your defense! Spend gold on weapons: tap a card.', firstAffordableWeapon(), 'shop');
      $('cards').classList.add('teach');
    }, delay * 1000);
  }
  var tapHintT = 0;
  function updateTapHint(dt) {
    var el = $('tapHint');
    var show = state === 'run' && !S.data.tapLearned && sim.phase === 'fight' && sim.roundT > 1 && !sim.dead &&
      !paused && !modalOpen && !Ads.playing && !sim.pendingRelics && !sim.pendingPerk && run.tipKey !== 'buy1';
    var best = null, bd = 1e9;
    if (show) for (var i = 0; i < sim.enemies.length; i++) { var e = sim.enemies[i]; if (!e.alive || e.flyer) continue; var d = e.x * e.x + e.y * e.y; if (d < bd && d > 150 && d < 6400) { bd = d; best = e; } }
    if (!show || !best) { if (!el.hidden) el.hidden = true; return; }
    tapHintT -= dt;
    if (el.hidden || tapHintT <= 0) {
      tapHintT = 0.6;
      var p = R.toScreen(best.x, best.y);
      el.style.left = Math.round(p.x) + 'px'; el.style.top = Math.round(p.y) + 'px';
      el.classList.toggle('flip', p.y > R.h - 90);
      // keep the label on screen even when the enemy is near an edge (the hand stays on the enemy)
      el.querySelector('.th-txt').style.marginLeft = Math.round(Math.max(95, Math.min(R.w - 95, p.x)) - p.x) + 'px';
      if (el.hidden) { el.querySelector('.th-txt').textContent = S.data.tapCount === 0 ? 'TAP to throw stones!' : 'Great! One more!'; el.hidden = false; }
    }
  }

  // ------------------------------------------------------------------ HUD
  var hudCache = {};
  function setText(id, v) { if (hudCache[id] !== v) { hudCache[id] = v; $(id).textContent = v; } }
  function updateHud() {
    var c = sim.castle, hpk = Math.max(0, c.hp / c.maxHp);
    var w = (hpk * 100).toFixed(1) + '%';
    if (hudCache.hpw !== w) { hudCache.hpw = w; $('hpFill').style.width = w; $('hpGhost').style.width = w; $('hpFill').className = hpk < 0.3 ? 'low' : hpk < 0.6 ? 'mid' : ''; }
    setText('hpTxt', Math.ceil(c.hp) + ' / ' + c.maxHp);
    setText('goldTxt', fmt(sim.gold));
    setText('incTxt', '+' + Math.round(sim.incomePerSec()) + '/s');
    if (sim.phase === 'prep') {
      setText('roundTxt', 'Get ready! ' + Math.ceil(sim.prepT));
      $('roundFill').style.width = (100 - sim.prepT / D.BALANCE.prepLen * 100) + '%';
      $('startBtnWrap').hidden = false;
    } else {
      var rt = (sim.won ? 'Endless · ' : sim.round > D.BALANCE.finalRound ? 'Kraken! · ' : '') + 'Wave ' + sim.round + (sim.round < D.BALANCE.finalRound ? '/' + D.BALANCE.finalRound : '') + '<span class="wn"> · ' + sim.waveAt(sim.round).name + '</span>';
      if (hudCache.roundTxt !== rt) { hudCache.roundTxt = rt; $('roundTxt').innerHTML = rt; }
      $('roundFill').style.width = (sim.roundT / D.BALANCE.roundLen * 100) + '%';
      $('startBtnWrap').hidden = true;
    }
    var tn = targetN();
    if (hudCache.nw !== tn) { hudCache.nw = tn; renderNextWave(tn); }
    if (sim.boss && sim.boss.alive) $('bossFill').style.width = Math.max(0, sim.boss.hp / sim.boss.maxHp * 100) + '%';
    // bomb
    var bb = $('btnBomb'), canAd = sim.bombs <= 0 && !run.bombAd && Ads.hasRewarded();
    setText('bombN', sim.bombs > 0 ? String(sim.bombs) : (canAd ? '+1' : '0'));
    setText('bombLbl', canAd ? '🎬 FREE' : 'BOMB');
    bb.classList.toggle('empty', sim.bombs <= 0 && !canAd); bb.classList.toggle('ad', canAd);
    // catapult ring
    var ring = $('catRing');
    if (!ring.hidden) {
      var k = sim.tapT / D.BALANCE.tapCd;
      if (k <= 0) ring.hidden = true;
      else ring.style.background = 'conic-gradient(rgba(255,255,255,.0) ' + ((1 - k) * 360) + 'deg, rgba(255,255,255,.55) 0)';
      ring.style.webkitMask = ring.style.mask = 'radial-gradient(circle, transparent 15px, #000 16px)';
    }
    // shop affordability + structure
    var sig = sim.shop.map(function (c) { return c.id + (c.sold ? 's' : ''); }).join(',') + '|' + sim.weapons.length + '|' + sim.s.slots;
    if (sig !== run.shopSig) renderCards(false);
    // warn in the last 3 s of a wave: the unsold cards will be replaced
    var left = D.BALANCE.roundLen - sim.roundT, soon = sim.phase === 'fight' && !sim.dead && left <= 3 && left > 0 && sim.shop.some(function (c) { return !c.sold; });
    if (soon !== run.soon) { run.soon = soon; $('cards').classList.toggle('expiring', soon); $('shopSoon').hidden = !soon; }
    if (soon) setText('shopSoon', 'New cards in ' + Math.ceil(left));
    var cards = $('cards').children;
    for (var i = 0; i < cards.length; i++) {
      var card = sim.shop[i], el = cards[i]; if (!card || card.sold) continue;
      var why = sim.cardBlock(card);
      el.classList.toggle('poor', why === 'gold');
    }
    var rc = sim.rerollCost();
    setText('rerollCost', rc === 0 ? 'FREE' : fmt(rc));
    $('btnReroll').classList.toggle('poor', sim.gold < rc);
    var B = D.BALANCE, nb = sim.round % B.bossEvery === 0 && sim.boss && sim.boss.alive ? 'Boss fight!' : (function () { var k = B.bossEvery - (sim.round % B.bossEvery); return 'Boss in ' + k + (k === 1 ? ' wave' : ' waves'); })();
    setText('nextBoss', sim.phase === 'prep' ? 'First boss on wave 5' : nb);
    var rsig = sim.relics.join(',');
    if (hudCache.relics !== rsig) { hudCache.relics = rsig; $('relicRow').innerHTML = sim.relics.map(function (id) { return '<img alt="" title="' + D.R[id].name + ': ' + D.R[id].desc + '" src="' + Art.iconURL({ type: 'relic', id: id }, 64) + '">'; }).join(''); }
    var ssig = sim.weapons.map(function (w) { return w.id + w.copies; }).join(',') + '|' + sim.s.slots;
    if (ssig !== run.slotSig) renderSlots();
  }
  // The wave the shop hints are about: wave 1 during the countdown, then the next wave.
  function targetN() { return sim.phase === 'prep' ? 1 : sim.round + 1; }
  var trCache = {};
  function traitsFor(n) { var k = sim.seed + ':' + n; if (!trCache[k]) trCache[k] = D.waveTraits(sim.waveAt(n), sim.bossAt(n)); return trCache[k]; }
  function famImg(f, px) { return '<img alt="' + D.FAMILIES[f].name + '" title="' + D.FAMILIES[f].name + '" src="' + Art.iconURL({ type: 'fam', id: f }, px || 40) + '">'; }
  function traitIcons(tr, big) {
    if (!tr.weak.length && !tr.resist.length) return '';
    return '<span class="traits' + (big ? ' lg' : '') + '">' + (tr.weak.length ? '<span class="tw">Weak to</span>' + tr.weak.map(function (f) { return '<i class="ti weak">' + famImg(f) + '</i>'; }).join('') : '') +
      (tr.resist.length ? '<span class="tw">Resists</span>' + tr.resist.map(function (f) { return '<i class="ti resist">' + famImg(f) + '</i>'; }).join('') : '') + '</span>';
  }
  function renderNextWave(n) {
    var wv = sim.waveAt(n), bz = sim.bossAt(n), tr = traitsFor(n);
    $('nextWave').innerHTML = '<span class="nwl">' + (n === 1 ? 'WAVE 1' : 'NEXT') + '</span><b>' + (bz ? bz.name : wv.name) + '</b>' + traitIcons(tr);
    var types = Object.keys(wv.mix).sort(function (a, b) { return wv.mix[b] - wv.mix[a]; }).slice(0, 3);
    $('waveInfo').innerHTML = '<div class="wih">' + (n === 1 ? 'First wave' : 'Next: wave ' + n) + '</div><div class="win">' + (bz ? bz.name + ' + ' : '') + wv.name + '</div>' +
      '<div class="wip">' + types.map(function (t) { return '<span><img alt="" src="' + Art.enemyURL(t, 56) + '">' + D.ENEMIES[t].name + '</span>'; }).join('') + '</div>' + traitIcons(tr);
    // the shop hints depend on the target wave
    renderCards(false);
  }
  function fmt(v) { v = Math.floor(v); return v >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : v >= 1e4 ? (v / 1e3).toFixed(1) + 'k' : String(v); }
  function flashGold() { var g = $('goldBox'); g.style.borderColor = '#ff4d5e'; setTimeout(function () { g.style.borderColor = ''; }, 250); }
  function toast(t, sub, cls) {
    var el = $('toast');
    el.innerHTML = '<span class="t ' + (cls || '') + '">' + t + (sub ? '<span class="sub">' + sub + '</span>' : '') + '</span>';
  }

  // ------------------------------------------------------------------ shop cards
  function cardHTML(c) {
    if (c.sold) return '<div class="card sold"></div>';
    var isW = c.type === 'w', d = isW ? D.W[c.id] : D.U[c.id];
    var badge = '', why = sim.cardBlock(c), whyTxt = '';
    if (isW) {
      var o = sim.owned(c.id);
      if (o) {
        var next = o.copies + 1;
        if (next === 3 || next === 9) badge = '<span class="badge merge">MERGE!</span>';
        else badge = '<span class="badge">' + '★'.repeat(Sim.starOf(o.copies)) + ' ' + o.copies + '/' + Sim.nextStarAt(o.copies) + '</span>';
      } else if (why === 'full') whyTxt = 'Slots full';
    } else if (sim.upg[c.id]) badge = '<span class="badge">x' + sim.upg[c.id] + '</span>';
    if (why === 'max') whyTxt = 'MAX';
    var famId = isW ? d.family : d.fam, hint = '';
    if (famId) {
      var tr = traitsFor(targetN());
      if (tr.weak.indexOf(famId) >= 0) hint = '<span class="hint good" title="Strong against the next wave">▲ Strong</span>';
      else if (tr.resist.indexOf(famId) >= 0) hint = '<span class="hint bad" title="The next wave resists this">▼ Resisted</span>';
    }
    var sub = isW ? '<span class="chip" style="--c:' + D.FAMILIES[d.family].dark + '">' + famImg(d.family, 28) + D.FAMILIES[d.family].name + '<span class="kd"> · ' + KIND[d.kind] + '</span></span>' : '<span class="ds">' + d.desc + '</span>';
    var idx = sim.shop.indexOf(c) + 1;
    return '<button type="button" class="card r-' + c.rarity + (isW ? ' wpn' : ' upg') + (why && why !== 'gold' ? ' block' : '') + '" aria-label="' + d.name + ', ' + c.price + ' gold"><span class="band"></span><span class="hk">' + idx + '</span>' + badge +
      '<img class="emb" alt="" src="' + Art.iconURL({ type: c.type, id: c.id }, 96) + '"><span class="nm">' + d.name + '</span>' + sub + hint +
      '<span class="pr"><i class="coin"></i>' + c.price + '</span>' + (whyTxt ? '<span class="why">' + whyTxt + '</span>' : '') + '</button>';
  }
  function renderCards(fresh) {
    if (!sim) return;
    var box = $('cards');
    box.innerHTML = sim.shop.map(cardHTML).join('');
    run.shopSig = sim.shop.map(function (c) { return c.id + (c.sold ? 's' : ''); }).join(',') + '|' + sim.weapons.length + '|' + sim.s.slots;
    // a new set of cards ignores taps while it deals in, so a tap meant for the old card can't buy the new one
    var ids = sim.shop.map(function (c) { return c.id; }).join(',');
    if (fresh && ids !== run.shopIds) run.cardLock = performance.now() + 450;
    run.shopIds = ids;
    Array.prototype.forEach.call(box.children, function (el, i) {
      if (fresh) { el.classList.add('fresh'); el.style.animationDelay = (i * 0.05) + 's'; }
      bindPress(el, function () { tryBuy(i); }, function () { showCardTip(i, el); });
    });
  }
  // tap = action; hover (mouse) or long-press (touch) = info
  function bindPress(el, onTap, onInfo) {
    var timer = null, longed = false;
    el.addEventListener('pointerdown', function (e) {
      longed = false;
      if (e.pointerType !== 'mouse') timer = setTimeout(function () { longed = true; onInfo(); }, 330);
    });
    el.addEventListener('pointerup', function (e) {
      clearTimeout(timer);
      if (longed) { hideCardTip(); return; }
      onTap();
    });
    el.addEventListener('pointerleave', function () { clearTimeout(timer); hideCardTip(); });
    el.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') onInfo(); });
    el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    el.addEventListener('click', function (e) { if (e.detail === 0) onTap(); });
    el.addEventListener('focus', function () { if (el.matches(':focus-visible')) onInfo(); });
    el.addEventListener('blur', hideCardTip);
  }
  function firstAffordableWeapon() {
    for (var i = 0; i < sim.shop.length; i++) if (sim.shop[i].type === 'w' && !sim.cardBlock(sim.shop[i])) return $('cards').children[i];
    return $('cards').firstChild;
  }
  function tryBuy(i) {
    if (!canAct()) return;
    var c = sim.shop[i]; if (!c || c.sold) return;
    if (run.cardLock && performance.now() < run.cardLock) return;
    var res = sim.buy(i);
    if (res === '') {
      var merged = false;
      for (var k = 0; k < sim.ev.length; k++) if (sim.ev[k].t === 'buy' && sim.ev[k].merged) merged = true;
      A.play(merged ? 'merge' : 'buy');
      if (merged) toast('MERGED!', '★'.repeat(Sim.starOf(sim.owned(c.id).copies)) + ' ' + D.W[c.id].name, 'small');
      if (c.type === 'w') {
        run.boughtW++;
        if (run.tipKey === 'shop') {
          hideTip();
          setTimeout(function () { if (state === 'run' && !run.tipKey) tipAt('It shoots on its own! Buy more weapons as gold comes in.', 0.5, 0.86, 'shop2', 4); }, 300);
        }
        if (S.data.tutorial < 1) { S.data.tutorial = 1; S.save(); }
        if (sim.guard > sim.round) sim.guard = sim.round; // safety net ends with the current wave
        if (run.tipKey === 'buy1') {
          hideTip();
          if (sim.phase === 'prep') setTimeout(function () { if (state === 'run' && sim.phase === 'prep') { tipAt('Weapons shoot on their own. Buy more or start the wave!', 0.5, 0.86, 'go', 4); } }, 300);
          S.data.tutorial = Math.max(S.data.tutorial, 1); S.save();
        }
      }
      var restocked = sim.ev.some(function (e) { return e.t === 'restock'; });
      if (restocked) setTimeout(function () { A.play('reroll'); }, 140);
      renderCards(restocked); renderSlots(c.type === 'w' ? c.id : null);
      hideCardTip();
    } else if (res === 'gold') { A.play('nogold'); flashGold(); shake($('cards').children[i]); }
    else if (res === 'full') { A.play('nogold'); toast('Slots full!', 'Merge copies or sell a weapon', 'small'); }
    else if (res === 'max') { A.play('nogold'); }
  }
  function shake(el) { if (!el) return; el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(0)' }], { duration: 200 }); }
  function showCardTip(i, el) {
    var c = sim.shop[i]; if (!c || c.sold) return;
    var tip = $('cardTip'), html;
    if (c.type === 'w') {
      var d = D.W[c.id], f = D.FAMILIES[d.family], o = sim.owned(c.id), cnt = sim.famCount[d.family] + (o ? 0 : 1);
      var dps = Math.round(sim.dps(o || { id: c.id, copies: 1, mods: {} }) * (o ? (o.copies + 1) / o.copies : 1));
      html = '<h4>' + d.name + '</h4><div class="meta" style="color:' + D.RARITY[c.rarity].color + '">' + D.RARITY[c.rarity].name + ' · ' + f.name + ' · ' + KIND[d.kind] + ' · ' + RANGE_NAME[d.range] + ' range</div>' +
        d.desc + '<div class="meta" style="margin-top:4px">' + (o ? 'You own ' + o.copies + ' (★' + Sim.starOf(o.copies) + '). Next copy: ~' + dps + ' DPS' : '~' + dps + ' DPS') + '</div>' +
        f.sets.map(function (s) { return '<span class="set">' + (cnt >= s.n ? '✅' : '⬜') + ' ' + f.name + ' ' + s.n + ': ' + s.text + '</span>'; }).join('') + resLine(d.family);
    } else {
      var u = D.U[c.id];
      html = '<h4>' + u.name + '</h4><div class="meta" style="color:' + D.RARITY[c.rarity].color + '">' + D.RARITY[c.rarity].name + ' upgrade' + (sim.upg[c.id] ? ' · owned x' + sim.upg[c.id] : '') + (u.max ? ' · max ' + u.max : '') + '</div>' + u.desc + (u.fam ? resLine(u.fam) : '');
    }
    tip.innerHTML = html; tip.hidden = false;
  }
  function hideCardTip() { $('cardTip').hidden = true; }
  function resLine(f) {
    var weak = [], res = [];
    for (var k in D.ENEMIES) { if (k === 'mini') continue; var v = D.ENEMIES[k].res[f]; if (v >= 1.3) weak.push(D.ENEMIES[k].name); else if (v != null && v <= 0.6) res.push(D.ENEMIES[k].name); }
    return '<span class="set" style="color:#2f7d3a">▲ Strong vs: ' + (weak.join(', ') || '—') + '</span><span class="set" style="color:#a0303f">▼ Resisted by: ' + (res.join(', ') || '—') + '</span>';
  }

  // ------------------------------------------------------------------ slots + sets
  function renderSlots(popId) {
    var box = $('slots'), n = sim.s.slots, html = '';
    for (var i = 0; i < Math.max(n, sim.weapons.length); i++) {
      var w = sim.weapons[i];
      if (!w) { html += '<div class="slot"></div>'; continue; }
      var st = Sim.starOf(w.copies), nextAt = Sim.nextStarAt(w.copies), base = st === 1 ? 0 : st === 2 ? 3 : 9, span = nextAt - base;
      var pips = '';
      if (st < 3) for (var k = 0; k < span; k++) pips += '<i class="' + (w.copies - base > k ? 'f' : '') + '"></i>';
      html += '<button type="button" class="slot on' + (popId === w.id ? ' pop' : '') + '" data-i="' + i + '"><img alt="" src="' + Art.iconURL({ type: 'w', id: w.id }, 80) + '">' +
        (st > 1 ? '<span class="st">' + '★'.repeat(st) + '</span>' : '') + '<span class="cp">' + pips + '</span></button>';
    }
    box.innerHTML = html;
    run.slotSig = sim.weapons.map(function (w) { return w.id + w.copies; }).join(',') + '|' + sim.s.slots;
    Array.prototype.forEach.call(box.querySelectorAll('.slot.on'), function (el) {
      el.onclick = function () { if (canAct()) openSlot(+el.getAttribute('data-i')); };
    });
    // family sets
    var sb = '';
    Object.keys(D.FAMILIES).forEach(function (f) {
      var c = sim.famCount[f]; if (!c) return;
      var lvl = sim.setLevel(f);
      sb += '<button type="button" class="set l' + lvl + '" data-f="' + f + '" style="background:' + D.FAMILIES[f].dark + '"><img alt="" src="' + Art.iconURL({ type: 'fam', id: f }, 52) + '"><b>' + c + '</b></button>';
    });
    $('sets').innerHTML = sb;
    Array.prototype.forEach.call($('sets').children, function (el) {
      bindPress(el, function () { showSetTip(el.getAttribute('data-f')); setTimeout(hideCardTip, 2500); }, function () { showSetTip(el.getAttribute('data-f')); });
    });
  }
  function showSetTip(f) {
    var fam = D.FAMILIES[f], c = sim.famCount[f];
    $('cardTip').innerHTML = '<h4 style="color:' + fam.dark + '">' + fam.name + ' set (' + c + ')</h4>Field different ' + fam.name + ' weapons for bonuses:' +
      fam.sets.map(function (s) { return '<span class="set">' + (c >= s.n ? '✅' : '⬜') + ' ' + s.n + ' weapons: ' + s.text + '</span>'; }).join('');
    $('cardTip').hidden = false;
  }
  function openSlot(i) {
    var w = sim.weapons[i]; if (!w) return;
    var d = D.W[w.id], st = Sim.starOf(w.copies), refund = Math.floor(w.spent * D.BALANCE.sellRefund);
    showModal('<img alt="" style="width:72px;height:72px" src="' + Art.iconURL({ type: 'w', id: w.id }, 96) + '"><h2>' + d.name + ' ' + '★'.repeat(st) + '</h2>' +
      '<p>' + d.desc + (w.perks && w.perks.length ? '<br><b style="color:#ffcc33">' + w.perks.map(perkName).join(' · ') + '</b>' : '') + '</p><div class="stats"><div><b>' + w.copies + '/9</b><span>Copies</span></div><div><b>~' + fmt(sim.dps(w)) + '</b><span>DPS</span></div>' +
      '<div><b>' + fmt(sim.dmgBy[w.id] || 0) + '</b><span>Damage dealt</span></div><div><b>' + RANGE_NAME[d.range] + (w.mods.range ? ' +' + Math.round(w.mods.range * 100) + '%' : '') + '</b><span>Range</span></div></div>' +
      '<button class="btn gray" data-act="close">Back</button><button class="btn" style="background:linear-gradient(#ff7a7a,#c0303f)" data-act="sell">Sell for ' + refund + ' gold</button>', {
      close: closeModal,
      sell: function () { sim.sell(i); A.play('coin'); closeModal(); renderSlots(); renderCards(false); }
    });
  }

  // ------------------------------------------------------------------ bomb, balloon, relics, revive, victory, pause
  function onBomb() {
    if (!canAct() || sim.phase !== 'fight') return;
    if (sim.bombs > 0) { sim.useBomb(); return; }
    if (!run.bombAd && Ads.hasRewarded()) {
      // Ask first (the game pauses behind the modal): no video starts straight from the battlefield.
      showModal('<img alt="" style="width:80px;height:80px" src="' + Art.iconURL({ type: 'glyph', id: 'bomb' }, 96) + '"><h2 class="gold">Out of bombs!</h2><p>Get one more Royal Bomb for this run.</p>' +
        adPair('no', 'No thanks', 'ad', '🎬 +1 Bomb'), {
        no: closeModal,
        ad: function () {
          Ads.rewarded('bomb').then(function (ok) {
            closeModal();
            if (ok) { run.bombAd = true; sim.addBomb(); toast('+1 Royal Bomb', 'Tap it when things get scary', 'small'); }
          });
        }
      });
    }
  }
  function openBalloon() {
    var g = sim.balloonGold();
    showModal('<img alt="" style="width:80px;height:80px" src="' + Art.iconURL({ type: 'glyph', id: 'balloon' }, 96) + '"><h2 class="gold">Supply drop!</h2><p>The crown sent you gold.</p>' +
      adPair('take', 'Take ' + g + ' gold', 'ad', '🎬 Take ' + (g * 5) + ' gold'), {
      ad: function () { Ads.rewarded('balloon').then(function (ok) { sim.addGold(ok ? g * 5 : g); A.play('coin'); closeModal(); }); },
      take: function () { sim.addGold(g); A.play('coin'); closeModal(); }
    });
  }
  function openRelics() {
    A.play('relic');
    var picks = sim.pendingRelics.slice(), canTwo = Ads.hasRewarded(), left = 1, taken = [];
    var draw = function () {
      var html = '<h2 class="gold">Boss loot!</h2><p>' + (left > 1 ? 'Pick 2 relics' : taken.length ? 'Pick one more' : 'Pick a relic for this run') + '</p><div class="relics">' +
        picks.map(function (id) { var r = D.R[id]; return '<button type="button" class="relic' + (taken.indexOf(id) >= 0 ? ' taken' : '') + '" data-act="r_' + id + '"><img alt="" src="' + Art.iconURL({ type: 'relic', id: id }, 80) + '"><div><b>' + r.name + '</b><span>' + r.desc + '</span></div></button>'; }).join('') + '</div>' +
        (canTwo && !taken.length && left === 1 ? '<button class="btn vid" data-act="two">🎬 Take 2 relics <small>watch a video</small></button>' : '');
      var acts = {
        two: function () { Ads.rewarded('relic2').then(function (ok) { if (ok) { left = 2; canTwo = false; draw(); } }); }
      };
      picks.forEach(function (id) {
        acts['r_' + id] = function () {
          taken.push(id); left--; A.play('buy');
          if (taken.length === 1) sim.chooseRelic(id); else sim.addRelic(id);
          if (left <= 0) { closeModal(); renderCards(false); }
          else draw();
        };
      });
      showModal(html, acts, true);
    };
    draw();
  }
  function perkName(id) { var p = String(id).split('.'), w = D.PERKS[p[0]], l = w && w[p[1]], pk = l && l[+p[2]]; return pk ? pk.name : id; }
  function openPerk() {
    var pp = sim.pendingPerk, d = D.W[pp.id];
    A.play('relic');
    var acts = {};
    var html = '<img alt="" style="width:76px;height:76px" src="' + Art.iconURL({ type: 'w', id: pp.id }, 96) + '"><h2 class="gold">' + d.name + ' ' + '★'.repeat(pp.star) + '</h2><p>Choose a specialization</p><div class="relics">' +
      pp.options.map(function (pk, i) { acts['p' + i] = function () { sim.choosePerk(i); A.play('merge'); closeModal(); renderSlots(); }; return '<button type="button" class="relic" data-act="p' + i + '"><img alt="" src="' + Art.iconURL({ type: 'glyph', id: pk.icon || 'relic' }, 80) + '"><div><b>' + pk.name + '</b><span>' + pk.desc + '</span></div></button>'; }).join('') + '</div>';
    showModal(html, acts, true);
  }
  function openRevive() {
    run.revivePrompted = true; run.continueOffered = true;
    var t = 7, timer;
    showModal('<h2 class="red">Castle destroyed!</h2><p>Watch a short video to rebuild at full HP and blast every enemy away.</p><div class="cnt" id="cnt">7</div>' +
      adPair('no', 'No thanks', 'rev', '🎬 Revive'), {
      rev: function () {
        clearInterval(timer);
        Ads.rewarded('revive').then(function (ok) {
          if (ok) { run.continueOffered = false; sim.revive(); closeModal(); toast('REBUILT!', 'Hold the line', ''); }
          else { closeModal(); endRun(false); }
        });
      },
      no: function () { clearInterval(timer); closeModal(); endRun(false); }
    }, true);
    timer = setInterval(function () {
      if (Ads.playing) return;
      t--; var el = $('cnt'); if (el) el.textContent = t;
      if (t <= 0) { clearInterval(timer); if (modalOpen && state === 'run') { closeModal(); endRun(false); } }
    }, 1000);
  }
  function openVictory() {
    A.play('victory');
    Ads.happy();
    var LV = D.LEVELS[sim.level - 1], nx = D.LEVELS[sim.level];
    showModal('<h2 class="gold">VICTORY!</h2><p>The Abyss Kraken sinks beneath the waves. You held ' + LV.name + ' for 30 waves!</p>' +
      (nx ? '<div class="newbest">' + (S.data.levelMax < nx.n ? 'Unlocks ' : 'Next: ') + nx.name + '</div>' : '<div class="newbest">ALL ISLANDS CONQUERED!</div>') +
      '<div class="gemline"><i class="gem"></i>+' + Math.round(100 * LV.gems) + ' bonus</div>' +
      '<button class="btn gold" data-act="endless">Keep going: Endless</button><button class="btn gray" data-act="claim">Collect rewards</button>', {
      endless: function () { closeModal(); toast('ENDLESS MODE', 'How long can you last?', ''); },
      claim: function () { closeModal(); endRun(true); }
    }, true);
  }
  function openPause() {
    if (modalOpen || state !== 'run' || Ads.playing) return;
    paused = true;
    var html = function () {
      return '<h2>Paused</h2><p>Wave ' + sim.round + ' · ' + sim.kills + ' kills</p>' +
        (sim.relics.length ? '<div class="relics">' + sim.relics.map(function (id) { return '<div class="relic" style="pointer-events:none;padding:4px"><img alt="" style="width:32px;height:32px" src="' + Art.iconURL({ type: 'relic', id: id }, 64) + '"><div><b style="font-size:13px">' + D.R[id].name + '</b><span style="font-size:11px">' + D.R[id].desc + '</span></div></div>'; }).join('') + '</div>' : '') +
        '<button class="btn gold" data-act="resume">Resume</button>' +
        '<div style="display:flex;gap:8px"><button class="btn gray" data-act="snd">' + (S.data.sound ? '🔊 Sound on' : '🔇 Sound off') + '</button><button class="btn gray" data-act="mus">' + (S.data.music ? '🎵 Music on' : '🎵 Music off') + '</button></div>' +
        '<button class="link" data-act="quit">Give up this run</button>' +
        '<p style="font-size:12px;color:#8a93b5;margin-top:10px">Keys: 1-4 buy · R reroll · B bomb · F speed · Space pause</p>';
    };
    var acts = {
      resume: closePause,
      snd: function () { S.data.sound = !S.data.sound; A.setSound(S.data.sound); S.save(); $('mbox').innerHTML = html(); bindActs(acts); },
      mus: function () { S.data.music = !S.data.music; A.setMusic(S.data.music); S.save(); $('mbox').innerHTML = html(); bindActs(acts); },
      quit: function () { paused = false; closeModal(); endRun(false); }
    };
    showModal(html(), acts, true);
  }
  function closePause() {
    closeModal();
    // Poki: leaving a pause back into gameplay is a natural ad break (Poki decides whether one actually plays).
    Ads.interstitial('resume').then(function () { paused = false; });
  }

  // ------------------------------------------------------------------ modal helper
  // A rewarded offer: the plain option (left, the primary spot) and the 🎬 option side by side, same size, font and colour
  // (Poki: the non-rewarded choice sits in the primary position and rewarded buttons can't be green;
  //  CrazyGames: the skip button must match the rewarded button). Without ads only the plain option shows.
  function adPair(plainAct, plainTxt, adAct, adTxt) {
    var plain = '<button class="btn blue" data-act="' + plainAct + '">' + plainTxt + '</button>';
    if (!Ads.hasRewarded()) return plain;
    return '<div class="pair">' + plain + '<button class="btn blue" data-act="' + adAct + '">' + adTxt + '<small>watch a video</small></button></div>';
  }
  var modalActs = null;
  function openReset() {
    showModal('<h2 class="red">Reset progress?</h2><p>This erases your gems, upgrades, unlocked weapons and islands, and the Hall of Heroes. The tutorial will play again.</p>' +
      '<div class="pair"><button class="btn gray" data-act="cancel">Cancel</button><button class="btn danger" data-act="reset">Reset</button></div>', {
      cancel: function () { closeModal(); },
      reset: function () {
        var snd = S.data.sound, mus = S.data.music;
        S.reset(); S.data.sound = snd; S.data.music = mus; S.save();
        closeModal(); showTitle(); A.play('click');
      }
    }, true);
  }
  function showModal(html, acts, keepPaused) {
    modalOpen = true; hideCardTip(); hideTip();
    $('mbox').innerHTML = html;
    $('modal').hidden = false;
    bindActs(acts || {});
  }
  function bindActs(acts) {
    modalActs = acts;
    Array.prototype.forEach.call($('mbox').querySelectorAll('[data-act]'), function (b) {
      b.onclick = function () { if (Ads.playing) return; A.play('click'); var f = acts[b.getAttribute('data-act')]; if (f) f(b); };
    });
  }
  function closeModal() { modalOpen = false; $('modal').hidden = true; $('mbox').innerHTML = ''; }

  // ------------------------------------------------------------------ tutorial tips
  function tipOnCard(text, el, key, secs) {
    if (!el) return;
    var r = el.getBoundingClientRect(), a = app.getBoundingClientRect();
    placeTip(text, r.left + r.width / 2 - a.left, r.top - a.top - 8, false, key, secs);
  }
  function tipAt(text, fx, fy, key, secs) {
    var f = field.getBoundingClientRect(), a = app.getBoundingClientRect();
    placeTip(text, f.left - a.left + f.width * fx, f.top - a.top + f.height * fy, false, key, secs);
  }
  function placeTip(text, x, y, below, key, secs) {
    var tip = $('tip');
    tip.textContent = text; tip.hidden = false; tip.className = below ? 'below' : '';
    var w = Math.min(240, app.clientWidth - 20);
    tip.style.maxWidth = w + 'px';
    var tw = tip.offsetWidth, th = tip.offsetHeight;
    var left = Math.max(10, Math.min(app.clientWidth - tw - 10, x - tw / 2));
    tip.style.left = left + 'px'; tip.style.top = Math.max(10, y - th - 10) + 'px';
    tip.style.setProperty('--ax', Math.max(14, Math.min(tw - 14, x - left)) + 'px');
    run.tipKey = key || ''; run.tipT = secs || 0;
  }
  function hideTip() { $('tip').hidden = true; $('cards').classList.remove('teach'); if (run) { run.tipKey = ''; run.tipT = 0; } }

  // ------------------------------------------------------------------ meta progression
  var metaTab = 'castle';
  function anyMetaAffordable() {
    var g = S.data.gems;
    return D.META.some(function (m) { return (S.data.meta[m.id] || 0) < m.max && S.metaCost(m) <= g; }) ||
      D.WEAPONS.some(function (w) { return w.locked && S.data.unlocked.indexOf(w.id) < 0 && D.UNLOCK_PRICE[w.rarity] <= g; });
  }
  function openMeta() { $('meta').hidden = false; renderMeta(); }
  function closeMeta() { $('meta').hidden = true; if (state === 'title') showTitle(); }
  function renderMeta() {
    $('gemTxt').textContent = S.data.gems;
    Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (t) { t.classList.toggle('on', t.getAttribute('data-tab') === metaTab); });
    var html = '';
    if (metaTab === 'castle') {
      D.META.forEach(function (m) {
        var lvl = S.data.meta[m.id] || 0, max = lvl >= m.max, cost = S.metaCost(m), can = !max && cost <= S.data.gems;
        var pips = ''; for (var i = 0; i < m.max; i++) pips += '<i class="' + (i < lvl ? 'f' : '') + '"></i>';
        html += '<div class="mrow"><img alt="" src="' + Art.iconURL({ type: 'meta', id: m.id }, 80) + '"><div class="mi"><b>' + m.name + '</b><span>' + m.desc + '</span><div class="pips">' + pips + '</div></div>' +
          '<button type="button" class="buyg' + (max ? ' max' : can ? '' : ' no') + '" data-m="' + m.id + '">' + (max ? 'MAX' : '<i class="gem"></i>' + cost) + '</button></div>';
      });
    } else {
      var nw = D.WEAPONS.filter(function (w) { return !w.locked || S.data.unlocked.indexOf(w.id) >= 0; }).length, nu = S.unlockedUpgrades().length;
      html += '<div class="msec">Weapons <span>' + nw + ' / ' + D.WEAPONS.length + '</span></div>';
      D.WEAPONS.forEach(function (w) {
        var have = !w.locked || S.data.unlocked.indexOf(w.id) >= 0, cost = D.UNLOCK_PRICE[w.rarity], can = !have && cost <= S.data.gems;
        html += '<div class="mrow' + (have ? ' own' : '') + '"><img alt="" src="' + Art.iconURL({ type: 'w', id: w.id }, 80) + '"><div class="mi"><b style="color:' + D.RARITY[w.rarity].color + '">' + w.name + '</b><span>' + D.FAMILIES[w.family].name + ' · ' + KIND[w.kind] + ' — ' + w.desc + '</span></div>' +
          '<button type="button" class="buyg' + (have ? ' max' : can ? '' : ' no') + '" data-w="' + w.id + '">' + (have ? '✓' : '<i class="gem"></i>' + cost) + '</button></div>';
      });
    }
    if (metaTab !== 'castle') {
      html += '<div class="msec">Shop upgrades <span>' + nu + ' / ' + D.UPGRADES.length + '</span></div>';
      D.UPGRADES.forEach(function (u) {
        if (!u.locked) return;
        var have = S.data.unlockedUpg.indexOf(u.id) >= 0, cost = D.UPG_UNLOCK_PRICE[u.rarity], can = !have && cost <= S.data.gems;
        html += '<div class="mrow' + (have ? ' own' : '') + '"><img alt="" src="' + Art.iconURL({ type: 'u', id: u.id }, 80) + '"><div class="mi"><b style="color:' + D.RARITY[u.rarity].color + '">' + u.name + '</b><span>' + u.desc + '</span></div>' +
          '<button type="button" class="buyg' + (have ? ' max' : can ? '' : ' no') + '" data-u="' + u.id + '">' + (have ? '✓' : '<i class="gem"></i>' + cost) + '</button></div>';
      });
    }
    $('metaList').innerHTML = html;
    Array.prototype.forEach.call($('metaList').querySelectorAll('[data-u]'), function (b) {
      b.onclick = function () {
        var u = D.U[b.getAttribute('data-u')], cost = D.UPG_UNLOCK_PRICE[u.rarity];
        if (S.data.unlockedUpg.indexOf(u.id) >= 0 || cost > S.data.gems) { A.play('nogold'); return; }
        S.data.gems -= cost; S.data.unlockedUpg.push(u.id); S.save(); A.play('merge'); renderMeta();
      };
    });
    Array.prototype.forEach.call($('metaList').querySelectorAll('[data-m]'), function (b) {
      b.onclick = function () {
        var m = D.META.filter(function (x) { return x.id === b.getAttribute('data-m'); })[0], lvl = S.data.meta[m.id] || 0, cost = S.metaCost(m);
        if (lvl >= m.max || cost > S.data.gems) { A.play('nogold'); return; }
        S.data.gems -= cost; S.data.meta[m.id] = lvl + 1; S.save(); A.play('merge'); renderMeta();
      };
    });
    Array.prototype.forEach.call($('metaList').querySelectorAll('[data-w]'), function (b) {
      b.onclick = function () {
        var w = D.W[b.getAttribute('data-w')], cost = D.UNLOCK_PRICE[w.rarity];
        if (!w.locked || S.data.unlocked.indexOf(w.id) >= 0 || cost > S.data.gems) { A.play('nogold'); return; }
        S.data.gems -= cost; S.data.unlocked.push(w.id); S.save(); A.play('merge'); renderMeta();
      };
    });
  }

  CF.UI = { start: startRun, sim: function () { return sim; }, state: function () { return state; } };
  boot();
})(window);
