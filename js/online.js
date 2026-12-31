// Playing together online: one phone hosts the room and runs the battle; up to three friends join
// with a link (sent on WhatsApp, for example). Guests send their stick and fire button to the host,
// and the host sends back what to draw about twenty times a second.
(function () {
  'use strict';
  const TB = window.TB, L = TB.levels;
  const $ = id => document.getElementById(id);
  const VERSION = 8, SNAP_EVERY = 3, MAX = 4, STEPS = 96;
  // Silence before a phone counts as gone (ms). Phones that switch to WhatsApp keep answering for a while.
  const QUIET_LOBBY = 30000, QUIET_BATTLE = 20000, QUIET_HOST = 30000, QUIET_HOST_PAUSED = 90000, WEAK = 3500;
  const SITE = 'https://wagdi2222.github.io/New-game1/';

  const O = TB.online = {
    active: false, role: null, me: 0, code: '', players: [], conn: null, inGame: false, attempt: 0, heard: 0,
    events: [], lastSent: -99, snapAt: 0, gap: 50, sentInput: '', sentAt: 0, lastHp: null, hostPaused: false,
  };
  const ui = () => TB.ui;
  const TOKEN = (() => {
    const make = () => Math.random().toString(36).slice(2, 12);
    try { let t = localStorage.getItem('waha.tok'); if (!t) { t = make(); localStorage.setItem('waha.tok', t); } return t; } catch (e) { return make(); }
  })();
  const hello = u => ({ t: 'hello', v: VERSION, name: u.settings.name || cleanName(''), upg: TB.gear(), falcons: u.save.falcons, rank: TB.progress.rankOf(u.save.xp || 0).index, skin: u.save.skin || '', veh: u.save.veh, tok: TOKEN });
  const send = (conn, msg) => { try { if (conn && conn.open) conn.send(msg); } catch (e) { /* closed */ } };
  const clamp = (v, lo, hi, d) => (typeof v === 'number' && isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : d);
  // A guest's gear as the host will accept it: levels in range and only real skills on the right line
  function cleanGear(u) {
    u = u && typeof u === 'object' ? u : {};
    const P = (TB.consts && TB.consts.PERKS) || {}, k = u.perks && typeof u.perks === 'object' ? u.perks : {}, a = u.ammo && typeof u.ammo === 'object' ? u.ammo : {};
    const perks = {};
    for (const line of ['armor', 'cannon', 'engine']) perks[line] = typeof k[line] === 'string' && P[k[line]] && P[k[line]].line === line ? k[line] : '';
    return { armor: clamp(u.armor, 0, 3, 0), cannon: clamp(u.cannon, 0, 2, 0), engine: clamp(u.engine, 0, 3, 0), perks, ammo: { smoke: clamp(a.smoke, 0, 1, 0), missile: clamp(a.missile, 0, 1, 0) },
      oasis: { shield: clamp((u.oasis || {}).shield, 0, 3, 0), mend: clamp((u.oasis || {}).mend, 0, 3, 0) } };
  }
  const cleanName = n => String(n || '').replace(/[<>\n\r\t]/g, '').trim().slice(0, 12) || 'حارس';

  // ---------- screen ----------
  function view(which) {
    $('on-start').hidden = which !== 'start';
    $('on-busy').hidden = which !== 'busy';
    $('on-room').hidden = which !== 'room';
  }
  function busy(text) { $('on-busy-text').textContent = text; view('busy'); }
  function fail(text) { view('start'); ui().gtoast(ui().ICON.foe, 'تعذّر الاتصال', text); }

  function open(code) {
    const u = ui();
    $('on-name').value = u.settings.name || '';
    // After an accidental close, the last room comes back for a couple of hours
    let last = null;
    try { last = JSON.parse(localStorage.getItem('waha.room') || 'null'); } catch (e) { last = null; }
    $('on-join-hint').hidden = !code;
    if (!code && last && Date.now() - last.at < 2 * 3600 * 1000) code = last.code;
    $('on-code').value = code || '';
    if (O.active) { renderRoom(); view('room'); } else view('start');
    u.show('online');
    if (code && u.settings.name) setTimeout(() => $('on-join').focus(), 50);
  }
  function rememberName() {
    const u = ui(), name = cleanName($('on-name').value);
    $('on-name').value = name;
    u.settings.name = name;
    u.saveSettings();
    return name;
  }

  // ---------- hosting ----------
  async function create() {
    const name = rememberName(), u = ui(), my = ++O.attempt;
    busy('نجهّز الغرفة…');
    try {
      const code = await TB.net.host({ onOpen: () => {}, onData: hostData, onClose: hostClose });
      if (my !== O.attempt) { TB.net.close(); return; }
      Object.assign(O, { active: true, role: 'host', code, me: 0, inGame: false, hostPaused: false });
      O.players = [{ name, upg: TB.gear(), falcons: u.save.falcons, conn: null, ping: 0, gamePid: 0, skin: u.save.skin || '', rank: TB.progress.rankOf(u.save.xp || 0).index, veh: u.save.veh }];
      renderRoom();
      view('room');
    } catch (e) {
      if (my === O.attempt) fail('تأكد من اتصالك بالإنترنت ثم حاول مجدداً.');
    }
  }

  function lobbyList() {
    return O.players.map((p, i) => ({ name: p.name, ping: p.ping || 0, host: i === 0, playing: O.inGame && p.gamePid != null, rank: p.rank || 0, skin: p.skin || '', away: !!p.away, veh: p.veh }));
  }
  // Every player drives a different vehicle: the one they asked for if it is free, else the first free one
  const VEH_ORDER = () => TB.consts.VEHICLE_ORDER;
  function freeVehicle(want, except) {
    const taken = O.players.filter(x => x !== except).map(x => x.veh);
    if (VEH_ORDER().includes(want) && !taken.includes(want)) return want;
    return VEH_ORDER().find(v => !taken.includes(v)) || 'guard';
  }
  function broadcast(msg, onlyPlaying) {
    for (const p of O.players) if (p.conn && (!onlyPlaying || p.gamePid != null)) send(p.conn, msg);
  }
  function broadcastLobby() {
    const players = lobbyList();
    O.players.forEach((p, i) => { if (p.conn) send(p.conn, { t: 'lobby', players, you: i, playing: O.inGame }); });
    renderRoom();
  }

  function hostData(conn, d) {
    const p = O.players.find(x => x.conn === conn);
    if (p) p.seen = performance.now();
    switch (d.t) {
      case 'hello': {
        if (p) return;
        if (d.v !== VERSION) { send(conn, { t: 'old' }); return; }
        const tok = typeof d.tok === 'string' ? d.tok.slice(0, 24) : '';
        const back = tok && O.players.find((x, i) => i > 0 && x.tok === tok);
        if (back) { rejoin(back, conn); return; }
        if (O.players.length >= MAX) { send(conn, { t: 'full' }); return; }
        const upg = d.upg || {};
        O.players.push({
          name: cleanName(d.name), conn, ping: 0, seen: performance.now(), gamePid: null, falcons: clamp(d.falcons, 0, 3, 0), rank: clamp(d.rank, 0, 13, 0),
          skin: TB.sprites.SKINS[d.skin] ? d.skin : '', tok,
          upg: cleanGear(upg),
        });
        O.players[O.players.length - 1].veh = freeVehicle(String(d.veh), O.players[O.players.length - 1]);
        send(conn, { t: 'welcome', code: O.code });
        broadcastLobby();
        ui().gtoast(ui().ICON.p2, 'انضم ' + cleanName(d.name), O.inGame ? 'سيدخل معكم في الجولة القادمة' : 'الغرفة فيها الآن ' + ui().fmt(O.players.length) + ' لاعبين');
        TB.audio.play('coin');
        break;
      }
      case 'in':
        if (p && p.gamePid != null && O.inGame) {
          const inp = ui().game.inputs[p.gamePid];
          if (inp) { inp.dir = clamp(d.d, -1, 3, -1); inp.alt = clamp(d.a, -1, 3, -1); inp.fire = !!d.f; inp.free = typeof d.g === 'number'; inp.ang = inp.free && d.g >= 0 ? (d.g % STEPS) * 2 * Math.PI / STEPS : null; }
        }
        break;
      case 'falcon':
        if (p && p.gamePid != null && O.inGame && !O.hostPaused) ui().game.useFalcon(p.gamePid);
        break;
      case 'wpn':
        if (p && p.gamePid != null && O.inGame && !O.hostPaused) ui().game.useWeapon(p.gamePid, String(d.w));
        break;
      case 'card':
        if (p && p.gamePid != null && O.inGame) ui().game.pickCard(p.gamePid, String(d.id));
        break;
      case 'build':
        if (p && p.gamePid != null && O.inGame && !O.hostPaused) { if (d.b === 'ready') ui().game.setReady(p.gamePid); else ui().game.build(p.gamePid, String(d.b)); }
        break;
      case 'chat': {
        const now = performance.now();
        if (p && p.gamePid != null && O.inGame && now - (p.chatAt || 0) > 1000) { p.chatAt = now; relayChat(p.gamePid, clamp(d.i, 0, 15, 0)); }
        break;
      }
      case 'horn': {
        const now = performance.now();
        if (p && p.gamePid != null && O.inGame && now - (p.hornAt || 0) > 1500) { p.hornAt = now; relayHorn(p.gamePid); }
        break;
      }
      case 'give':
        if (p && p.gamePid != null && O.inGame) ui().game.giveLife(p.gamePid, clamp(d.to, 0, 3, 0));
        break;
      case 'veh':
        // a guest asks to change vehicle between battles; granted only when nobody else drives it
        if (p && !O.inGame && TB.consts.VEHICLES[d.v] && freeVehicle(d.v, p) === d.v) { p.veh = d.v; broadcastLobby(); }
        else if (p) broadcastLobby();
        break;
      case 'pong':
        if (p && typeof d.c === 'number') p.ping = Math.max(0, Math.round(performance.now() - d.c));
        break;
      case 'bye':
        if (p) p.leaving = true;
        hostClose(conn);
        break;
    }
  }

  function relayHorn(pid) {
    broadcast({ t: 'horn', pid }, true);
    ui().hornAt(pid);
  }
  function relayChat(pid, i) {
    broadcast({ t: 'chat', pid, i }, true);
    ui().showChat(pid, i);
  }

  // A player whose connection dropped comes back to their seat (and their battle)
  function rejoin(p, conn) {
    const old = p.conn, u = ui();
    p.conn = conn; p.seen = performance.now(); p.away = false;
    if (old && old !== conn) { try { old.close(); } catch (e) { /* gone */ } }
    send(conn, { t: 'welcome', code: O.code });
    broadcastLobby();
    if (O.inGame && p.gamePid != null && O.pending) {
      u.game.setAway(p.gamePid, false);
      sendStart(p, true);
      if (O.hostPaused) send(conn, { t: 'pause', on: true });
      u.gtoast(u.ICON.players[p.gamePid] || u.ICON.p2, 'عاد ' + p.name, 'رجع إلى المعركة');
    }
  }

  function hostClose(conn) {
    const i = O.players.findIndex(x => x.conn === conn);
    if (i <= 0) return;
    const p = O.players[i], u = ui();
    if (O.inGame && p.gamePid != null) {
      // Their car leaves the field; the seat waits for them unless they chose to leave
      p.conn = null;
      u.game.setAway(p.gamePid, true);
      if (!p.leaving) {
        p.away = true;
        broadcastLobby();
        u.gtoast(u.ICON.foe, 'انقطع اتصال ' + p.name, 'ننتظر عودته إلى المعركة');
        return;
      }
      O.names[p.gamePid] = p.name + ' (غادر)';
    }
    O.players.splice(i, 1);
    broadcastLobby();
    u.gtoast(u.ICON.foe, 'غادر ' + p.name, 'الغرفة فيها الآن ' + u.fmt(O.players.length));
  }
  // Seats still waiting when a new battle starts or the room reopens are given up
  function dropAway() {
    if (!O.players.some(p => p.away)) return;
    O.players = O.players.filter(p => !p.away);
    broadcastLobby();
  }

  // Start a battle for everyone in the room
  function hostStart(pending) {
    const u = ui();
    dropAway();
    O.pending = pending;
    O.players.forEach((p, i) => { p.gamePid = i; });
    O.names = O.players.map(p => p.name);
    O.inGame = true; O.hostPaused = false; O.events = []; O.lastSent = -99;
    O.players[0].upg = TB.gear();
    O.players[0].falcons = u.save.falcons;
    O.players[0].skin = u.save.skin || '';
    const extra = {
      players: O.players.length, playerUpgrades: O.players.map(p => p.upg), falcons: O.players.map(p => p.falcons),
      names: O.names, myPid: 0, skins: O.players.map(p => p.skin || ''), vehicles: O.players.map(p => p.veh),
    };
    O.extra = extra;
    u.startStage(pending, extra);
    O.players.forEach(p => { if (p.conn) sendStart(p, false); });
  }
  // The battle for one guest; coming back mid-battle also brings the field as it is now
  function sendStart(p, resume) {
    const u = ui(), extra = O.extra, msg = {
      t: 'start', stage: JSON.parse(JSON.stringify(O.pending.stage)), mode: O.pending.mode, difficulty: u.settings.difficulty, me: p.gamePid,
      n: extra.players, ups: extra.playerUpgrades, fal: extra.falcons, names: O.names, skins: extra.skins, veh: extra.vehicles,
    };
    if (resume) msg.map = Array.from(u.game.map);
    send(p.conn, msg);
  }

  // Called by the main loop after the host's simulation ran
  function hostFrame() {
    const g = ui().game;
    if (g.t - O.lastSent >= SNAP_EVERY || g.t < O.lastSent) {
      O.lastSent = g.t;
      broadcast({ t: 'snap', s: g.snapshot(), ev: O.events.splice(0) }, true);
    }
  }

  // Sounds and messages from the host's battle, replayed on the guests' phones
  function capture(kind, a, b) {
    if (O.role !== 'host' || !O.inGame) return;
    if (kind === 's') {
      if (O.events.filter(e => e[0] === 's' && e[1] === a).length < 2) O.events.push(['s', a]);
      return;
    }
    if (kind === 'falcons') {
      const p = O.players.find(x => x.gamePid === a.pid);
      if (p && p.conn) send(p.conn, { t: 'falcons', n: a.n });
      return;
    }
    O.events.push([kind, a, b]);
  }

  function hostEnd(result) {
    const g = ui().game;
    broadcast({ t: 'snap', s: g.snapshot(), ev: O.events.splice(0) }, true);
    const st = result.stats;
    if (result.duel) {
      broadcast({
        t: 'end', r: {
          duel: result.duel, winner: result.winner, caps: result.caps, ranking: result.ranking, won: true, stars: 0, score: 0, coins: 0, mission: result.mission,
          players: result.players, stats: { kills: [0, 0, 0, 0, 0], towers: 0, boss: 0, falconUses: 0, deaths: st.deaths },
        },
      }, true);
      O.inGame = false;
      return;
    }
    broadcast({
      t: 'end', r: {
        won: result.won, stars: result.stars, score: result.score, coins: result.coins, reason: result.reason, mission: result.mission,
        players: result.players, noDamage: result.noDamage, bossType: result.bossType, waves: result.waves,
        stats: { deaths: st.deaths, hpLost: st.hpLost, wellDamaged: st.wellDamaged, camelsLost: st.camelsLost, camelsArrived: st.camelsArrived,
          skinsCollected: st.skinsCollected, skinsStolen: st.skinsStolen, combo: st.combo, towers: st.towers, boss: st.boss, falconUses: st.falconUses, kills: st.kills, eliteKills: st.eliteKills || 0,
          prisonersSaved: st.prisonersSaved, prisonersLost: st.prisonersLost, vipHit: st.vipHit, storms: st.storms,
          maxCombo: st.maxCombo, furies: st.furies, crates: st.crates, barrelBest: st.barrelBest,
          wagonsStopped: st.wagonsStopped, wagonsEscaped: st.wagonsEscaped, floods: st.floods, drowned: st.drowned, smokes: st.smokes, traps: st.traps, missiles: st.missiles, weaponKills: st.weaponKills,
          pearls: st.pearls || 0, built: st.built || 0, banks: st.banks || 0, fooled: st.fooled || 0, barrels: st.barrels || 0 },
      },
    }, true);
    O.inGame = false;
  }

  function setPause(on) {
    if (O.role !== 'host') return;
    O.hostPaused = on;
    broadcast({ t: 'pause', on }, true);
  }

  function toLobby() {
    O.inGame = false;
    dropAway();
    for (const p of O.players) p.gamePid = null;
    broadcast({ t: 'room' });
    broadcastLobby();
    open();
  }

  // ---------- joining ----------
  async function join() {
    rememberName();
    const code = TB.net.cleanCode($('on-code').value), u = ui();
    if (code.length !== 5) { ui().gtoast(ui().ICON.foe, 'رمز الغرفة ناقص', 'الرمز خمسة أحرف أو أرقام'); return; }
    const my = ++O.attempt;
    busy('ندخل الغرفة ' + code + '…');
    try {
      const conn = await TB.net.join(code, { onOpen: () => {}, onData: clientData, onClose: clientClose });
      if (my !== O.attempt) { TB.net.close(); return; }
      Object.assign(O, { active: true, role: 'client', code, conn, me: 0, inGame: false, hostPaused: false, players: [], welcomed: false, heard: performance.now() });
      try { localStorage.setItem('waha.room', JSON.stringify({ code, at: Date.now() })); } catch (e) { /* storage blocked */ }
      send(conn, hello(u));
      O.welcomeTimer = setTimeout(() => { if (!O.welcomed && my === O.attempt) { leave(true); fail('المضيف لم يرد. اطلب منه أن يفتح اللعبة ثم حاول مجدداً.'); } }, 20000);
    } catch (e) {
      if (my !== O.attempt) return;
      leave(true);
      fail(e && e.type === 'peer-unavailable' ? 'لم نجد هذه الغرفة. ربما أغلقها المضيف أو الرمز غير صحيح.' : 'تأكد من اتصالك بالإنترنت ثم حاول مجدداً.');
    }
  }

  function clientData(conn, d) {
    const u = ui();
    O.heard = performance.now();
    switch (d.t) {
      case 'welcome':
        O.welcomed = true;
        clearTimeout(O.welcomeTimer);
        renderRoom();
        view('room');
        TB.audio.play('coin');
        break;
      case 'full': leave(true); fail('الغرفة ممتلئة: أربعة لاعبين كحد أقصى.'); break;
      case 'old': leave(true); fail(window.TankApp ? 'نسخة المضيف مختلفة عن نسختك. حدّثا التطبيق إلى آخر نسخة ثم أعيدا المحاولة.' : 'نسخة المضيف مختلفة عن نسختك. أعد تحميل الصفحة، وليحدّث المضيف لعبته أيضاً.'); break;
      case 'lobby':
        O.players = Array.isArray(d.players) ? d.players.slice(0, MAX) : [];
        O.slot = d.you;
        // back in the room after the battle it was in ended without it
        if (!d.playing && O.inGame) { O.inGame = false; u.hideOverlays(); open(); }
        if (u.screen() === 'online') renderRoom();
        if (d.playing && !O.inGame && u.screen() === 'online') $('on-wait').textContent = 'المعركة جارية الآن، ستدخل في الجولة القادمة…';
        break;
      case 'start': {
        if (!d.stage || !Array.isArray(d.stage.rows)) return;
        O.inGame = true; O.hostPaused = false; O.me = clamp(d.me, 0, 3, 0); O.names = (d.names || []).map(cleanName);
        O.snapAt = performance.now(); O.lastHp = null; O.sentInput = '';
        u.startStage({ stage: d.stage, mode: d.mode }, {
          remote: true, players: clamp(d.n, 1, 4, 1), playerUpgrades: d.ups, falcons: d.fal, names: O.names, myPid: O.me, difficulty: d.difficulty,
          skins: (Array.isArray(d.skins) ? d.skins : []).map(k => (TB.sprites.SKINS[k] ? k : '')),
          vehicles: (Array.isArray(d.veh) ? d.veh : []).map(v => (TB.consts.VEHICLES[v] ? v : 'guard')),
        });
        const g = u.game;
        if (Array.isArray(d.map) && d.map.length === g.map.length) { g.map.set(d.map.map(v => clamp(v, 0, 10, 0))); g.refreshGround(); }
        break;
      }
      case 'chat':
        if (O.inGame) u.showChat(clamp(d.pid, 0, 3, 0), clamp(d.i, 0, 15, 0));
        break;
      case 'horn':
        if (O.inGame) u.hornAt(clamp(d.pid, 0, 3, 0));
        break;
      case 'snap': {
        if (!O.inGame || u.screen() !== 'play' || !d.s) return;
        const g = u.game, now = performance.now();
        O.gap = Math.max(30, Math.min(120, O.gap * 0.8 + (now - O.snapAt) * 0.2));
        O.snapAt = now;
        try { g.applySnapshot(d.s, g.positions()); } catch (e) { return; }
        for (const ev of d.ev || []) replay(ev);
        const mine = g.players[O.me] && g.players[O.me].tank;
        const hp = mine ? mine.hp : -1;
        if (O.lastHp != null && hp < O.lastHp) u.vibrate(hp < 0 ? 220 : 60);
        O.lastHp = hp;
        break;
      }
      case 'end':
        O.inGame = false;
        $('netwarn').hidden = true;
        if (d.r) u.remoteEnd(Object.assign({}, d.r, { stage: u.game.stage, online: true }));
        break;
      case 'pause':
        O.hostPaused = !!d.on;
        u.remotePause(O.hostPaused);
        break;
      case 'room':
        O.inGame = false;
        u.hideOverlays();
        open();
        break;
      case 'falcons':
        u.save.falcons = clamp(d.n, 0, 3, u.save.falcons);
        u.persist();
        break;
      case 'ping':
        send(conn, { t: 'pong', c: d.c });
        break;
      case 'bye':
        leave(true);
        u.goMenu();
        u.gtoast(u.ICON.foe, 'أغلق المضيف الغرفة', 'شكراً لأنك لعبت معنا');
        break;
    }
  }

  function replay(ev) {
    const u = ui();
    if (!Array.isArray(ev)) return;
    if (ev[0] === 's') TB.audio.play(String(ev[1]));
    else if (ev[0] === 'toast') u.toast(String(ev[1]));
    else if (ev[0] === 'powerup') u.powerupToast(String(ev[1]));
    else if (ev[0] === 'dying') u.dyingBanner(ev[1] || {});
  }

  function clientClose() {
    if (O.role !== 'client' || !O.active || O.reconnecting) return;
    if (O.inGame) { reconnect(); return; }
    const u = ui();
    leave(true);
    u.goMenu();
    u.gtoast(u.ICON.foe, 'انقطع الاتصال بالمضيف', 'تأكد من الإنترنت وادخل الغرفة من جديد');
  }

  // Lost the host mid-battle: keep trying for a minute to get back to the same seat
  async function reconnect() {
    const u = ui(), my = O.attempt, until = performance.now() + 60000;
    O.reconnecting = true;
    while (O.active && my === O.attempt && performance.now() < until) {
      try {
        const conn = await TB.net.join(O.code, { onOpen: () => {}, onData: clientData, onClose: clientClose });
        if (!O.active || my !== O.attempt) return;
        O.conn = conn; O.welcomed = false; O.heard = performance.now();
        send(conn, hello(u));
        for (let i = 0; i < 40 && !O.welcomed; i++) await new Promise(r => setTimeout(r, 200));
        if (O.welcomed) { O.reconnecting = false; return; }
      } catch (e) { /* the host can't be reached yet */ }
      await new Promise(r => setTimeout(r, 2500));
    }
    if (!O.active || my !== O.attempt) return;
    O.reconnecting = false;
    leave(true);
    u.goMenu();
    u.gtoast(u.ICON.foe, 'انقطع الاتصال بالمضيف', 'تأكد من الإنترنت وادخل الغرفة من جديد');
  }

  const arenaRun = mode => ({ stage: L.arena(mode, 1 + Math.floor(Math.random() * 1e6)), mode });

  function chat(i) {
    if (O.role === 'host') relayChat(0, i);
    else send(O.conn, { t: 'chat', i });
  }
  const give = to => send(O.conn, { t: 'give', to });
  function horn() {
    if (O.role === 'host') relayHorn(0);
    else send(O.conn, { t: 'horn' });
  }

  // Called by the main loop on a guest's phone: glide between snapshots and send the controls
  // turn: undefined for four directions, null when the stick is at rest, else the heading to drive on
  function clientFrame(now, dir, fire, alt, turn) {
    const g = ui().game;
    g.glide(Math.min(1, (now - O.snapAt) / O.gap));
    const step = turn === undefined ? undefined : turn === null ? -1 : ((Math.round(turn * STEPS / (2 * Math.PI)) % STEPS) + STEPS) % STEPS;
    const free = step !== undefined, main = (free ? (step < 0 ? 'x' : 'g') : dir + ',' + alt) + (fire ? 1 : 0), key = main + ',' + step;
    // a sweeping stick changes every frame: send that a few times a second less often than pressing, letting go or firing
    if (main !== O.sentMain || (key !== O.sentInput && now - O.sentAt > 40) || now - O.sentAt > 250) {
      O.sentMain = main;
      O.sentInput = key; O.sentAt = now;
      send(O.conn, { t: 'in', d: dir, a: alt, f: fire ? 1 : 0, g: step });
    }
  }
  function clientFalcon() { send(O.conn, { t: 'falcon' }); }
  function clientWeapon(w) { send(O.conn, { t: 'wpn', w }); }
  function clientBuild(b) { send(O.conn, { t: 'build', b }); }
  function clientCard(id) { send(O.conn, { t: 'card', id }); }

  // Every second: the host checks on its guests, a guest checks on the host
  function heartbeat() {
    if (!O.active) return;
    const now = performance.now(), u = ui();
    if (O.role === 'host') {
      broadcast({ t: 'ping', c: now });
      for (const p of O.players.slice(1)) {
        if (p.away) continue;
        if (now - (p.seen || 0) > (O.inGame && p.gamePid != null ? QUIET_BATTLE : QUIET_LOBBY)) {
          const conn = p.conn;
          hostClose(conn);
          try { conn.close(); } catch (e) { /* already closed */ }
        }
      }
      if (u.screen() === 'online') renderRoom();
    } else if (O.reconnecting) {
      $('netwarn-text').textContent = 'انقطع الاتصال… نحاول العودة إلى المعركة';
      $('netwarn').hidden = u.screen() !== 'play';
    } else if (O.welcomed) {
      const quiet = now - O.heard;
      if (quiet > (O.hostPaused ? QUIET_HOST_PAUSED : QUIET_HOST)) { clientClose(); return; }
      $('netwarn-text').textContent = 'الاتصال بالمضيف ضعيف…';
      $('netwarn').hidden = !(O.inGame && !O.hostPaused && quiet > WEAK && u.screen() === 'play');
    }
  }

  // ---------- leaving ----------
  function leave(silent) {
    O.attempt++;
    $('netwarn').hidden = true;
    if (O.role === 'host') broadcast({ t: 'bye' });
    else if (O.conn) send(O.conn, { t: 'bye' });
    clearTimeout(O.welcomeTimer);
    setTimeout(() => TB.net.close(), O.role === 'host' ? 300 : 0);
    Object.assign(O, { active: false, role: null, conn: null, players: [], inGame: false, code: '', welcomed: false, hostPaused: false, reconnecting: false, pending: null });
    if (!silent) ui().goMenu();
  }

  // ---------- the room card ----------
  const linkOf = () => SITE + '?room=' + O.code;
  function renderRoom() {
    if (!O.active) return;
    const u = ui(), host = O.role === 'host';
    $('on-roomcode').textContent = O.code;
    const list = host ? lobbyList() : O.players;
    const box = $('on-slots');
    box.textContent = '';
    for (let i = 0; i < MAX; i++) {
      const p = list[i], slot = document.createElement('div');
      slot.className = 'slot' + (p ? '' : ' empty');
      const icon = new Image();
      icon.alt = '';
      icon.src = u.vehIcon(p && p.veh, p && TB.sprites.SKINS[p.skin] ? 'sk_' + p.skin : TB.consts.PALETTES[i]);
      const text = document.createElement('div');
      const b = document.createElement('b');
      b.textContent = p ? p.name + ((host && i === 0) || (!host && i === O.slot) ? ' (أنت)' : '') : 'بانتظار لاعب…';
      const small = document.createElement('small');
      const V = p && TB.consts.VEHICLES[p.veh];
      const rank = p ? TB.progress.RANKS[clamp(p.rank, 0, 13, 0)][1] + ' · ' + (V ? V.name + ' · ' : '') : '';
      small.textContent = !p ? 'ادعُ صديقاً بالرابط' : rank + (p.host ? 'المضيف' : p.away ? 'انقطع، ننتظر عودته' : p.ping ? 'الاتصال ' + u.fmt(p.ping) + ' م.ث' : 'متصل');
      text.append(b, small);
      slot.append(icon, text);
      box.append(slot);
    }
    // my vehicle: the ones the others drive are locked
    const mine = host ? 0 : O.slot, me = list[mine];
    const vbox = $('on-veh');
    vbox.textContent = '';
    if (me) {
      const taken = list.filter((x, j) => j !== mine && x).map(x => x.veh);
      vbox.append(u.vehRow('عربتك', me.veh, taken, TB.sprites.SKINS[u.save.skin] ? 'sk_' + u.save.skin : TB.consts.PALETTES[mine], v => {
        u.save.veh = v; u.persist();
        if (host) { O.players[0].veh = v; broadcastLobby(); }
        else { me.veh = v; renderRoom(); send(O.conn, { t: 'veh', v }); }
      }));
      const V = TB.consts.VEHICLES[me.veh];
      if (V) vbox.append(Object.assign(document.createElement('div'), { className: 'vdesc', textContent: V.name + ' (' + V.tag + '): ' + V.desc }));
    }
    $('on-hostctl').hidden = !host;
    $('on-wait').hidden = host;
    if (!host) $('on-wait').textContent = 'بانتظار المضيف ليختار المرحلة…';
  }

  const invitation = () => 'تعال نلعب «حُرّاس الواحة» معاً! ادخل غرفتي من هذا الرابط:\n' + linkOf() + '\n\nأو افتح اللعبة واكتب رمز الغرفة: ' + O.code;
  function shareWhatsApp() {
    const url = 'https://wa.me/?text=' + encodeURIComponent(invitation());
    if (window.TankApp) location.href = url; else window.open(url, '_blank');
  }
  async function shareLink() {
    const link = linkOf(), u = ui();
    if (window.TankApp && window.TankApp.share) { window.TankApp.share(invitation()); return; }
    if (navigator.share) {
      try { await navigator.share({ title: 'حُرّاس الواحة', text: 'تعال نلعب معاً! رمز الغرفة ' + O.code, url: link }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(link); u.gtoast(u.ICON.p2, 'نُسخ رابط الغرفة', 'أرسله لأصدقائك'); return; } catch (e) { /* fall through */ }
    u.codeDialog('رابط الغرفة', 'انسخ الرابط وأرسله لأصدقائك:', link, null);
  }

  // ---------- wiring ----------
  function init() {
    $('on-create').onclick = create;
    $('on-join').onclick = join;
    $('on-code').addEventListener('keydown', e => { if (e.key === 'Enter') join(); });
    $('on-cancel').onclick = () => { leave(true); view('start'); };
    $('on-leave').onclick = () => leave(false);
    $('on-back').onclick = () => (O.active ? leave(false) : ui().goMenu());
    $('on-wa').onclick = shareWhatsApp;
    $('on-share').onclick = shareLink;
    $('on-pick').onclick = () => ui().pickOnline();
    $('on-daily').onclick = () => ui().openBrief(L.daily(), 'daily');
    $('on-mymap').onclick = () => ui().openBrief(L.custom(ui().customMap()), 'custom');
    const duel = mode => {
      if (O.players.length < 2) { ui().gtoast(ui().ICON.foe, 'تحتاج صديقاً واحداً على الأقل', 'ادعُ صديقاً بالرابط ثم ابدأ المبارزة'); return; }
      hostStart(arenaRun(mode));
    };
    $('on-arena').onclick = () => hostStart({ stage: L.survival(1 + Math.floor(Math.random() * 1e6)), mode: 'arena' });
    $('on-hill').onclick = () => duel('hill');
    $('on-duel').onclick = () => duel('duel');
    $('on-flag').onclick = () => duel('flag');
    setInterval(heartbeat, 1000);
  }

  Object.assign(O, { init, open, hostStart, hostFrame, hostEnd, capture, setPause, toLobby, clientFrame, clientFalcon, clientWeapon, clientCard, clientBuild, leave, renderRoom, chat, give, horn, arenaRun });
})();
