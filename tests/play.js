// Checks the engine by playing it, in plain Node:
//   node tests/play.js            every stage for a while, the survival arena, and unfinished battles put away and taken out again
//   node tests/play.js balance 20 how hard each stage is: twenty whole battles a stage, with the gear a player would have by then
//                                 (add a difficulty, a skill from 0 to 1 and a range: balance 20 hard 0.6 1-10)
'use strict';
const { load } = require('./engine'), { Bot } = require('./bot');
const TB = load(), L = TB.levels, R = TB.resume;
const problems = [];

function gearFor(n) {
  const at = (...steps) => steps.filter(s => n >= s).length;
  return { armor: at(4, 10, 18), cannon: at(6, 15), engine: at(3, 9, 16), perks: {} };
}
function battle(stage, o) {
  o = o || {};
  const ends = [], g = new TB.Game({ event: (n, d) => { if (n === 'clear' || n === 'gameover') ends.push(d); } });
  TB.seed(o.seed || 1);
  g.start({ stage, difficulty: o.difficulty || 'normal', players: o.players || 1, falcons: 0, vehicles: o.vehicles || ['guard', 'gazelle'], upgrades: o.gear && TB.parse(JSON.stringify(o.gear)), mates: o.mates, chest: o.chest, carry: o.carry });
  g.begin();
  g.ends = ends;
  g.bots = g.players.filter(pl => !pl.ai).map(pl => new Bot(g, pl.pid, TB.random, o.skill));
  return g;
}
const tick = g => { for (const b of g.bots) b.step(); g.update(); };
function sound(g, where) {
  for (const list of [g.tanks, g.bullets, g.camels, g.wagons, g.prisoners, g.shells, g.missiles]) for (const o of list) for (const k of ['x', 'y', 'hp']) if (k in o && !Number.isFinite(o[k])) throw new Error(where + ': ' + k + ' is ' + o[k]);
  for (const t of g.tanks) if (t.team === 'p' && !t.dead && (t.x < 0 || t.y < 0 || t.x > 192 || t.y > 192)) throw new Error(where + ': a guardian left the field');
  if (g.score < 0 || g.coins < 0) throw new Error(where + ': score ' + g.score + ', coins ' + g.coins);
}
function attempt(name, f) { try { f(); } catch (e) { problems.push(name + ': ' + (e && e.stack || e)); } }

// Pack the battle through text, as the phone's storage does, then play both on with the same dice
const digest = g => { const d = R.pack(g); return d && JSON.stringify([d.own, d.table, d.map]); };
function roundTrip(g, name, ticks) {
  const packed = R.pack(g);
  if (!packed) return false;
  const h = new TB.Game({});
  R.unpack(h, TB.parse(JSON.stringify(packed)));
  const run = (x, seed) => {
    TB.seed(seed);
    for (const i of x.inputs) Object.assign(i, { free: true, ang: 0.7, fire: true, dir: -1 });
    for (let i = 0; i < ticks; i++) { if (i === 200) for (const q of x.inputs) q.ang = -2; x.update(); }
    return x.state + x.t + digest(x);
  };
  const was = digest(g), now = digest(h);
  if (was !== now) throw new Error(name + ': the battle changed on its way through storage');
  if (run(g, 77) !== run(h, 77)) throw new Error(name + ': the resumed battle goes a different way');
  return true;
}

