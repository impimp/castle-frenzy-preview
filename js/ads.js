/* Castle Frenzy — ads abstraction. The game only talks to CF.Ads; providers plug in behind it.
   Provider choice:
     - Portal builds (tools/build.js) set window.CF_PORTAL = 'poki' | 'crazygames' and add that portal's SDK tag.
       If the SDK is missing (blocked) or fails to start, the provider is 'none': no ad buttons, the game just plays.
     - Dev / the shared link: ?ads=mock (default), ?ads=poki, ?ads=crazygames, ?noads=1. ?adms=500 shortens the mock ad.
   Each provider has a policy: where interstitials may appear and how often. Poki and CrazyGames pace ads on their side
   (Poki: "do not implement internal ad timers"; CrazyGames: 1 midgame per 3 min, extra requests return adCooldown).
   Rewarded ads resolve true only when the video completed. */
(function (G) {
  'use strict';
  var CF = G.CF;
  var Ads = CF.Ads = {
    playing: false, provider: null, name: 'mock', lastInterstitial: 0, lastRewarded: -1e9,
    onPause: null, onResume: null, onNoFill: null, disabled: false, noRewarded: false, storage: null, policy: null
  };
  function now() { return Date.now() / 1000; }
  function withTimeout(p, ms) {
    return new Promise(function (resolve, reject) {
      var t = setTimeout(function () { reject(new Error('timeout')); }, ms);
      Promise.resolve(p).then(function (v) { clearTimeout(t); resolve(v); }, function (e) { clearTimeout(t); reject(e); });
    });
  }

  // Where an interstitial may show (spots), and pacing kept on our side.
  //   play   = PLAY on the title screen        replay = PLAY AGAIN after a run
  //   menu   = Menu / Upgrades after a run      resume = leaving the pause menu
  var POLICY = {
    mock:       { spots: { replay: 1, menu: 1 }, minGap: 180, afterRewarded: 60, minRunSecs: 60, noMidAfterContinue: false },
    poki:       { spots: { play: 1, replay: 1, resume: 1 }, minGap: 0, afterRewarded: 0, minRunSecs: 0, noMidAfterContinue: false },
    crazygames: { spots: { replay: 1 }, minGap: 0, afterRewarded: 0, minRunSecs: 60, noMidAfterContinue: true },
    none:       { spots: {}, minGap: 0, afterRewarded: 0, minRunSecs: 0, noMidAfterContinue: false }
  };

  // ---------------------------------------------------------------- mock (dev + shared link)
  var mock = {
    init: function () { return Promise.resolve(); },
    loadingStart: function () {}, loadingFinished: function () {}, gameplayStart: function () {}, gameplayStop: function () {}, happy: function () {},
    show: function (kind, started) {
      var ms = Ads.mockMs;
      started();
      return new Promise(function (resolve) {
        var ov = document.createElement('div');
        ov.className = 'adov';
        ov.innerHTML = '<div class="adbox"><div class="adtag">AD</div><div class="adtxt">' +
          (kind === 'rewarded' ? 'Rewarded video (simulated)' : 'Ad break (simulated)') + '</div><div class="adcount"></div>' +
          (kind === 'rewarded' ? '<button class="adskip" type="button">Close early (no reward)</button>' : '') + '</div>';
        document.body.appendChild(ov);
        var cnt = ov.querySelector('.adcount'), t0 = Date.now(), done = false;
        var sk = ov.querySelector('.adskip');
        if (sk) sk.onclick = function () { if (done) return; done = true; ov.remove(); resolve(false); };
        (function upd() {
          if (done) return;
          var left = Math.max(0, ms - (Date.now() - t0));
          cnt.textContent = Math.ceil(left / 1000) + '';
          if (left > 0) setTimeout(upd, 100);
          else { done = true; ov.remove(); resolve(true); }
        })();
      });
    },
    rewarded: function (started) { return mock.show('rewarded', started); },
    interstitial: function (started) { return mock.show('interstitial', started); }
  };

  // ---------------------------------------------------------------- none (portal build without a working SDK)
  var none = {
    init: function () { return Promise.resolve(); },
    loadingStart: function () {}, loadingFinished: function () {}, gameplayStart: function () {}, gameplayStop: function () {}, happy: function () {},
    rewarded: function () { return Promise.resolve(false); },
    interstitial: function () { return Promise.resolve(false); }
  };

  // ---------------------------------------------------------------- Poki SDK v2 (developers.poki.com/guide/sdk-html5)
  var poki = {
    init: function () { return withTimeout(G.PokiSDK.init(), 6000); },
    loadingStart: function () {},
    loadingFinished: function () { G.PokiSDK.gameLoadingFinished(); },
    gameplayStart: function () { G.PokiSDK.gameplayStart(); },
    gameplayStop: function () { G.PokiSDK.gameplayStop(); },
    happy: function () {},
    rewarded: function (started) { return G.PokiSDK.rewardedBreak(started).then(function (ok) { return !!ok; }); },
    interstitial: function (started) { return G.PokiSDK.commercialBreak(started).then(function () { return true; }); }
  };

  // ---------------------------------------------------------------- CrazyGames SDK v3 (docs.crazygames.com/sdk)
  function cg() { return G.CrazyGames.SDK; }
  function cgAd(type, started) {
    return new Promise(function (resolve) {
      try {
        cg().ad.requestAd(type, {
          adStarted: function () { started(); },
          adFinished: function () { resolve(true); },
          adError: function (err) {
            var code = err && err.code;
            if (code === 'adsDisabled' || code === 'adblock') Ads.noRewarded = true;
            if (type === 'rewarded' && Ads.onNoFill) Ads.onNoFill(code);
            resolve(false);
          }
        });
      } catch (e) { resolve(false); }
    });
  }
  var crazy = {
    init: function () {
      return withTimeout(cg().init(), 8000).then(function () {
        var env = cg().environment;
        if (env !== 'local' && env !== 'crazygames') throw new Error('crazygames sdk disabled here');
        // CrazyGames' own mute setting overrides the in-game toggles.
        try {
          var gs = cg().game.settings;
          if (Ads.onPortalMute) Ads.onPortalMute(!!(gs && gs.muteAudio));
          cg().game.addSettingsChangeListener(function (s) { if (Ads.onPortalMute) Ads.onPortalMute(!!(s && s.muteAudio)); });
        } catch (e) {}
        // Cloud save (Data module, needs "Progress Save" ticked on submission). Falls back to localStorage if it throws.
        try { var d = cg().data; d.getItem('cf_probe'); Ads.storage = d; } catch (e) { Ads.storage = null; }
        // Adblock: the game keeps working, the optional video rewards are simply hidden.
        return Promise.resolve(cg().ad.hasAdblock()).then(function (b) { if (b) Ads.noRewarded = true; }, function () {});
      });
    },
    loadingStart: function () {}, // optional, and the SDK refuses any call before init() resolves

    loadingFinished: function () { cg().game.loadingStop(); },
    gameplayStart: function () { cg().game.gameplayStart(); },
    gameplayStop: function () { cg().game.gameplayStop(); },
    happy: function () { cg().game.happytime(); },
    rewarded: function (started) { return cgAd('rewarded', started); },
    interstitial: function (started) { return cgAd('midgame', started); }
  };

  var PROVIDERS = { mock: mock, none: none, poki: poki, crazygames: crazy };
  function use(name) { Ads.provider = PROVIDERS[name]; Ads.name = name; Ads.policy = POLICY[name]; }

  Ads.init = function (opts) {
    opts = opts || {};
    Ads.mockMs = opts.mockMs || 3000;
    Ads.disabled = !!opts.disabled;
    Ads.lastInterstitial = now();
    var want = G.CF_PORTAL || opts.provider || 'mock';
    if (want === 'poki') use(G.PokiSDK ? 'poki' : 'none');
    else if (want === 'crazygames') use(G.CrazyGames && G.CrazyGames.SDK ? 'crazygames' : 'none');
    else use('mock');
    if (Ads.disabled) use('none');
    var p = Ads.provider;
    try { p.loadingStart(); } catch (e) {}
    return Promise.resolve().then(function () { return p.init(); }).catch(function () {
      // SDK blocked, timed out or not on its own domain: no ads at all, so no call can hang waiting for a dead SDK.
      Ads.noRewarded = true; Ads.storage = null;
      use('none');
    });
  };

  var inGameplay = false;
  Ads.loadingFinished = function () { try { Ads.provider.loadingFinished(); } catch (e) {} };
  Ads.gameplayStart = function () { if (inGameplay || Ads.playing) return; inGameplay = true; try { Ads.provider.gameplayStart(); } catch (e) {} };
  Ads.gameplayStop = function () { if (!inGameplay) return; inGameplay = false; try { Ads.provider.gameplayStop(); } catch (e) {} };
  Ads.happy = function () { try { Ads.provider.happy(); } catch (e) {} };

  // Runs one ad: gameplay stops, input is blocked (Ads.playing), audio mutes only once the ad really starts.
  function run(fn) {
    var was = inGameplay;
    Ads.gameplayStop();
    Ads.playing = true;
    var muted = false;
    var started = function () { if (!muted && Ads.onPause) { muted = true; Ads.onPause(); } };
    return Promise.resolve().then(function () { return fn(started); }).catch(function () { return false; }).then(function (r) {
      Ads.playing = false;
      if (Ads.onResume) Ads.onResume(was);
      return r;
    });
  }

  Ads.hasRewarded = function () { return !Ads.disabled && Ads.name !== 'none' && !Ads.noRewarded; };
  Ads.rewarded = function (placement) {
    if (!Ads.hasRewarded() || Ads.playing) return Promise.resolve(false);
    return run(function (started) { return Ads.provider.rewarded(started); }).then(function (ok) { if (ok) Ads.lastRewarded = now(); return !!ok; });
  };
  // spot: play | replay | menu | resume. ctx: { runSecs, continueOffered }.
  Ads.wantsInterstitial = function (spot, ctx) {
    var pol = Ads.policy; ctx = ctx || {};
    if (!pol || Ads.disabled || Ads.name === 'none' || Ads.playing || !pol.spots[spot]) return false;
    if (pol.minRunSecs && (spot === 'replay' || spot === 'menu') && !((ctx.runSecs || 0) >= pol.minRunSecs)) return false;
    if (pol.noMidAfterContinue && ctx.continueOffered) return false; // CrazyGames: rewarded continue OR midgame, never both
    if (pol.minGap && now() - Ads.lastInterstitial < pol.minGap) return false;
    if (pol.afterRewarded && now() - Ads.lastRewarded < pol.afterRewarded) return false;
    return true;
  };
  Ads.interstitial = function (spot, ctx) {
    if (!Ads.wantsInterstitial(spot, ctx)) return Promise.resolve(false);
    Ads.lastInterstitial = now();
    return run(function (started) { return Ads.provider.interstitial(started); });
  };
})(window);
