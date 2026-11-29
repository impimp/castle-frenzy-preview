/* Castle Frenzy — a simple auto-player used by the balance sim (test.js) and the ?bot=1 demo mode. */
(function (root) {
  'use strict';
  var DATA = (typeof module !== 'undefined' && module.exports) ? require('./data.js') : root.CF.DATA;
  var W = DATA.W, U = DATA.U;

  // skill: 0 = buys random affordable cards, 1 = sensible priorities + taps the catapult.
  function Bot(sim, skill) { this.sim = sim; this.skill = skill == null ? 1 : skill; this.think = 0; }

  Bot.prototype.score = function (c) {
    var s = this.sim;
    if (c.type === 'w') {
      var o = s.owned(c.id), base = { common: 10, rare: 16, epic: 26, legendary: 40 }[c.rarity];
      if (o) return base + 14 + (o.copies === 2 || o.copies === 8 ? 10 : 0);
      var fam = W[c.id].family, fc = s.famCount[fam] || 0;
      return base + (fc === 1 ? 6 : fc === 2 ? 8 : 0) + (s.weapons.length < 3 ? 20 : 0);
    }
    var u = U[c.id];
    if (u.consumable) return s.castle.hp < s.castle.maxHp * 0.45 ? 40 : 0;
    if (u.fam) return 6 + 5 * (s.famCount[u.fam] || 0);
    var r = s.round;
    switch (c.id) {
      case 'tax': case 'goldmine': return r < 10 ? 15 : 4;
      case 'treasury': return r < 8 ? 9 : 2;
      case 'bounty': return r < 10 ? 8 : 3;
      case 'slot': return s.weapons.length >= s.s.slots ? 30 : 12;
      case 'sharp': case 'quick': return 11;
      case 'overcharge': return 24;
      case 'execute': return 14;
      case 'crit': return 10;
      case 'walls': case 'mason': return s.castle.hp < s.castle.maxHp * 0.6 ? 14 : 6;
      case 'fortress': return 12;
      case 'spikes': return 7;
      default: return 5;
    }
  };

  Bot.prototype.update = function (dt) {
    var s = this.sim;
    if (s.pendingRelics) { s.chooseRelic(s.pendingRelics[0]); return; }
    if (s.pendingPerk) { s.choosePerk(s.rng() < 0.5 ? 0 : 1); return; }
    if (s.dead) return;
    this.think -= dt;
    if (this.think > 0) return;
    this.think = 0.5;
    var self = this;
    if (this.skill === 0) {
      var opts = [];
      s.shop.forEach(function (c, i) { if (!s.cardBlock(c)) opts.push(i); });
      if (opts.length) s.buy(opts[(s.rng() * opts.length) | 0]);
      return;
    }
    // buy the best card we can afford; save up when a good card is close
    var best = -1, bs = 0;
    s.shop.forEach(function (c, i) {
      var why = s.cardBlock(c); if (why && why !== 'gold') return;
      var sc = self.score(c); if (why === 'gold') return;
      if (sc > bs) { bs = sc; best = i; }
    });
    if (best >= 0 && bs >= 6) s.buy(best);
    else if (s.gold > 260 + s.round * 40 && s.rerollCost() < s.gold * 0.15) s.reroll();
    if (s.phase === 'fight' && s.tapT <= 0) {
      var t = s.nearestInRange(60);
      if (t) s.tap(t.x, t.y);
    }
    if (s.castle.hp < s.castle.maxHp * 0.25 && s.bombs > 0 && s.enemies.length > 15) s.useBomb();
    if (s.balloon) s.tapBalloon(s.balloon.x, s.balloon.y) && s.addGold(s.balloonGold());
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = Bot;
  else { root.CF = root.CF || {}; root.CF.Bot = Bot; }
})(typeof window !== 'undefined' ? window : this);