function check() {
  let trips = 0, done = 0;
  const stages = [];
  for (let n = 1; n <= L.count + 24; n++) stages.push(['stage ' + n, L.get(n)]);
  for (let s = 1; s <= 8; s++) stages.push(['arena ' + s, L.survival(s)]);
  stages.push(['daily', L.daily('2026-01-01')]);
  stages.forEach(([name, stage], i) => attempt(name, () => {
    for (const difficulty of ['normal', 'nightmare']) {
      const g = battle(difficulty === 'nightmare' ? L.mirror(stage) : stage, { difficulty, seed: i + 5, players: 1 + (i & 1), vehicles: i % 3 ? ['guard', 'archer'] : ['mountain', 'gazelle'], gear: { armor: 3, cannon: 2, engine: 1, perks: {} } });
      const until = 400 + i % 7 * 350;
      while (g.t < until && g.state === 'play') { tick(g); if (g.t % 30 === 0) sound(g, name); }
      if (roundTrip(g, name + ' ' + difficulty, 900)) trips++;
      sound(g, name);
      done++;
    }
  }));
  // the arena's own moments: choosing cards and building
  for (const phase of ['cards', 'build', 'rest']) attempt('arena ' + phase, () => {
    const g = battle(L.survival(3), { difficulty: 'easy', seed: 9, skill: 1, gear: { armor: 3, cannon: 2, engine: 3 } });
    while (g.state === 'play' && g.t < 40000 && !(g.arena.wave > 0 && g.arena.phase === phase)) tick(g);
    if (g.arena.phase !== phase) throw new Error('never came to ' + phase);
    if (roundTrip(g, phase, 300)) trips++;
  });
  // a companion under every order, on every kind of mission; its battle is put away with it
  for (let n = 1; n <= L.count; n++) attempt('companion ' + n, () => {
    const g = battle(L.get(n), { seed: n, mates: [{ order: TB.mate.ORDERS[n % 3] }], chest: n, gear: { armor: 2, cannon: 1, engine: 1, oasis: { shield: 3, mend: 3 } } });
    while (g.t < 300 + n % 5 * 300 && g.state === 'play') { tick(g); if (g.t % 30 === 0) sound(g, 'companion ' + n); }
    if (g.people() !== 1 || !g.players[1].ai) throw new Error('the companion is gone');
    if (roundTrip(g, 'companion ' + n, 600)) trips++;
    done++;
  });
  // the chest: always there, always in the same place, and a car can drive to it and dig it up
  for (let n = 1; n <= L.count; n++) attempt('chest ' + n, () => {
    const find = seed => {
      let got = 0;
      const g = new TB.Game({ event: (name, d) => { if (name === 'chest') got = d.n; } });
      TB.seed(seed);
      g.start({ stage: L.get(n), difficulty: 'easy', players: 1, chest: n });
      const c = g.chest;
      if (!c) throw new Error('no chest');
      g.begin();
      const bot = new Bot(g, 0, TB.random, 0.6), at = c.x + ',' + c.y;
      bot.choose = () => ({ x: c.x + 8, y: c.y + 8, go: true });
      while (!got && g.state === 'play' && g.t < 4000) {
        const p = g.players[0].tank;
        if (p) p.shield = 60;
        if (p && Math.hypot(p.x - c.x, p.y - c.y) < 7) Object.assign(g.inputs[0], { free: true, ang: null, fire: false, dir: -1, alt: -1 }); else bot.step();
        g.update();
      }
      return [at, got || g.state === 'won'];
    };
    const [a, reached] = find(n), [b] = find(n + 99);
    if (a !== b) throw new Error('moved from ' + a + ' to ' + b);
    if (!reached) throw new Error('not reached at ' + a);
  });
  // duels against the phone come to an end by themselves
  for (const mode of ['duel', 'flag', 'hill']) for (const k of [1, 3]) attempt('phone ' + mode + ' ' + k, () => {
    let end = null;
    const g = new TB.Game({ event: (name, d) => { if (name === 'duelend') end = d; } });
    TB.seed(k + 7);
    g.start({ stage: L.arena(mode, 40 + k), difficulty: 'normal', players: 1, vehicles: ['guard', 'gazelle', 'mountain', 'archer'], mates: Array.from({ length: k }, () => ({ skill: TB.mate.SKILL.hard })) });
    g.begin();
    while (!end && g.t < 20000) { g.update(); if (g.t % 30 === 0) sound(g, mode); }
    if (!end) throw new Error('never ended');
    if (mode !== 'flag' && (!end.winner || end.winner.pid === 0)) throw new Error('a player standing still did not lose');
    done++;
  });
  // the bosses in a row: what is won in one battle is there in the next; and the secret stages
  attempt('boss rush', () => {
    let carry = null;
    L.rush.forEach((_, i) => {
      const g = battle(L.rushStage(i), { seed: i, carry, mates: [{ order: 'attack' }] });
      if (carry && (g.players[0].mods.armor !== i || g.players[0].lives !== 2 || g.ammoOf(0).mine !== 5)) throw new Error('boss ' + (i + 1) + ' forgot what was carried');
      while (g.t < 500 && g.state === 'play') tick(g);
      sound(g, 'rush ' + i);
      if (roundTrip(g, 'rush ' + i, 600)) trips++;
      carry = g.carryOut();
      Object.assign(carry.players[0], { lives: 2, ammo: { smoke: 1, mine: 5, missile: 1 } });
      carry.players[0].mods.armor = i + 1;
      done++;
    });
  });
  L.secrets.forEach((_, k) => attempt('secret ' + k, () => {
    const g = battle(L.secret(k), { seed: k, gear: { armor: 3, cannon: 2, engine: 3 } });
    while (g.t < 1500 && g.state === 'play') tick(g);
    sound(g, 'secret ' + k);
    if (roundTrip(g, 'secret ' + k, 600)) trips++;
    done++;
  }));
  // the newer raiders: a shield that only a flank gets round, a mechanic who plates the others, a long gun that warns first
  const field = () => { const g = battle({ region: 'desert', mission: 'defend', time: 'day', level: 12, rows: Array(13).fill('.............'), well: true, params: { enemies: 5 } }, { gear: { armor: 3 } }); g.bots = []; g.queue = []; g.checkMission = () => {}; g.evNext = g.dropNext = -1; g.barrels = []; for (let i = 0; i < 80; i++) g.update(); return g; };
  const put = (g, kind, x, y, o) => { const e = g.makeTank('e', kind, x, y, Object.assign({ aiTimer: 1e9 }, o)); g.tanks.push(e); return e; };
  attempt('warden', () => {
    for (const [a, from, held] of [[0, [40, 0], true], [0, [-40, 0], false], [0, [0, 40], false], [Math.PI / 2, [0, 40], true], [-2.4, [-30, -28], true], [-2.4, [30, 28], false]]) {
      const g = field(), e = put(g, 5, 96, 96, { dummy: true }), n = Math.hypot(from[0], from[1]);
      e.free = true; e.a = a;
      g.bullets.push({ id: 9999, x: 104 + from[0], y: 104 + from[1], vx: -from[0] / n, vy: -from[1] / n, dir: 0, speed: 2.5, dmg: 1, power: false, owner: g.players[0].tank, team: 'p', dead: false, age: 0 });
      for (let i = 0; i < 30; i++) g.update();
      if ((e.hp === 2) !== held) throw new Error('heading ' + a + ' from ' + from + ' left it with ' + e.hp);
    }
  });
  attempt('mechanic', () => {
    const g = field(), o = put(g, 0, 96, 60, { dummy: true }), e = put(g, 6, 116, 60);
    for (let i = 0; i < 400; i++) g.update();
    if (o.hp !== 2) throw new Error('the jeep has ' + o.hp);
    if (e.link) throw new Error('still at work on a car that needs nothing');
  });
  attempt('long gun', () => {
    const g = field(), p = g.players[0].tank, e = put(g, 7, p.x, 30, { dir: 2 });
    p.shield = 0; e.aimCd = 1;
    let warned = 0, was = p.hp;
    for (let i = 0; i < 300 && p.hp === was; i++) { e.special = 1e9; g.update(); if (e.aimT > 0) warned++; }
    if (p.hp === was || warned < 60) throw new Error('hit ' + (p.hp !== was) + ' after ' + warned + ' ticks of warning');
  });
  // the City of Brass: shells and beams off the mirrors, the plates of the giant, and its own beam thrown back
  const brass = rows => { const g = battle({ region: 'brass', mission: 'defend', time: 'day', level: 12, rows, well: true, params: { enemies: 5 } }, { gear: { armor: 3 } }); g.bots = []; g.queue = []; g.checkMission = () => {}; g.evNext = g.dropNext = g.stormNext = -1; g.barrels = []; for (let i = 0; i < 80; i++) g.update(); return g; };
  const open = (...at) => { const m = Array.from({ length: 13 }, () => Array(13).fill('.')); for (const [x, y, c] of at) m[y][x] = c; return m.map(r => r.join('')); };
  const shell = (g, x, y, vx, vy) => { const n = Math.hypot(vx, vy), b = { id: 9999, x, y, vx: vx / n, vy: vy / n, dir: Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? 1 : 3) : vy > 0 ? 2 : 0, speed: 2.5, dmg: 1, power: false, owner: g.players[0].tank, team: 'p', dead: false, age: 0 }; g.bullets.push(b); return b; };
  attempt('mirrors', () => {
    for (const [c, from, want] of [['m', [1, 0], [0, 1]], ['m', [0, -1], [-1, 0]], ['n', [1, 0], [0, -1]], ['n', [0, 1], [-1, 0]], ['m', [3, 1], [1, 3]], ['n', [-2, 1], [-1, 2]]]) {
      const g = brass(open([6, 5, c])), b = shell(g, 104 - from[0] * 14, 88 - from[1] * 14, from[0], from[1]), n = Math.hypot(...from);
      for (let i = 0; i < 24 && !b.turns; i++) g.update();
      if (b.turns !== 1 || Math.abs(b.vx - want[0] / n) + Math.abs(b.vy - want[1] / n) > 1e-6 || b.dmg !== 2) throw new Error(c + ' from ' + from + ' went ' + [b.vx, b.vy, b.turns, b.dmg]);
      for (let i = 0; i < 6; i++) g.update();
      if (b.turns !== 1) throw new Error(c + ' turned it ' + b.turns + ' times');
    }
    const g = brass(open([6, 5, 'm'])), t = g.players[0].tank;
    if (!g.tankBlocked(t, 96, 72) || g.tankBlocked(t, 96, 60)) throw new Error('cars and mirrors');
  });
  attempt('the giant', () => {
    let kept = 0, through = 0;
    for (let k = 0; k < 48; k++) {
      const g = brass(open()), e = put(g, -1, 88, 70, { btype: 'titan', phase: 1, dummy: true }), a = k / 48 * Math.PI * 2;
      e.size = 32; e.hp = e.max = 50; g.boss = e;
      shell(g, 104 + Math.cos(a) * 40, 86 + Math.sin(a) * 40, -Math.cos(a), -Math.sin(a));
      for (let i = 0; i < 16; i++) g.update();
      if (e.hp === 50) kept++; else through++;
    }
    if (kept < 12 || through < 12) throw new Error(kept + ' stopped, ' + through + ' through');
    // a guardian on the mirror's own slant draws the beam straight back
    const g = brass(open([9, 9, 'm'])), e = put(g, -1, 168, 40, { btype: 'titan', phase: 1 });
    e.size = 32; e.hp = e.max = 50; e.beamCd = 1e9; g.boss = e; e.a = e.aimA = Math.atan2(152 - 56, 152 - 184);
    const mirror = [152, 152], line = g.trace(184 + Math.cos(e.a) * 15, 56 + Math.sin(e.a) * 15, e.a, 4, 420);
    if (!line.n) throw new Error('the beam missed the mirror at ' + mirror);
    const h = brass(open([8, 5, 'n'])), q = put(h, -1, 40, 0, { btype: 'titan', phase: 1 });
    q.size = 32; q.hp = q.max = 50; h.boss = q; q.x = 136 - 72 - 16; q.y = 88 - 72 - 16; q.a = q.aimA = Math.PI / 4; q.aimT = 48; q.burnt = []; h.nearestGuardian = () => null;
    for (let i = 0; i < 12; i++) h.update();
    if (!(q.hp < 50)) throw new Error('its own beam never came back');
  });
  attempt('daily tasks', () => {
    const Q = TB.quests;
    for (let d = 0; d < 200; d++) for (const u of [1, 3, 9, 40]) { const l = Q.pick('day ' + d, u); if (l.length !== 3 || new Set(l).size !== 3) throw new Error('day ' + d + ' at stage ' + u + ' has ' + l); }
    for (let d = 0; d < 60; d++) {
      const save = { unlocked: 40, dirhams: 0, falcons: 1, stats: {} };
      const s = { kills: [30, 0, 0, 0, 0, 5, 0, 0], maxCombo: 5, furies: 3, crates: 2, barrels: 5, weaponKills: 4, eliteKills: 4, banks: 4, deaths: 0 };
      for (let k = 0; k < 2; k++) for (const veh of ['guard', 'gazelle', 'mountain', 'archer']) for (const duel of [false, true]) Q.count(save, 'day ' + d, { s, won: true, mode: 'daily', waves: 5, together: true, veh, duel });
      if (save.dirhams !== 3 * Q.REWARD + Q.BONUS || save.falcons !== 2) throw new Error('day ' + d + ' paid ' + save.dirhams);
    }
  });
  // mistakes found by reading the code through, each kept from coming back
  attempt('split jeeps', () => {
    const g = field(), e = put(g, 0, 96, 60, { elite: 'split', dir: 2 }), near = put(g, 2, 112, 60, { dummy: true });
    g.blast(104, 68, 30, 3, 0, null);
    const jeeps = g.tanks.filter(t => t.team === 'e' && t !== e && t !== near);
    if (!e.dead || jeeps.length !== 2) throw new Error('it split into ' + jeeps.length);
    if (jeeps.some(j => j.dead || j.hp !== j.max)) throw new Error('the blast that split it hit the jeeps too');
    for (let i = 0; i < 25; i++) { g.players[0].tank.shield = 999; g.update(); }
    if (jeeps.some(j => j.stun)) throw new Error('still dazed');
    const j = jeeps[0]; j.cooldown = 0; j.bullets = 0; g.fire(j);
    if (!j.bullets) throw new Error('never fires');
  });
  attempt('stolen shield', () => {
    const g = field(), e = put(g, 0, 96, 60, { dummy: false, shield: 40, bonus: true }), hp = e.hp;
    g.damageEnemy(e, 5, 0);
    if (e.dead || e.hp !== hp || !e.bonus) throw new Error('the bubble let it through');
    for (let i = 0; i < 45; i++) g.update();
    if (e.shield) throw new Error('the bubble never bursts');
    g.damageEnemy(e, 5, 0);
    if (!e.dead || !g.powerup) throw new Error('no prize');
  });
  attempt('after the victory', () => {
    const g = field(), p = g.players[0].tank, was = [g.well.hp, p.hp, g.players[0].lives];
    g.state = 'won'; p.shield = 0;
    g.damageWell(1); g.damagePlayer(p, 99);
    if (g.stats.wellDamaged || g.stats.deaths || p.dead || String([g.well.hp, p.hp, g.players[0].lives]) !== String(was)) throw new Error('a won battle was spoiled');
  });
  attempt('cards run out', () => {
    for (const left of [0, 1]) {
      const g = battle(L.survival(3), { seed: 5 }), a = g.arena, C = TB.consts.CARDS;
      for (let i = 0; i < 400 && a.phase !== 'fight'; i++) g.update();
      g.queue = []; g.tanks = g.tanks.filter(t => t.team === 'p'); g.spawns = g.spawns.filter(s => s.team === 'p');
      for (const id of TB.consts.CARD_ORDER.slice(left)) g.players[0].mods[id] = C[id].max;
      g.waveCleared();
      if (left && a.offers[0].length !== 1) throw new Error('offered ' + a.offers[0]);
      if (left) a.t = 1;
      g.update();
      if (a.phase !== 'build') throw new Error('with ' + left + ' left it stays at ' + a.phase);
      if (left && !a.picks[0]) throw new Error('time ran out and nothing was given');
    }
  });
  attempt('out of sight', () => {
    const g = field(), p = g.players[0].tank, e = put(g, 3, 96, 30), arch = { x: 96, y: 150, dir: 0, a: -Math.PI / 2, team: 'p', pid: 0, size: 16 };
    g.well.dead = true;
    g.clouds.push({ x: p.x + 8, y: p.y + 8, r: 40, t: 20, life: 9999 });
    if (!g.hidden(p)) throw new Error('the smoke hides nobody');
    if (g.launchShell(e) || g.launchVolley(e)) throw new Error('shelled through the smoke');
    g.clouds = [];
    if (!g.launchShell(e)) throw new Error('blind without smoke');
    e.x = 96; e.y = 80;
    if (!g.lobTarget(arch)) throw new Error('the archer sees nothing');
    e.faded = true;
    if (g.lobTarget(arch)) throw new Error('the archer sees a ghost');
  });
  attempt('dropped connection', () => {
    const g = battle(L.get(1), { players: 2 });
    g.bots = [];
    for (let i = 0; i < 5; i++) g.update();
    if (!g.spawns.some(s => s.pid === 1)) { const t = g.players[1].tank; t.dead = true; g.players[1].tank = null; g.spawns.push({ team: 'p', pid: 1, x: 128, y: 192, t: 40 }); }
    g.setAway(1, true);
    for (let i = 0; i < 120; i++) g.update();
    if (g.players[1].tank) throw new Error('a car without a driver');
    g.setAway(1, false);
    for (let i = 0; i < 200; i++) g.update();
    if (g.tanks.filter(t => t.pid === 1 && t.team === 'p').length !== 1) throw new Error('came back as ' + g.tanks.filter(t => t.pid === 1).length);
  });
  attempt('map codes', () => {
    const rows = Array.from({ length: 26 }, (_, y) => Array.from({ length: 26 }, (_, x) => '.#@~%-*'[(x * y + y) % 7]).join('')), code = L.encodeMap(rows);
    for (const text of [code, ' ' + code + '\n', code.slice(0, 20) + '\n' + code.slice(20), 'https://x.io/?map=' + code, 'جرّب الخريطة!\nhttps://x.io/?a=1&map=' + code + '\nهيا']) {
      const back = L.decodeMap(text);
      if (!back || back.join() !== rows.join()) throw new Error('not read: ' + text.slice(0, 40));
    }
    for (const text of ['', 'W1', 'hello', 'https://x.io/?map=W2abc']) if (L.decodeMap(text)) throw new Error('read ' + text);
  });
  attempt('damaged save', () => {
    const g = battle(L.get(1)), d = JSON.parse(JSON.stringify(R.pack(g)));
    for (const bad of [null, {}, Object.assign({}, d, { v: 0 }), Object.assign({}, d, { map: 'x' }), Object.assign({}, d, { table: [] })]) {
      let threw = false;
      try { R.unpack(new TB.Game({}), bad); } catch (e) { threw = true; }
      if (!threw) throw new Error('accepted');
    }
  });
  console.log(done + ' battles played, ' + trips + ' put away and resumed');
  if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
}

