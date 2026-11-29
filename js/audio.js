/* Castle Frenzy — WebAudio synth (no files) + a light procedural music loop. Starts on the first user gesture. */
(function (G) {
  'use strict';
  var CF = G.CF;
  var A = CF.Audio = { ctx: null, master: null, sfx: null, mus: null, sound: true, music: true, adMuted: false, last: {}, musicOn: false };

  A.unlock = function () {
    try {
      if (!A.ctx) {
        var AC = G.AudioContext || G.webkitAudioContext; if (!AC) return;
        A.ctx = new AC();
        A.master = A.ctx.createGain(); A.master.connect(A.ctx.destination);
        A.sfx = A.ctx.createGain(); A.sfx.connect(A.master);
        A.mus = A.ctx.createGain(); A.mus.connect(A.master);
        A.apply();
      }
      if (A.ctx.state === 'suspended') A.ctx.resume();
    } catch (e) { /* no audio */ }
  };
  A.apply = function () {
    var off = A.adMuted || A.portalMuted;
    if (A.track) A.track.muted = !A.music || off || A.hidden;
    if (!A.master) return;
    A.master.gain.value = off ? 0 : 0.6;
    A.sfx.gain.value = A.sound ? 0.55 : 0;
    A.mus.gain.value = A.music ? 0.022 : 0;
  };

  // ---- music file: "Medieval: The Old Tower Inn" by RandomMind (CC0, opengameart.org). See audio/LICENSE-music.txt.
  A.MUSIC_SRC = 'audio/old-tower-inn.mp3';
  A.track = null; A.trackFailed = false; A.hidden = false;
  function makeTrack() {
    if (A.track || A.trackFailed || typeof Audio === 'undefined') return;
    var t = new Audio(); t.src = A.MUSIC_SRC; t.loop = true; t.preload = 'auto'; t.volume = 0.04;
    t.addEventListener('error', function () { A.trackFailed = true; A.track = null; if (A.musicOn) { A.musicOn = false; A.startMusic(); } });
    A.track = t; A.apply();
  }
  makeTrack();
  document.addEventListener('visibilitychange', function () {
    A.hidden = document.hidden; A.apply();
    if (A.track && A.musicOn) { if (document.hidden) A.track.pause(); else { var p = A.track.play(); if (p && p.catch) p.catch(function () {}); } }
  });
  A.setSound = function (on) { A.sound = !!on; A.apply(); };
  A.setMusic = function (on) { A.music = !!on; A.apply(); };
  A.setAdMuted = function (m) { A.adMuted = !!m; A.apply(); };
  A.setPortalMuted = function (m) { A.portalMuted = !!m; A.apply(); }; // CrazyGames "muteAudio" setting

  function ok() { return A.ctx && A.sound && !A.adMuted && !A.portalMuted; }
  function tone(freq, dur, type, vol, slide, delay, dest) {
    var t = A.ctx.currentTime + (delay || 0);
    var o = A.ctx.createOscillator(), g = A.ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || A.sfx);
    o.start(t); o.stop(t + dur + 0.03);
  }
  var noiseBuf = null;
  function noise(dur, vol, freq, delay) {
    if (!noiseBuf) {
      var n = A.ctx.sampleRate | 0; noiseBuf = A.ctx.createBuffer(1, n, A.ctx.sampleRate);
      var d = noiseBuf.getChannelData(0); for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    }
    var t = A.ctx.currentTime + (delay || 0);
    var src = A.ctx.createBufferSource(); src.buffer = noiseBuf;
    var f = A.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq || 1200;
    var g = A.ctx.createGain();
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(A.sfx);
    src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.02);
  }

  var GAP = { pop: 0.04, boom: 0.07, zap: 0.06, thud: 0.12, coin: 0.05, throw: 0.1, stone: 0.08 };
  A.play = function (name) {
    if (!ok()) return;
    var now = A.ctx.currentTime, gap = GAP[name] || 0;
    if (gap && A.last[name] && now - A.last[name] < gap) return;
    A.last[name] = now;
    switch (name) {
      case 'pop': tone(320 + Math.random() * 200, 0.08, 'triangle', 0.12, 120); noise(0.04, 0.06, 2500); break;
      case 'stone': noise(0.22, 0.4, 550); tone(150, 0.18, 'sine', 0.3, 50); noise(0.08, 0.15, 3000, 0.02); break;
      case 'boom': noise(0.25, 0.35, 700); tone(110, 0.2, 'sine', 0.25, 40); break;
      case 'zap': tone(1400, 0.07, 'sawtooth', 0.06, 300); noise(0.06, 0.12, 4000); break;
      case 'thud': tone(90, 0.16, 'square', 0.12, 50); noise(0.1, 0.15, 400); break;
      case 'coin': tone(1320, 0.07, 'square', 0.05); tone(1760, 0.09, 'square', 0.05, null, 0.05); break;
      case 'buy': tone(660, 0.08, 'triangle', 0.2); tone(990, 0.12, 'triangle', 0.2, null, 0.07); break;
      case 'merge': [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.16, 'triangle', 0.22, null, i * 0.06); }); [1568, 2093, 2637].forEach(function (f, i) { tone(f, 0.25, 'sine', 0.06, null, 0.25 + i * 0.05); }); break;
      case 'nogold': tone(200, 0.12, 'square', 0.1, 150); break;
      case 'click': tone(800, 0.04, 'triangle', 0.12); break;
      case 'reroll': tone(500, 0.06, 'triangle', 0.15, 900); tone(700, 0.06, 'triangle', 0.12, 1100, 0.06); break;
      case 'round': tone(196, 0.25, 'sawtooth', 0.12); tone(294, 0.3, 'sawtooth', 0.1, null, 0.12); noise(0.15, 0.2, 300); break;
      case 'boss': tone(98, 0.9, 'sawtooth', 0.18, 82); tone(147, 0.9, 'sawtooth', 0.12, 123, 0.05); noise(0.6, 0.15, 200); break;
      case 'bossdie': noise(0.8, 0.4, 900); [392, 523, 659, 784].forEach(function (f, i) { tone(f, 0.3, 'triangle', 0.2, null, 0.15 + i * 0.09); }); break;
      case 'slam': noise(0.5, 0.5, 300); tone(60, 0.5, 'sine', 0.4, 30); break;
      case 'warn': tone(880, 0.12, 'square', 0.08); tone(880, 0.12, 'square', 0.08, null, 0.2); break;
      case 'bomb': noise(1.2, 0.6, 1500); tone(80, 1, 'sine', 0.5, 30); break;
      case 'throw': tone(300, 0.15, 'triangle', 0.08, 600); break;
      case 'defeat': [392, 330, 262, 196].forEach(function (f, i) { tone(f, 0.35, 'triangle', 0.2, null, i * 0.18); }); break;
      case 'victory': [523, 659, 784, 1047, 784, 1047].forEach(function (f, i) { tone(f, 0.25, 'triangle', 0.22, null, i * 0.12); }); break;
      case 'relic': [784, 988, 1175, 1568].forEach(function (f, i) { tone(f, 0.2, 'sine', 0.2, null, i * 0.07); }); break;
      case 'balloon': tone(880, 0.1, 'sine', 0.15); tone(1175, 0.15, 'sine', 0.15, null, 0.1); break;
    }
  };

  // ---- music: a tiny lookahead sequencer (Am - F - C - G), plucky arpeggio + soft bass + light drum.
  var CHORDS = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]];
  var step = 0, nextT = 0, timer = null, tempo = 0.19;
  function midi(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  function schedule() {
    if (!A.ctx || !A.musicOn) return;
    while (nextT < A.ctx.currentTime + 0.25) {
      var bar = Math.floor(step / 8) % 4, ch = CHORDS[bar], i = step % 8;
      var d = nextT - A.ctx.currentTime;
      if (A.music && !A.adMuted && !A.portalMuted) {
        var note = ch[[0, 1, 2, 1, 0, 2, 1, 2][i]] + 12;
        tone(midi(note), 0.18, 'triangle', 0.09, null, d, A.mus);
        if (i === 0 || i === 4) tone(midi(ch[0] - 12), 0.35, 'sine', 0.16, null, d, A.mus);
        if (i % 2 === 1 && A.intense) {
          var t0 = A.ctx.currentTime + d, src = A.ctx.createBufferSource();
          if (noiseBuf) { src.buffer = noiseBuf; var g = A.ctx.createGain(); g.gain.setValueAtTime(0.05, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.05); var f = A.ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 6000; src.connect(f); f.connect(g); g.connect(A.mus); src.start(t0); src.stop(t0 + 0.06); }
        }
      }
      nextT += tempo; step++;
    }
  }
  // Plays the music file; the little synth loop above is only a fallback if the file can't load.
  A.startMusic = function () {
    if (A.musicOn) {
      if (A.track && A.track.paused && !document.hidden) { var p0 = A.track.play(); if (p0 && p0.catch) p0.catch(function () {}); }
      return;
    }
    if (A.track) {
      A.musicOn = true; A.apply();
      var p = A.track.play(); if (p && p.catch) p.catch(function () { A.musicOn = false; });
      return;
    }
    if (!A.ctx) return;
    A.musicOn = true; nextT = A.ctx.currentTime + 0.1;
    if (!noiseBuf) { try { noise(0.01, 0.0001); } catch (e) {} }
    timer = setInterval(schedule, 90);
  };
  A.stopMusic = function () { A.musicOn = false; if (A.track) A.track.pause(); if (timer) clearInterval(timer); timer = null; };
  A.setTempo = function (fast) { tempo = fast ? 0.15 : 0.19; A.intense = !!fast; };
})(window);
