/* Castle Frenzy — content (data only). Runs in the browser (window.CF.DATA) and in Node (require). */
(function (root) {
  'use strict';

  // World units: castle at (0,0). Island radius 60, enemies spawn just offshore at 82.
  var RANGE = { short: 28, mid: 42, long: 58, max: 78 };

  var RARITY = {
    common:    { name: 'Common',    color: '#b8c4cf', wPrice: 120,  uPrice: 90 },
    rare:      { name: 'Rare',      color: '#4fa3ff', wPrice: 280,  uPrice: 220 },
    epic:      { name: 'Epic',      color: '#b65cff', wPrice: 650,  uPrice: 520 },
    legendary: { name: 'Legendary', color: '#ffb02e', wPrice: 1400, uPrice: 1200 }
  };

  // Each family is a damage type. Enemies resist some types and are weak to others.
  // Set bonuses when you field 2 / 3 different weapons of the same family.
  var FAMILIES = {
    archery: { name: 'Pierce', color: '#f2c14e', dark: '#8a6a1c',
      sets: [ { n: 2, text: '+25% Pierce attack speed' }, { n: 3, text: 'Arrows pierce +1 enemy' } ] },
    fire:    { name: 'Fire',   color: '#ff6b3d', dark: '#8f2c12',
      sets: [ { n: 2, text: 'Fire hits burn (+30% over 3 s)' }, { n: 3, text: 'Burning enemies explode on death' } ] },
    frost:   { name: 'Frost',  color: '#6fd3ff', dark: '#1f6e8f',
      sets: [ { n: 2, text: 'Frost slows 50% stronger' }, { n: 3, text: 'Slowed enemies take +30% damage' } ] },
    storm:   { name: 'Shock',  color: '#c79bff', dark: '#5b2f9a',
      sets: [ { n: 2, text: 'Chains and strikes +1' }, { n: 3, text: '15% chance to strike twice' } ] },
    siege:   { name: 'Blast',  color: '#e0a86e', dark: '#6b4423',
      sets: [ { n: 2, text: '+35% blast radius' }, { n: 3, text: '+40% Blast damage to big enemies' } ] }
  };

  // kind: single | pierce | fan | splash | chain | orbit | aura | strike | nova | cone | mine
  // locked: unlock it in the Armory with gems. One common per damage type is free.
  var WEAPONS = [
    // ---- Pierce
    { id: 'longbow',  name: 'Longbow',      family: 'archery', rarity: 'common', kind: 'single', dmg: 10, cd: 0.5, range: 'long', speed: 130,
      desc: 'Quick arrows at the closest enemy.' },
    { id: 'crossbow', name: 'Crossbow',     family: 'archery', rarity: 'rare', kind: 'pierce', dmg: 17, cd: 0.9, range: 'long', speed: 150, pierce: 2,
      desc: 'Heavy bolts that punch through 2 enemies.', locked: true },
    { id: 'volley',   name: 'Volley Bow',   family: 'archery', rarity: 'rare', kind: 'fan', dmg: 11, cd: 0.8, range: 'mid', speed: 120, count: 3, spread: 0.32,
      desc: 'Fires a fan of 3 arrows.', locked: true },
    { id: 'ballista', name: 'Ballista',     family: 'archery', rarity: 'epic', kind: 'pierce', dmg: 95, cd: 1.9, range: 'max', speed: 170, pierce: 99, big: true,
      desc: 'A giant spear that skewers a whole line.', locked: true },
    { id: 'skylance', name: 'Sky Lance',    family: 'archery', rarity: 'legendary', kind: 'fan', dmg: 120, cd: 1.5, range: 'max', speed: 180, count: 3, spread: 0.22, pierce: 99, big: true,
      desc: 'Three holy lances that pierce everything.', locked: true },
    // ---- Fire
    { id: 'firebolt', name: 'Fire Bolt',    family: 'fire', rarity: 'common', kind: 'splash', dmg: 14, cd: 0.9, range: 'mid', speed: 75, radius: 6,
      desc: 'Fireballs that splash nearby enemies.' },
    { id: 'spout',    name: 'Flame Spout',  family: 'fire', rarity: 'rare', kind: 'cone', dmg: 9, cd: 0.2, range: 'short', arc: 0.75,
      desc: 'Sprays fire at everything close to the walls.', locked: true },
    { id: 'orbs',     name: 'Fire Orbs',    family: 'fire', rarity: 'rare', kind: 'orbit', dmg: 16, cd: 0.45, range: 'short', count: 2, orbitR: 17, spin: 2.2,
      desc: '2 fire orbs circle the castle.', locked: true },
    { id: 'meteor',   name: 'Meteor Tower', family: 'fire', rarity: 'epic', kind: 'strike', dmg: 130, cd: 2.4, range: 'max', radius: 10, count: 1, delay: 0.8,
      desc: 'Calls a meteor on a random enemy.', locked: true },
    { id: 'inferno',  name: 'Inferno Ring', family: 'fire', rarity: 'legendary', kind: 'nova', dmg: 90, cd: 2.6, range: 'long', burn: true,
      desc: 'A ring of fire that burns the whole island.', locked: true },
    // ---- Frost
    { id: 'shard',    name: 'Frost Shard',  family: 'frost', rarity: 'common', kind: 'single', dmg: 9, cd: 0.6, range: 'long', speed: 115, slow: 0.3,
      desc: 'Ice shards that slow enemies by 30%.' },
    { id: 'blizzard', name: 'Blizzard',     family: 'frost', rarity: 'rare', kind: 'aura', dmg: 3, cd: 0.5, range: 'short', slow: 0.4,
      desc: 'Freezing wind around the castle. Slows 40%.', locked: true },
    { id: 'icicles',  name: 'Icicle Rain',  family: 'frost', rarity: 'rare', kind: 'strike', dmg: 26, cd: 1.3, range: 'long', radius: 5, count: 3, delay: 0.5, slow: 0.35,
      desc: '3 icicles fall on enemies and slow them.', locked: true },
    { id: 'nova',     name: 'Ice Nova',     family: 'frost', rarity: 'epic', kind: 'nova', dmg: 40, cd: 3.0, range: 'mid', freeze: 1.2,
      desc: 'Freezes every enemy it touches for 1.2 s.', locked: true },
    { id: 'glacier',  name: 'Glacier Lance',family: 'frost', rarity: 'legendary', kind: 'pierce', dmg: 160, cd: 1.7, range: 'max', speed: 140, pierce: 99, big: true, freeze: 0.8,
      desc: 'A spear of ice that freezes a whole line.', locked: true },
    // ---- Shock
    { id: 'spark',    name: 'Spark Coil',   family: 'storm', rarity: 'common', kind: 'chain', dmg: 9, cd: 1.0, range: 'mid', bounces: 3, jump: 15,
      desc: 'Lightning that jumps between 3 enemies.' },
    { id: 'tesla',    name: 'Tesla Tower',  family: 'storm', rarity: 'rare', kind: 'chain', dmg: 20, cd: 0.4, range: 'long', bounces: 1, jump: 12,
      desc: 'Rapid zaps that jump once.', locked: true },
    { id: 'ring',     name: 'Thunder Ring', family: 'storm', rarity: 'rare', kind: 'nova', dmg: 24, cd: 2.2, range: 'mid',
      desc: 'A shockwave that hits everything nearby.', locked: true },
    { id: 'cloud',    name: 'Storm Cloud',  family: 'storm', rarity: 'epic', kind: 'strike', dmg: 60, cd: 1.6, range: 'max', radius: 5, count: 3, delay: 0.35, bolt: true,
      desc: 'Calls 3 lightning bolts anywhere on the island.', locked: true },
    { id: 'hammer',   name: 'Thunder Hammer', family: 'storm', rarity: 'legendary', kind: 'nova', dmg: 150, cd: 2.4, range: 'long', freeze: 0.6,
      desc: 'A thunderclap that stuns the whole island.', locked: true },
    // ---- Blast
    { id: 'cannon',   name: 'Cannon',       family: 'siege', rarity: 'common', kind: 'splash', dmg: 24, cd: 1.4, range: 'mid', speed: 80, radius: 7,
      desc: 'Slow, heavy cannonballs with a big blast.' },
    { id: 'blades',   name: 'Spinning Blades', family: 'siege', rarity: 'rare', kind: 'orbit', dmg: 14, cd: 0.35, range: 'short', count: 3, orbitR: 11, spin: 3.6,
      desc: '3 saw blades spin around the walls.', locked: true },
    { id: 'mortar',   name: 'Mortar',       family: 'siege', rarity: 'rare', kind: 'splash', dmg: 55, cd: 2.6, range: 'max', speed: 48, radius: 12, lob: true,
      desc: 'Lobs shells across the whole island.', locked: true },
    { id: 'mines',    name: 'Mine Layer',   family: 'siege', rarity: 'epic', kind: 'mine', dmg: 110, cd: 1.1, range: 'long', radius: 10, max: 12,
      desc: 'Plants mines on the island. Boom.', locked: true },
    { id: 'bombard',  name: 'Royal Bombard',family: 'siege', rarity: 'legendary', kind: 'splash', dmg: 320, cd: 2.2, range: 'max', speed: 60, radius: 16, lob: true,
      desc: 'Huge shells that flatten crowds.', locked: true }
  ];

  // Specializations offered when a weapon merges: every weapon has its own pair at ★★ (s2) and at ★★★ (s3).
  // mods: dmg aspd range proj pierce radius bounce jump orbit arc crit critDmg boss pure
  //       slow (extra slow on hit) freezeCh (chance to freeze 0.8 s) freeze (+s to its own freeze) burn (burn strength)
  //       mark (enemies hit take +x damage from everything for 3 s) chill (+x damage to slowed/frozen enemies)
  //       blast (hits explode for x of the damage) zap (chance a hit arcs to another enemy) exec (kills enemies below x HP)
  //       gold (+x gold from its kills) leech (castle heals x max HP per kill) pulse (extra delayed ring)
  function pk(icon, name, desc, mods) { return { icon: icon, name: name, desc: desc, mods: mods }; }
  var PERKS = {
    longbow: {
      s2: [ pk('volley', 'Twin Arrows', '+1 arrow per shot', { proj: 1 }),
            pk('target', 'Sharp Tips', '+20% critical chance', { crit: 0.2 }) ],
      s3: [ pk('eye', "Hunter's Mark", 'Enemies hit take +25% damage from all towers for 3 s', { mark: 0.25 }),
            pk('longbow', 'Sniper', '+50% range and +100% critical damage', { range: 0.5, critDmg: 1 }) ] },
    crossbow: {
      s2: [ pk('crossbow', 'Bodkin Bolts', '+2 pierce and +30% damage', { pierce: 2, dmg: 0.3 }),
            pk('clock', 'Rapid Reload', '+60% attack speed', { aspd: 0.6 }) ],
      s3: [ pk('breaker', 'Armor Piercer', 'Ignores enemy resistances', { pure: 1 }),
            pk('volley', 'Repeater', '+2 bolts per shot', { proj: 2 }) ] },
    volley: {
      s2: [ pk('volley', 'Wider Fan', '+2 arrows per shot', { proj: 2 }),
            pk('spike', 'Barbed Arrows', '+40% damage, hits slow 20%', { dmg: 0.4, slow: 0.2 }) ],
      s3: [ pk('firebolt', 'Fire Arrows', 'Arrows set enemies on fire, +30% damage', { burn: 1, dmg: 0.3 }),
            pk('clock', 'Endless Quiver', '+60% attack speed and +1 pierce', { aspd: 0.6, pierce: 1 }) ] },
    ballista: {
      s2: [ pk('clock', 'Winch', '+60% attack speed', { aspd: 0.6 }),
            pk('bomb', 'Exploding Tip', 'Every hit explodes for 50% damage', { blast: 0.5 }) ],
      s3: [ pk('skull', 'Titan Spear', '+150% damage to bosses and big enemies', { boss: 1.5 }),
            pk('ballista', 'Twin Ballista', '+1 spear per shot', { proj: 1 }) ] },
    skylance: {
      s2: [ pk('clock', 'Holy Fervor', '+40% attack speed', { aspd: 0.4 }),
            pk('target', 'Judgement', '+20% critical chance, +50% critical damage', { crit: 0.2, critDmg: 0.5 }) ],
      s3: [ pk('crown', 'Divine Light', 'Hits have 25% chance to stun', { freezeCh: 0.25 }),
            pk('heart', 'Sanctify', 'Kills heal the castle, +30% damage', { leech: 0.004, dmg: 0.3 }) ] },
    firebolt: {
      s2: [ pk('bomb', 'Big Boom', '+45% blast radius', { radius: 0.45 }),
            pk('plus', 'Barrage', '+1 fireball per shot', { proj: 1 }) ],
      s3: [ pk('firebolt', 'Napalm', 'Fireballs burn twice as hard', { burn: 2 }),
            pk('inferno', 'Pyroclasm', '+80% damage and +25% radius', { dmg: 0.8, radius: 0.25 }) ] },
    spout: {
      s2: [ pk('spout', 'Wide Spray', '+60% spray angle', { arc: 0.6 }),
            pk('eye', 'Pressure', '+35% range', { range: 0.35 }) ],
      s3: [ pk('breaker', 'Blue Flame', 'Ignores enemy resistances', { pure: 1 }),
            pk('spike', 'Melt', 'Enemies hit take +30% damage from all towers for 3 s', { mark: 0.3 }) ] },
    orbs: {
      s2: [ pk('orbs', 'Swarm', '+2 orbs', { proj: 2 }),
            pk('blades', 'Wide Orbit', '+50% orbit size, +30% damage', { orbit: 0.5, dmg: 0.3 }) ],
      s3: [ pk('inferno', 'Solar Flare', 'Orbs burn hard, +40% damage', { burn: 2, dmg: 0.4 }),
            pk('bomb', 'Comet Orbs', 'Every orb hit explodes for 60% damage', { blast: 0.6 }) ] },
    meteor: {
      s2: [ pk('meteor', 'Meteor Shower', '+1 meteor per cast', { proj: 1 }),
            pk('bomb', 'Crater', '+45% impact radius', { radius: 0.45 }) ],
      s3: [ pk('skull', 'Extinction', '+150% damage to bosses and big enemies', { boss: 1.5 }),
            pk('firebolt', 'Scorched Earth', 'Impacts burn and slow 30%', { burn: 2, slow: 0.3 }) ] },
    inferno: {
      s2: [ pk('eye', 'Reach', '+30% range', { range: 0.3 }),
            pk('sword', 'Intensity', '+70% damage', { dmg: 0.7 }) ],
      s3: [ pk('ring', 'Second Ring', 'A second fire ring follows every blast', { pulse: 1 }),
            pk('inferno', 'Hellfire', 'Burns hard, enemies hit take +20% damage for 3 s', { burn: 2, mark: 0.2 }) ] },
    shard: {
      s2: [ pk('shard', 'Splinter', '+1 shard per shot', { proj: 1 }),
            pk('blizzard', 'Deep Chill', 'Shards slow 25% more', { slow: 0.25 }) ],
      s3: [ pk('nova', 'Flash Freeze', 'Hits have 25% chance to freeze', { freezeCh: 0.25 }),
            pk('breaker', 'Shatter', '+100% damage to slowed or frozen enemies', { chill: 1 }) ] },
    blizzard: {
      s2: [ pk('eye', 'Wider Storm', '+35% range', { range: 0.35 }),
            pk('sword', 'Biting Cold', '+100% damage', { dmg: 1 }) ],
      s3: [ pk('nova', 'Whiteout', 'Slows 25% more and can freeze', { slow: 0.25, freezeCh: 0.08 }),
            pk('blizzard', 'Frostbite', 'Enemies in the storm take +25% damage from all towers', { mark: 0.25 }) ] },
    icicles: {
      s2: [ pk('plus', 'Hailstorm', '+2 icicles per cast', { proj: 2 }),
            pk('bomb', 'Big Icicles', '+45% radius, +20% damage', { radius: 0.45, dmg: 0.2 }) ],
      s3: [ pk('nova', 'Frozen Spikes', 'Impacts have 30% chance to freeze', { freezeCh: 0.3 }),
            pk('breaker', 'Ice Age', '+80% damage to slowed or frozen enemies, +1 icicle', { chill: 0.8, proj: 1 }) ] },
    nova: {
      s2: [ pk('eye', 'Reach', '+30% range', { range: 0.3 }),
            pk('clock', 'Cold Snap', '+40% attack speed', { aspd: 0.4 }) ],
      s3: [ pk('ring', 'Echo', 'A second ice ring follows every blast', { pulse: 1 }),
            pk('breaker', 'Shatter', '+120% damage to slowed or frozen enemies', { chill: 1.2 }) ] },
    glacier: {
      s2: [ pk('plus', 'Twin Lance', '+1 lance per shot', { proj: 1 }),
            pk('clock', 'Rapid Frost', '+50% attack speed', { aspd: 0.5 }) ],
      s3: [ pk('nova', 'Absolute Zero', 'Freezes 1 s longer', { freeze: 1 }),
            pk('breaker', 'Shatter', '+120% damage to slowed or frozen enemies', { chill: 1.2 }) ] },
    spark: {
      s2: [ pk('spark', 'Overload', '+3 jumps', { bounce: 3 }),
            pk('sword', 'Supercharge', '+70% damage', { dmg: 0.7 }) ],
      s3: [ pk('crown', 'Static', 'Hits have 15% chance to stun', { freezeCh: 0.15 }),
            pk('ring', 'Long Arc', '+80% jump distance and +2 jumps', { jump: 0.8, bounce: 2 }) ] },
    tesla: {
      s2: [ pk('sword', 'Capacitor', '+60% damage', { dmg: 0.6 }),
            pk('spark', 'Arc', '+2 jumps', { bounce: 2 }) ],
      s3: [ pk('clock', 'Overclock', '+60% attack speed, +15% critical chance', { aspd: 0.6, crit: 0.15 }),
            pk('eye', 'Shock Mark', 'Enemies hit take +20% damage from all towers for 3 s', { mark: 0.2 }) ] },
    ring: {
      s2: [ pk('eye', 'Reach', '+30% range', { range: 0.3 }),
            pk('sword', 'Thunderclap', '+60% damage', { dmg: 0.6 }) ],
      s3: [ pk('ring', 'Aftershock', 'A second shockwave follows every blast', { pulse: 1 }),
            pk('crown', 'Stun Wave', 'Hits have 35% chance to stun', { freezeCh: 0.35 }) ] },
    cloud: {
      s2: [ pk('cloud', 'Thunderstorm', '+2 bolts per cast', { proj: 2 }),
            pk('sword', 'Charged', '+50% damage', { dmg: 0.5 }) ],
      s3: [ pk('spark', 'Forked Lightning', 'Bolts arc to another enemy 60% of the time', { zap: 0.6 }),
            pk('clock', 'Eye of the Storm', '+40% attack speed, +20% critical chance', { aspd: 0.4, crit: 0.2 }) ] },
    hammer: {
      s2: [ pk('hammer', 'Mighty Swing', '+60% damage', { dmg: 0.6 }),
            pk('eye', 'Reach', '+30% range', { range: 0.3 }) ],
      s3: [ pk('ring', 'Aftershock', 'A second thunderclap follows every blast', { pulse: 1 }),
            pk('spark', 'God of Thunder', 'Every hit arcs to another enemy', { zap: 1 }) ] },
    cannon: {
      s2: [ pk('bomb', 'Big Boom', '+45% blast radius', { radius: 0.45 }),
            pk('plus', 'Double Barrel', '+1 cannonball per shot', { proj: 1 }) ],
      s3: [ pk('skull', 'Iron Shot', '+120% damage to bosses and big enemies', { boss: 1.2 }),
            pk('coin', 'Pirate Cannon', 'Its kills give +60% gold', { gold: 0.6 }) ] },
    blades: {
      s2: [ pk('blades', 'More Blades', '+2 blades', { proj: 2 }),
            pk('orbs', 'Long Chains', '+50% orbit size, +30% damage', { orbit: 0.5, dmg: 0.3 }) ],
      s3: [ pk('spike', 'Serrated', 'Blades make enemies bleed', { burn: 2 }),
            pk('axe', 'Executioner', 'Instantly kills enemies below 15% HP', { exec: 0.15 }) ] },
    mortar: {
      s2: [ pk('plus', 'Cluster', '+1 shell per shot', { proj: 1 }),
            pk('bomb', 'Big Shells', '+45% blast radius', { radius: 0.45 }) ],
      s3: [ pk('firebolt', 'Incendiary', 'Shells set enemies on fire', { burn: 2 }),
            pk('crown', 'Shell Shock', 'Blasts have 30% chance to stun', { freezeCh: 0.3 }) ] },
    mines: {
      s2: [ pk('clock', 'Quick Layer', '+60% laying speed', { aspd: 0.6 }),
            pk('bomb', 'Big Charges', '+45% blast radius', { radius: 0.45 }) ],
      s3: [ pk('mines', 'Claymore', '+100% damage and +3 mines', { dmg: 1, proj: 1 }),
            pk('nova', 'Cryo Mines', 'Blasts freeze enemies', { freezeCh: 1 }) ] },
    bombard: {
      s2: [ pk('plus', 'Cluster', '+1 shell per shot', { proj: 1 }),
            pk('clock', 'Reload', '+40% attack speed', { aspd: 0.4 }) ],
      s3: [ pk('bomb', 'Cataclysm', '+60% blast radius, +50% damage', { radius: 0.6, dmg: 0.5 }),
            pk('crown', 'Royal Ransom', 'Its kills give +60% gold, +50% damage to big enemies', { gold: 0.6, boss: 0.5 }) ] }
  };
  (function () { for (var w in PERKS) ['s2', 's3'].forEach(function (s) { PERKS[w][s].forEach(function (p, i) { p.id = w + '.' + s + '.' + i; }); }); })();

  // stat keys: dmg aspd range crit critDmg hp hpPct regen armor thorns income bounty interest proj slots heal
  //            fam_<family> (damage bonus for that type), resPen (cuts enemy resistances), scholar, freeRoll
  var UPGRADES = [
    { id: 'sharp',   name: 'Sharpened Steel', rarity: 'common', icon: 'sword',  fx: { dmg: 0.10 }, desc: '+10% damage' },
    { id: 'quick',   name: 'Quick Hands',     rarity: 'common', icon: 'clock',  fx: { aspd: 0.08 }, desc: '+8% attack speed' },
    { id: 'walls',   name: 'Thick Walls',     rarity: 'common', icon: 'wall',   fx: { hp: 60 }, desc: '+60 max HP' },
    { id: 'mason',   name: 'Masons',          rarity: 'common', icon: 'heart',  fx: { regen: 1.5 }, desc: '+1.5 HP per second' },
    { id: 'tax',     name: 'Tax Collector',   rarity: 'common', icon: 'coin',   fx: { income: 2 }, desc: '+2 gold per second' },
    { id: 'repair',  name: 'Repair Crew',     rarity: 'common', icon: 'hammer', fx: { heal: 0.5 }, desc: 'Repair 50% of the castle now', consumable: true },
    { id: 'bounty',  name: 'Bounty Board',    rarity: 'common', icon: 'skull',  fx: { bounty: 0.2 }, desc: '+20% gold from kills', locked: true },
    { id: 'scope',   name: 'Spyglass',        rarity: 'common', icon: 'eye',    fx: { range: 0.08 }, desc: '+8% range', max: 5, locked: true },
    { id: 'f_archery', name: "Fletcher's Guild", rarity: 'rare', icon: 'fam', fam: 'archery', fx: { fam_archery: 0.3 }, grow: 0.6, desc: '+30% Pierce damage' },
    { id: 'f_fire',    name: 'Pyromancy',        rarity: 'rare', icon: 'fam', fam: 'fire',    fx: { fam_fire: 0.3 }, grow: 0.6, desc: '+30% Fire damage' },
    { id: 'f_frost',   name: 'Cryomancy',        rarity: 'rare', icon: 'fam', fam: 'frost',   fx: { fam_frost: 0.3 }, grow: 0.6, desc: '+30% Frost damage' },
    { id: 'f_storm',   name: 'Stormcalling',     rarity: 'rare', icon: 'fam', fam: 'storm',   fx: { fam_storm: 0.3 }, grow: 0.6, desc: '+30% Shock damage' },
    { id: 'f_siege',   name: 'Engineering',      rarity: 'rare', icon: 'fam', fam: 'siege',   fx: { fam_siege: 0.3 }, grow: 0.6, desc: '+30% Blast damage' },
    { id: 'crit',    name: 'Eagle Eye',       rarity: 'rare', icon: 'target', fx: { crit: 0.08 }, desc: '+8% critical chance', max: 6 },
    { id: 'breaker', name: 'Armor Breaker',   rarity: 'rare', icon: 'breaker', fx: { resPen: 0.25 }, desc: 'Enemy resistances are 25% weaker', max: 2, locked: true },
    { id: 'scholar', name: 'Arcane Study',    rarity: 'rare', icon: 'book',   fx: { scholar: 0.06 }, desc: '+6% damage for each damage type you field', max: 3, locked: true },
    { id: 'spikes',  name: 'Spiked Walls',    rarity: 'rare', icon: 'spike',  fx: { thorns: 1 }, desc: 'Melee attackers take damage back', locked: true },
    { id: 'treasury',name: 'Treasury',        rarity: 'rare', icon: 'chest',  fx: { interest: 0.05 }, desc: '+5% interest on your gold each wave (max 80)', max: 4, locked: true },
    { id: 'overcharge', name: 'Overcharge',   rarity: 'epic', icon: 'plus',   fx: { proj: 1 }, desc: '+1 arrow, orb, jump or strike for every weapon', max: 2, locked: true },
    { id: 'execute', name: 'Executioner',     rarity: 'epic', icon: 'axe',    fx: { critDmg: 0.75, crit: 0.04 }, desc: '+75% critical damage, +4% crit chance', max: 4, locked: true },
    { id: 'fortress',name: 'Fortress',        rarity: 'epic', icon: 'castle', fx: { hpPct: 0.25, armor: 2 }, desc: '+25% max HP, +2 armor', max: 4, locked: true },
    { id: 'goldmine',name: 'Gold Mine',       rarity: 'epic', icon: 'gem',    fx: { income: 8 }, desc: '+8 gold per second', locked: true },
    { id: 'luckycoin', name: 'Lucky Coin',    rarity: 'epic', icon: 'dice',   fx: { freeRoll: 1 }, desc: '+1 free reroll every wave', max: 2, locked: true },
    { id: 'slot',    name: 'New Tower',       rarity: 'epic', icon: 'tower',  fx: { slots: 1 }, desc: '+1 weapon slot', max: 2, locked: true }
  ];

  // Enemies. hp/dmg are scaled every round. r = body radius. res = damage taken per type (1 normal, <1 resists, >1 weak).
  var ENEMIES = {
    grunt:   { name: 'Goblin',      hp: 30,  speed: 8.5, dmg: 5,  atk: 1.0, bounty: 3,  r: 2.6, color: '#7ac74f', res: { archery: 1.2, siege: 1.2 } },
    runner:  { name: 'Fire Imp',    hp: 16,  speed: 17,  dmg: 3,  atk: 0.8, bounty: 2,  r: 2.0, color: '#ffb02e', res: { fire: 0.1, frost: 1.6, siege: 0.5, archery: 1.3 } },
    archer:  { name: 'Archer',      hp: 26,  speed: 8,   dmg: 6,  atk: 2.0, bounty: 5,  r: 2.5, color: '#4fa3ff', res: { archery: 1.3, storm: 0.6 }, ranged: 30 },
    brute:   { name: 'Ogre',        hp: 150, speed: 5.5, dmg: 15, atk: 1.4, bounty: 10, r: 4.3, color: '#a06cd5', res: { archery: 0.5, siege: 1.4, storm: 0.6, frost: 1.3 }, heavy: true },
    bat:     { name: 'Bat',         hp: 20,  speed: 13,  dmg: 3,  atk: 0.7, bounty: 3,  r: 2.0, color: '#5a4a6e', res: { siege: 0.3, archery: 1.6, storm: 1.3, frost: 0.6, fire: 1.2 }, flyer: true },
    knight:  { name: 'Knight',      hp: 80,  speed: 7,   dmg: 9,  atk: 1.2, bounty: 8,  r: 3.0, color: '#9aa7b4', res: { archery: 0.25, fire: 0.8, storm: 1.6, siege: 1.3 }, heavy: true },
    bomber:  { name: 'Bomber',      hp: 34,  speed: 12,  dmg: 45, atk: 99,  bounty: 6,  r: 2.6, color: '#ff4d4d', res: { fire: 0.3, frost: 1.4 }, bomber: true },
    splitter:{ name: 'Slime',       hp: 70,  speed: 7,   dmg: 7,  atk: 1.1, bounty: 6,  r: 3.4, color: '#3fd6a6', res: { archery: 0.4, siege: 0.5, storm: 0.5, fire: 1.6 }, split: 'mini' },
    mini:    { name: 'Slimelet',    hp: 22,  speed: 11,  dmg: 3,  atk: 0.9, bounty: 1,  r: 1.9, color: '#3fd6a6', res: { archery: 0.4, siege: 0.5, storm: 0.5, fire: 1.6 } },
    shaman:  { name: 'Shaman',      hp: 45,  speed: 7,   dmg: 5,  atk: 1.5, bounty: 9,  r: 2.8, color: '#ff8fd8', res: { frost: 0.5, fire: 0.6, storm: 0.5, archery: 1.4 }, healer: true, ranged: 36 },
    ghost:   { name: 'Wisp',        hp: 42,  speed: 8,   dmg: 6,  atk: 1.0, bounty: 6,  r: 2.6, color: '#d6ecff', res: { archery: 0.25, siege: 0.25, frost: 0.5, fire: 1.4, storm: 1.6 }, flyer: true, ghost: true },
    yeti:    { name: 'Frost Troll', hp: 130, speed: 6,   dmg: 13, atk: 1.3, bounty: 10, r: 3.9, color: '#e9f6ff', res: { frost: 0.1, fire: 1.7, archery: 0.6, storm: 0.7 }, heavy: true },
    rockling:{ name: 'Rockling',    hp: 95,  speed: 6.5, dmg: 10, atk: 1.2, bounty: 9,  r: 3.3, color: '#a89a88', res: { storm: 0.2, archery: 0.4, fire: 0.5, siege: 1.6, frost: 1.3 }, heavy: true }
  };

  // Every round is a named wave. Most spawns follow the wave's mix, the rest come from earlier enemies.
  var WAVES = [
    { id: 'goblins', name: 'Goblin Horde',   min: 1,  mix: { grunt: 10 } },
    { id: 'imps',    name: 'Fire Imp Swarm', min: 2,  mix: { runner: 7, grunt: 3 } },
    { id: 'archers', name: 'Archer Company', min: 3,  mix: { archer: 5, grunt: 5 } },
    { id: 'bats',    name: 'Bat Cloud',      min: 4,  mix: { bat: 8, grunt: 2 } },
    { id: 'ogres',   name: 'Ogre Stampede',  min: 6,  mix: { brute: 4, grunt: 6 } },
    { id: 'knights', name: 'Iron Legion',    min: 7,  mix: { knight: 7, archer: 3 } },
    { id: 'slimes',  name: 'Slime Flood',    min: 8,  mix: { splitter: 7, grunt: 3 } },
    { id: 'bombers', name: 'Powder Keg',     min: 9,  mix: { bomber: 5, runner: 5 } },
    { id: 'ghosts',  name: 'The Haunting',   min: 11, mix: { ghost: 8, bat: 2 } },
    { id: 'yetis',   name: 'Frost Trolls',   min: 12, mix: { yeti: 5, grunt: 5 } },
    { id: 'rocks',   name: 'Rock Slide',     min: 13, mix: { rockling: 7, brute: 2 } },
    { id: 'coven',   name: 'Witch Coven',    min: 14, mix: { shaman: 3, knight: 3, ghost: 2, grunt: 2 } },
    { id: 'chaos',   name: 'Chaos Army',     min: 16, mix: { knight: 2, ghost: 2, yeti: 2, rockling: 2, splitter: 2, bat: 2 } }
  ];

  // Bosses: one every 5 rounds; round 30 is the Final Boss (beat it to win, then endless).
  var BOSSES = [
    { id: 'ogreking', name: 'Ogre Warlord', hp: 1000, speed: 4.5, dmg: 20, atk: 1.6, r: 7,   color: '#8f4fd1', mech: 'slam',   bounty: 150, res: { archery: 0.6, storm: 0.7 } },
    { id: 'witch',    name: 'Swamp Witch',  hp: 1500, speed: 5,   dmg: 16, atk: 1.6, r: 6,   color: '#3a9b5c', mech: 'summon', bounty: 150, ranged: 30, res: { frost: 0.5, fire: 0.7 } },
    { id: 'dragon',   name: 'Bone Drake',   hp: 1700, speed: 9,   dmg: 30, atk: 2.2, r: 6.5, color: '#d9d2c3', mech: 'breath', bounty: 150, flyer: true, ranged: 30, res: { fire: 0.3, frost: 1.4, siege: 0.5 } },
    { id: 'golem',    name: 'Stone Golem',  hp: 2400, speed: 3.6, dmg: 60, atk: 2.0, r: 8,   color: '#8d8f94', mech: 'armor',  bounty: 150, res: { archery: 0.4, storm: 0.4, siege: 1.5 } },
    { id: 'kraken',   name: 'Abyss Kraken', hp: 2600, speed: 3.2, dmg: 70, atk: 1.8, r: 10,  color: '#d6457a', mech: 'final',  bounty: 500, ranged: 40, res: { fire: 0.6, frost: 0.6, storm: 1.2 } }
  ];

  // Relics: run-only rewards, pick 1 of 3 after each boss.
  var RELICS = [
    { id: 'vampire',  name: 'Vampire Stones', desc: 'Kills heal the castle a little' },
    { id: 'midas',    name: 'Midas Touch',    desc: '+50% gold from kills' },
    { id: 'twin',     name: 'Twin Cast',      desc: 'Weapons have 15% chance to fire twice' },
    { id: 'glass',    name: 'Glass Cannon',   desc: '+40% damage, -20% max HP' },
    { id: 'frozen',   name: 'Frozen Heart',   desc: 'Every hit slows by 10%' },
    { id: 'lucky',    name: 'Lucky Charm',    desc: 'Shop shows better cards' },
    { id: 'thunder',  name: 'Thunderstruck',  desc: 'Every 8th kill calls a lightning bolt' },
    { id: 'berserk',  name: 'Berserker Flag', desc: 'Up to +60% damage as the castle loses HP' },
    { id: 'royal',    name: 'Royal Treasury', desc: '+400 gold now and +5 gold per second' },
    { id: 'phoenix',  name: 'Phoenix Feather',desc: 'Once: survive a deadly hit with 50% HP' },
    { id: 'giant',    name: 'Giant Slayer',   desc: '+50% damage to bosses and big enemies' },
    { id: 'haste',    name: 'War Drums',      desc: '+20% attack speed' },
    { id: 'prism',    name: 'Prism',          desc: 'Enemy resistances are halved' }
  ];

  // Permanent upgrades bought with gems between runs. This is how you get strong enough for round 30.
  var META = [
    { id: 'm_dmg',    name: 'Royal Smiths', desc: '+8% damage',              max: 12, base: 25,  growth: 1.32, per: 0.08 },
    { id: 'm_hp',     name: 'Stonework',    desc: '+10% castle HP',          max: 10, base: 20,  growth: 1.35, per: 0.10 },
    { id: 'm_aspd',   name: 'Drill Masters',desc: '+4% attack speed',        max: 10, base: 30,  growth: 1.38, per: 0.04 },
    { id: 'm_income', name: 'Trade Routes', desc: '+0.6 gold per second',    max: 10, base: 25,  growth: 1.38, per: 0.6 },
    { id: 'm_gold',   name: 'War Chest',    desc: '+40 starting gold',       max: 8,  base: 15,  growth: 1.4,  per: 40 },
    { id: 'm_crit',   name: 'Keen Eyes',    desc: '+2% critical chance',     max: 5,  base: 40,  growth: 1.5,  per: 0.02 },
    { id: 'm_luck',   name: 'Fortune',      desc: 'Rarer cards in the shop', max: 4,  base: 60,  growth: 1.7,  per: 1 },
    { id: 'm_tap',    name: 'Big Catapult', desc: '+25% catapult damage',    max: 6,  base: 20,  growth: 1.45, per: 0.25 },
    { id: 'm_slot',   name: 'Extra Tower',  desc: '+1 weapon slot',          max: 2,  base: 250, growth: 2.5,  per: 1 },
    { id: 'm_bomb',   name: 'Royal Arsenal',desc: '+1 Royal Bomb per run',   max: 1,  base: 300, growth: 1,    per: 1 }
  ];
  var UNLOCK_PRICE = { common: 40, rare: 70, epic: 140, legendary: 300 };
  var UPG_UNLOCK_PRICE = { common: 30, rare: 60, epic: 120 };

  var BALANCE = {
    roundLen: 20,          // seconds per wave
    prepLen: 12,           // countdown before wave 1, shop open, no enemies
    startGold: 150,
    startHp: 400,
    castleGrowth: 0.06,    // castle max HP +6% of base per wave (the tower levels up)
    baseIncome: 5,         // gold/s on wave 1
    incomePerRound: 0.9,   // +gold/s every wave
    slots: 6,
    hpGrowth: [1.22, 1.31, 1.38, 1.4], // enemy HP multiplier per wave: waves 2-10, 11-20, 21-30, 31+
    priceGrowth: 0.35,     // each copy of an upgrade you own makes the next one 35% pricier
    eliteFrom: 10, eliteChance: 0.06,
    dmgGrowth: 0.11,       // +enemy damage per wave (linear)
    bountyGrowth: 0.05,    // +kill gold per wave (linear)
    spawnBase: 1.1,        // enemies per second on wave 1
    spawnPerRound: 0.3,
    spawnMax: 12,
    themeShare: 0.75,      // share of spawns that follow the wave's mix
    rerollBase: 25, rerollStep: 15,
    sellRefund: 0.5,
    tapCd: 2.2, tapDmg: 28, tapRadius: 8, tapGrowth: 1.13,
    bossEvery: 5, finalRound: 30,
    critBase: 0.05, critMulBase: 2
  };

  // Islands (levels). Beat the Kraken on one to unlock the next. Same 30 waves, a bit harder each time, more gems.
  // hp/dmg/spawn multiply enemy HP, damage and spawn rate; eliteFrom: first wave with elites; gems: reward multiplier.
  var LEVELS = [
    { n: 1, name: 'Green Isle',    tag: 'Where it all begins.',           theme: 'green',  hp: 1,    dmg: 1,    spawn: 1,    eliteFrom: 10, gems: 1 },
    { n: 2, name: 'Autumn Isle',   tag: 'The leaves fall. So will you.',  theme: 'autumn', hp: 1.2,  dmg: 1.1,  spawn: 1.05, eliteFrom: 9,  gems: 1.3 },
    { n: 3, name: 'Sunscorch Isle', tag: 'Hot sand, angry monsters.',     theme: 'desert', hp: 1.45, dmg: 1.2,  spawn: 1.1,  eliteFrom: 8,  gems: 1.6 },
    { n: 4, name: 'Frostbite Isle', tag: 'Cold winds. Colder hearts.',    theme: 'snow',   hp: 1.6,  dmg: 1.25, spawn: 1.12, eliteFrom: 7,  gems: 2 },
    { n: 5, name: 'Dragonfire Isle', tag: 'The last island. The worst one.', theme: 'lava', hp: 1.85, dmg: 1.35, spawn: 1.15, eliteFrom: 6,  gems: 2.5 }
  ];

  var DATA = { LEVELS: LEVELS, RANGE: RANGE, RARITY: RARITY, FAMILIES: FAMILIES, WEAPONS: WEAPONS, UPGRADES: UPGRADES, ENEMIES: ENEMIES,
    WAVES: WAVES, PERKS: PERKS, BOSSES: BOSSES, RELICS: RELICS, META: META,
    UNLOCK_PRICE: UNLOCK_PRICE, UPG_UNLOCK_PRICE: UPG_UNLOCK_PRICE, BALANCE: BALANCE };
  DATA.W = {}; WEAPONS.forEach(function (w) { DATA.W[w.id] = w; });
  DATA.U = {}; UPGRADES.forEach(function (u) { DATA.U[u.id] = u; });
  DATA.R = {}; RELICS.forEach(function (r) { DATA.R[r.id] = r; });
  DATA.WV = {}; WAVES.forEach(function (w) { DATA.WV[w.id] = w; });
  // Weak / resisted damage types of a wave, from its mix (used by the HUD and the shop hints).
  DATA.waveTraits = function (wave, bossDef) {
    var fams = Object.keys(FAMILIES), sum = {}, tot = 0, out = { weak: [], resist: [], mul: {} };
    fams.forEach(function (f) { sum[f] = 0; });
    for (var k in wave.mix) {
      var e = ENEMIES[k], w = wave.mix[k]; tot += w;
      fams.forEach(function (f) { sum[f] += w * (e.res[f] != null ? e.res[f] : 1); });
    }
    fams.forEach(function (f) {
      var v = sum[f] / tot;
      if (bossDef && bossDef.res) v = (v + (bossDef.res[f] != null ? bossDef.res[f] : 1)) / 2;
      out.mul[f] = v;
      if (v >= 1.2) out.weak.push(f); else if (v <= 0.75) out.resist.push(f);
    });
    return out;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = DATA;
  else { root.CF = root.CF || {}; root.CF.DATA = DATA; }
})(typeof window !== 'undefined' ? window : this);