function balance(count, difficulty, skill, range) {
  const [from, to] = (range || '1-' + L.count).split('-').map(Number);
  for (let n = from; n <= (to || from); n++) {
    const st = difficulty === 'nightmare' ? L.mirror(L.get(n)) : L.get(n), why = {};
    let wins = 0, stars = 0, time = 0, deaths = 0;
    for (let i = 0; i < count; i++) {
      const g = battle(st, { difficulty, skill, seed: n * 1000 + i, gear: gearFor(n) });
      while (!g.ends.length && g.t < 60 * 60 * 10) tick(g);
      const r = g.ends[0];
      time += g.t / 60; deaths += g.stats.deaths;
      if (r && r.won) { wins++; stars += r.stars; } else { const k = r ? r.reason : 'slow'; why[k] = (why[k] || 0) + 1; }
    }
    console.log(String(n).padStart(2), st.region.padEnd(9), st.mission.padEnd(9), ('win ' + Math.round(wins / count * 100) + '%').padEnd(9), 'stars', (stars / Math.max(1, wins)).toFixed(1), ' lost cars', (deaths / count).toFixed(1), ' ' + Math.round(time / count) + 's', JSON.stringify(why));
  }
}

const a = process.argv.slice(2);
if (a[0] === 'balance') balance(+a[1] || 20, a[2] || 'normal', a[3] ? +a[3] : 0.6, a[4]);
else check();
