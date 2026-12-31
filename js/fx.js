// The high-resolution layer over the pixel-art battlefield: sparks, smoke, flying debris, glows,
// bullet trails, tyre tracks, screen shake, slow motion, the bosses' entrances and the announcer.
// It only draws: nothing here changes the battle, so online guests build the same show from the host's events.
(function () {
  'use strict';
  const TB = window.TB = window.TB || {};
  const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
  const FIELD = 208;
  // A heading code from the engine as a unit vector: 0 to 3 are the four directions, 4 and up are 64 steps round the circle
  const vec = c => (c < 4 ? [DX[c], DY[c]] : [Math.cos((c - 4) * Math.PI / 32), Math.sin((c - 4) * Math.PI / 32)]);
  const R = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const ease = k => k * k * (3 - 2 * k);

  const HOT = '255,244,200', FIRE = '255,160,50', RED = '230,70,30', GOLD = '242,177,52', SMOKE = '62,54,48',
    DUST = '214,186,134', PGLOW = '255,226,122', EGLOW = '255,110,74', WHITE = '255,255,255', TEAL = '90,220,210';
  const DEBRIS = ['#2A2220', '#4A3F38', '#6B5E52', '#3B2A1E'];

  // Soft round sprites, one per colour, drawn once
  const dots = {};
  function dot(rgb) {
    if (dots[rgb]) return dots[rgb];
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d'), grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(' + rgb + ',1)');
    grad.addColorStop(0.3, 'rgba(' + rgb + ',0.75)');
    grad.addColorStop(0.65, 'rgba(' + rgb + ',0.22)');
    grad.addColorStop(1, 'rgba(' + rgb + ',0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    return (dots[rgb] = c);
  }
  // Arabic words are drawn right to left, so that a mark at the end of them lands on the left
  const reads = t => (/[\u0621-\u064A]/.test(t) ? 'rtl' : 'ltr');
  const css = c => (Array.isArray(c) ? 'rgb(' + c.join(',') + ')' : c);

  class FX {
    constructor() {
      this.parts = [];
      this.trails = new Map();
      this.tracks = new Map();
      this.timers = new Map();
      this.shk = 0; this.sx = 0; this.sy = 0;
      this.slow = null;
      this.intro = null;
      this.announce = null;
      this.flash = 0;
      this.bossShown = 1; this.bossId = null;
      this.loadId = -1;
      this.fadeT = 0;
      this.shake = true;
      this.lite = false;
      this.me = 0;
      this.mine = null;
      this.font = 'sans-serif';
      this.fmt = t => t;
      this.vig = null; this.vigSize = 0;
    }

    reset() {
      this.parts.length = 0;
      this.trails.clear(); this.tracks.clear(); this.timers.clear();
      this.shk = 0; this.slow = null; this.intro = null; this.announce = null; this.flash = 0;
      this.bossShown = 1; this.bossId = null;
      this.fireworks = null;
    }

    // How fast the battle runs right now: slower for a moment after the decisive blow
    timeScale() {
      const s = this.slow;
      if (!s) return 1;
      const k = s.t / s.dur;
      if (k < 0.12) return 1 - 0.72 * ease(k / 0.12);
      if (k > 0.7) return 0.28 + 0.72 * ease((k - 0.7) / 0.3);
      return 0.28;
    }

    camera() {
      let zoom = 1, fx = 104, fy = 104;
      const s = this.slow;
      if (s) {
        const k = s.t / s.dur, env = k < 0.2 ? ease(k / 0.2) : k > 0.65 ? 1 - ease((k - 0.65) / 0.35) : 1;
        zoom = 1 + 0.22 * env;
        fx = s.x; fy = s.y;
      }
      return { dx: this.sx, dy: this.sy, zoom, fx, fy };
    }

    add(p) {
      if (this.parts.length > (this.lite ? 160 : 520)) return;
      p.t = 0;
      if (p.z == null) p.z = 0;
      this.parts.push(p);
    }

    // ---------- reading the battle ----------
    update(dt, game) {
      if (game.loadId !== this.loadId) { this.loadId = game.loadId; this.reset(); }
      const real = Math.min(100, dt) / 16.667;
      if (this.slow) { this.slow.t += dt; if (this.slow.t >= this.slow.dur) this.slow = null; }
      const k = real * this.timeScale();
      for (const ev of game.vq.splice(0)) this.event(ev, game);
      // shake: a quick decaying jitter
      this.shk *= Math.pow(0.84, real);
      if (this.shk < 0.05) this.shk = 0;
      const a = this.shake ? Math.min(6, this.shk) : 0;
      this.sx = a ? R(-a, a) : 0; this.sy = a ? R(-a, a) : 0;
      if (this.flash > 0) this.flash = Math.max(0, this.flash - dt / 260);
      if (this.intro) { this.intro.t += dt; if (this.intro.t > this.intro.dur) this.intro = null; }
      if (this.announce) { this.announce.t += dt; if (this.announce.t > this.announce.dur) this.announce = null; }
      this.ambient(game, k);
      for (const p of this.parts) {
        p.t += k;
        p.x += p.vx * k; p.y += p.vy * k;
        if (p.drag) { const f = Math.pow(p.drag, k); p.vx *= f; p.vy *= f; }
        if (p.g) {
          p.vz -= p.g * k; p.z += p.vz * k;
          if (p.z < 0) { p.z = 0; p.vz = Math.abs(p.vz) > 0.4 ? -p.vz * 0.35 : 0; p.vx *= 0.55; p.vy *= 0.55; }
        }
        if (p.rise) p.y -= p.rise * k;
      }
      this.parts = this.parts.filter(p => p.t < p.life);
      // tyre tracks fade away with time
      if ((this.fadeT += dt) > 900) {
        this.fadeT = 0;
        const d = game.decalctx;
        d.globalCompositeOperation = 'destination-out';
        d.fillStyle = 'rgba(0,0,0,0.07)';
        d.fillRect(0, 0, FIELD, FIELD);
        d.globalCompositeOperation = 'source-over';
      }
    }

    event(ev, game) {
      const [type, x, y, c, d] = ev;
      switch (type) {
        case 'B': this.explode(x, y, c || 1, game); break;
        case 'X': this.explode(x, y, 1.7, game, true); break;
        case 'b': this.pop(x, y); break;
        case 'd': this.dust(x, y, 6); break;
        case 'W': this.wall(x, y, c, d, game); break;
        case 'A': this.armor(x, y, c); break;
        case 'M': this.muzzle(x, y, c, d); break;
        case 'S': this.kick(ev[1] * (this.isMine(ev[2]) ? 1 : 0.35)); break;
        case 'K': this.slow = { t: 0, dur: 1500, x: Math.max(40, Math.min(168, x)), y: Math.max(40, Math.min(168, y)) }; this.flash = 0.6; break;
        case 'O': this.intro = { t: 0, dur: 2900, boss: x }; break;
        case 'C': this.announce = { t: 0, dur: 1300, text: x, sub: y ? this.fmt(y) : '', color: c || GOLD }; break;
        case 'T': this.add({ k: 'text', x, y, vx: 0, vy: -0.28, drag: 0.97, life: 70, text: this.fmt(c), color: d || '#FFF3C4' }); break;
        case 'R': this.burst(x, y, GOLD, 26, 3.2); this.kick(2); break;
        case 'P': this.burst(x, y, GOLD, 14, 2.2); break;
        case 'D': this.dust(x, y, 12); this.kick(1); break;
        case 'F': this.flash = Math.max(this.flash, x || 0.5); break;
        case 'L': this.bolt(x, y); break;
        case 'H': this.horn(x, y, c); break;
        case 'Z': this.fireworks = { t: 0, dur: 2600, cols: Array.isArray(x) && x.length ? x : [GOLD], next: 0 }; break;
      }
    }

    isMine(pid) { return pid == null || !this.mine || this.mine.includes(pid); }
    kick(n) { this.shk = Math.min(9, this.shk + n); }

    // ---------- bursts ----------
    explode(x, y, sc, game, oil) {
      const n = this.lite ? 0.5 : 1;
      this.add({ k: 'dot', x, y, vx: 0, vy: 0, life: 9, s0: 30 * sc, s1: 12 * sc, a0: 0.95, c: HOT, add: true });
      this.add({ k: 'ring', x, y, vx: 0, vy: 0, life: 20, r0: 3, r1: 24 * sc, w: 2.2, a0: 0.75, c: FIRE, add: true });
      for (let i = 0; i < 16 * sc * n; i++) {
        const a = R(0, Math.PI * 2), v = R(1.4, 4.2) * Math.sqrt(sc);
        this.add({ k: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 0.88, life: R(10, 24), w: R(0.6, 1.2), a0: 1, c: pick([HOT, FIRE, PGLOW]), add: true });
      }
      for (let i = 0; i < (oil ? 12 : 6) * sc * n; i++) {
        const a = R(0, Math.PI * 2), v = R(0.2, 1.1) * sc;
        this.add({ k: 'dot', x: x + R(-3, 3), y: y + R(-3, 3), vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 0.9, life: R(16, oil ? 46 : 30), s0: R(6, 11) * sc, s1: 2, a0: 0.9, c: pick([FIRE, RED, FIRE]), add: true, rise: 0.12 });
      }
      for (let i = 0; i < 7 * sc * n; i++) {
        this.add({ k: 'dot', x: x + R(-4, 4), y: y + R(-4, 4), vx: R(-0.3, 0.3), vy: R(-0.3, 0.1), drag: 0.97, life: R(50, 95), s0: R(5, 8) * sc, s1: R(13, 20) * sc, a0: 0.42, c: SMOKE, rise: 0.08 });
      }
      for (let i = 0; i < 9 * sc * n; i++) {
        const a = R(0, Math.PI * 2), v = R(0.5, 1.9) * sc;
        this.add({ k: 'chunk', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, z: 2, vz: R(1, 2.6), g: 0.13, life: R(70, 120), size: R(0.8, 1.8), col: pick(DEBRIS) });
      }
      for (let i = 0; i < 8 * sc * n; i++) {
        this.add({ k: 'dot', x: x + R(-6, 6), y: y + R(-6, 6), vx: R(-0.25, 0.25), vy: R(-0.2, 0.1), life: R(40, 90), s0: R(1.6, 2.6), s1: 0.6, a0: 1, c: pick([GOLD, FIRE]), add: true, rise: R(0.1, 0.35), flicker: true });
      }
      this.scorch(x, y, (sc > 1.2 ? 11 : 7) * Math.min(sc, 1.8), game);
      this.kick(sc >= 1.9 ? 9 : 2.2 * sc);
      if (sc >= 1.6) this.flash = Math.max(this.flash, 0.35);
    }

    pop(x, y) {
      this.add({ k: 'dot', x, y, vx: 0, vy: 0, life: 7, s0: 12, s1: 4, a0: 0.9, c: HOT, add: true });
      for (let i = 0; i < 5; i++) {
        const a = R(0, Math.PI * 2), v = R(1, 2.6);
        this.add({ k: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 0.85, life: R(6, 13), w: 0.7, a0: 1, c: pick([HOT, FIRE]), add: true });
      }
    }

    dust(x, y, n) {
      for (let i = 0; i < n * (this.lite ? 0.5 : 1); i++) {
        const a = R(0, Math.PI * 2), v = R(0.2, 0.9);
        this.add({ k: 'dot', x: x + R(-3, 3), y: y + R(-3, 3), vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 0.93, life: R(26, 48), s0: R(3, 5), s1: R(9, 14), a0: 0.5, c: DUST });
      }
    }

    // A shell meets a wall: chips of mud or stone fly back, or sparks off stone it can't break
    wall(x, y, dir, mat, game) {
      const [fx, fy] = vec(dir), bx = -fx, by = -fy, R0 = TB.sprites.REGIONS[game.region] || TB.sprites.REGIONS.desert;
      const cols = mat === 0 ? [R0.mud, R0.mudHi, R0.mudJoint, R0.mudLo] : [R0.stone, R0.stoneHi, R0.stoneLo, R0.stoneJoint];
      if (mat === 1) {
        for (let i = 0; i < 7; i++) {
          const v = R(1.2, 3), side = R(-1.4, 1.4);
          this.add({ k: 'spark', x, y, vx: bx * v + by * side, vy: by * v - bx * side, drag: 0.85, life: R(6, 14), w: 0.7, a0: 1, c: pick([HOT, WHITE]), add: true });
        }
        this.add({ k: 'dot', x, y, vx: 0, vy: 0, life: 6, s0: 10, s1: 3, a0: 0.8, c: HOT, add: true });
        this.dust(x, y, 2);
        return;
      }
      const n = (mat === 2 ? 14 : 7) * (this.lite ? 0.5 : 1);
      for (let i = 0; i < n; i++) {
        const v = R(0.5, 1.8), side = R(-1.3, 1.3);
        this.add({ k: 'chunk', x: x + R(-3, 3), y: y + R(-3, 3), vx: bx * v + by * side, vy: by * v - bx * side, z: 1, vz: R(0.8, 2.2), g: 0.14, life: R(50, 90), size: R(0.9, mat === 2 ? 2.2 : 1.6), col: css(pick(cols)) });
      }
      this.dust(x, y, mat === 2 ? 6 : 3);
      if (mat === 2) this.kick(1.4);
    }

    armor(x, y, dir) {
      const [fx, fy] = vec(dir), bx = -fx, by = -fy;
      this.add({ k: 'dot', x, y, vx: 0, vy: 0, life: 6, s0: 13, s1: 4, a0: 0.9, c: HOT, add: true });
      for (let i = 0; i < 8; i++) {
        const v = R(1.2, 3.2), side = R(-1.8, 1.8);
        this.add({ k: 'spark', x, y, vx: bx * v + by * side, vy: by * v - bx * side, drag: 0.86, life: R(7, 15), w: 0.8, a0: 1, c: pick([HOT, PGLOW, WHITE]), add: true });
      }
    }

    muzzle(x, y, dir, team) {
      const [hx, hy] = vec(dir);
      this.add({ k: 'dot', x: x + hx, y: y + hy, vx: 0, vy: 0, life: 5, s0: 11, s1: 4, a0: 0.95, c: team ? HOT : '255,200,150', add: true });
      if (this.lite) return;
      for (let i = 0; i < 3; i++) {
        const v = R(1.4, 2.6), side = R(-0.6, 0.6);
        this.add({ k: 'spark', x, y, vx: hx * v + hy * side, vy: hy * v - hx * side, drag: 0.8, life: R(4, 8), w: 0.7, a0: 1, c: PGLOW, add: true });
      }
      this.add({ k: 'dot', x: x + hx * 2, y: y + hy * 2, vx: hx * 0.3, vy: hy * 0.3, drag: 0.94, life: R(20, 30), s0: 3, s1: 7, a0: 0.25, c: '150,140,130', rise: 0.05 });
    }

    // Lightning: a jagged white-blue bolt from the top of the field, a flash, and a scorch where it lands
    bolt(x, y) {
      const pts = [[x + R(-30, 30), -4]];
      for (let i = 1; i < 9; i++) {
        const k = i / 9, [px] = pts[i - 1];
        pts.push([px + (x - px) * (1 / (9 - i + 1)) + R(-7, 7), -4 + (y + 4) * k]);
      }
      pts.push([x, y]);
      this.add({ k: 'bolt', x, y, vx: 0, vy: 0, life: 12, pts, add: true });
      this.add({ k: 'dot', x, y, vx: 0, vy: 0, life: 14, s0: 26, s1: 8, a0: 0.95, c: '200,235,255', add: true });
      this.burst(x, y, '160,220,255', 16, 2.6);
      this.flash = Math.max(this.flash, 0.55);
      this.kick(3);
    }
    // A horn: rings of sound out of a car, in its colour
    horn(x, y, c) {
      for (let i = 0; i < 3; i++) this.add({ k: 'ring', x, y, vx: 0, vy: 0, life: 20 + i * 7, r0: 5 + i * 3, r1: 22 + i * 7, w: 1.6, a0: 0.9, c: c || GOLD, add: true });
    }
    burst(x, y, c, n, v0) {
      this.add({ k: 'ring', x, y, vx: 0, vy: 0, life: 22, r0: 4, r1: 26, w: 2, a0: 0.9, c, add: true });
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2, v = R(0.6, 1) * v0;
        this.add({ k: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 0.88, life: R(14, 24), w: 1, a0: 1, c: pick([c, HOT]), add: true });
      }
    }

    scorch(x, y, r, game) {
      const d = game.decalctx, grad = d.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, 'rgba(26,16,8,0.5)');
      grad.addColorStop(0.6, 'rgba(26,16,8,0.28)');
      grad.addColorStop(1, 'rgba(26,16,8,0)');
      d.fillStyle = grad;
      d.fillRect(x - r, y - r, r * 2, r * 2);
      d.fillStyle = 'rgba(20,12,6,0.45)';
      for (let i = 0; i < 7; i++) d.fillRect(Math.round(x + R(-r, r) * 0.7), Math.round(y + R(-r, r) * 0.7), 1, 1);
    }

    // ---------- what the battle keeps doing every frame ----------
    every(key, k, gap) {
      const v = (this.timers.get(key) || 0) + k;
      if (v < gap) { this.timers.set(key, v); return false; }
      this.timers.set(key, v - gap * Math.floor(v / gap));
      return true;
    }

    // The small life of each land: sand on the wind, drifting leaves, fireflies, embers off the lava, glints on salt and brass
    breath(game, k) {
      const land = game.region, night = game.time === 'night', x = R(4, 204), y = R(4, 204), cell = game.cellAt(x, y);
      if (land === 'harra') {
        // more of them rise from the pools than from the rock
        if (this.every('air', k, 6)) for (let i = 0; i < 6; i++) {
          const ex = R(2, 206), ey = R(2, 206);
          if (game.cellAt(ex, ey) !== 3) continue;
          this.add({ k: 'dot', x: ex, y: ey, vx: R(-0.12, 0.12), vy: R(-0.45, -0.2), drag: 0.995, life: R(50, 95), s0: R(1, 1.9), s1: 0.3, a0: 0.9, c: pick(['255,170,70', '255,110,40', '255,220,120']), add: true, rise: 0.12 });
          break;
        }
        return;
      }
      if (cell === 3 && this.every('glint', k, 5)) { this.add({ k: 'dot', x, y, vx: 0, vy: 0, life: R(14, 26), s0: 0.4, s1: 1.5, a0: 0.7, c: '255,255,255', add: true }); return; }
      if (night) {
        if ((land === 'oasis' || land === 'pearl' || land === 'coast' || land === 'wadi') && this.every('air', k, 14)) this.add({ k: 'dot', x, y, vx: R(-0.22, 0.22), vy: R(-0.16, 0.12), life: R(70, 130), s0: 0.7, s1: 1.5, a0: 0.85, c: '214,255,130', add: true });
        else if (land === 'brass' && this.every('air', k, 18)) this.add({ k: 'dot', x, y, vx: R(-0.08, 0.08), vy: -0.12, life: R(60, 110), s0: 0.6, s1: 1.3, a0: 0.7, c: '255,214,120', add: true });
        return;
      }
      if (land === 'desert' || land === 'wadi' || land === 'coast') { if (this.every('air', k, 12)) this.add({ k: 'spark', x: R(-20, 180), y, vx: R(1.1, 1.9), vy: R(-0.08, 0.08), life: R(34, 60), w: 0.5, a0: 0.28, c: '255,240,205' }); }
      else if (land === 'oasis' || land === 'mountains') { if (this.every('air', k, 34)) this.add({ k: 'dot', x: R(-6, 170), y: R(-6, 170), vx: R(0.25, 0.5), vy: R(0.12, 0.3), life: R(110, 170), s0: 1.2, s1: 0.9, a0: 0.8, c: pick(land === 'oasis' ? ['120,170,70', '196,188,84'] : ['190,160,110', '232,226,214']) }); }
      else if (land === 'salt') { if ((cell === 7 || cell === 0) && this.every('air', k, 9)) this.add({ k: 'dot', x, y, vx: 0, vy: 0, life: R(16, 28), s0: 0.4, s1: 1.6, a0: 0.9, c: '255,255,255', add: true }); }
      else if (land === 'pearl') { if (this.every('air', k, 26)) this.add({ k: 'dot', x: R(-6, 170), y, vx: R(0.2, 0.45), vy: R(-0.15, 0.05), life: R(80, 130), s0: 1, s1: 1.8, a0: 0.45, c: '255,255,255' }); }
      else if (this.every('air', k, 16)) this.add({ k: 'dot', x, y, vx: R(-0.06, 0.1), vy: R(-0.16, -0.05), life: R(60, 110), s0: 0.7, s1: 1.2, a0: 0.6, c: land === 'brass' ? '255,222,130' : '255,244,214', add: true });
    }

    ambient(game, k) {
      const seen = new Set();
      // rain slanting across the field in a thunderstorm
      if (game.rain > 0 && this.every('rain', k, this.lite ? 2 : 1)) {
        for (let i = 0; i < (this.lite ? 2 : 4); i++) this.add({ k: 'spark', x: R(-10, 214), y: R(-10, 200), vx: -0.7, vy: 3.4, life: R(8, 13), w: 0.45, a0: 0.55, c: '190,210,255' });
      }
      // fireworks over a won battle
      const fw = this.fireworks;
      if (fw) {
        fw.t += k * 16.667;
        if (fw.t >= fw.next) {
          fw.next = fw.t + R(160, 300);
          const x = R(30, 178), y = R(24, 110), c = pick(fw.cols);
          this.burst(x, y, c, this.lite ? 14 : 28, R(2.4, 3.4));
          this.add({ k: 'dot', x, y, vx: 0, vy: 0, life: 16, s0: 18, s1: 4, a0: 0.8, c, add: true });
          if (TB.audio) TB.audio.play('firework');
        }
        if (fw.t > fw.dur) this.fireworks = null;
      }
      // spray thrown up where a flash flood's front races down the wadi
      const f = game.flood, band = game.floodBand;
      if (f && band && f.phase === 2 && f.front < 232 && !this.lite && this.every('flood', k, 2)) {
        const x = f.dir > 0 ? Math.min(208, f.front) : Math.max(0, 208 - f.front);
        this.add({ k: 'dot', x: x + R(-3, 3), y: R(band.y0 + 2, band.y1 - 2), vx: f.dir * R(0.6, 1.4), vy: R(-0.5, 0.1), drag: 0.93, life: R(16, 28), s0: R(2, 4), s1: 1, a0: 0.8, c: '239,228,208' });
      }
      if (!this.lite && k > 0) this.breath(game, k);
      for (const t of game.tanks) {
        if (t.dead) continue;
        const id = 't' + t.id, s = t.size, cx = t.x + s / 2, cy = t.y + s / 2;
        seen.add(id);
        // the driller tunnelling: earth kicked up over it, no tracks and no smoke
        if (t.btype === 'sub') {
          // a wake over her when she runs deep, foam round the hull when she is up
          if (!this.lite && t.dig === 2 && t.moving && this.every(id + 'w', k, 6)) this.add({ k: 'dot', x: cx + R(-7, 7), y: cy + R(-7, 7), vx: 0, vy: 0, life: R(26, 40), s0: R(1.5, 3), s1: 0.6, a0: 0.55, c: '225,252,255', rise: 0.05 });
          if (!this.lite && t.dig < 2 && this.every(id + 'w', k, 5)) { const a = R(0, Math.PI * 2); this.add({ k: 'dot', x: cx + Math.cos(a) * 15, y: cy + Math.sin(a) * 15, vx: Math.cos(a) * 0.12, vy: Math.sin(a) * 0.12, life: R(22, 36), s0: 2, s1: 4, a0: 0.5, c: '235,255,255' }); }
          if (t.dig >= 2) continue;
        }
        if (t.dig >= 2) {
          if (t.dig === 2 && !this.lite && this.every(id + 'u', k, 5)) this.add({ k: 'dot', x: cx + R(-9, 9), y: cy + R(-5, 3), vx: R(-0.3, 0.3), vy: R(-0.5, -0.2), drag: 0.94, life: R(20, 34), s0: R(2, 3.5), s1: 6, a0: 0.45, c: DUST });
          continue;
        }
        if (t.moving && k > 0) {
          this.track(game, t, id);
          // palm leaves shaken loose by a car pushing through
          if (!this.lite && game.cellAt(cx, cy) === 4 && this.every(id + 'l', k, 6)) this.add({ k: 'dot', x: cx + R(-6, 6), y: cy + R(-6, 6), vx: R(-0.6, 0.6), vy: R(-0.6, 0.3), drag: 0.95, life: R(26, 46), s0: 1.5, s1: 1, a0: 0.95, c: pick(['63,163,68', '108,192,74', '31,94,42']) });
          if (!this.lite && this.every(id + 'd', k, 7)) {
            const hx = Math.cos(t.a), hy = Math.sin(t.a), bx = cx - hx * s * 0.45 + R(-3, 3), by = cy - hy * s * 0.45 + R(-3, 3);
            const cell = game.cellAt(bx, by);
            if (cell === 0 || cell === 5 || cell === 6) this.add({ k: 'dot', x: bx, y: by, vx: -hx * 0.2, vy: -hy * 0.2, drag: 0.95, life: R(24, 36), s0: 2.5, s1: 7 * s / 16, a0: 0.3, c: DUST });
          }
        }
        // hurt vehicles smoke; a badly hurt boss burns
        const hurt = t.max > 1 && t.hp < t.max && (t.team === 'e' ? t.hp <= t.max * 0.6 : t.hp <= 1);
        if (hurt && this.every(id + 's', k, t.kind < 0 ? 5 : 9)) {
          this.add({ k: 'dot', x: cx + R(-3, 3), y: cy + R(-3, 3), vx: R(-0.15, 0.15), vy: -0.1, drag: 0.98, life: R(40, 70), s0: 3, s1: 9 * s / 16, a0: 0.4, c: SMOKE, rise: 0.12 });
          if (t.kind < 0 && t.hp <= t.max * 0.3) this.add({ k: 'dot', x: cx + R(-8, 8), y: cy + R(-8, 8), vx: 0, vy: 0, life: R(14, 24), s0: R(4, 7), s1: 1, a0: 0.85, c: pick([FIRE, RED]), add: true, rise: 0.3 });
        }
        // the nitro burst: blue flame out of the back of the car
        if (t.team === 'p' && t.nitro > 0 && this.every(id + 'n', k, 1)) {
          const hx = Math.cos(t.a), hy = Math.sin(t.a), bx = cx - hx * 8 + R(-2, 2), by = cy - hy * 8 + R(-2, 2);
          this.add({ k: 'dot', x: bx, y: by, vx: -hx * R(0.4, 0.9), vy: -hy * R(0.4, 0.9), drag: 0.9, life: R(8, 14), s0: R(3, 5), s1: 1, a0: 0.9, c: pick(['120,200,255', '200,240,255', TEAL]), add: true });
        }
        // an elite raider trails motes of its colour
        if (t.elite && !t.faded && !this.lite && this.every(id + 'e', k, 4)) {
          const el = TB.consts.ELITES[t.elite], a = R(0, Math.PI * 2);
          if (el) this.add({ k: 'dot', x: cx + Math.cos(a) * 8, y: cy + Math.sin(a) * 8, vx: 0, vy: 0, life: R(14, 22), s0: R(2.5, 4), s1: 0.5, a0: 0.8, c: el.glow, add: true, rise: R(0.15, 0.35) });
        }
        if (t.team === 'p' && t.fury && this.every(id + 'f', k, 2)) {
          const a = R(0, Math.PI * 2);
          this.add({ k: 'dot', x: cx + Math.cos(a) * 7, y: cy + Math.sin(a) * 7, vx: 0, vy: 0, life: R(12, 20), s0: R(3, 5), s1: 1, a0: 0.9, c: pick([FIRE, GOLD, RED]), add: true, rise: R(0.3, 0.6) });
        }
      }
      for (const id of this.tracks.keys()) if (!seen.has(id)) this.tracks.delete(id);
      // guided rockets leave fire and a twisting smoke trail
      for (const m of game.missiles || []) {
        if (!this.every('m' + m.id, k, this.lite ? 3 : 1)) continue;
        const bx = m.x - Math.cos(m.a) * 5, by = m.y - Math.sin(m.a) * 5;
        this.add({ k: 'dot', x: bx, y: by, vx: R(-0.15, 0.15), vy: R(-0.15, 0.15), drag: 0.95, life: R(26, 40), s0: 2.5, s1: R(6, 9), a0: 0.42, c: '206,200,190', rise: 0.04 });
        this.add({ k: 'dot', x: bx, y: by, vx: 0, vy: 0, life: 6, s0: 5, s1: 1, a0: 0.9, c: FIRE, add: true });
      }
      // the powerup glitters; water catches the sun
      const pu = game.powerup;
      if (pu && !this.lite && this.every('pu', k, 9)) this.add({ k: 'dot', x: pu.x + R(1, 15), y: pu.y + R(1, 15), vx: 0, vy: 0, life: 18, s0: 2.6, s1: 0.4, a0: 1, c: WHITE, add: true, rise: 0.15 });
      if (!this.lite && game.time !== 'night' && game.animCells && game.animCells.length && this.every('glint', k, 6)) {
        const i = pick(game.animCells);
        if (game.map[i] === 3) this.add({ k: 'dot', x: (i % 52) * 4 + R(0, 4), y: Math.floor(i / 52) * 4 + R(0, 4), vx: 0, vy: 0, life: 22, s0: 2.2, s1: 0.3, a0: 0.9, c: WHITE, add: true });
      }
    }

    // Two treads pressed into the sand behind each moving vehicle
    track(game, t, id) {
      if (t.btype === 'ship' || t.btype === 'sub' || this.lite) return;
      const x = Math.round(t.x), y = Math.round(t.y), last = this.tracks.get(id);
      if (last && last[0] === x && last[1] === y) return;
      this.tracks.set(id, [x, y]);
      const s = t.size, d = game.decalctx, half = s / 2, wide = half - (s === 32 ? 5 : 3);
      const cell = game.cellAt(x + half, y + half);
      if (cell !== 0 && cell !== 5 && cell !== 6) return;
      const hx = Math.cos(t.a), hy = Math.sin(t.a);
      d.fillStyle = ((x + y) >> 1) & 1 ? 'rgba(70,44,18,0.16)' : 'rgba(70,44,18,0.09)';
      for (const q of [-1, 1]) for (const k of [-0.5, 0.5]) d.fillRect(Math.floor(x + half - hy * (wide * q + k)), Math.floor(y + half + hx * (wide * q + k)), 1, 1);
    }

    // ---------- drawing, inside the field's camera ----------
    draw(g, ox, oy, s, game) {
      const prevSmooth = g.imageSmoothingEnabled;
      g.imageSmoothingEnabled = true;
      g.save();
      // bullets glow and leave a short streak
      const live = new Set();
      g.globalCompositeOperation = 'lighter';
      for (const b of game.bullets) {
        const key = b.id != null ? b.id : b;
        live.add(key);
        let tr = this.trails.get(key);
        if (!tr) this.trails.set(key, (tr = []));
        const last = tr[tr.length - 1];
        if (!last || last[0] !== b.x || last[1] !== b.y) tr.push([b.x, b.y]);
        if (tr.length > 6) tr.shift();
        const col = b.team === 'p' ? (b.fury ? FIRE : PGLOW) : EGLOW;
        if (!this.lite && tr.length > 1) {
          g.lineCap = 'round';
          for (let i = 1; i < tr.length; i++) {
            g.strokeStyle = 'rgba(' + col + ',' + (0.55 * i / tr.length).toFixed(3) + ')';
            g.lineWidth = (0.6 + 1.6 * i / tr.length) * s;
            g.beginPath();
            g.moveTo(ox + tr[i - 1][0] * s, oy + tr[i - 1][1] * s);
            g.lineTo(ox + tr[i][0] * s, oy + tr[i][1] * s);
            g.stroke();
          }
        }
        const r = (b.fury ? 9 : 6.5) * s;
        g.globalAlpha = 0.6;
        g.drawImage(dot(col), ox + b.x * s - r, oy + b.y * s - r, r * 2, r * 2);
        g.globalAlpha = 1;
      }
      for (const k of this.trails.keys()) if (!live.has(k)) this.trails.delete(k);
      // spawn portals and the powerup's halo
      const now = performance.now();
      for (const sp of game.spawns) {
        const n = sp.big ? 32 : 16, cx = ox + (sp.x + n / 2) * s, cy = oy + (sp.y + n / 2) * s, r = (n * 0.9 + Math.sin(now / 90) * 2) * s;
        g.globalAlpha = 0.45;
        g.drawImage(dot(sp.team === 'p' ? TEAL : EGLOW), cx - r, cy - r, r * 2, r * 2);
      }
      const pu = game.powerup;
      if (pu) {
        const r = (13 + Math.sin(now / 160) * 2) * s;
        g.globalAlpha = 0.32;
        g.drawImage(dot(GOLD), ox + (pu.x + 8) * s - r, oy + (pu.y + 8) * s - r, r * 2, r * 2);
      }
      g.globalAlpha = 1;
      // smoke screens: big soft puffs, slowly turning, thick enough to hide a car
      g.globalCompositeOperation = 'source-over';
      for (const c of game.clouds || []) {
        const fade = Math.min(1, c.t / 12) * Math.min(1, (c.life - c.t) / 50);
        for (let i = 0; i < 12; i++) {
          const a = i * 0.9 + c.t * 0.005 * (i & 1 ? 1 : -1), rr = i === 0 ? 0 : c.r * (i < 6 ? 0.32 : 0.62);
          const x = c.x + Math.cos(a) * rr, y = c.y + Math.sin(a) * rr * 0.85 - (i >= 6 ? 2 : 0), r = c.r * (i === 0 ? 1.1 : i < 6 ? 0.78 : 0.55) * s;
          g.globalAlpha = (i === 0 ? 0.75 : 0.85) * fade;
          g.drawImage(dot(i === 0 ? '170,166,158' : i & 1 ? '236,233,226' : '205,201,193'), ox + x * s - r, oy + y * s - r, r * 2, r * 2);
        }
      }
      g.globalAlpha = 1;
      // particles: soft and solid ones first, then everything that glows
      g.globalCompositeOperation = 'source-over';
      for (const p of this.parts) if (!p.add) this.drawPart(g, p, ox, oy, s);
      g.globalCompositeOperation = 'lighter';
      for (const p of this.parts) if (p.add) this.drawPart(g, p, ox, oy, s);
      g.globalCompositeOperation = 'source-over';
      g.globalAlpha = 1;
      // world texts (powerup names and the like)
      for (const p of this.parts) {
        if (p.k !== 'text') continue;
        const k = p.t / p.life, sc = k < 0.12 ? 0.6 + 0.4 * ease(k / 0.12) * 1.15 : 1;
        g.globalAlpha = k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1;
        g.font = '900 ' + Math.round(7 * s * sc) + 'px ' + this.font;
        g.textAlign = 'center'; g.lineJoin = 'round';
        g.lineWidth = Math.max(2, 1.6 * s); g.strokeStyle = 'rgba(30,16,0,0.9)';
        g.fillStyle = p.color;
        g.direction = reads(p.text);
        const half = Math.min(96, Math.max(20, g.measureText(p.text).width / 2 / s + 3)), x = ox + Math.max(half, Math.min(208 - half, p.x)) * s, y = oy + Math.max(10, p.y) * s;
        g.strokeText(p.text, x, y); g.fillText(p.text, x, y);
      }
      g.globalAlpha = 1;
      g.restore();
      g.imageSmoothingEnabled = prevSmooth;
    }

    drawPart(g, p, ox, oy, s) {
      const k = Math.min(1, p.t / p.life);
      if (p.k === 'dot') {
        let a = p.a0 * (1 - k);
        if (p.flicker) a *= 0.6 + 0.4 * Math.sin(p.t * 0.9 + p.x);
        const r = (p.s0 + (p.s1 - p.s0) * k) * s;
        if (a <= 0.01 || r <= 0) return;
        g.globalAlpha = Math.min(1, a);
        g.drawImage(dot(p.c), ox + p.x * s - r, oy + p.y * s - r, r * 2, r * 2);
      } else if (p.k === 'spark') {
        const a = p.a0 * (1 - k);
        g.globalAlpha = 1;
        g.strokeStyle = 'rgba(' + p.c + ',' + a.toFixed(3) + ')';
        g.lineWidth = p.w * s;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(ox + p.x * s, oy + p.y * s);
        g.lineTo(ox + (p.x - p.vx * 2.2) * s, oy + (p.y - p.vy * 2.2) * s);
        g.stroke();
      } else if (p.k === 'chunk') {
        const a = k > 0.75 ? 1 - (k - 0.75) / 0.25 : 1, sz = p.size * s;
        g.globalAlpha = a * 0.35;
        g.fillStyle = '#000';
        if (p.z > 0.3) g.fillRect(ox + p.x * s, oy + (p.y + 0.6) * s, sz, sz * 0.6);
        g.globalAlpha = a;
        g.fillStyle = p.col;
        g.fillRect(ox + p.x * s - sz / 2, oy + (p.y - p.z) * s - sz / 2, sz, sz);
      } else if (p.k === 'bolt') {
        const a = (1 - k) * (p.t < 2 || (p.t > 4 && p.t < 6) ? 1 : 0.7);
        g.globalAlpha = 1;
        g.lineCap = 'round'; g.lineJoin = 'round';
        for (const [w, col] of [[5, '120,190,255,' + (a * 0.35).toFixed(3)], [1.6, '235,248,255,' + a.toFixed(3)]]) {
          g.strokeStyle = 'rgba(' + col + ')';
          g.lineWidth = w * s;
          g.beginPath();
          p.pts.forEach(([x, y], i) => (i ? g.lineTo(ox + x * s, oy + y * s) : g.moveTo(ox + x * s, oy + y * s)));
          g.stroke();
        }
      } else if (p.k === 'ring') {
        const a = p.a0 * (1 - k), r = (p.r0 + (p.r1 - p.r0) * ease(k)) * s;
        g.globalAlpha = 1;
        g.strokeStyle = 'rgba(' + p.c + ',' + a.toFixed(3) + ')';
        g.lineWidth = p.w * (1 - k * 0.7) * s;
        g.beginPath();
        g.arc(ox + p.x * s, oy + p.y * s, r, 0, Math.PI * 2);
        g.stroke();
      }
    }

    // ---------- drawing over the whole board, outside the camera ----------
    overlay(g, s, game, field) {
      const ox = 8 * s, oy = 8 * s, W = 208 * s;
      g.save();
      g.beginPath(); g.rect(ox, oy, W, W); g.clip();
      // a soft vignette and a warm sun from the top corner make the board feel lit
      if (this.vigSize !== W) {
        this.vigSize = W;
        const c = document.createElement('canvas');
        c.width = c.height = Math.max(1, Math.round(W));
        const v = c.getContext('2d'), grad = v.createRadialGradient(W * 0.42, W * 0.38, W * 0.25, W * 0.5, W * 0.5, W * 0.78);
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(1, 'rgba(24,10,0,0.34)');
        v.fillStyle = grad; v.fillRect(0, 0, W, W);
        const sun = v.createLinearGradient(0, 0, W, W);
        sun.addColorStop(0, 'rgba(255,236,190,0.10)');
        sun.addColorStop(0.5, 'rgba(255,236,190,0)');
        v.fillStyle = sun; v.fillRect(0, 0, W, W);
        this.vig = c;
      }
      g.drawImage(this.vig, ox, oy, W, W);
      if (this.flash > 0) {
        g.fillStyle = 'rgba(255,248,225,' + Math.min(0.7, this.flash).toFixed(3) + ')';
        g.fillRect(ox, oy, W, W);
      }
      this.drawAnnounce(g, s, ox, oy);
      this.drawIntro(g, s, ox, oy, W);
      g.restore();
      this.drawBossBar(g, s, game);
    }

    drawAnnounce(g, s, ox, oy) {
      const a = this.announce;
      if (!a) return;
      const ms = a.t, k = ms / a.dur;
      const pop = ms < 160 ? 1.7 - 0.7 * ease(ms / 160) : ms < 260 ? 1 - 0.06 * Math.sin((ms - 160) / 100 * Math.PI) : 1;
      g.save();
      g.globalAlpha = k > 0.75 ? 1 - (k - 0.75) / 0.25 : 1;
      g.translate(ox + 104 * s, oy + (44 - (k > 0.75 ? (k - 0.75) * 30 : 0)) * s);
      g.rotate(-0.05);
      g.scale(pop, pop);
      g.textAlign = 'center'; g.lineJoin = 'round';
      g.font = '900 ' + Math.round(15 * s) + 'px ' + this.font;
      const grad = g.createLinearGradient(0, -12 * s, 0, 2 * s);
      grad.addColorStop(0, '#FFF6C9'); grad.addColorStop(0.55, 'rgb(' + a.color + ')'); grad.addColorStop(1, '#C2711F');
      g.lineWidth = 4 * s; g.strokeStyle = 'rgba(40,16,0,0.92)';
      g.direction = reads(a.text);
      g.strokeText(a.text, 0, 0);
      g.fillStyle = grad;
      g.fillText(a.text, 0, 0);
      if (a.sub) {
        g.font = '900 ' + Math.round(8 * s) + 'px ' + this.font;
        const w = g.measureText(a.sub).width + 10 * s;
        g.fillStyle = 'rgba(40,16,0,0.85)';
        g.beginPath(); g.roundRect(-w / 2, 4 * s, w, 11 * s, 5.5 * s); g.fill();
        g.fillStyle = '#FFE27A';
        g.direction = reads(a.sub);
        g.fillText(a.sub, 0, 12.4 * s);
      }
      g.restore();
    }

    // The boss rolls in: black bars, its name in gold and a streak of light
    drawIntro(g, s, ox, oy, W) {
      const it = this.intro;
      if (!it) return;
      const spec = TB.consts && TB.consts.BOSSES[it.boss];
      if (!spec) return;
      const ms = it.t, out = it.dur - ms, env = Math.min(1, ms / 320, out / 360);
      const bar = 30 * s * ease(Math.max(0, env));
      g.fillStyle = 'rgba(6,4,2,0.92)';
      g.fillRect(ox, oy, W, bar);
      g.fillRect(ox, oy + W - bar, W, bar);
      const textIn = Math.max(0, Math.min(1, (ms - 250) / 380)), alpha = Math.max(0, Math.min(1, textIn, out / 320));
      if (alpha <= 0) return;
      const cy = oy + 104 * s, slide = (1 - ease(textIn)) * 60 * s;
      g.save();
      g.globalAlpha = alpha * 0.85;
      const band = g.createLinearGradient(ox, 0, ox + W, 0);
      band.addColorStop(0, 'rgba(10,4,0,0)'); band.addColorStop(0.2, 'rgba(10,4,0,0.75)'); band.addColorStop(0.8, 'rgba(10,4,0,0.75)'); band.addColorStop(1, 'rgba(10,4,0,0)');
      g.fillStyle = band;
      g.fillRect(ox, cy - 26 * s, W, 44 * s);
      // light streak sweeping across the band
      const sweep = ox + ((ms / 1400) % 1) * W * 1.4 - W * 0.2;
      const glow = g.createLinearGradient(sweep - 30 * s, 0, sweep + 30 * s, 0);
      glow.addColorStop(0, 'rgba(255,220,140,0)'); glow.addColorStop(0.5, 'rgba(255,220,140,0.35)'); glow.addColorStop(1, 'rgba(255,220,140,0)');
      g.fillStyle = glow;
      g.fillRect(ox, cy - 26 * s, W, 44 * s);
      g.globalAlpha = alpha;
      g.fillStyle = '#E3B04B';
      g.fillRect(ox + 30 * s, cy - 26 * s, W - 60 * s, 1 * s);
      g.fillRect(ox + 30 * s, cy + 18 * s, W - 60 * s, 1 * s);
      g.textAlign = 'center'; g.lineJoin = 'round';
      g.font = '800 ' + Math.round(7 * s) + 'px ' + this.font;
      g.fillStyle = '#FF8A5C';
      g.direction = 'rtl';
      g.fillText('— الزعيم —', ox + 104 * s - slide * 0.5, cy - 15 * s);
      g.font = '900 ' + Math.round(18 * s) + 'px ' + this.font;
      const grad = g.createLinearGradient(0, cy - 14 * s, 0, cy + 4 * s);
      grad.addColorStop(0, '#FFF2B8'); grad.addColorStop(0.5, '#F2B134'); grad.addColorStop(1, '#B8650F');
      g.lineWidth = 4 * s; g.strokeStyle = 'rgba(40,12,0,0.95)';
      g.strokeText(spec.name, ox + 104 * s + slide, cy + 3 * s);
      g.fillStyle = grad;
      g.fillText(spec.name, ox + 104 * s + slide, cy + 3 * s);
      if (spec.tag) {
        g.font = '700 ' + Math.round(7 * s) + 'px ' + this.font;
        g.fillStyle = '#F4E6C8';
        g.fillText(spec.tag, ox + 104 * s - slide * 0.6, cy + 14 * s);
      }
      g.restore();
    }

    // The boss's health across the top of the frame, with a white trail where it just lost some
    drawBossBar(g, s, game) {
      const boss = game.boss && !game.boss.dead ? game.boss : null;
      if (!boss) { this.bossId = null; return; }
      const spec = TB.consts && TB.consts.BOSSES[boss.btype];
      const ratio = Math.max(0, Math.min(1, boss.hp / (boss.max || 1)));
      if (this.bossId !== boss.id) { this.bossId = boss.id; this.bossShown = ratio; }
      this.bossShown = this.bossShown > ratio ? Math.max(ratio, this.bossShown - 0.004) : ratio;
      const x = 46 * s, y = 1.3 * s, w = 132 * s, h = 5.4 * s;
      g.save();
      g.fillStyle = 'rgba(12,6,2,0.9)';
      g.beginPath(); g.roundRect(x - s, y - 0.6 * s, w + 2 * s, h + 1.2 * s, 3 * s); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.85)';
      g.beginPath(); g.roundRect(x, y, w * this.bossShown, h, 2.5 * s); g.fill();
      const grad = g.createLinearGradient(0, y, 0, y + h);
      grad.addColorStop(0, '#FF8A5C'); grad.addColorStop(0.5, '#D2412E'); grad.addColorStop(1, '#8E1E12');
      g.fillStyle = grad;
      if (ratio > 0) { g.beginPath(); g.roundRect(x, y, w * ratio, h, 2.5 * s); g.fill(); }
      g.fillStyle = 'rgba(255,255,255,0.25)';
      g.fillRect(x + 2 * s, y + 0.6 * s, Math.max(0, w * ratio - 4 * s), 1 * s);
      if (spec) {
        g.font = '900 ' + Math.round(4.6 * s) + 'px ' + this.font;
        g.textAlign = 'center'; g.lineJoin = 'round';
        g.lineWidth = Math.max(2, 1.2 * s); g.strokeStyle = 'rgba(20,6,0,0.95)';
        g.strokeText(spec.name, x + w / 2, y + h - 1.1 * s);
        g.fillStyle = '#FFF3C4';
        g.fillText(spec.name, x + w / 2, y + h - 1.1 * s);
      }
      g.restore();
    }
  }

  TB.reads = reads;
  TB.FX = FX;
})();
