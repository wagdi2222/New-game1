// A player of middling skill for the tests: it looks up from its plan a few times a second, aims a little off,
// and sidesteps only some of the shells that come at it. It uses the same stick, fire button and weapons as people do.
'use strict';
const NC = 52, FIELD = 208, STONE = 2, WATER = 3, MUD = 1, DUNE = 5, QUICK = 6, N = 25;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const mid = o => ({ x: o.x + (o.size || 16) / 2, y: o.y + (o.size || 16) / 2 });

class Bot {
  // skill 0..1: how often it notices a shell, how straight it aims, how soon it thinks again
  constructor(game, pid, rand, skill) {
    this.g = game; this.pid = pid; this.rand = rand; this.skill = skill == null ? 0.6 : skill;
    this.plan = null; this.wait = 0; this.path = null; this.pathT = 0; this.dodge = 0; this.err = 0; this.seen = new Set();
  }

  // Cheapest way over the field on an 8px grid; mud can be shot through, at a price
  route(from, to, solids) {
    const g = this.g, node = v => Math.max(0, Math.min(N - 1, Math.round(v / 8)));
    const cost = new Float64Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let c = 1;
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
        const t = g.map[(y * 2 + j) * NC + x * 2 + i];
        if (t === STONE || t === WATER || t >= 9) c = Infinity; else if (t === MUD) c = Math.max(c, g.well && Math.hypot(x * 8 - g.well.x, y * 8 - g.well.y) < 44 ? 40 : 5); else if (t === QUICK) c = Math.max(c, 4); else if (t === DUNE) c = Math.max(c, 1.7);
      }
      for (const s of solids) if (x * 8 < s.x + 16 && x * 8 + 16 > s.x && y * 8 < s.y + 16 && y * 8 + 16 > s.y) c = Infinity;
      cost[y * N + x] = c;
    }
    const goal = node(to.y) * N + node(to.x), start = node(from.y) * N + node(from.x), d = new Float64Array(N * N).fill(Infinity);
    d[goal] = 0;
    const buckets = [[goal]];
    for (let b = 0; b < buckets.length; b++) for (const at of buckets[b] || []) {
      if (Math.floor(d[at]) < b) continue;
      const x = at % N, y = (at - x) / N;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, i = ny * N + nx;
        if (nx < 0 || ny < 0 || nx >= N || ny >= N || !(d[at] + cost[i] < d[i])) continue;
        d[i] = d[at] + cost[i];
        (buckets[Math.floor(d[i])] = buckets[Math.floor(d[i])] || []).push(i);
      }
    }
    const out = [];
    let at = start;
    for (let k = 0; k < 4 && at !== goal; k++) {
      const x = at % N, y = (at - x) / N;
      let best = -1, bd = Infinity;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, i = ny * N + nx;
        if (nx >= 0 && ny >= 0 && nx < N && ny < N && d[i] < bd) { bd = d[i]; best = i; }
      }
      if (best < 0) break;
      out.push({ x: best % N * 8, y: Math.floor(best / N) * 8 });
      at = best;
    }
    return out;
  }

  // What to go after now: { x, y (middle), kill } or { x, y, go } to drive to
  choose(p) {
    const g = this.g, me = mid(p), far = o => Math.hypot(o.x - me.x, o.y - me.y), list = [];
    const home = g.well && !g.well.dead ? mid(g.well) : null;
    const add = (o, w, r) => list.push({ x: o.x, y: o.y, kill: true, r: r || 8, s: far(o) * w, o: o.o });
    const go = (o, w) => list.push({ x: o.x, y: o.y, go: true, s: far(o) * w });
    const guard = (g.camels || []).filter(c => !c.dead && !c.arrived && c.x >= 0).concat(g.vip && !g.vip.dead && g.vip.x >= 0 ? [g.vip] : []).map(mid);
    for (const e of g.tanks) {
      if (e.team !== 'e' || e.dead || e.dig >= 2 || e.faded || e.x < -8 || e.x > FIELD - 8) continue;
      const m = mid(e);
      let w = e.kind < 0 ? 0.9 : 1;
      if (home && Math.hypot(m.x - home.x, m.y - home.y) < 80) w *= 0.6;
      if (guard.some(c => Math.hypot(m.x - c.x, m.y - c.y) < 60)) w *= 0.5;
      if (g.mission === 'collect' || g.mission === 'rescue' || g.mission === 'towers' || g.mission === 'intercept') w *= far(m) < 70 ? 0.8 : 2;
      m.o = e;
      add(m, w, e.size / 2);
    }
    if (g.train) for (const c of g.train.cars) if (!c.dead && c.x > 0 && c.x < FIELD - 32) add({ x: c.x + 16, y: c.y + 16 }, 0.9, 14);
    for (const t of g.towers) if (!t.dead) add(mid(t), 1);
    for (const w of g.wagons) if (!w.dead && !w.escaped && w.delay <= 0 && w.x >= 0) add(mid(w), 0.5);
    for (const s of g.skins) if (!s.taken) go(mid(s), 0.8);
    const led = g.prisoners.filter(r => r.follow === this.pid && !r.dead && !r.saved);
    if (led.length && home) {
      // those on foot stay a few steps behind, so drive on past the well; stop to fight only what is close
      const near = list.filter(t => t.kill && t.o && far(t) < 64 && g.openLine(me.x, me.y, t.x, t.y, t.r + 2)).sort((a, b) => a.s - b.s)[0];
      const side = me.x < home.x ? -1 : 1, by = Math.hypot(me.x - home.x, me.y - home.y) < 60;
      return near || { x: home.x + (by ? -side : side) * 30, y: home.y - 26, go: true, s: 0 };
    }
    for (const r of g.prisoners) if (!r.dead && !r.saved && r.follow < 0) go(mid(r), 0.5);
    for (const c of g.cages) if (!c.open) add(mid(c), 1);
    if (g.powerup && g.powerup.x != null) go(mid(g.powerup), 0.9);
    if (g.drop && g.drop.phase === 2) go(mid(g.drop), 1);
    list.sort((a, b) => a.s - b.s);
    if (list.length) return list[0];
    // nothing about: wait near what needs guarding
    const post = guard[0] || (home && { x: home.x, y: home.y - 44 }) || { x: 104, y: 120 };
    return far(post) > 24 ? { x: post.x, y: post.y, go: true, s: 0 } : null;
  }

  step() {
    const g = this.g, inp = g.inputs[this.pid], pl = g.players[this.pid], p = pl && pl.tank, r = this.rand;
    inp.free = true; inp.ang = null; inp.fire = false; inp.dir = -1;
    if (g.arena) {
      if (g.arena.phase === 'cards' && !g.arena.picks[this.pid] && g.arena.offers[this.pid]) g.pickCard(this.pid, g.arena.offers[this.pid][0]);
      if (g.arena.phase === 'build' && !g.arena.ready[this.pid] && g.t % 40 === 0) { if (p && r() < 0.5) g.build(this.pid, r() < 0.4 ? 'gun' : 'wall'); if (r() < 0.2) g.setReady(this.pid); }
    }
    if (!p || g.state !== 'play') { this.plan = null; return; }
    const me = mid(p);
    // a shell coming straight at the car: step out of its way, if it was noticed
    for (const b of g.bullets) {
      if (b.team === 'p' || b.dead || this.seen.has(b.id)) continue;
      const dx = me.x - b.x, dy = me.y - b.y, along = dx * b.vx + dy * b.vy, side = dx * b.vy - dy * b.vx;
      if (along < 0 || along > 80 || Math.abs(side) > 11) continue;
      this.seen.add(b.id);
      if (r() < 0.25 + this.skill * 0.6) { this.dodge = 14; this.dodgeA = Math.atan2(b.vy, b.vx) + (side > 0 ? -1 : 1) * Math.PI / 2; }
    }
    for (const s of g.shells) if (s.pid == null && !this.seen.has(s) && Math.hypot(s.tx - me.x, s.ty - me.y) < 18) { this.seen.add(s); if (r() < this.skill) { this.dodge = 24; this.dodgeA = Math.atan2(me.y - s.ty, me.x - s.tx); } }
    const giant = g.boss;
    if (giant && giant.btype === 'titan' && giant.aimT > 0 && giant.aimT < 72 && this.dodge <= 0 && r() < this.skill * 0.2) for (const a of g.beams(giant)) {
      if (g.offLine(g.trace(giant.x + 16 + Math.cos(a) * 15, giant.y + 16 + Math.sin(a) * 15, a, 4, 420).pts, me.x, me.y) > 15) continue;
      const q = Math.atan2(me.y - giant.y - 16, me.x - giant.x - 16);
      this.dodge = 18; this.dodgeA = q + (Math.sin(q - a) > 0 ? 1 : -1) * Math.PI / 2;
    }
    if (this.dodge > 0) { this.dodge--; inp.ang = this.dodgeA; return; }
    if (--this.wait <= 0) {
      this.wait = Math.round(26 - this.skill * 16 + r() * 8);
      this.plan = this.choose(p);
      this.path = null;
      this.err = (r() + r() - 1) * (0.3 - this.skill * 0.22);
      if (g.boss || g.tanks.filter(t => t.team === 'e').length > 3) { if (r() < 0.05) g.useWeapon(this.pid, 'missile'); else if (r() < 0.03) g.useWeapon(this.pid, 'mine'); }
    }
    // stuck against something for a while: go somewhere else for a moment
    if (g.t % 60 === 0) {
      if (this.plan && this.plan.go && this.at && Math.hypot(this.at.x - p.x, this.at.y - p.y) < 3) { this.dodge = 25; this.dodgeA = r() * 6.28; }
      this.at = { x: p.x, y: p.y };
    }
    const plan = this.plan;
    if (!plan) return;
    if (plan.kill && plan.o) Object.assign(plan, mid(plan.o));
    const d = Math.hypot(plan.x - me.x, plan.y - me.y), lob = g.vehOf(this.pid).lob;
    if (plan.kill && d < 112 && (lob || g.openLine(me.x, me.y, plan.x, plan.y, plan.r + 2))) {
      if (plan.o && !lob && g.shieldedFrom && g.shieldedFrom(plan.o, me.x, me.y)) {
        if (p.blocked && r() < 0.05) this.side = -(this.side || 1);
        inp.ang = Math.atan2(plan.y - me.y, plan.x - me.x) + (this.side || 1) * (d < 40 ? 1.7 : 1.1);
        return;
      }
      const want = Math.atan2(plan.y - me.y, plan.x - me.x) + this.err, off = Math.abs(wrap(want - p.a));
      if (off > 0.12 || (d > 80 && !lob)) inp.ang = want;
      inp.fire = off < 0.3;
      return;
    }
    if (!this.path || this.pathT-- <= 0) {
      this.path = this.route(p, { x: plan.x - 8, y: plan.y - 8 }, [g.well && !g.well.dead ? g.well : null].concat(g.towers.filter(t => !t.dead), g.cages.filter(c => !c.open)).filter(s => s && Math.hypot(s.x + 8 - plan.x, s.y + 8 - plan.y) > 4));
      this.pathT = 12;
    }
    const next = this.path[1] || this.path[0] || { x: plan.x - 8, y: plan.y - 8 }, dx = next.x - p.x, dy = next.y - p.y;
    if (Math.hypot(dx, dy) < 1) { this.path = null; return; }
    inp.ang = Math.atan2(dy, dx);
    // a mud wall in the way: shoot it down, but never the ones round the well
    if (p.blocked && !(g.well && Math.hypot(me.x - g.well.x - 8, me.y - g.well.y - 8) < 40)) inp.fire = true;
  }
}
module.exports = { Bot };
