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
