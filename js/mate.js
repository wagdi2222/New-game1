// Guardians driven by the phone: a companion who fights beside a lone player and takes simple orders,
// and rivals for duels without the internet. They hold the same stick, fire button and weapons as people do.
// Everything one remembers is plain data on its player (pl.ai), so an unfinished battle can be put away with it.
(function () {
  'use strict';
  const TB = window.TB = window.TB || {};
  const NC = 52, FIELD = 208, MUD = 1, STONE = 2, WATER = 3, DUNE = 5, QUICK = 6, N = 25;
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const mid = o => ({ x: o.x + (o.size || 16) / 2, y: o.y + (o.size || 16) / 2 });
  const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  // guard: stay by what needs protecting; follow: stay by the player; attack: go after the gang and the mission
  const ORDERS = ['guard', 'follow', 'attack'];
  // how good the rivals are, and the companion, at each difficulty (0 to 1)
  const SKILL = { easy: 0.25, normal: 0.55, hard: 0.8, nightmare: 1 };
  const MATE_SKILL = 0.45;

  const make = o => ({ name: o.name || '', skill: o.skill == null ? MATE_SKILL : o.skill, order: ORDERS.includes(o.order) ? o.order : 'follow',
    plan: null, wait: 0, path: null, pathT: 0, dodge: 0, dodgeA: 0, err: 0, atX: -1, atY: -1, card: 40, aim: 0 });

  // ---------- finding the way ----------
  // Cheapest way over the field on an 8px grid; mud can be shot through, at a price
  const cost = new Float64Array(N * N), dist = new Float64Array(N * N);
  function route(g, from, to, solids) {
    const node = v => Math.max(0, Math.min(N - 1, Math.round(v / 8)));
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let c = 1;
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
        const t = g.map[(y * 2 + j) * NC + x * 2 + i];
        if (t === STONE || t === WATER || t >= 9) c = Infinity; else if (t === MUD) c = Math.max(c, g.well && Math.hypot(x * 8 - g.well.x, y * 8 - g.well.y) < 44 ? 40 : 5); else if (t === QUICK) c = Math.max(c, 4); else if (t === DUNE) c = Math.max(c, 1.7);
      }
      for (const s of solids) if (x * 8 < s.x + 16 && x * 8 + 16 > s.x && y * 8 < s.y + 16 && y * 8 + 16 > s.y) c = Infinity;
      cost[y * N + x] = c;
    }
    const near = (at, f) => { const x = at % N, y = (at - x) / N; if (x) f(at - 1); if (x < N - 1) f(at + 1); if (y) f(at - N); if (y < N - 1) f(at + N); };
    const goal = node(to.y) * N + node(to.x), start = node(from.y) * N + node(from.x), buckets = [[goal]];
    dist.fill(Infinity);
    dist[goal] = 0;
    for (let b = 0; b < buckets.length; b++) for (const at of buckets[b] || []) {
      if (Math.floor(dist[at]) < b) continue;
      near(at, i => {
        const d = dist[at] + cost[i];
        if (!(d < dist[i])) return;
        dist[i] = d;
        (buckets[Math.floor(d)] = buckets[Math.floor(d)] || []).push(i);
      });
    }
    const out = [];
    for (let k = 0, at = start; k < 3 && at !== goal; k++) {
      let best = -1, bd = Infinity;
      near(at, i => { if (dist[i] < bd) { bd = dist[i]; best = i; } });
      if (best < 0) break;
      out.push({ x: best % N * 8, y: Math.floor(best / N) * 8 });
      at = best;
    }
    return out;
  }

  // ---------- what to do now: { x, y, kill } to shoot at, or { x, y, go } to drive to ----------
  const guarded = g => (g.camels || []).filter(c => !c.dead && !c.arrived && c.x >= 0).concat(g.vip && !g.vip.dead && !g.vip.arrived && g.vip.x >= 0 ? [g.vip] : []).map(mid);
  const leaderOf = (g, me) => g.players.filter(q => !q.ai && q.tank).map(q => q.tank).sort((a, b) => far(mid(a), me) - far(mid(b), me))[0];
  const canGuard = g => !!g.well || g.mission === 'escort' || g.mission === 'vip';
  const inSight = g => e => e.team === 'e' && !e.dead && !(e.dig >= 2) && !e.faded && e.x >= -8 && e.x <= FIELD - 8;

  function choose(g, pl, me) {
    const ai = pl.ai, list = [], home = g.well && !g.well.dead ? mid(g.well) : null, guard = guarded(g), leader = leaderOf(g, me);
    const order = ai.order === 'guard' && !canGuard(g) ? 'follow' : ai.order === 'follow' && !leader ? 'attack' : ai.order;
    const kill = (o, r, w, ref) => list.push({ x: o.x, y: o.y, kill: true, r, s: far(o, me) * w, o: ref || null });
    for (const e of g.tanks) if (inSight(g)(e)) {
      const m = mid(e);
      let w = e.kind < 0 ? 0.9 : 1;
      if (home && far(m, home) < 80) w *= 0.6;
      if (guard.some(c => far(m, c) < 60)) w *= 0.5;
      kill(m, e.size / 2, w, e);
    }
    if (g.train) for (const c of g.train.cars) if (!c.dead && c.x > 0 && c.x < FIELD - 32) kill({ x: c.x + 16, y: c.y + 16 }, 14, 0.9);
    for (const w of g.wagons) if (!w.dead && !w.escaped && w.delay <= 0 && w.x >= 0) kill(mid(w), 8, 0.5, w);
    for (const t of g.towers) if (!t.dead) kill(mid(t), 8, 1);
    for (const c of g.cages) if (!c.open) kill(mid(c), 8, 1);
    const nearest = () => list.sort((a, b) => a.s - b.s)[0];
    if (order === 'attack') {
      for (const s of g.skins) if (!s.taken) list.push({ x: s.x + 8, y: s.y + 8, go: true, s: far(mid(s), me) * 0.8 });
      const led = g.prisoners.some(r => r.follow === pl.pid && !r.dead && !r.saved);
      if (led && home) {
        // those on foot stay a few steps behind, so drive on past the well; stop to fight only what is close
        const close = list.filter(t => t.kill && t.o && far(t, me) < 64 && g.openLine(me.x, me.y, t.x, t.y, t.r + 2)).sort((a, b) => a.s - b.s)[0];
        const side = me.x < home.x ? -1 : 1, by = far(me, home) < 60;
        return close || { x: home.x + (by ? -side : side) * 30, y: home.y - 26, go: true };
      }
      for (const r of g.prisoners) if (!r.dead && !r.saved && r.follow < 0) list.push({ x: r.x + 8, y: r.y + 8, go: true, s: far(mid(r), me) * 0.5 });
      if (list.length) return nearest();
    }
    // the post: beside the player, or in front of what is guarded on the side away from the player
    const lm = leader && mid(leader);
    let post, reach;
    if (order === 'follow' && lm) {
      const a = Math.atan2(me.y - lm.y, me.x - lm.x);
      post = { x: lm.x + Math.cos(a) * 26, y: lm.y + Math.sin(a) * 26 }; reach = 78;
    } else {
      const c = guard.length ? guard.slice().sort((a, b) => far(a, me) - far(b, me))[0] : home || { x: 104, y: 150 };
      const side = lm ? (lm.x > c.x ? -1 : 1) : me.x < c.x ? -1 : 1;
      post = home && c === home ? { x: c.x + side * 26, y: c.y - 40 } : { x: c.x + side * 4, y: c.y + (c.y < 104 ? 26 : -26) }; reach = 92;
    }
    post.x = Math.max(8, Math.min(FIELD - 8, post.x)); post.y = Math.max(8, Math.min(FIELD - 8, post.y));
    const anchor = order === 'follow' && lm ? lm : post, foes = list.filter(t => far(t, anchor) < reach || (far(t, me) < 100 && far(me, anchor) < 50 && g.openLine(me.x, me.y, t.x, t.y, t.r + 2)));
    if (foes.length && far(me, anchor) < reach + 24) return foes.sort((a, b) => a.s - b.s)[0];
    return far(post, me) > (order === 'follow' ? 16 : 12) ? { x: post.x, y: post.y, go: true } : null;
  }

  // Duels: everyone else (or the other team) is a foe; the flag and the spring come before the fight
  function chooseDuel(g, pl, me) {
    const p = pl.tank, list = [];
    for (const o of g.tanks) if (o.team === 'p' && !o.dead && g.isFoe(p, o)) { const m = mid(o); list.push({ x: m.x, y: m.y, kill: true, r: 8, s: far(m, me), o }); }
    list.sort((a, b) => a.s - b.s);
    const near = list.find(t => t.s < 70 && g.openLine(me.x, me.y, t.x, t.y, 10));
    const go = (x, y) => ({ x, y, go: true });
    if (g.duel === 'flag') {
      const team = pl.pid & 1, mine = g.flags[team], theirs = g.flags[team ^ 1], base = TB.consts.BASES[team];
      if (theirs.carrier === pl.pid) return go(base.x + 8, base.y + 8);
      if (near) return near;
      if (mine.carrier >= 0) { const c = g.players[mine.carrier].tank; if (c) { const m = mid(c); return { x: m.x, y: m.y, kill: true, r: 8, o: c }; } }
      if (!mine.home && mine.carrier < 0) return go(mine.x + 8, mine.y + 8);
      if (theirs.carrier < 0) return go(theirs.x + 8, theirs.y + 8);
    } else if (g.duel === 'hill') {
      const h = { x: 104, y: 104 }, d = far(h, me);
      if (d > 14 && !(near && d < 60)) return go(h.x, h.y);
      if (near) return near;
      if (d <= 14) return null;
    } else if (near) return near;
    if (g.powerup && g.powerup.x != null && far(mid(g.powerup), me) < 110) return go(g.powerup.x + 8, g.powerup.y + 8);
    return list[0] || null;
  }

  // ---------- every tick ----------
  function think(g, pl) {
    const ai = pl.ai, inp = g.inputs[pl.pid], p = pl.tank, r = Math.random;
    inp.free = true; inp.ang = null; inp.fire = false; inp.dir = -1; inp.alt = -1;
    const a = g.arena;
    if (a && a.phase === 'cards' && !a.picks[pl.pid] && a.offers[pl.pid].length && --ai.card <= 0) { ai.card = 40; g.pickCard(pl.pid, a.offers[pl.pid][Math.floor(r() * a.offers[pl.pid].length)]); }
    if (!p || g.state !== 'play') { ai.plan = null; ai.path = null; return; }
    const me = mid(p);
    // a shell coming straight at the car: step out of its way, if it was noticed
    const seen = 's' + pl.pid;
    for (const b of g.bullets) {
      if (b.dead || b[seen] || !g.isFoe(b.owner, p)) continue;
      const dx = me.x - b.x, dy = me.y - b.y, along = dx * b.vx + dy * b.vy, side = dx * b.vy - dy * b.vx;
      if (along < 0 || along > 80 || Math.abs(side) > 11) continue;
      b[seen] = 1;
      if (r() < 0.2 + ai.skill * 0.6) { ai.dodge = 14; ai.dodgeA = Math.atan2(b.vy, b.vx) + (side > 0 ? -1 : 1) * Math.PI / 2; }
    }
    for (const s of g.shells) if ((s.pid == null || (g.duel && s.pid !== pl.pid)) && !s[seen] && Math.hypot(s.tx - me.x, s.ty - me.y) < 18) { s[seen] = 1; if (r() < ai.skill) { ai.dodge = 24; ai.dodgeA = Math.atan2(me.y - s.ty, me.x - s.tx); } }
    // the giant's beam, once it holds still before firing
    const giant = g.boss;
    if (giant && giant.btype === 'titan' && giant.aimT > 0 && giant.aimT < 72 && ai.dodge <= 0) for (const a of g.beams(giant)) {
      if (g.offLine(g.trace(giant.x + 16 + Math.cos(a) * 15, giant.y + 16 + Math.sin(a) * 15, a, 4, 420).pts, me.x, me.y) > 15) continue;
      const q = Math.atan2(me.y - giant.y - 16, me.x - giant.x - 16);
      ai.dodge = 18; ai.dodgeA = q + (Math.sin(q - a) > 0 ? 1 : -1) * Math.PI / 2;
    }
    // never stand in the player's way
    const lead = !g.duel && leaderOf(g, me);
    if (lead && lead.blocked && ai.dodge <= 0 && far(mid(lead), me) < 21) { ai.dodge = 16; ai.dodgeA = Math.atan2(me.y - lead.y - 8, me.x - lead.x - 8) + (r() < 0.5 ? 1 : -1) * 0.9; }
    if (ai.dodge > 0) { ai.dodge--; inp.ang = ai.dodgeA; return; }
    if (--ai.wait <= 0) {
      ai.wait = Math.round(28 - ai.skill * 16 + r() * 8);
      ai.plan = g.duel ? chooseDuel(g, pl, me) : choose(g, pl, me);
      ai.path = null;
      ai.err = (r() + r() - 1) * (0.32 - ai.skill * 0.24);
      const foes = g.tanks.filter(inSight(g)).length;
      if (!g.duel && (g.boss || foes > 3)) { if (r() < 0.03) g.useWeapon(pl.pid, 'missile'); else if (r() < 0.02) g.useWeapon(pl.pid, 'mine'); }
    }
    // stuck against something for a while: go somewhere else for a moment
    if (g.t % 60 === pl.pid) {
      if (ai.plan && ai.plan.go && Math.hypot(ai.atX - p.x, ai.atY - p.y) < 3) { ai.dodge = 25; ai.dodgeA = r() * 6.28; }
      ai.atX = p.x; ai.atY = p.y;
    }
    const plan = ai.plan;
    if (!plan) return;
    if (plan.kill && plan.o) { if (plan.o.dead) { ai.wait = 0; return; } const m = mid(plan.o); plan.x = m.x; plan.y = m.y; }
    const d = far(plan, me), lob = g.vehOf(pl.pid).lob;
    if (plan.kill && d < 112 && (lob || g.openLine(me.x, me.y, plan.x, plan.y, plan.r + 2))) {
      if (plan.o && !lob && g.shieldedFrom(plan.o, me.x, me.y)) {
        // a shield: circle round to its side
        if (p.blocked && r() < 0.05) ai.side = -(ai.side || 1);
        ai.aim = 0;
        inp.ang = Math.atan2(plan.y - me.y, plan.x - me.x) + (ai.side || (pl.pid & 1 ? 1 : -1)) * (d < 40 ? 1.7 : 1.1);
        return;
      }
      const want = Math.atan2(plan.y - me.y, plan.x - me.x) + ai.err, off = Math.abs(wrap(want - p.a));
      if (off > 0.12 || (d > 80 && !lob)) inp.ang = want;
      // it needs a moment to settle its aim, the less skilled the longer
      ai.aim = off < 0.3 ? ai.aim + 1 : 0;
      inp.fire = ai.aim > (1 - ai.skill) * (g.duel ? 34 : 12);
      return;
    }
    ai.aim = 0;
    if (!ai.path || ai.pathT-- <= 0) {
      const solids = g.towers.filter(t => !t.dead).concat(g.cages.filter(c => !c.open), g.builds, g.well && !g.well.dead ? [g.well] : []).filter(s => Math.hypot(s.x + 8 - plan.x, s.y + 8 - plan.y) > 4);
      ai.path = route(g, p, { x: plan.x - 8, y: plan.y - 8 }, solids);
      ai.pathT = 12;
    }
    const next = ai.path[1] || ai.path[0] || { x: plan.x - 8, y: plan.y - 8 }, dx = next.x - p.x, dy = next.y - p.y;
    if (Math.hypot(dx, dy) < 1) { ai.path = null; return; }
    inp.ang = Math.atan2(dy, dx);
    // a mud wall in the way: shoot it down, but never the ones round the well
    if (p.blocked && !(g.well && Math.hypot(me.x - g.well.x - 8, me.y - g.well.y - 8) < 44)) inp.fire = true;
  }

  TB.mate = { ORDERS, SKILL, MATE_SKILL, make, think, route, canGuard };
})();
