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
  g.start({ stage, difficulty: o.difficulty || 'normal', players: o.players || 1, falcons: 0, vehicles: o.vehicles || ['guard', 'gazelle'], upgrades: o.gear });
  g.begin();
  g.ends = ends;
  g.bots = g.players.map(pl => new Bot(g, pl.pid, TB.random, o.skill));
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
