// Keeps an unfinished battle: packs the whole state of a game into plain JSON and puts it back.
// Things in a battle point at each other (a shell knows its owner, a player its car), so every object
// is written once in a table and mentioned by its number.
(function () {
  'use strict';
  const TB = window.TB = window.TB || {};
  // Raise this when a change to the engine makes battles saved by an older version unusable
  const FORMAT = 1;
  // Canvases, caches and what start() sets by itself. DIFF is left out too: a resumed battle takes today's balance
  const SKIP = new Set(['hooks', 'frame', 'fctx', 'bg', 'bgctx', 'bgImg', 'trees', 'treectx', 'treeImg', 'dark', 'darkctx', 'decal', 'decalctx',
    'detail', 'vq', 'vqNet', 'loadId', 'fx', 'inputs', 'turns', 'cellLog', 'logCells', 'animCells', 'bgDirty', 'diff', 'remote', 'remoteObjective', 'effects', 'popups', 'lampA', 'state', 'map', 'road']);

  const cells = a => { let s = ''; for (let i = 0; i < a.length; i++) s += String.fromCharCode(48 + a[i]); return s; };

  function pack(game) {
    if (game.state !== 'play' || game.remote || game.duel || game.mission === 'tutorial') return null;
    const table = [], ids = new Map();
    const put = v => {
      if (typeof v === 'number') return Number.isFinite(v) ? v : { n: String(v) };
      if (v === null || typeof v === 'string' || typeof v === 'boolean') return v;
      if (typeof v !== 'object') return undefined;
      const list = Array.isArray(v);
      if (!list && Object.getPrototypeOf(v) !== Object.prototype) return undefined;
      if (ids.has(v)) return { r: ids.get(v) };
      const id = table.length;
      ids.set(v, id);
      table.push(null);
      if (list) table[id] = v.map(x => { const p = put(x); return p === undefined ? null : p; });
      else { const o = {}; for (const k in v) { const p = put(v[k]); if (p !== undefined) o[k] = p; } table[id] = o; }
      return { r: id };
    };
    const own = {};
    for (const k of Object.keys(game)) if (!SKIP.has(k)) { const p = put(game[k]); if (p !== undefined) own[k] = p; }
    return { v: FORMAT, own, table, map: cells(game.map), road: cells(game.road) };
  }

  // Puts a packed battle back into a game; throws when the data can't be used
  function unpack(game, d) {
    if (!d || d.v !== FORMAT || !Array.isArray(d.table) || !d.own || d.map.length !== game.map.length || d.road.length !== game.road.length) throw new Error('battle');
    const made = d.table.map(x => (Array.isArray(x) ? [] : {}));
    const get = v => {
      if (v === null || typeof v !== 'object') return v;
      if (v.n) return Number(v.n);
      if (!(v.r in made)) throw new Error('battle');
      return made[v.r];
    };
    d.table.forEach((x, i) => { for (const k of Object.keys(x)) made[i][k] = get(x[k]); });
    const own = {};
    for (const k of Object.keys(d.own)) if (!SKIP.has(k)) own[k] = get(d.own[k]);
    if (!own.stage || !Array.isArray(own.players) || !own.players.length) throw new Error('battle');
    game.start({ stage: own.stage, difficulty: own.difficulty, players: own.players.length, falcons: 0, vehicles: own.players.map(p => p.veh) });
    Object.assign(game, own);
    for (let i = 0; i < game.map.length; i++) { game.map[i] = d.map.charCodeAt(i) - 48; game.road[i] = d.road.charCodeAt(i) - 48; }
    game.refreshGround();
    game.state = 'play';
  }

  TB.resume = { pack, unpack, FORMAT };
})();
