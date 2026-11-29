/* Castle Frenzy — headless simulation. No DOM, no canvas. Deterministic for a given seed and input sequence.
   The renderer reads the public arrays (enemies, projs, strikes, novas, mines, eprojs) and drains `ev`. */
(function (root) {
  'use strict';
  var DATA = (typeof module !== 'undefined' && module.exports) ? require('./data.js') : root.CF.DATA;
  var B = DATA.BALANCE, RANGE = DATA.RANGE, W = DATA.W, U = DATA.U;
  var WALL = 7, SPAWN_R = 82, TAU = Math.PI * 2;
  var FAMS = Object.keys(DATA.FAMILIES);
  var STAR_BONUS = [1, 1.2, 1.5];

  function RNG(seed) {
    var s = (seed >>> 0) || 1;
    return function () {
      s = (s + 0x6D2B79F5) | 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function starOf(copies) { return copies >= 9 ? 3 : copies >= 3 ? 2 : 1; }
  function nextStarAt(copies) { return copies >= 9 ? 9 : copies >= 3 ? 9 : 3; }

  function Sim(opts) {
    opts = opts || {};
    this.seed = (opts.seed != null ? opts.seed : (Math.random() * 1e9) | 0) >>> 0;
    this.rng = RNG(this.seed);
    this.meta = opts.meta || {};
    this.level = Math.max(1, Math.min(DATA.LEVELS.length, opts.level || 1)); this.lv = DATA.LEVELS[this.level - 1];
    this.unlocked = opts.unlocked || DATA.WEAPONS.filter(function (w) { return !w.locked; }).map(function (w) { return w.id; });
    this.unlockedUpg = opts.unlockedUpg || DATA.UPGRADES.filter(function (u) { return !u.locked; }).map(function (u) { return u.id; });
    this.headless = !!opts.headless;
    this.ev = [];
    this.t = 0; this.phase = 'prep'; this.prepT = B.prepLen; this.round = 1; this.roundT = 0;
    this.gold = B.startGold + this.metaVal('m_gold'); this.goldAcc = 0;
    this.weapons = []; this.upg = {}; this.relics = [];
    this.enemies = []; this.projs = []; this.eprojs = []; this.strikes = []; this.novas = []; this.mines = []; this.spawnQ = [];
    this.kills = 0; this.bossKills = 0; this.goldEarned = 0; this.dmgBy = {}; this.peakEnemies = 0;
    this.bombs = 1 + (this.meta.m_bomb || 0);
    this.tapT = 0; this.revived = false; this.won = false; this.dead = false; this.pendingRelics = null; this.pendingPerk = null;
    this.lanes = [0]; this.spawnAcc = 0; this.nextId = 1; this.boss = null;
    this.balloon = null; this.balloonT = 55;
    this.rerolls = 0; this.freeRerolls = 2;
    this.castle = { hp: 1, maxHp: 1, invuln: 0, phoenix: false, hitT: 0 };
    this.guard = 0; // castle can't drop below 50% HP up to this round (first-run tutorial)
    this.wById = {};
    this.waves = this.planWaves();
    this.recalc();
    this.castle.hp = this.castle.maxHp;
    this.shop = []; this.restock(true);
    this.grid = []; this.GN = 26; this.GC = 8;
    for (var i = 0; i < this.GN * this.GN; i++) this.grid.push([]);
  }
  var P = Sim.prototype;

  P.emit = function (o) { if (!this.headless) this.ev.push(o); };
  P.metaVal = function (id) {
    var d = null; for (var i = 0; i < DATA.META.length; i++) if (DATA.META[i].id === id) d = DATA.META[i];
    return d ? (this.meta[id] || 0) * d.per : 0;
  };
  P.hasRelic = function (id) { return this.relics.indexOf(id) >= 0; };

  // ---------------------------------------------------------------- stats
  P.recalc = function () {
    var s = { dmg: 1, aspd: 1, range: 1, crit: B.critBase, critDmg: B.critMulBase, hp: 0, hpPct: 0, regen: 0, armor: 0,
      thorns: 0, income: 0, bounty: 1, interest: 0, proj: 0, slots: B.slots, resPen: 0, scholar: 0, freeRoll: 0, fam: {} };
    FAMS.forEach(function (f) { s.fam[f] = 0; });
    s.dmg += this.metaVal('m_dmg'); s.aspd += this.metaVal('m_aspd'); s.hpPct += this.metaVal('m_hp');
    s.income += this.metaVal('m_income'); s.slots += this.metaVal('m_slot'); s.crit += this.metaVal('m_crit');
    for (var id in this.upg) {
      var u = U[id], n = this.upg[id]; if (!u || u.consumable) continue;
      for (var k in u.fx) {
        if (k.indexOf('fam_') === 0) s.fam[k.slice(4)] += u.fx[k] * n;
        else s[k] += u.fx[k] * n;
      }
    }
    if (this.hasRelic('glass')) { s.dmg += 0.4; s.hpPct -= 0.2; }
    if (this.hasRelic('haste')) s.aspd += 0.2;
    if (this.hasRelic('royal')) s.income += 5;
    if (this.hasRelic('midas')) s.bounty += 0.5;
    var oldMax = this.castle.maxHp;
    var newMax = Math.round((B.startHp * (1 + B.castleGrowth * (this.round - 1)) + s.hp) * (1 + s.hpPct));
    this.castle.maxHp = newMax;
    if (newMax > oldMax) this.castle.hp += newMax - oldMax; else this.castle.hp = Math.min(this.castle.hp, newMax);
    this.s = s;
    var counts = {}; FAMS.forEach(function (f) { counts[f] = 0; });
    var byId = {};
    this.weapons.forEach(function (w) { counts[W[w.id].family]++; byId[w.id] = w; });
    this.famCount = counts; this.wById = byId;
    if (s.scholar) { var nf = 0; FAMS.forEach(function (f) { if (counts[f]) nf++; }); s.dmg += s.scholar * nf; }
    if (this.hasRelic('prism')) s.resPen += 0.5;
  };
  P.setLevel = function (f) { var c = this.famCount[f] || 0; return c >= 3 ? 2 : c >= 2 ? 1 : 0; };
  P.incomePerSec = function () { return B.baseIncome + B.incomePerRound * (this.round - 1) + this.s.income; };
  P.hpMul = function (r) {
    r = r || this.round;
    var m = 1, g = B.hpGrowth;
    for (var i = 2; i <= r; i++) m *= i <= 10 ? g[0] : i <= 20 ? g[1] : i <= 30 ? g[2] : g[3];
    return m * this.lv.hp;
  };
  P.dmgMul = function () { return this.lv.dmg * (1 + B.dmgGrowth * (this.round - 1) + (this.round > 30 ? 0.3 * (this.round - 30) : 0)); };
  P.ccMul = function () { return this.round <= 15 ? 1 : Math.max(0.35, 1 - (this.round - 15) * 0.045); };
  P.weaponPower = function (w) { return w.copies * STAR_BONUS[starOf(w.copies) - 1]; };
  P.weaponRange = function (w) {
    var d = W[w.id], r = RANGE[d.range] * this.s.range * (1 + (w.mods.range || 0));
    if (d.kind === 'aura') r *= 1 + 0.12 * (starOf(w.copies) - 1);
    return Math.min(r, 95);
  };
  P.weaponCd = function (w) {
    var d = W[w.id], a = this.s.aspd + (w.mods.aspd || 0);
    if (d.family === 'archery' && this.setLevel('archery') >= 1) a += 0.25;
    return d.cd / a;
  };
  P.baseHit = function (w) {
    var d = W[w.id];
    var m = d.dmg * this.weaponPower(w) * this.s.dmg * (1 + this.s.fam[d.family]) * (1 + (w.mods.dmg || 0));
    if (this.hasRelic('berserk')) m *= 1 + 0.6 * (1 - this.castle.hp / this.castle.maxHp);
    return m;
  };
  P.dps = function (w) { // rough single-target DPS shown in the UI
    var d = W[w.id], hit = this.baseHit(w), cd = this.weaponCd(w), n = 1;
    var xp = w.mods.proj || 0;
    if (d.kind === 'single' || d.kind === 'pierce') n = 1 + this.s.proj + xp;
    if (d.kind === 'fan') n = d.count + this.s.proj + xp;
    if (d.kind === 'nova') n = 1 + (w.mods.pulse || 0);
    hit *= 1 + Math.min(1, this.s.crit + (w.mods.crit || 0)) * (this.s.critDmg + (w.mods.critDmg || 0) - 1);
    if (d.kind === 'orbit') n = d.count + this.s.proj + starOf(w.copies) - 1 + xp;
    if (d.kind === 'strike') n = d.count + this.s.proj + xp;
    if (d.kind === 'chain') n = Math.min(4, 1 + (d.bounces + (w.mods.bounce || 0)) * 0.3);
    return hit * n / cd;
  };
  P.slotPos = function (i) {
    var n = Math.max(this.s.slots, this.weapons.length), a = -Math.PI / 2 + (i + 0.5) * TAU / n;
    return { x: Math.cos(a) * 5.6, y: Math.sin(a) * 5.6 };
  };

  // ---------------------------------------------------------------- shop
  P.rollRarity = function () {
    var r = this.round, luck = this.hasRelic('lucky'), ml = this.meta.m_luck || 0;
    var w = { common: Math.max(12, 72 - 3.2 * r) * (luck ? 0.5 : 1), rare: 24 + 1.2 * r,
      epic: r >= 4 ? 3 + 1.7 * r : 0, legendary: r >= 10 ? (r - 8) * 0.9 : 0 };
    if (luck) { w.epic *= 1.5; w.legendary *= 1.5; }
    if (ml) { w.common *= 1 - 0.12 * ml; w.rare *= 1 + 0.08 * ml; w.epic *= 1 + 0.25 * ml; w.legendary *= 1 + 0.3 * ml; }
    var tot = w.common + w.rare + w.epic + w.legendary, x = this.rng() * tot;
    if ((x -= w.common) < 0) return 'common';
    if ((x -= w.rare) < 0) return 'rare';
    if ((x -= w.epic) < 0) return 'epic';
    return 'legendary';
  };
  P.owned = function (id) { for (var i = 0; i < this.weapons.length; i++) if (this.weapons[i].id === id) return this.weapons[i]; return null; };
  P.pickWeighted = function (items) {
    var tot = 0, i; for (i = 0; i < items.length; i++) tot += items[i].w;
    if (tot <= 0) return null;
    var x = this.rng() * tot;
    for (i = 0; i < items.length; i++) { x -= items[i].w; if (x < 0) return items[i].v; }
    return items[items.length - 1].v;
  };
  P.makeCard = function (taken, forceType, forceRarity) {
    var self = this, full = this.weapons.length >= this.s.slots;
    var type = forceType || (this.rng() < 0.58 ? 'w' : 'u');
    var rar = forceRarity || this.rollRarity();
    var order = ['legendary', 'epic', 'rare', 'common'];
    for (var tries = order.indexOf(rar); tries < order.length; tries++) {
      var rr = order[tries], items = [];
      if (type === 'w') {
        this.unlocked.forEach(function (id) {
          var d = W[id]; if (!d || d.rarity !== rr || taken[id]) return;
          var o = self.owned(id), wt = 1;
          if (o) { if (o.copies >= 9) return; wt = 3; } else if (full) wt = 0.15;
          items.push({ v: id, w: wt });
        });
      } else {
        DATA.UPGRADES.forEach(function (u) {
          if (u.rarity !== rr || taken[u.id] || self.unlockedUpg.indexOf(u.id) < 0) return;
          if (u.max && (self.upg[u.id] || 0) >= u.max) return;
          var wt = 1;
          if (u.id === 'repair') { if (self.castle.hp > self.castle.maxHp * 0.7) return; wt = 2.5; }
          if (u.fam) wt = (self.famCount[u.fam] || 0) > 0 ? 2.2 : 0.25;
          items.push({ v: u.id, w: wt });
        });
      }
      var id = this.pickWeighted(items);
      if (id) {
        taken[id] = true;
        var price = type === 'w' ? DATA.RARITY[rr].wPrice : this.upgradePrice(id);
        return { type: type, id: id, rarity: rr, price: price, sold: false };
      }
    }
    if (type === 'w') return this.makeCard(taken, 'u', 'common');
    return { type: 'u', id: 'sharp', rarity: 'common', price: DATA.RARITY.common.uPrice, sold: false };
  };
  P.upgradePrice = function (id) {
    var u = U[id], base = DATA.RARITY[u.rarity].uPrice;
    if (u.consumable) return base;
    return Math.round(base * (1 + (u.grow || B.priceGrowth) * (this.upg[id] || 0)) / 5) * 5;
  };
  P.restock = function (first) {
    var taken = {}, cards = [];
    if (first) {
      // Opening shop: two cheap weapons so a new player can always start.
      cards.push(this.makeCard(taken, 'w', 'common'));
      cards.push(this.makeCard(taken, 'w', 'common'));
      cards.push(this.makeCard(taken, 'w', this.rng() < 0.5 ? 'common' : 'rare'));
      cards.push(this.makeCard(taken, 'u', 'common'));
    } else {
      for (var i = 0; i < 4; i++) cards.push(this.makeCard(taken));
      // at least one weapon card while there are empty slots
      var hasW = cards.some(function (c) { return c.type === 'w'; });
      if (!hasW) cards[0] = this.makeCard(taken, 'w');
    }
    this.shop = cards;
  };
  P.rerollCost = function () {
    if (this.freeRerolls > 0) return 0;
    return B.rerollBase + B.rerollStep * this.rerolls;
  };
  P.reroll = function () {
    var c = this.rerollCost();
    if (this.gold < c || this.dead) return false;
    this.gold -= c;
    if (c === 0) this.freeRerolls--; else this.rerolls++;
    this.restock(false);
    this.emit({ t: 'reroll' });
    return true;
  };
  // Can this card be bought right now? Returns '' or a reason.
  P.cardBlock = function (c) {
    if (!c || c.sold) return 'sold';
    if (c.type === 'w') {
      var o = this.owned(c.id);
      if (o && o.copies >= 9) return 'max';
      if (!o && this.weapons.length >= this.s.slots) return 'full';
    } else {
      var u = U[c.id]; if (u.max && (this.upg[c.id] || 0) >= u.max) return 'max';
    }
    if (this.gold < c.price) return 'gold';
    return '';
  };
  P.buy = function (i) {
    var c = this.shop[i], why = this.cardBlock(c);
    if (why) return why;
    this.gold -= c.price; c.sold = true;
    if (c.type === 'w') {
      var o = this.owned(c.id), before = o ? starOf(o.copies) : 0;
      if (o) o.copies++;
      else { o = { id: c.id, copies: 1, t: 0, ang: 0, last: -9, spent: 0, mods: {}, perks: [] }; this.weapons.push(o); }
      o.spent += c.price;
      var after = starOf(o.copies);
      this.recalc();
      this.emit({ t: 'buy', type: 'w', id: c.id, slot: this.weapons.indexOf(o), merged: after > before && before > 0, star: after });
      if (after > before && before > 0) this.pendingPerk = { id: c.id, star: after, options: DATA.PERKS[c.id][after >= 3 ? 's3' : 's2'] };
    } else {
      var u = U[c.id];
      if (u.consumable) {
        if (u.fx.heal) this.castle.hp = Math.min(this.castle.maxHp, this.castle.hp + this.castle.maxHp * u.fx.heal);
      } else this.upg[c.id] = (this.upg[c.id] || 0) + 1;
      this.recalc();
      this.emit({ t: 'buy', type: 'u', id: c.id });
    }
    // bought out the whole shop: a fresh set right away, free (doesn't touch the reroll price)
    if (this.shop.every(function (s) { return s.sold; })) { this.restock(false); this.emit({ t: 'restock' }); }
    return '';
  };
  P.choosePerk = function (i) {
    var pp = this.pendingPerk; if (!pp) return false;
    var w = this.owned(pp.id), perk = pp.options[i];
    if (w && perk) { for (var k in perk.mods) w.mods[k] = (w.mods[k] || 0) + perk.mods[k]; w.perks.push(perk.id); }
    this.pendingPerk = null;
    this.emit({ t: 'perk', id: pp.id, perk: perk && perk.id });
    return true;
  };
  P.sell = function (slot) {
    var w = this.weapons[slot]; if (!w) return 0;
    var refund = Math.floor(w.spent * B.sellRefund);
    this.gold += refund;
    this.weapons.splice(slot, 1);
    this.mines = this.mines.filter(function (m) { return m.w !== w; });
    this.recalc();
    this.emit({ t: 'sell', id: w.id, gold: refund });
    return refund;
  };

  // ---------------------------------------------------------------- player actions
  P.tapDamage = function () {
    return B.tapDmg * Math.pow(B.tapGrowth, this.round - 1) * (1 + this.metaVal('m_tap'));
  };
  P.tap = function (x, y) {
    if (this.tapT > 0 || this.dead || this.phase !== 'fight') return false;
    var d = Math.hypot(x, y); if (d > 90) return false;
    this.tapT = B.tapCd;
    this.strikes.push({ x: x, y: y, t: 0.45, t0: 0.45, r: B.tapRadius, dmg: this.tapDamage(), w: null, fam: null, kind: 'tap' });
    this.emit({ t: 'tap', x: x, y: y });
    return true;
  };
  P.useBomb = function () {
    if (this.bombs <= 0 || this.dead || this.phase !== 'fight') return false;
    this.bombs--;
    var self = this;
    this.enemies.forEach(function (e) {
      if (!e.alive) return;
      if (e.boss) self.damage(e, e.maxHp * 0.15, { noCrit: true, src: 'bomb' });
      else self.kill(e, 'bomb');
    });
    this.eprojs.length = 0;
    this.emit({ t: 'bomb' });
    return true;
  };
  P.addBomb = function () { this.bombs++; };
  P.addGold = function (n) { n = Math.floor(n); this.gold += n; this.goldEarned += n; this.emit({ t: 'gold', gold: n }); };
  P.revive = function () {
    if (!this.dead) return false;
    this.dead = false; this.revived = true;
    this.castle.hp = this.castle.maxHp; this.castle.invuln = 3;
    var self = this;
    this.enemies.forEach(function (e) { if (e.alive && !e.boss) { e.alive = false; self.emit({ t: 'death', x: e.x, y: e.y, color: e.color, r: e.r, gold: 0 }); } });
    this.eprojs.length = 0;
    this.emit({ t: 'revive' });
    return true;
  };
  P.chooseRelic = function (id) {
    if (!this.pendingRelics) return false;
    if (id && this.relics.indexOf(id) < 0) {
      this.relics.push(id);
      if (id === 'royal') this.addGold(400);
      if (id === 'phoenix') this.castle.phoenix = true;
      this.recalc();
    }
    this.pendingRelics = null;
    return true;
  };
  P.addRelic = function (id) { // rewarded "take another"
    if (this.relics.indexOf(id) >= 0) return;
    this.relics.push(id);
    if (id === 'royal') this.addGold(400);
    if (id === 'phoenix') this.castle.phoenix = true;
    this.recalc();
  };
  P.balloonGold = function () { return Math.round(60 + this.incomePerSec() * 6); };
  P.tapBalloon = function (x, y) {
    var b = this.balloon; if (!b) return false;
    if (Math.hypot(x - b.x, y - b.y) > 9) return false;
    this.balloon = null;
    this.emit({ t: 'balloon', x: b.x, y: b.y });
    return true;
  };

  // ---------------------------------------------------------------- waves
  P.planWaves = function () {
    var rng = RNG((this.seed ^ 0x5bd1e995) >>> 0), list = [], recent = [], seen = {};
    for (var r = 1; r <= 99; r++) {
      var id;
      if (r === 1) id = 'goblins';
      else {
        var items = [];
        DATA.WAVES.forEach(function (w) { if (w.min <= r && recent.indexOf(w.id) < 0) items.push({ v: w.id, w: seen[w.id] ? 1 : (r - w.min <= 2 ? 8 : 3) }); });
        var tot = 0; items.forEach(function (o) { tot += o.w; });
        var x = rng() * tot; id = items[items.length - 1].v;
        for (var i = 0; i < items.length; i++) { x -= items[i].w; if (x < 0) { id = items[i].v; break; } }
      }
      list.push(id); seen[id] = true; recent.push(id); if (recent.length > 3) recent.shift();
    }
    return list;
  };
  P.waveAt = function (r) { return DATA.WV[this.waves[Math.min(this.waves.length, r) - 1]]; };
  P.bossAt = function (r) {
    if (r % B.bossEvery) return null;
    return r === B.finalRound ? DATA.BOSSES[4] : DATA.BOSSES[(Math.floor(r / B.bossEvery) - 1) % 4];
  };

  // ---------------------------------------------------------------- rounds and spawns
  P.startRound = function () {
    var r = this.round, n = r < 3 ? 1 : r < 8 ? 2 : 3;
    this.lanes = [];
    var base = this.rng() * TAU;
    for (var i = 0; i < n; i++) this.lanes.push(base + i * TAU / n + (this.rng() - 0.5) * 0.6);
    this.rerolls = 0; this.freeRerolls = Math.max(this.phase === 'prep' ? this.freeRerolls : 0, this.s.freeRoll);
    // opening burst from one lane: the wave "arrives"
    var burst = Math.min(4 + Math.floor(r * 0.7), 18);
    for (var k = 0; k < burst; k++) this.spawn(this.pickType(), this.lanes[0] + (this.rng() - 0.5) * 0.5, k * 1.4);
    if (r % B.bossEvery === 0) this.spawnBoss();
    this.emit({ t: 'round', round: r, boss: r % B.bossEvery === 0, wave: this.waves[r - 1] });
  };
  P.endRound = function () {
    if (this.s.interest > 0) {
      var cap = 80 * (this.upg.treasury || 0), add = Math.min(cap, Math.floor(this.gold * this.s.interest));
      if (add > 0) { this.gold += add; this.goldEarned += add; this.emit({ t: 'interest', gold: add }); }
    }
    this.round++; this.roundT = 0;
    this.recalc();
    this.restock(false);
    this.startRound();
  };
  P.pickType = function () {
    var r = this.round, items = [], mix, k;
    if (this.rng() < B.themeShare) mix = this.waveAt(r).mix;
    else { mix = { grunt: 3 }; for (var j = Math.max(1, r - 4); j < r; j++) { var m2 = this.waveAt(j).mix; for (k in m2) mix[k] = (mix[k] || 0) + m2[k]; } }
    for (k in mix) items.push({ v: k, w: mix[k] });
    return this.pickWeighted(items);
  };
  P.spawn = function (type, ang, extraR, x, y) {
    var d = DATA.ENEMIES[type], hm = this.hpMul();
    var R = SPAWN_R + (extraR || 0);
    var e = {
      id: this.nextId++, type: type, def: d, boss: false, alive: true,
      x: x != null ? x : Math.cos(ang) * R, y: y != null ? y : Math.sin(ang) * R,
      hp: d.hp * hm, maxHp: d.hp * hm, speed: d.speed * (1 + Math.min(0.35, (this.round - 1) * 0.012)),
      dmg: d.dmg * this.dmgMul(), atk: d.atk, atkT: 0.3 + this.rng() * 0.5, r: d.r, color: d.color,
      bounty: d.bounty * (1 + B.bountyGrowth * (this.round - 1)),
      armor: 0, res: d.res || {}, resT: 0, ranged: d.ranged || 0, flyer: !!d.flyer, heavy: !!d.heavy,
      slow: 0, slowT: 0, frozenT: 0, freezeImm: 0, burn: 0, burnT: 0, flash: 0, orbitHit: null, wob: this.rng() * TAU, mechT: 2,
      vuln: 0
    };
    if (this.round >= this.lv.eliteFrom && type !== 'mini' && this.rng() < B.eliteChance + (this.round - this.lv.eliteFrom) * 0.006) {
      e.elite = true; e.hp *= 4; e.maxHp *= 4; e.r *= 1.3; e.bounty *= 3; e.dmg *= 1.5; e.heavy = true;
    }
    e.px = e.x; e.py = e.y;
    this.spawnQ.push(e);
    return e;
  };
  P.spawnBoss = function () {
    var r = this.round, idx, def;
    if (r === B.finalRound) def = DATA.BOSSES[4];
    else { idx = (Math.floor(r / B.bossEvery) - 1) % 4; def = DATA.BOSSES[idx]; }
    var ang = this.lanes[0], hm = this.hpMul(), extra = r > B.finalRound ? 1.5 : 1;
    var e = {
      id: this.nextId++, type: def.id, def: def, boss: true, alive: true,
      x: Math.cos(ang) * (SPAWN_R + 6), y: Math.sin(ang) * (SPAWN_R + 6),
      hp: def.hp * hm * extra, maxHp: def.hp * hm * extra, speed: def.speed, dmg: def.dmg * this.dmgMul(), atk: def.atk, atkT: 1,
      r: def.r, color: def.color, bounty: def.bounty * (1 + 0.1 * (r - 1)), armor: 0, res: def.res || {}, resT: 0,
      ranged: def.ranged || 0, flyer: !!def.flyer, heavy: true, slow: 0, slowT: 0, frozenT: 0, freezeImm: 0, burn: 0, burnT: 0,
      flash: 0, orbitHit: null, wob: 0, mechT: 4, enraged: false, windT: 0, orbitAng: ang, vuln: 0
    };
    e.px = e.x; e.py = e.y;
    this.spawnQ.push(e);
    this.boss = e;
    this.emit({ t: 'boss', name: def.name, id: def.id });
  };
  P.updateSpawns = function (dt) {
    var r = this.round;
    var rate = Math.min(B.spawnMax, B.spawnBase + B.spawnPerRound * (r - 1));
    if (r > 30) rate = B.spawnMax + (r - 30) * 0.3;
    rate *= this.lv.spawn;
    if (this.boss && this.boss.alive) rate *= 0.55;
    this.spawnAcc += rate * dt;
    while (this.spawnAcc >= 1) {
      this.spawnAcc -= 1;
      var ang = this.rng() < 0.72 ? this.lanes[(this.rng() * this.lanes.length) | 0] + (this.rng() - 0.5) * 0.7 : this.rng() * TAU;
      this.spawn(this.pickType(), ang, this.rng() * 4);
    }
  };

  // ---------------------------------------------------------------- grid
  P.buildGrid = function () {
    var g = this.grid, i, N = this.GN, C = this.GC, H = N * C / 2;
    for (i = 0; i < g.length; i++) g[i].length = 0;
    for (i = 0; i < this.enemies.length; i++) {
      var e = this.enemies[i]; if (!e.alive) continue;
      var cx = ((e.x + H) / C) | 0, cy = ((e.y + H) / C) | 0;
      if (cx < 0) cx = 0; if (cy < 0) cy = 0; if (cx >= N) cx = N - 1; if (cy >= N) cy = N - 1;
      g[cy * N + cx].push(e);
    }
  };
  P.near = function (x, y, rad, out) {
    out.length = 0;
    var N = this.GN, C = this.GC, H = N * C / 2;
    var x0 = Math.max(0, ((x - rad + H) / C) | 0), x1 = Math.min(N - 1, ((x + rad + H) / C) | 0);
    var y0 = Math.max(0, ((y - rad + H) / C) | 0), y1 = Math.min(N - 1, ((y + rad + H) / C) | 0);
    for (var cy = y0; cy <= y1; cy++) for (var cx = x0; cx <= x1; cx++) {
      var cell = this.grid[cy * N + cx];
      for (var i = 0; i < cell.length; i++) {
        var e = cell[i]; if (!e.alive) continue;
        var dx = e.x - x, dy = e.y - y, rr = rad + e.r;
        if (dx * dx + dy * dy <= rr * rr) out.push(e);
      }
    }
    return out;
  };
  var TMP = [], TMP2 = [], TMP3 = [];

  // ---------------------------------------------------------------- combat
  P.damage = function (e, amt, o) {
    if (!e.alive) return;
    o = o || {};
    var crit = false, w = o.src ? this.wById[o.src] : null, wm = w ? w.mods : null;
    if (!o.noCrit && this.rng() < this.s.crit + ((wm && wm.crit) || 0)) { crit = true; amt *= this.s.critDmg + ((wm && wm.critDmg) || 0); }
    if (e.armor > 0 && !o.trueDmg) amt = Math.max(amt * 0.3, amt - e.armor);
    var mul = 1;
    if (o.fam && e.res[o.fam] != null) {
      var rm = e.res[o.fam];
      if (rm < 1) rm = (wm && wm.pure) ? 1 : 1 - (1 - rm) * (1 - Math.min(0.9, this.s.resPen));
      amt *= rm;
      if (e.resT <= 0 && (rm <= 0.6 || rm >= 1.4)) { e.resT = 1.4; this.emit({ t: 'res', x: e.x, y: e.y - e.r * 1.6, weak: rm >= 1.4 }); }
    }
    if (wm && wm.boss && (e.boss || e.elite || e.heavy)) mul += wm.boss;
    if ((e.slowT > 0 || e.frozenT > 0) && this.setLevel('frost') >= 2) mul += 0.3;
    if (wm && wm.chill && (e.slowT > 0 || e.frozenT > 0)) mul += wm.chill;
    if (e.markT > 0) mul += e.mark;
    if (e.heavy || e.boss) {
      if (this.hasRelic('giant')) mul += 0.5;
      if (o.fam === 'siege' && this.setLevel('siege') >= 2) mul += 0.4;
    }
    amt *= mul;
    e.hp -= amt; e.flash = 0.08;
    if (o.src) this.dmgBy[o.src] = (this.dmgBy[o.src] || 0) + amt;
    if (crit || o.big || o.critShown) this.emit({ t: 'num', x: e.x, y: e.y - e.r, v: amt, crit: crit || !!o.critShown });
    if (wm) {
      if (wm.slow) o.slow = (o.slow || 0) + wm.slow;
      if (wm.freeze && o.freeze) o.freeze += wm.freeze;
      if (wm.freezeCh && !o.freeze && this.rng() < wm.freezeCh) o.freeze = 0.8;
      if (wm.burn) o.burnK = wm.burn;
      if (wm.mark) { e.mark = Math.max(e.mark || 0, wm.mark); e.markT = 3; }
    }
    if (o.slow) {
      var sl = o.slow * (this.setLevel('frost') >= 1 && o.fam === 'frost' ? 1.5 : 1) * this.ccMul();
      if (e.boss) sl *= 0.5;
      e.slow = Math.max(e.slow, Math.min(0.8, sl)); e.slowT = 1.6;
    }
    if (this.hasRelic('frozen')) { e.slow = Math.max(e.slow, 0.1 * this.ccMul()); e.slowT = Math.max(e.slowT, 1); }
    if (o.freeze && !e.boss && e.freezeImm <= 0) { e.frozenT = o.freeze * this.ccMul(); e.freezeImm = o.freeze + 2; }
    if (o.burnK || (o.fam === 'fire' && (this.setLevel('fire') >= 1 || o.burn))) {
      var bd = amt * 0.3 * Math.max(1, o.burnK || 0) / 3; if (bd > e.burn || e.burnT <= 0) e.burn = bd; e.burnT = 3;
    }
    if (wm && !o.sub && e.alive) {
      if (wm.exec && !e.boss && e.hp > 0 && e.hp < e.maxHp * wm.exec) { e.hp = 0; this.emit({ t: 'num', x: e.x, y: e.y - e.r, v: amt, crit: true }); }
      if (wm.blast) this.explode(e.x, e.y, 4.5, amt * wm.blast, o.src, d0(o.fam), o.fam, 0, true);
      if (wm.zap && this.rng() < wm.zap) {
        var zn = this.near(e.x, e.y, 14, TMP3), zt = null, zd = 1e9;
        for (var zi = 0; zi < zn.length; zi++) { var q = zn[zi]; if (q === e) continue; var qd = (q.x - e.x) * (q.x - e.x) + (q.y - e.y) * (q.y - e.y); if (qd < zd) { zd = qd; zt = q; } }
        if (zt) { this.emit({ t: 'chain', pts: [{ x: e.x, y: e.y }, { x: zt.x, y: zt.y }] }); this.damage(zt, amt * 0.6, { noCrit: true, src: o.src, fam: o.fam, sub: true }); }
      }
    }
    if (e.hp <= 0) this.kill(e, o.src);
  };
  function d0(fam) { return fam === 'fire' ? 'fire' : fam === 'frost' ? 'ice' : fam === 'storm' ? 'bolt' : 'boom'; }
  P.kill = function (e, src) {
    if (!e.alive) return;
    e.alive = false;
    var kw = src ? this.wById[src] : null, km = kw ? kw.mods : null;
    var g = src === 'nobounty' ? 0 : Math.round(e.bounty * this.s.bounty * (1 + ((km && km.gold) || 0)));
    if (km && km.leech) this.castle.hp = Math.min(this.castle.maxHp, this.castle.hp + this.castle.maxHp * km.leech);
    this.gold += g; this.goldEarned += g; this.kills++;
    this.emit({ t: 'death', x: e.x, y: e.y, color: e.color, r: e.r, gold: g, boss: e.boss, type: e.type });
    var self = this;
    if (e.def.split) {
      for (var i = 0; i < 2; i++) {
        var a = this.rng() * TAU, m = this.spawn(e.def.split, 0, 0, e.x + Math.cos(a) * 2, e.y + Math.sin(a) * 2);
        m.hp = m.maxHp = DATA.ENEMIES[e.def.split].hp * this.hpMul();
      }
    }
    if (e.def.bomber) this.explode(e.x, e.y, 9, 35 * this.hpMul(), 'bomber', 'boom');
    if (e.burnT > 0 && this.setLevel('fire') >= 2) this.explode(e.x, e.y, 7, e.maxHp * 0.35, 'fireset', 'fire');
    if (this.hasRelic('vampire')) this.castle.hp = Math.min(this.castle.maxHp, this.castle.hp + this.castle.maxHp * 0.004);
    if (this.hasRelic('thunder') && this.kills % 8 === 0) {
      var tgt = this.randomEnemy(90);
      if (tgt) this.strikes.push({ x: tgt.x, y: tgt.y, t: 0.2, t0: 0.2, r: 6, dmg: this.tapDamage() * 2, w: null, fam: 'storm', kind: 'bolt', src: 'thunder' });
    }
    if (e.boss) {
      this.bossKills++;
      if (this.boss === e) this.boss = null;
      var pool = DATA.RELICS.filter(function (r) { return self.relics.indexOf(r.id) < 0; }).map(function (r) { return r.id; });
      var pick = [];
      while (pick.length < 3 && pool.length) pick.push(pool.splice((this.rng() * pool.length) | 0, 1)[0]);
      if (pick.length) this.pendingRelics = pick;
      if (e.def.mech === 'final' && !this.won) { this.won = true; this.emit({ t: 'victory' }); }
      this.emit({ t: 'bossdown', x: e.x, y: e.y });
    }
  };
  P.explode = function (x, y, r, dmg, src, look, fam, slow, sub) {
    var hit = this.near(x, y, r, TMP2).slice(), w = src ? this.wById[src] : null, crit = false;
    if (w && !sub && this.rng() < this.s.crit + (w.mods.crit || 0)) { crit = true; dmg *= this.s.critDmg + (w.mods.critDmg || 0); }
    for (var i = 0; i < hit.length; i++) this.damage(hit[i], dmg, { noCrit: true, src: src, fam: fam, slow: slow, sub: sub, critShown: crit });
    this.emit({ t: 'boom', x: x, y: y, r: r, look: look || 'boom' });
  };
  P.nearestInRange = function (R, skip) {
    var best = null, bd = R * R;
    for (var i = 0; i < this.enemies.length; i++) {
      var e = this.enemies[i]; if (!e.alive || (skip && skip[e.id])) continue;
      var d = e.x * e.x + e.y * e.y - e.r * e.r * 2;
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  };
  P.nearestN = function (R, n) {
    var list = [], R2 = R * R;
    for (var i = 0; i < this.enemies.length; i++) {
      var e = this.enemies[i]; if (!e.alive) continue;
      var d = e.x * e.x + e.y * e.y; if (d > R2) continue;
      list.push({ e: e, d: d });
    }
    list.sort(function (a, b) { return a.d - b.d; });
    return list.slice(0, n).map(function (o) { return o.e; });
  };
  P.randomEnemy = function (R) {
    var c = [], R2 = R * R;
    for (var i = 0; i < this.enemies.length; i++) { var e = this.enemies[i]; if (e.alive && e.x * e.x + e.y * e.y <= R2) c.push(e); }
    return c.length ? c[(this.rng() * c.length) | 0] : null;
  };

  P.hitCastle = function (dmg, src) {
    var c = this.castle;
    if (c.invuln > 0 || this.dead) return;
    var red = this.s.armor / (this.s.armor + 20);
    var d = dmg * (1 - red);
    // first-run tutorial: the castle still gets hit but cannot drop below half HP (set by the UI, 0 = off)
    if (this.round <= this.guard) d = Math.max(0, Math.min(d, c.hp - c.maxHp * 0.5));
    c.hp -= d; c.hitT = 0.15;
    this.emit({ t: 'chit', dmg: d, big: d > c.maxHp * 0.06 });
    if (src && src.alive && !src.ranged && this.s.thorns > 0) {
      this.damage(src, 9 * this.s.thorns * (1 + 0.16 * (this.round - 1)), { noCrit: true, src: 'spikes' });
    }
    if (c.hp <= 0) {
      if (c.phoenix) { c.phoenix = false; c.hp = c.maxHp * 0.5; c.invuln = 2; this.emit({ t: 'phoenix' }); return; }
      c.hp = 0; this.dead = true;
      this.emit({ t: 'defeat' });
    }
  };

  // ---------------------------------------------------------------- update: enemies
  P.updateEnemies = function (dt) {
    var self = this, list = this.enemies;
    for (var i = 0; i < list.length; i++) {
      var e = list[i]; if (!e.alive) continue;
      e.px = e.x; e.py = e.y;
      if (e.flash > 0) e.flash -= dt;
      if (e.resT > 0) e.resT -= dt;
      if (e.markT > 0) e.markT -= dt;
      if (e.freezeImm > 0) e.freezeImm -= dt;
      if (e.slowT > 0) { e.slowT -= dt; if (e.slowT <= 0) e.slow = 0; }
      if (e.burnT > 0) {
        e.burnT -= dt; e.hp -= e.burn * dt; this.dmgBy.burn = (this.dmgBy.burn || 0) + e.burn * dt;
        if (e.hp <= 0) { this.kill(e, 'burn'); continue; }
      }
      if (e.frozenT > 0) { e.frozenT -= dt; continue; }
      var spd = e.speed * (1 - e.slow);
      if (e.enraged) spd *= 1.6;
      var d = Math.hypot(e.x, e.y) || 0.001;
      var stopR = e.ranged ? e.ranged : WALL + e.r * 0.7;
      if (e.boss) { this.bossBrain(e, dt, d, spd); continue; }
      if (d > stopR) {
        var step = Math.min(spd * dt, d - stopR);
        var nx = -e.x / d, ny = -e.y / d;
        if (e.flyer) { e.wob += dt * 3; var w = Math.sin(e.wob) * 0.6; var tx = nx - ny * w, ty = ny + nx * w; var tl = Math.hypot(tx, ty); nx = tx / tl; ny = ty / tl; }
        e.x += nx * step; e.y += ny * step;
      } else {
        if (e.def.bomber) { this.hitCastle(e.dmg, null); this.emit({ t: 'boom', x: e.x, y: e.y, r: 8, look: 'boom' }); e.alive = false; continue; }
        e.atkT -= dt * (1 - e.slow * 0.5);
        if (e.atkT <= 0) {
          e.atkT = e.atk;
          if (e.ranged) this.eprojs.push({ x: e.x, y: e.y, px: e.x, py: e.y, dmg: e.dmg, speed: 45, src: e, look: e.def.healer ? 'magic' : 'arrow' });
          else { this.hitCastle(e.dmg, e); this.emit({ t: 'melee', x: e.x, y: e.y }); }
        }
      }
      if (e.def.healer) {
        e.mechT -= dt;
        if (e.mechT <= 0) {
          e.mechT = 1.6;
          this.near(e.x, e.y, 13, TMP).forEach(function (o) { if (o !== e && !o.boss) o.hp = Math.min(o.maxHp, o.hp + o.maxHp * 0.1); });
          this.emit({ t: 'heal', x: e.x, y: e.y });
        }
      }
    }
    // separation (cheap, grid-based)
    for (i = 0; i < list.length; i++) {
      var a = list[i]; if (!a.alive || a.flyer) continue;
      var nb = this.near(a.x, a.y, a.r + 1, TMP);
      for (var j = 0; j < nb.length; j++) {
        var b = nb[j]; if (b === a || b.flyer || b.id < a.id) continue;
        var dx = b.x - a.x, dy = b.y - a.y, dd = Math.hypot(dx, dy) || 0.01, ov = a.r + b.r - dd;
        if (ov > 0) {
          var wa = b.boss ? 1 : a.boss ? 0 : 0.5, push = ov * 0.5;
          dx /= dd; dy /= dd;
          a.x -= dx * push * wa; a.y -= dy * push * wa;
          b.x += dx * push * (1 - wa); b.y += dy * push * (1 - wa);
        }
      }
      // never inside the walls
      var dc = Math.hypot(a.x, a.y), minR = WALL + a.r * 0.6;
      if (dc < minR) { a.x = a.x / (dc || 1) * minR; a.y = a.y / (dc || 1) * minR; }
    }
  };
  P.bossBrain = function (e, dt, d, spd) {
    var m = e.def.mech, self = this;
    var stopR = e.ranged ? e.ranged : WALL + e.r * 0.8;
    if (m === 'breath' && d <= stopR + 2) {
      e.orbitAng = Math.atan2(e.y, e.x) + dt * spd / stopR;
      e.x = Math.cos(e.orbitAng) * stopR; e.y = Math.sin(e.orbitAng) * stopR;
    } else if (d > stopR) {
      var step = Math.min(spd * dt, d - stopR);
      e.x -= e.x / d * step; e.y -= e.y / d * step;
    }
    var atWall = d <= stopR + 2.5;
    if (!e.enraged && e.hp < e.maxHp * 0.4 && (m === 'slam' || m === 'final')) { e.enraged = true; this.emit({ t: 'enrage' }); }
    if (atWall) {
      e.atkT -= dt;
      if (e.atkT <= 0) {
        e.atkT = e.atk * (e.enraged ? 0.7 : 1);
        if (e.ranged) this.eprojs.push({ x: e.x, y: e.y, px: e.x, py: e.y, dmg: e.dmg, speed: 40, src: e, look: m === 'breath' ? 'fire' : 'magic', big: true });
        else this.hitCastle(e.dmg, e);
      }
    }
    e.mechT -= dt;
    if (e.windT > 0) {
      e.windT -= dt;
      if (e.windT <= 0) {
        if (m === 'slam') { this.hitCastle(e.dmg * 2.5, null); this.emit({ t: 'slam', x: e.x, y: e.y }); }
        if (m === 'final') { this.hitCastle(e.dmg * 2, null); this.emit({ t: 'slam', x: e.x, y: e.y }); }
      }
    }
    if (e.mechT <= 0) {
      if (m === 'slam') { e.mechT = 6; if (atWall) { e.windT = 1.1; this.emit({ t: 'windup', x: e.x, y: e.y, r: 14 }); } }
      else if (m === 'summon') {
        e.mechT = 5;
        var n = 3 + Math.floor(this.round / 6);
        for (var i = 0; i < n; i++) { var a = this.rng() * TAU; this.spawn(i % 3 === 2 ? 'runner' : 'grunt', 0, 0, e.x + Math.cos(a) * 6, e.y + Math.sin(a) * 6); }
        e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.03);
        this.emit({ t: 'summon', x: e.x, y: e.y });
      } else if (m === 'breath') {
        e.mechT = 3;
        if (atWall) { this.hitCastle(e.dmg * 0.8, null); this.emit({ t: 'breath', x: e.x, y: e.y }); }
      } else if (m === 'armor') {
        e.mechT = 7;
        this.eprojs.push({ x: e.x, y: e.y, px: e.x, py: e.y, dmg: e.dmg * 1.5, speed: 30, src: e, look: 'rock', big: true });
      } else if (m === 'final') {
        e.mechT = 4;
        var kinds = ['grunt', 'runner', 'knight', 'bat'];
        for (var j = 0; j < 4 + (e.enraged ? 3 : 0); j++) { var b = this.rng() * TAU; this.spawn(kinds[j % 4], 0, 0, e.x + Math.cos(b) * 8, e.y + Math.sin(b) * 8); }
        if (atWall || d < 45) { e.windT = 1.2; this.emit({ t: 'windup', x: 0, y: 0, r: 16 }); }
        this.emit({ t: 'summon', x: e.x, y: e.y });
      }
    }
  };

  // ---------------------------------------------------------------- update: weapons
  P.updateWeapons = function (dt) {
    var self = this, s = this.s;
    for (var i = 0; i < this.weapons.length; i++) {
      var w = this.weapons[i], d = W[w.id], R = this.weaponRange(w), star = starOf(w.copies);
      var cd = this.weaponCd(w);
      if (d.kind === 'orbit') { this.updateOrbit(w, d, dt, cd, star, i); continue; }
      w.t -= dt;
      if (w.t > 0) continue;
      var fired = this.fire(w, d, R, star, i);
      if (fired) {
        w.t += cd; if (w.t < -cd) w.t = 0;
        w.last = this.t;
        if (this.hasRelic('twin') && this.rng() < 0.15) this.fire(w, d, R, star, i);
        if (d.family === 'storm' && this.setLevel('storm') >= 2 && this.rng() < 0.15 && d.kind !== 'aura') this.fire(w, d, R, star, i);
      } else w.t = 0;
    }
  };
  P.fire = function (w, d, R, star, slot) {
    var self = this, s = this.s, hit = this.baseHit(w), src = w.id, o = this.slotPos(slot);
    var extraPierce = (d.family === 'archery' && this.setLevel('archery') >= 2) ? 1 : 0;
    var wm = w.mods, xp = wm.proj || 0;
    var radMul = (d.family === 'siege' && this.setLevel('siege') >= 1) ? 1.35 : 1;
    radMul *= (1 + 0.12 * (star - 1)) * (1 + (wm.radius || 0));
    extraPierce += wm.pierce || 0;
    var t, k, n;
    switch (d.kind) {
      case 'single':
        n = 1 + s.proj + xp;
        var ts = this.nearestN(R, n); if (!ts.length) return false;
        for (k = 0; k < n; k++) {
          t = ts[k % ts.length];
          this.projs.push({ kind: 'homing', x: o.x, y: o.y, px: o.x, py: o.y, tgt: t, speed: d.speed, dmg: hit, fam: d.family, src: src, slow: d.slow, look: w.id, life: 2 });
        }
        return true;
      case 'pierce':
      case 'fan':
        t = this.nearestInRange(R); if (!t) return false;
        var base = Math.atan2(t.y - o.y, t.x - o.x);
        n = (d.kind === 'fan' ? d.count : 1) + s.proj + xp;
        var spread = d.kind === 'fan' ? d.spread : 0.1;
        for (k = 0; k < n; k++) {
          var a = base + (k - (n - 1) / 2) * spread;
          this.projs.push({ kind: 'line', x: o.x, y: o.y, px: o.x, py: o.y, vx: Math.cos(a) * d.speed, vy: Math.sin(a) * d.speed, dist: 0, maxDist: R + 12,
            dmg: hit, fam: d.family, src: src, pierce: (d.pierce || 1) + extraPierce, hit: {}, look: w.id, big: !!d.big, freeze: d.freeze });
        }
        return true;
      case 'splash':
        n = 1 + s.proj + xp;
        var tl = d.lob ? [] : this.nearestN(R, n);
        if (d.lob) for (k = 0; k < n; k++) { var re = this.randomEnemy(R); if (re) tl.push(re); }
        if (!tl.length) return false;
        for (k = 0; k < n; k++) {
          t = tl[k % tl.length];
          if (d.lob) {
            var dist = Math.hypot(t.x - o.x, t.y - o.y), ft = Math.max(0.5, dist / d.speed);
            this.projs.push({ kind: 'lob', x: o.x, y: o.y, px: o.x, py: o.y, sx: o.x, sy: o.y, tx: t.x, ty: t.y, ft: ft, ft0: ft, dmg: hit, fam: d.family, src: src, r: d.radius * radMul, look: w.id });
          } else {
            this.projs.push({ kind: 'homing', x: o.x, y: o.y, px: o.x, py: o.y, tgt: t, speed: d.speed, dmg: hit, fam: d.family, src: src, splash: d.radius * radMul, look: w.id, life: 2.5 });
          }
        }
        return true;
      case 'chain':
        t = this.nearestInRange(R); if (!t) return false;
        var bounces = d.bounces + s.proj + (this.setLevel('storm') >= 1 ? 1 : 0) + (star - 1) + (wm.bounce || 0);
        var pts = [{ x: o.x, y: o.y }], seen = {}, cur = t;
        for (k = 0; k <= bounces && cur; k++) {
          seen[cur.id] = true; pts.push({ x: cur.x, y: cur.y });
          var cx = cur.x, cy = cur.y;
          this.damage(cur, hit * Math.pow(0.85, k), { fam: d.family, src: src });
          var nb = this.near(cx, cy, d.jump * (1 + (wm.jump || 0)), TMP), nx = null, nd = 1e9;
          for (var j = 0; j < nb.length; j++) { var q = nb[j]; if (seen[q.id]) continue; var qd = (q.x - cx) * (q.x - cx) + (q.y - cy) * (q.y - cy); if (qd < nd) { nd = qd; nx = q; } }
          cur = nx;
        }
        this.emit({ t: 'chain', pts: pts });
        return true;
      case 'aura':
        var inR = this.near(0, 0, R, TMP).slice(); if (!inR.length) return false;
        for (k = 0; k < inR.length; k++) this.damage(inR[k], hit, { fam: d.family, src: src, slow: d.slow, noCrit: false });
        return true;
      case 'strike':
        n = d.count + s.proj + xp + (d.family === 'storm' && this.setLevel('storm') >= 1 ? 1 : 0);
        var any = false;
        for (k = 0; k < n; k++) {
          t = this.randomEnemy(R); if (!t) break; any = true;
          this.strikes.push({ x: t.x, y: t.y, t: d.delay, t0: d.delay, r: d.radius * radMul, dmg: hit, fam: d.family, src: src, kind: d.bolt ? 'bolt' : d.family === 'frost' ? 'ice' : 'meteor', slow: d.slow });
        }
        return any;
      case 'nova':
        if (!this.nearestInRange(R)) return false;
        for (k = 0; k <= (wm.pulse || 0); k++)
          this.novas.push({ r: -28 * k, max: R * (1 + 0.1 * (star - 1)), speed: 70, dmg: hit, fam: d.family, src: src, hit: {}, freeze: d.freeze, burn: d.burn, look: w.id, echo: k > 0 });
        return true;
      case 'cone':
        t = this.nearestInRange(R); if (!t) return false;
        var ca = Math.atan2(t.y, t.x), half = Math.min(Math.PI, d.arc / 2 * (1 + 0.15 * (star - 1)) * (1 + (wm.arc || 0)));
        var cands = this.near(0, 0, R, TMP).slice();
        for (k = 0; k < cands.length; k++) {
          var c = cands[k], da = Math.atan2(c.y, c.x) - ca;
          while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU;
          if (Math.abs(da) <= half) this.damage(c, hit, { fam: d.family, src: src });
        }
        w.coneA = ca; w.coneR = R; w.coneHalf = half;
        return true;
      case 'mine':
        var mine = 0; for (k = 0; k < this.mines.length; k++) if (this.mines[k].w === w) mine++;
        if (mine >= d.max + (s.proj + xp) * 3) return false;
        var ma = this.rng() * TAU, mr = 14 + this.rng() * (R - 14);
        this.mines.push({ x: Math.cos(ma) * mr, y: Math.sin(ma) * mr, w: w, dmg: hit, r: d.radius * radMul, fam: d.family, src: src, arm: 0.6 });
        return true;
    }
    return false;
  };
  P.updateOrbit = function (w, d, dt, cd, star, slot) {
    var n = d.count + this.s.proj + (star - 1) + (w.mods.proj || 0), R = d.orbitR * this.s.range * (1 + (w.mods.orbit || 0));
    w.ang = (w.ang + d.spin * dt * Math.min(2, this.s.aspd)) % TAU;
    w.orbN = n; w.orbR = R;
    var hit = this.baseHit(w), t = this.t;
    for (var k = 0; k < n; k++) {
      var a = w.ang + k * TAU / n, x = Math.cos(a) * R, y = Math.sin(a) * R;
      var list = this.near(x, y, 2.6, TMP);
      for (var j = 0; j < list.length; j++) {
        var e = list[j];
        if (!e.orbitHit) e.orbitHit = {};
        var key = w.id;
        if (e.orbitHit[key] != null && t - e.orbitHit[key] < cd) continue;
        e.orbitHit[key] = t;
        this.damage(e, hit, { fam: d.family, src: w.id });
      }
    }
  };

  // ---------------------------------------------------------------- update: projectiles and effects
  P.updateProjs = function (dt) {
    var list = this.projs, keep = [];
    for (var i = 0; i < list.length; i++) {
      var p = list[i]; p.px = p.x; p.py = p.y;
      if (p.kind === 'homing') {
        p.life -= dt;
        var t = p.tgt;
        if (t && t.alive) { p.lx = t.x; p.ly = t.y; }
        var tx = p.lx != null ? p.lx : p.x, ty = p.ly != null ? p.ly : p.y;
        var dx = tx - p.x, dy = ty - p.y, dd = Math.hypot(dx, dy), step = p.speed * dt;
        var reach = (t && t.alive ? t.r : 1);
        if (dd <= step + reach) {
          p.x = tx; p.y = ty;
          if (p.splash) this.explode(p.x, p.y, p.splash, p.dmg, p.src, p.fam === 'fire' ? 'fire' : 'boom', p.fam);
          else if (t && t.alive) this.damage(t, p.dmg, { fam: p.fam, src: p.src, slow: p.slow });
          continue;
        }
        if (p.life <= 0) continue;
        p.x += dx / dd * step; p.y += dy / dd * step; p.a = Math.atan2(dy, dx);
        keep.push(p);
      } else if (p.kind === 'line') {
        var sx = p.vx * dt, sy = p.vy * dt;
        p.x += sx; p.y += sy; p.dist += Math.hypot(sx, sy); p.a = Math.atan2(p.vy, p.vx);
        var cand = this.near(p.x, p.y, p.big ? 2.2 : 1.2, TMP), dead = false;
        for (var j = 0; j < cand.length; j++) {
          var e = cand[j]; if (p.hit[e.id]) continue;
          p.hit[e.id] = true;
          this.damage(e, p.dmg, { fam: p.fam, src: p.src, freeze: p.freeze });
          if (--p.pierce <= 0) { dead = true; break; }
        }
        if (dead || p.dist > p.maxDist) continue;
        keep.push(p);
      } else if (p.kind === 'lob') {
        p.ft -= dt;
        var k = 1 - Math.max(0, p.ft) / p.ft0;
        p.x = p.sx + (p.tx - p.sx) * k; p.y = p.sy + (p.ty - p.sy) * k; p.k = k;
        if (p.ft <= 0) { this.explode(p.tx, p.ty, p.r, p.dmg, p.src, 'boom', p.fam); continue; }
        keep.push(p);
      }
    }
    this.projs = keep;
  };
  P.updateEffects = function (dt) {
    var self = this, i;
    var ks = [];
    for (i = 0; i < this.strikes.length; i++) {
      var st = this.strikes[i]; st.t -= dt;
      if (st.t <= 0) {
        var look = st.kind === 'bolt' ? 'bolt' : st.kind === 'tap' ? 'rock' : st.kind === 'ice' ? 'ice' : 'fire';
        this.explode(st.x, st.y, st.r, st.dmg, st.src || (st.kind === 'tap' ? 'catapult' : null), look, st.fam, st.slow);
      } else ks.push(st);
    }
    this.strikes = ks;
    var kn = [];
    for (i = 0; i < this.novas.length; i++) {
      var nv = this.novas[i], r0 = nv.r; nv.r += nv.speed * dt;
      if (nv.r <= 0) { kn.push(nv); continue; }
      var ring = this.near(0, 0, nv.r, TMP).slice();
      for (var j = 0; j < ring.length; j++) {
        var e = ring[j]; if (nv.hit[e.id]) continue;
        nv.hit[e.id] = true;
        this.damage(e, nv.dmg, { fam: nv.fam, src: nv.src, freeze: nv.freeze, burn: nv.burn });
      }
      if (nv.r < nv.max) kn.push(nv);
    }
    this.novas = kn;
    var km = [];
    for (i = 0; i < this.mines.length; i++) {
      var m = this.mines[i];
      if (m.arm > 0) { m.arm -= dt; km.push(m); continue; }
      if (this.near(m.x, m.y, 2.5, TMP).length) { this.explode(m.x, m.y, m.r, m.dmg, m.src, 'boom', m.fam); continue; }
      km.push(m);
    }
    this.mines = km;
    var ke = [];
    for (i = 0; i < this.eprojs.length; i++) {
      var p = this.eprojs[i]; p.px = p.x; p.py = p.y;
      var d = Math.hypot(p.x, p.y), step = p.speed * dt;
      if (d <= WALL + step) { this.hitCastle(p.dmg, p.src); continue; }
      p.x -= p.x / d * step; p.y -= p.y / d * step;
      ke.push(p);
    }
    this.eprojs = ke;
  };
  P.updateBalloon = function (dt) {
    if (this.balloon) {
      var b = this.balloon; b.px = b.x; b.py = b.y;
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      if (b.life <= 0) this.balloon = null;
      return;
    }
    if (this.round < 2) return;
    this.balloonT -= dt;
    if (this.balloonT <= 0) {
      this.balloonT = 65 + this.rng() * 30;
      var a = this.rng() * TAU, sx = Math.cos(a) * 70, sy = Math.sin(a) * 70, ex = -sx + (this.rng() - 0.5) * 40, ey = -sy + (this.rng() - 0.5) * 40;
      var life = 13;
      this.balloon = { x: sx, y: sy, px: sx, py: sy, vx: (ex - sx) / life, vy: (ey - sy) / life, life: life };
      this.emit({ t: 'balloonIn' });
    }
  };

  // ---------------------------------------------------------------- main step
  P.step = function (dt) {
    if (this.dead || this.pendingRelics || this.pendingPerk) return;
    this.t += dt;
    var c = this.castle;
    if (c.invuln > 0) c.invuln -= dt;
    if (c.hitT > 0) c.hitT -= dt;
    if (this.tapT > 0) this.tapT -= dt;
    if (this.phase === 'prep') {
      this.prepT -= dt;
      for (var i = 0; i < this.weapons.length; i++) { var w = this.weapons[i]; if (W[w.id].kind === 'orbit') w.ang = (w.ang + W[w.id].spin * dt) % TAU; }
      if (this.prepT <= 0) { this.phase = 'fight'; this.startRound(); }
      return;
    }
    this.roundT += dt;
    if (this.roundT >= B.roundLen) this.endRound();
    this.goldAcc += this.incomePerSec() * dt;
    if (this.goldAcc >= 1) { var g = Math.floor(this.goldAcc); this.goldAcc -= g; this.gold += g; this.goldEarned += g; }
    c.hp = Math.min(c.maxHp, c.hp + this.s.regen * dt);
    this.updateSpawns(dt);
    if (this.spawnQ.length) { Array.prototype.push.apply(this.enemies, this.spawnQ); this.spawnQ.length = 0; }
    this.buildGrid();
    this.updateEnemies(dt);
    this.buildGrid();
    this.updateWeapons(dt);
    this.updateProjs(dt);
    this.updateEffects(dt);
    this.updateBalloon(dt);
    if (this.spawnQ.length) { Array.prototype.push.apply(this.enemies, this.spawnQ); this.spawnQ.length = 0; }
    var alive = [];
    for (var k = 0; k < this.enemies.length; k++) if (this.enemies[k].alive) alive.push(this.enemies[k]);
    this.enemies = alive;
    if (alive.length > this.peakEnemies) this.peakEnemies = alive.length;
  };

  P.summary = function () {
    var top = [], self = this;
    for (var k in this.dmgBy) top.push({ id: k, dmg: this.dmgBy[k] });
    top.sort(function (a, b) { return b.dmg - a.dmg; });
    return { level: this.level, round: this.round, kills: this.kills, bosses: this.bossKills, time: this.t, won: this.won, gold: this.goldEarned, top: top.slice(0, 3) };
  };

  Sim.starOf = starOf; Sim.nextStarAt = nextStarAt; Sim.STAR_BONUS = STAR_BONUS; Sim.WALL = WALL; Sim.RNG = RNG;
  if (typeof module !== 'undefined' && module.exports) module.exports = Sim;
  else { root.CF = root.CF || {}; root.CF.Sim = Sim; }
})(typeof window !== 'undefined' ? window : this);
