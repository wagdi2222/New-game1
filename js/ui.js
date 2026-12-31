// Screens, the journey and its saves, the souq and medals, touch/keyboard/gamepad input for
// one or two players, the HUD, the map editor with share codes, music per screen, and the main loop.
(function () {
  'use strict';
  const TB = window.TB, S = TB.sprites, L = TB.levels;
  const $ = id => document.getElementById(id);
  const STEP = 1000 / 60;
  const SITE = 'https://wagdi2222.github.io/New-game1/';
  // Release published by .github/workflows/apk.yml; the download button appears once it exists
  const APK_RELEASE = 'https://api.github.com/repos/wagdi2222/New-game1/releases/tags/apk';
  const isApp = !!window.TankApp;
  const isAndroid = /Android/i.test(navigator.userAgent);
  const touch = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
  const standalone = isApp || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;

  // ---------- storage ----------
  const store = {
    get(k, d) { try { const v = localStorage.getItem('waha.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('waha.' + k, JSON.stringify(v)); } catch (e) { /* private mode */ } },
  };
  const settings = Object.assign({ difficulty: 'normal', sound: true, music: true, engine: true, vibrate: true, digits: 'arabic', pad: 'm', lefty: false, full: true, name: '', move: 'pad', turn: 'free', tiltSens: 'mid', autofire: false, shake: true, fx: 'auto', mate: false, order: 'follow', duel: {} }, store.get('settings', {}));
  // 'full' used to be what everyone had without choosing it: from now on the phone decides, unless told otherwise
  if (!store.get('fxAuto', false)) { store.set('fxAuto', true); if (settings.fx === 'full') { settings.fx = 'auto'; store.set('settings', settings); } }
  // A save from any version, or one brought from another phone, filled out with everything it lacks
  function fillSave(s) {
    s = Object.assign({ unlocked: 1, stars: {}, best: {}, dirhams: 0, falcons: 1, medals: {}, dailyBest: {}, xp: 0, gift: {}, skins: [], skin: '' }, s);
    for (const k of ['stars', 'best', 'medals', 'dailyBest', 'gift']) if (!s[k] || typeof s[k] !== 'object') s[k] = {};
    for (const k of ['dirhams', 'falcons', 'xp']) s[k] = Math.max(0, Math.floor(+s[k]) || 0);
    s.unlocked = Math.max(1, Math.floor(+s.unlocked) || 1);
    if (!Array.isArray(s.skins)) s.skins = [];
    if (s.skin && !s.skins.includes(s.skin)) s.skin = '';
    s.upg = Object.assign({ armor: 0, cannon: 0, engine: 0 }, s.upg);
    // skills bought in the souq, and the one chosen on each line
    s.perks = Object.assign({ owned: [], armor: '', cannon: '', engine: '' }, s.perks);
    if (!Array.isArray(s.perks.owned)) s.perks.owned = [];
    s.kit = s.kit ? 1 : 0;
    // the newer kinds of raider this player has been told about
    if (!Array.isArray(s.met)) s.met = [];
    // story scenes already seen, by key
    if (!Array.isArray(s.scenes)) s.scenes = [];
    // battles lost in a row on each campaign stage: after three, Commander Salem offers help
    if (!s.fails || typeof s.fails !== 'object') s.fails = {};
    // the most waves held in the survival arena, and elite raiders brought down
    if (typeof s.arenaBest !== 'number') s.arenaBest = 0;
    // the vehicle each player on this phone drives
    const VEH = TB.consts.VEHICLES;
    if (!VEH[s.veh]) s.veh = 'guard';
    if (!VEH[s.veh2] || s.veh2 === s.veh) s.veh2 = s.veh === 'gazelle' ? 'guard' : 'gazelle';
    s.stats = Object.assign({ kills: 0, towers: 0, falcon: 0, buys: 0, bosses: 0, daily: [], bossTypes: [] }, s.stats);
    if (!s.v) {
      // Saves from before the wadi joined the journey: its four stages came in after stage 20, so the
      // arenas beyond the journey move up by four. A player who had just finished the old journey plays the wadi next.
      const shift = o => { const out = {}; for (const k in o) out[+k > 20 ? +k + 4 : k] = o[k]; return out; };
      s.stars = shift(s.stars); s.best = shift(s.best);
      if (s.unlocked > 21) s.unlocked += 4;
      s.v = 2;
    }
    if (s.v < 3) {
      // the final battle became stage 25: the arenas move up one more, and whoever finished the wadi faces the sultan next
      const shift = o => { const out = {}; for (const k in o) out[+k > 24 ? +k + 1 : k] = o[k]; return out; };
      s.stars = shift(s.stars); s.best = shift(s.best);
      if (s.unlocked > 25) s.unlocked += 1;
      s.v = 3;
    }
    if (s.v < 4) {
      // the salt flats became stages 26 to 31: the arenas move up six, and whoever beat the sultan plays the new chapter next
      const shift = o => { const out = {}; for (const k in o) out[+k > 25 ? +k + 6 : k] = o[k]; return out; };
      s.stars = shift(s.stars); s.best = shift(s.best);
      if (s.fails) s.fails = shift(s.fails);
      if (s.unlocked > 26) s.unlocked += 6;
      s.v = 4;
    }
    if (s.v < 5) {
      // the pearl islands became stages 32 to 37: the arenas move up six again, and whoever stopped the train sails next
      const shift = o => { const out = {}; for (const k in o) out[+k > 31 ? +k + 6 : k] = o[k]; return out; };
      s.stars = shift(s.stars); s.best = shift(s.best);
      if (s.fails) s.fails = shift(s.fails);
      if (s.unlocked > 32) s.unlocked += 6;
      s.v = 5;
    }
    if (s.v < 6) {
      // the City of Brass became stages 38 to 43: the arenas move up six again, and whoever sank the submarine goes there next
      const shift = o => { const out = {}; for (const k in o) out[+k > 37 ? +k + 6 : k] = o[k]; return out; };
      s.stars = shift(s.stars); s.best = shift(s.best);
      if (s.fails) s.fails = shift(s.fails);
      if (s.dark && typeof s.dark === 'object') s.dark = shift(s.dark);
      if (s.unlocked > 38) s.unlocked += 6;
      s.v = 6;
    }
    // stages won in the nightmare
    if (!s.dark || typeof s.dark !== 'object') s.dark = {};
    // pieces of the treasure map by stage, stars on the secret stages, the run of bosses, and the player's own oasis
    s.pieces = Array.isArray(s.pieces) ? s.pieces.filter(n => n >= 1 && n <= L.count) : [];
    if (!s.secret || typeof s.secret !== 'object') s.secret = {};
    s.rush = Object.assign({ best: {}, far: {} }, s.rush);
    s.village = TB.village.fill(s.village);
    return s;
  }
  const save = fillSave(store.get('save', {}));
  const persist = () => store.set('save', save);
  // ask the browser not to clear the player's progress when the phone runs short of space
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  // What this player brings into a battle: upgrade levels, chosen skills and the souq's kit of extra weapons
  const myGear = () => Object.assign({}, save.upg, {
    perks: { armor: save.perks.armor, cannon: save.perks.cannon, engine: save.perks.engine },
    ammo: save.kit ? { smoke: 1, missile: 1 } : {},
    oasis: TB.village.gear(save.village),
  });
  TB.gear = myGear;

  // ---------- story scenes ----------
  TB.story.init();
  function playScene(key, then) {
    TB.audio.init();
    TB.story.play(key, () => {
      if (!save.scenes.includes(key)) { save.scenes.push(key); persist(); }
      if (then) then();
    });
  }
  // A small "the tale" button for a region whose scene can be watched again
  function taleButton(key) {
    const b = el('button', 'tale', 'الحكاية ▸');
    b.onclick = e => { e.stopPropagation(); playScene(key); };
    return b;
  }
  if (((store.get('save', null) || {}).v || 0) < 6) {
    // an arena kept from before the fourth part carries the number of what is now another stage
    const b = store.get('battle', null);
    if (b && b.mode === 'endless') { try { localStorage.removeItem('waha.battle'); } catch (e) { /* private mode */ } }
    persist();
  }
  // The nightmare opens once the first two parts are finished
  const nightmareOpen = () => save.unlocked >= L.chapter3[0];
  if (settings.difficulty === 'nightmare' && !nightmareOpen()) settings.difficulty = 'normal';
  const DIFF_NAME = { easy: 'سهل', normal: 'عادي', hard: 'صعب', nightmare: 'كابوس' };
  // Which way round a stage is played: the journey and the arenas after it are mirrored in the nightmare
  function facing(stage, mode) {
    if (mode !== 'campaign' && mode !== 'endless') return stage;
    if (settings.difficulty === 'nightmare') return L.mirror(stage);
    return stage.mirrored ? L.get(stage.n) : stage;
  }
  const P = TB.progress;
  const myRank = () => P.rankOf(save.xp);
  const totalStars = () => Object.values(save.stars).reduce((a, b) => a + b, 0);

  const AR = '٠١٢٣٤٥٦٧٨٩';
  const fmt = n => (settings.digits === 'latin' ? String(n) : String(n).replace(/[0-9]/g, d => AR[d]));
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const img = (src, cls) => { const i = new Image(); i.src = src; i.alt = ''; if (cls) i.className = cls; return i; };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const starRow = (n, total) => { const d = el('div', 'stars'); for (let i = 0; i < (total || 3); i++) d.append(el('i', 'star' + (i < n ? '' : ' off'))); return d; };

  const NET = TB.online;
  const hosting = () => NET.active && NET.role === 'host';
  const guest = () => NET.active && NET.role === 'client';
  // Two players sharing this one phone (not two phones playing online)
  const localDuo = () => !NET.active && !!game.players && game.people() === 2;
  // The companion the phone drives, if one is in this battle (rivals in a duel are driven the same way)
  const MATE = 'سند';
  const mateIn = () => (!NET.active && !game.duel && game.players ? game.players.find(p => p.ai) : null) || null;
  const mateWanted = () => settings.mate && playersWanted === 1 && !NET.active;
  const vibrate = p => { if (settings.vibrate && navigator.vibrate) { try { navigator.vibrate(p); } catch (e) { /* unsupported */ } } };
  const game = new TB.Game({
    sound: n => { TB.audio.play(n); if (hosting()) NET.capture('s', n); },
    vibrate: p => { if (!hosting()) vibrate(p); },
    event: onGameEvent,
  });
  const preview = new TB.Game({});
  // Sparks, smoke, glows, shake and slow motion drawn at the screen's own resolution (js/fx.js)
  const vfx = new TB.FX();
  vfx.font = getComputedStyle(document.body).fontFamily;
  vfx.fmt = t => fmt(t);

  // ---------- icons: vector drawings that stay sharp at any size (js/icons.js) ----------
  const fx = S.effects();
  const V = TB.icons.url;
  const ICON = {
    well: V('well'), skin: V('skin'), tower: V('tower'), camel: V('camel'), lantern: V('lantern'), boss: V('boss'), foe: V('foe'),
    falcon: V('falcon'), dhow: V('dhow'), star: V('star'), engine: V('engine'), commander: V('commander'),
    players: TB.consts.PALETTES.map(pal => V('vehicle:A:' + pal)),
    pu: {}, region: {},
  };
  ICON.p1 = ICON.players[0]; ICON.p2 = ICON.players[1];
  for (const k of ['shield', 'whirl', 'mason', 'hammer', 'falcon', 'dates', 'coffee', 'qirba', 'najda', 'triple']) ICON.pu[k] = V(k);
  ICON.wpn = { smoke: V('smoke'), mine: V('trap'), missile: V('missile') };
  ICON.barrel = V('barrel'); ICON.crate = V('crate'); ICON.fury = V('fury');
  for (const r of L.REGION_ORDER.concat(L.FINALE, L.CHAPTER2, L.CHAPTER3, L.CHAPTER4)) ICON.region[r] = V('region:' + r);
  ICON.bosses = { fort: ICON.boss, king: V('king'), catapult: V('catapult'), ship: V('ship'), chief: V('chief'), driller: V('driller'), sultan: V('sultan'), train: V('train'), sub: V('sub'), titan: V('titan') };
  ICON.build = { wall: V('bwall'), gun: V('bgun') };
  const BOSS_ORDER = ['king', 'fort', 'catapult', 'ship', 'chief', 'driller'];
  // ---------- the four vehicles ----------
  const VEH = TB.consts.VEHICLES, VEH_ORDER = TB.consts.VEHICLE_ORDER;
  const vehIcon = (v, pal) => V('vehicle:' + (VEH[v] || VEH.guard).icon + ':' + (pal || 'p1'));
  // A row of the four vehicles; ones another player already took can't be picked
  function vehRow(label, current, taken, pal, onPick) {
    const row = el('div', 'vrow');
    if (label) row.append(el('span', 'vlabel', label));
    for (const v of VEH_ORDER) {
      const b = el('button', 'veh'), mine = v === current;
      b.append(img(vehIcon(v, pal)), el('b', null, VEH[v].name));
      b.setAttribute('aria-pressed', String(mine));
      b.disabled = !mine && taken.includes(v);
      if (b.disabled) b.title = 'اختارها لاعب آخر';
      b.onclick = () => { if (!mine) { TB.audio.play('appear'); onPick(v); } };
      row.append(b);
    }
    return row;
  }
  const bossOf = st => (st.params && st.params.boss) || 'fort';
  const missionIcon = st => (st.mission === 'boss' ? ICON.bosses[bossOf(st)] : MISSION_ICON[st.mission]);
  ICON.cage = V('cage'); ICON.vip = V('vip'); ICON.loot = V('loot'); ICON.flood = V('flood');
  const MISSION_ICON = { defend: ICON.well, collect: ICON.skin, towers: ICON.tower, escort: ICON.camel, rescue: ICON.cage, survive: ICON.lantern, vip: ICON.vip, intercept: ICON.loot, boss: ICON.boss };
  const OBJ_ICON = { foe: ICON.foe, skin: ICON.skin, tower: ICON.tower, camel: ICON.camel, moon: ICON.lantern, boss: ICON.boss, cage: ICON.cage, vip: ICON.vip, loot: ICON.loot, duel: V('duel'), flag: V('flag'), hill: ICON.well, coin: V('coin') };
  const TEAM_NAMES = ['فريق النخلة', 'فريق الموج'], TEAM_COLORS = ['#57C072', '#5AA8EA'];
  const TIME_NAME = { day: 'نهار', dawn: 'فجر', dusk: 'غروب', night: 'ليل' };
  const MAQAM_NAME = { hijaz: 'مقام الحجاز', bayati: 'مقام البيات', kurd: 'مقام الكرد', saba: 'مقام الصبا', rast: 'مقام الرست', nahawand: 'مقام النهاوند', sikah: 'مقام السيكاه', hijazkar: 'مقام الحجاز كار', ajam: 'مقام العجم', nawaathar: 'مقام النوا أثر', nikriz: 'مقام النكريز' };
  const RHYTHM = { desert: 'maqsum', oasis: 'baladi', mountains: 'saidi', coast: 'maqsum', oldcity: 'baladi', wadi: 'ayyub', harra: 'saidi', salt: 'malfuf', pearl: 'bahri', brass: 'wahda' };
  document.documentElement.style.setProperty('--zellige', 'url("' + V('zellige') + '")');

  const PU_INFO = {
    shield: ['الدرع الدمشقي', 'حماية من كل القذائف لعشر ثوانٍ'],
    whirl: ['زوبعة رملية', 'تُربك العقارب فيتخبطون ولا يصيبون'],
    mason: ['البنّاء', 'سور حجري حول البئر لفترة'],
    hammer: ['مطرقة الحدّاد', 'ترقية المدفع: أسرع، ثم طلقتان، ثم يكسر الحجر'],
    falcon: ['الصقر', 'ينقضّ على أقرب ثلاثة أعداء'],
    dates: ['التمر', 'حياة إضافية وصحة كاملة'],
    coffee: ['دلّة القهوة', 'سرعة مضاعفة وإطلاق أسرع لعشر ثوانٍ'],
    qirba: ['قِربة الماء', 'ترمّم البئر، أو تروي الجمال، أو تشفي دباباتك'],
    najda: ['راية النجدة', 'تظهر حين يخرج رفيق من المعركة، وتعيده إليها'],
    triple: ['الطلقة الثلاثية', 'ثلاث قذائف متجاورة مع كل إطلاقة لاثنتي عشرة ثانية'],
  };
  const TOAST = {
    shield: 'الدرع الدمشقي: أنت محمي!', whirl: 'زوبعة! العقارب تائهون', mason: 'البنّاء: سور حجري للبئر', hammer: 'مطرقة الحدّاد: مدفع أقوى',
    falcon: 'انطلق الصقر!', dates: 'تمر: حياة إضافية', coffee: 'دلّة القهوة: سرعة!', qirba: 'قِربة ماء: ترميم وشفاء', najda: 'راية النجدة: عاد الرفاق إلى المعركة!',
    triple: 'الطلقة الثلاثية: ثلاث قذائف معاً!',
  };

  // ---------- screens ----------
  const SCREENS = ['menu', 'oasis', 'online', 'journey', 'souq', 'medals', 'help', 'play', 'editor'];
  const OVERLAYS = ['settings', 'briefing', 'pause', 'result', 'over', 'codebox', 'gift', 'quests', 'cardbox', 'tutor', 'duelbox', 'rushbox'];
  let screen = 'menu', paused = false, run = null, curtainTimer = 0, playersWanted = 1, musicKey = '', myPid = 0, names = null, onlinePick = false;
  const PLAYER_COLORS = ['#5BD17A', '#6FB3F2', '#B994F0', '#F5A253'];

  function show(name) {
    for (const s of SCREENS) $(s).hidden = s !== name;
    const was = screen;
    screen = name;
    if (name !== 'play') { TB.audio.engine('off'); if (was === 'play') holdOrientation(false); }
    if (name === 'menu') { refreshMenu(); setTimeout(() => (save.tutorial ? offerGift() : offerTutorial()), 700); }
    if (name === 'play' || name === 'editor') layout();
    if (name !== 'play') musicFor('menu');
    if (!isApp && name !== 'menu' && !(history.state && history.state.tb)) history.pushState({ tb: 1 }, '');
  }
  const open = name => !$(name).hidden;
  function hideOverlays() { for (const o of OVERLAYS) $(o).hidden = true; }
  function goMenu() {
    hideOverlays(); paused = false; clearTimeout(curtainTimer); game.state = 'idle';
    show('menu');
    if (!isApp && history.state && history.state.tb) history.back();
  }
  function goJourney() {
    hideOverlays(); paused = false; clearTimeout(curtainTimer); game.state = 'idle';
    if (NET.active) { if (hosting()) NET.toLobby(); else NET.open(); return; }
    onlinePick = false;
    buildJourney(); show('journey');
  }

  TB.onBack = () => {
    if (TB.story.active()) { TB.story.end(); return true; }
    if (open('settings')) { closeSettings(); return true; }
    if (open('codebox')) { $('codebox').hidden = true; return true; }
    if (open('quests')) { $('quests').hidden = true; return true; }
    if (open('briefing')) { $('briefing').hidden = true; return true; }
    if (open('duelbox')) { $('duelbox').hidden = true; return true; }
    if (open('rushbox')) { goMenu(); return true; }
    if (screen === 'play') {
      if (paused || open('result') || open('over')) { if (guest()) NET.leave(false); else quitBattle(); }
      else pause(true);
      return true;
    }
    if (screen === 'online') { if (NET.active) NET.leave(false); else goMenu(); return true; }
    if (screen === 'journey' && onlinePick) { NET.open(); return true; }
    if (screen !== 'menu') { goMenu(); return true; }
    return false;
  };
  window.addEventListener('popstate', () => {
    if (screen === 'menu' && !OVERLAYS.some(open)) return;
    TB.onBack();
    if (screen !== 'menu') history.pushState({ tb: 1 }, '');
  });
  TB.appPaused = () => {
    if (screen === 'play' && (!paused || resuming) && game.state === 'play') pause(true);
    else keepBattle();
    TB.audio.suspend();
  };
  TB.appResumed = () => TB.audio.resume();
  document.addEventListener('visibilitychange', () => { if (document.hidden) TB.appPaused(); else TB.appResumed(); });
  document.addEventListener('pointerdown', () => { TB.audio.init(); }, { once: true, capture: true });

  function musicFor(where) {
    let key = where, opts = null;
    if (where === 'menu') opts = { maqam: 'nahawand', rhythm: 'menu', tempo: 84, drums: 0.55 };
    else if (where === 'play' && game.stage) {
      const st = game.stage, night = st.time === 'night', boss = st.mission === 'boss';
      key = 'play' + st.region + st.time + st.mission;
      opts = { maqam: L.REGIONS[st.region].maqam, rhythm: night ? 'malfuf' : boss ? 'saidi' : RHYTHM[st.region], tempo: night ? 92 : st.final ? 132 : boss ? 122 : 108, sparse: night, drums: night ? 0.6 : st.final ? 0.95 : 0.8 };
    }
    if (key === musicKey && opts) return;
    musicKey = opts ? key : '';
    if (opts) TB.audio.music(opts); else TB.audio.stopMusic();
  }

  // ---------- menu ----------
  const logo = S.kuficCanvas(8);
  $('logo').width = logo.width; $('logo').height = logo.height;
  $('logo').getContext('2d').drawImage(logo, 0, 0);
  function refreshMenu() {
    $('m-coins').textContent = fmt(save.dirhams);
    $('m-stars').textContent = fmt(totalStars());
    $('b-journey-label').textContent = save.unlocked > 1 ? 'أكمل الرحلة' : 'ابدأ الرحلة';
    // a little ribbon tells a guardian who has finished a part that the next one is waiting
    const fresh = save.unlocked >= L.chapter4[0] ? (save.scenes.includes(L.CHAPTER4) ? '' : 'جديد: الجزء الرابع') : save.unlocked >= L.chapter3[0] ? (save.scenes.includes(L.CHAPTER3) ? '' : 'جديد: الجزء الثالث') : save.unlocked >= L.chapter2[0] && !save.scenes.includes(L.CHAPTER2) ? 'جديد: الجزء الثاني' : '';
    const old = $('b-journey').querySelector('.ribbon');
    if (old) old.remove();
    if (fresh) $('b-journey').append(el('em', 'ribbon', fresh));
    const kept = keptBattle();
    $('b-keep').hidden = !kept;
    if (kept) $('b-keep-name').textContent = battleName(kept);
    villageStrip();
    questPill();
    const rank = myRank();
    $('m-rank-ico').src = V('rank:' + rank.index);
    $('m-rank-name').textContent = rank.name;
    $('m-xp').style.width = Math.round(rank.progress * 100) + '%';
    const n = 1 + Math.floor(Math.random() * L.count);
    preview.preview(L.get(n));
    const ctx = $('menu-bg').getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(preview.renderPreview(false), 0, 0);
  }
  $('b-journey').onclick = () => { playersWanted = 1; goJourney(); };
  $('b-coop').onclick = () => { playersWanted = 2; goJourney(); gtoast(ICON.p2, 'لاعبان معاً', 'اختارا مرحلة، وكل واحد يمسك جهة من الشاشة'); };
  $('b-daily').onclick = () => openBrief(L.daily(), 'daily');
  $('b-arena').onclick = () => openBrief(L.survival(1 + Math.floor(Math.random() * 1e6)), 'arena');
  $('b-rush').onclick = () => { onlinePick = false; openBrief(L.rushStage(0), 'rush'); };
  $('b-duel').onclick = openDuel;
  $('b-oasis').onclick = () => { buildOasis(); show('oasis'); };
  $('b-souq').onclick = () => { buildSouq(); show('souq'); };
  $('b-medals').onclick = () => { buildMedals(); show('medals'); };
  $('b-help').onclick = () => { buildHelp(); show('help'); };
  $('b-settings').onclick = openSettings;
  $('b-editor').onclick = () => show('editor');
  for (const b of document.querySelectorAll('[data-back]')) b.onclick = () => (screen === 'journey' && onlinePick ? NET.open() : goMenu());
  $('b-online').onclick = () => { TB.audio.init(); NET.open(); };
  $('b-share').onclick = () => TB.share.game(
    () => gtoast(ICON.players[0], 'نُسخت رسالة اللعبة', 'ألصقها في واتساب وأرسلها لأصدقائك'),
    text => codeDialog('شارك اللعبة', 'انسخ هذه الرسالة وأرسلها لأصدقائك:', text, null));

  // ---------- the lesson with Commander Salem ----------
  function offerTutorial() {
    if (screen !== 'menu' || NET.active || OVERLAYS.some(open)) return;
    $('tutor-img').src = ICON.commander;
    $('tutor').hidden = false;
  }
  $('tutor-go').onclick = () => { $('tutor').hidden = true; startTutorial(); };
  $('tutor-later').onclick = () => { save.tutorial = 'skipped'; persist(); $('tutor').hidden = true; offerGift(); };
  $('b-tutorial').onclick = () => startTutorial();
  let tut = null;
  function startTutorial() {
    if (!save.tutorial || save.tutorial === 'skipped') { save.tutorial = 'started'; persist(); }
    playersWanted = 1;
    startStage({ stage: L.tutorial(), mode: 'tutorial' }, { players: 1 });
    tut = { step: 0, entered: false, t: 0 };
  }
  const dummy = (x, y, kind) => { const e = game.makeTank('e', kind, x, y, { dummy: true }); e.dir = 2; game.tanks.push(e); return e; };
  const finePointer = matchMedia('(pointer:fine)').matches;
  function coachSay(text) {
    const c = $('coach');
    $('coach-img').src = ICON.commander;
    $('coach-text').textContent = text;
    c.hidden = false;
    $('field').classList.add('coaching');
    c.style.animation = 'none'; void c.offsetWidth; c.style.animation = '';
    TB.audio.play('appear');
  }
  function coachOn(elm) {
    for (const e of document.querySelectorAll('.coached')) e.classList.remove('coached');
    if (elm) elm.classList.add('coached');
  }
  const moveControl = () => (settings.move === 'tilt' ? tiltView : padL);
  const moveHint = () => (settings.move === 'tilt' ? 'أمِل الجوال نحو الأعلى لتسير عربتك إلى الدائرة الذهبية.'
    : settings.move === 'stick' ? 'ادفع العصا نحو الأعلى لتسير عربتك إلى الدائرة الذهبية.'
      : 'اسحب إبهامك على لوحة الاتجاهات نحو الأعلى لتسير إلى الدائرة الذهبية.') + (finePointer ? ' (أو الأسهم)' : '');
  const wallMud = () => game.cellsIn(40, 80, 64, 16, c => c === TB.consts.MUD);
  const TUT_STEPS = [
    { enter() { coachSay('أهلاً بك يا حارس! أنا القائد سالم، وسأعلّمك في دقيقتين كيف تحمي بئر الواحة.'); }, done: s => s.t > 200 },
    { enter(s) { s.marker = { x: 72, y: 124 }; coachSay(moveHint()); coachOn(moveControl()); },
      done: s => { const me = game.players[0].tank; return !!me && Math.hypot(me.x + 8 - s.marker.x, me.y + 8 - s.marker.y) < 9; } },
    { enter(s) { s.marker = null; s.mud = wallMud(); coachSay('أحسنت! أمامك جدار من الطين. وجّه مدفعك للأعلى واضغط زر النار لتهدمه.' + (finePointer ? ' (المسافة)' : '')); coachOn(fireR); },
      done: s => wallMud() <= s.mud - 6 },
    { enter(s) { s.target = dummy(64, 20, 1); coachSay('هذه عربة تدريب للعقارب. أصبها بقذائفك حتى تتحطم.'); coachOn(fireR); }, done: s => s.target.dead },
    { enter(s) { s.picked = false; game.powerup = { type: 'dates', x: 112, y: 120, t: 0 }; coachSay('التقط التمر! تظهر المكافآت في المعارك، والتمر يعطيك حياة إضافية.'); coachOn(moveControl()); },
      tick(s) { if (!game.powerup && !s.picked) game.powerup = { type: 'dates', x: 112, y: 120, t: 0 }; }, done: s => s.picked },
    { enter(s) { game.falcons++; s.flock = [dummy(24, 24, 0), dummy(120, 16, 0), dummy(176, 48, 0)]; coachSay('الصقر سلاحك الخاص: اضغط زر الصقر لينقضّ على ثلاثة أعداء دفعة واحدة.' + (finePointer ? ' (F)' : '')); coachOn($('b-falcon')); },
      done: s => s.flock.every(e => e.dead) },
    { enter() {
      coachOn(null);
      game.queue = [{ kind: 0, bonus: false }, { kind: 0, bonus: true }, { kind: 1, bonus: false }];
      game.waveSent = true; game.spawnTimer = 40;
      coachSay('العقارب قادمون نحو البئر! دمّرهم كلهم قبل أن يصلوا إليه.');
    }, done: () => false },
  ];
  function tutorialTick() {
    if (!tut || game.state !== 'play' || paused) return;
    const st = TUT_STEPS[tut.step];
    if (!tut.entered) { tut.entered = true; tut.t = 0; st.enter(tut); }
    tut.t++;
    if (st.tick) st.tick(tut);
    if (tut.step + 1 < TUT_STEPS.length && st.done(tut)) { tut.step++; tut.entered = false; TB.audio.play('coin'); }
  }

  // ---------- the daily gift ----------
  let gift = null;
  function offerGift() {
    if (screen !== 'menu' || NET.active || OVERLAYS.some(open)) return;
    gift = P.giftDue(save);
    if (!gift) return;
    const box = $('g-days');
    box.textContent = '';
    P.GIFTS.forEach((coins, i) => {
      const d = el('div', 'day' + (i < gift.day ? ' done' : i === gift.day ? ' today' : ''));
      d.append(el('span', null, 'اليوم ' + fmt(i + 1)), img(i === 6 ? ICON.falcon : V('coin')), el('b', null, fmt(coins)));
      box.append(d);
    });
    $('g-say').textContent = gift.streak > 1 ? 'عدت ' + fmt(gift.streak) + ' أيام متتالية! كلما واصلت كبرت هديتك.' : 'مرحباً بك يا حارس! عُد كل يوم لتكبر هديتك.';
    $('g-take').textContent = 'استلم ' + fmt(gift.coins) + ' درهم' + (gift.falcon ? ' وصقراً' : '');
    $('gift').hidden = false;
  }
  function takeGift() {
    if (!gift) return;
    P.takeGift(save, gift);
    gift = null;
    persist();
    $('gift').hidden = true;
    TB.audio.init(); TB.audio.play('coin');
    refreshMenu();
  }
  $('g-take').onclick = takeGift;
  $('gift').addEventListener('click', e => { if (e.target === $('gift')) takeGift(); });

  // ---------- today's three tasks ----------
  const questIcon = k => (k === 'warden' ? V('vehicle:warden:enemy') : k === 'foe' ? ICON.foe : k === 'star' ? ICON.star : k === 'fury' ? ICON.fury : k === 'crate' ? ICON.crate : k === 'barrel' ? ICON.barrel : k === 'missile' ? ICON.wpn.missile
    : k === 'duel' ? V('duel') : k === 'p2' ? ICON.p2 : k === 'mirror' ? V('mirror') : TB.consts.VEHICLES[k] ? vehIcon(k, 'p1') : ICON.pu[k]);
  function questPill() {
    const list = TB.quests.today(save, L.dayKey()), n = list.filter(q => q.done).length;
    $('m-quests-ico').src = ICON.pu.dates;
    $('m-quests-n').textContent = fmt(n) + ' / ' + fmt(list.length);
    $('m-quests').classList.toggle('all', n === list.length);
  }
  function openQuests() {
    const list = TB.quests.today(save, L.dayKey()), box = $('q-list'), all = list.every(q => q.done);
    box.textContent = '';
    for (const q of list) {
      const row = el('div', 'quest' + (q.done ? ' done' : '')), mid = el('div'), bar = el('div', 'qbar'), fill = el('i');
      fill.style.width = Math.round(q.have / q.n * 100) + '%';
      bar.append(fill); mid.append(el('b', null, q.text(fmt(q.n))), bar);
      row.append(img(questIcon(q.icon)), mid, el('small', null, q.done ? 'تمّت ✓' : fmt(q.have) + ' / ' + fmt(q.n)));
      box.append(row);
    }
    $('q-say').textContent = all ? 'أحسنت! أنجزت مهام اليوم كلها. غداً ثلاث مهام جديدة.' : 'لكل مهمة ' + fmt(TB.quests.REWARD) + ' درهماً. أنجز الثلاث فتأخذ ' + fmt(TB.quests.BONUS) + ' درهماً وصقراً. تُحسب من أي معركة تكملها.';
    $('quests').hidden = false;
  }
  $('m-quests').onclick = openQuests;
  $('q-close').onclick = () => { $('quests').hidden = true; };
  $('quests').addEventListener('click', e => { if (e.target === $('quests')) $('quests').hidden = true; });
  // After a battle is banked: what it did for today's tasks
  function countQuests(r) {
    if (r.tutorial) return;
    const mine = game.players[myPid] && game.players[myPid].veh;
    const got = TB.quests.count(save, L.dayKey(), { s: r.stats || {}, won: r.duel ? !!r.iWon : !!r.won, duel: !!r.duel, waves: r.waves || 0, mode: run.mode, veh: mine, together: !!(r.mate || r.online || r.players > 1) });
    const say = got.done.map(q => [questIcon(q.icon), 'مهمة اليوم تمّت', q.text(fmt((TB.quests.POOL.find(x => x.text === q.text) || {}).n)) + ' (+' + fmt(q.reward) + ' درهماً)']);
    if (got.all) say.push([ICON.pu.dates, 'أنجزت مهام اليوم كلها!', '+' + fmt(TB.quests.BONUS) + ' درهماً وصقر هدية']);
    for (const a of say) tell('coin', ...a);
  }

  // ---------- install ----------
  let installPrompt = null;
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e; $('b-install').hidden = false; $('install-note').hidden = true; });
  $('b-install').onclick = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    try { await installPrompt.userChoice; } catch (e) { /* dismissed */ }
    installPrompt = null; $('b-install').hidden = true;
  };
  if (!standalone && isAndroid) $('install-note').hidden = false;
  if (isAndroid && !standalone && window.fetch) {
    fetch(APK_RELEASE).then(r => (r.ok ? r.json() : null)).then(rel => {
      const apk = rel && (rel.assets || []).find(a => /\.apk$/.test(a.name));
      if (apk) { $('b-apk').href = apk.browser_download_url; $('b-apk').hidden = false; }
    }).catch(() => {});
  }
  // The app asks once in a few hours whether a newer APK was published (its number is in the release's title)
  const offerUpdate = (text, act) => { $('upd-text').textContent = text; $('b-upd').onclick = act; $('update').hidden = false; };
  $('upd-later').onclick = () => { $('update').hidden = true; };
  const build = isApp && window.TankApp.build ? +window.TankApp.build() || 0 : 0;
  if (build) {
    $('s-version').textContent = 'النسخة ' + fmt('1.0.' + build);
    const tell = u => {
      if (!u || !(u.build > build)) return;
      offerUpdate('صدرت نسخة جديدة من اللعبة (' + fmt('1.0.' + u.build) + '). تقدّمك يبقى كما هو.', () => { location.href = u.url; });
    };
    const known = store.get('update', null);
    if (known && Date.now() - known.at < 6 * 36e5) tell(known);
    else {
      fetch(APK_RELEASE).then(r => (r.ok ? r.json() : null)).then(rel => {
        const n = rel && /1\.0\.(\d+)/.exec(rel.name || ''), apk = rel && (rel.assets || []).find(a => /\.apk$/.test(a.name));
        if (!n || !apk) return;
        const u = { at: Date.now(), build: +n[1], url: apk.browser_download_url };
        store.set('update', u);
        tell(u);
      }).catch(() => tell(known));
    }
  }
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !isApp) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
    // in the browser the new version downloads itself; it only needs the page to open again
    if (navigator.serviceWorker.controller) navigator.serviceWorker.addEventListener('controllerchange', () => offerUpdate('نسخة جديدة من اللعبة جاهزة.', () => location.reload()));
  }

  // ---------- journey ----------
  const thumbCache = {};
  function mapURL(stage) {
    const key = stage.n + stage.region;
    if (!thumbCache[key]) {
      preview.preview(stage);
      const c = document.createElement('canvas'); c.width = c.height = 208;
      c.getContext('2d').drawImage(preview.renderPreview(false), 0, 0);
      thumbCache[key] = c.toDataURL();
    }
    return thumbCache[key];
  }
  // A red moon on a stage won in the nightmare
  const moon = (b, n) => { if (save.dark[n]) b.firstChild.append(img(V('nightmare'), 'moon')); };
  function chapterCard(list, cls, title, endKey, sealText) {
    const first = L.get(list[0]), info = L.REGIONS[first.region], sealed = save.unlocked < list[0];
    const card = el('div', 'region ' + cls + (sealed ? ' sealed' : ''));
    card.append(img(mapURL(first), 'bgmap'));
    const head = el('header'), name = el('div');
    name.append(el('em', 'chap', title), el('b', null, info.name), document.createTextNode(' '), el('small', null, MAQAM_NAME[info.maqam]));
    const got = list.reduce((a, n) => a + (save.stars[n] || 0), 0);
    const pill = el('span', 'pill'); pill.append(el('i', 'star'), document.createTextNode(fmt(got) + ' / ' + fmt(list.length * 3)));
    if (save.scenes.includes(first.region)) name.append(taleButton(first.region));
    if (save.scenes.includes(endKey)) name.append(taleButton(endKey));
    head.append(name, pill);
    const nodes = el('div', 'nodes six');
    for (const n of list) {
      const st = L.get(n);
      const b = el('button', 'node' + (st.mission === 'boss' ? ' boss' : '') + (n === save.unlocked && !save.stars[n] ? ' next' : ''));
      b.disabled = n > save.unlocked;
      const disc = el('div', 'disc');
      disc.append(img(missionIcon(st)), el('span', 'num', fmt(n)));
      b.append(disc, el('div', 'name', st.name), starRow(save.stars[n] || 0));
      moon(b, n); pieceMark(b, n);
      b.onclick = () => openBrief(st, 'campaign');
      nodes.append(b);
    }
    if (sealed) head.append(el('span', 'seal', sealText));
    card.append(head, nodes);
    return card;
  }
  // The treasure map: how many pieces are found, and the secret stages they open
  const PIECE_WORD = n => (n === 1 ? 'قطعة واحدة' : n === 2 ? 'قطعتان' : fmt(n) + (n > 2 && n < 11 ? ' قطع' : ' قطعة'));
  function treasureCard() {
    const got = save.pieces.length, card = el('div', 'region treasure'), head = el('header'), name = el('div');
    card.id = 'treasure-card';
    name.append(el('b', null, 'خريطة الكنوز'), el('small', null, ' في كل مرحلة صندوق مدفون؛ راقب اللمعة في الرمل وقف فوقها حتى تحفره'));
    const pill = el('span', 'pill'); pill.append(img(V('treasure'), 'mini'), document.createTextNode(fmt(got) + ' / ' + fmt(L.count)));
    head.append(name, pill);
    const bar = el('div', 'tbar'), fill = el('i'); fill.style.width = Math.round(got / L.count * 100) + '%'; bar.append(fill);
    const nodes = el('div', 'nodes three');
    L.secrets.forEach((s, k) => {
      const openNow = got >= s.need, st = L.secret(k), b = el('button', 'node' + (openNow && !save.secret[k] ? ' next' : ''));
      b.disabled = !openNow;
      const disc = el('div', 'disc'); disc.append(img(openNow ? missionIcon(st) : V('treasure')));
      b.append(disc, el('div', 'name', openNow ? s.name : 'مرحلة سرّية'), openNow ? starRow(save.secret[k] || 0) : el('small', 'need', 'تحتاج ' + PIECE_WORD(s.need)));
      b.onclick = () => openBrief(st, 'secret');
      nodes.append(b);
    });
    card.append(head, bar, nodes);
    return card;
  }
  const pieceMark = (b, n) => { if (save.pieces.includes(n)) b.firstChild.append(img(V('treasure'), 'piece')); };
  $('j-pieces').onclick = () => { const c = $('treasure-card'); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'center' }); };
  function buildJourney() {
    $('j-pieces-n').textContent = fmt(save.pieces.length);
    $('j-pieces').hidden = onlinePick;
    $('j-stars').textContent = fmt(totalStars());
    $('j-coins').textContent = fmt(save.dirhams);
    const box = $('regions');
    box.textContent = '';
    L.REGION_ORDER.forEach((region, r) => {
      const info = L.REGIONS[region], card = el('div', 'region');
      card.append(img(mapURL(L.get(r * 4 + 1)), 'bgmap'));
      const head = el('header');
      const name = el('div');
      name.append(el('b', null, info.name), document.createTextNode(' '), el('small', null, MAQAM_NAME[info.maqam]));
      const got = [1, 2, 3, 4].reduce((a, i) => a + (save.stars[r * 4 + i] || 0), 0);
      const pill = el('span', 'pill'); pill.append(el('i', 'star'), document.createTextNode(fmt(got) + ' / ' + fmt(12)));
      if (save.scenes.includes(region)) name.append(taleButton(region));
      head.append(name, pill);
      const nodes = el('div', 'nodes');
      for (let i = 1; i <= 4; i++) {
        const n = r * 4 + i, st = L.get(n), locked = n > save.unlocked;
        const b = el('button', 'node' + (st.mission === 'boss' ? ' boss' : '') + (n === save.unlocked && !save.stars[n] ? ' next' : ''));
        b.disabled = locked;
        const disc = el('div', 'disc');
        disc.append(img(missionIcon(st)), el('span', 'num', fmt(n)));
        b.append(disc, el('div', 'name', st.name), starRow(save.stars[n] || 0));
        moon(b, n); pieceMark(b, n);
        b.onclick = () => openBrief(st, 'campaign');
        nodes.append(b);
      }
      card.append(head, nodes);
      box.append(card);
    });
    // The final battle: one stage of its own after the six regions
    const fn = L.REGION_ORDER.length * 4 + 1, fst = L.get(fn), finfo = L.REGIONS[fst.region];
    const fin = el('div', 'region finale');
    fin.append(img(mapURL(fst), 'bgmap'));
    const fhead = el('header'), fname = el('div');
    fname.append(el('b', null, finfo.name), document.createTextNode(' '), el('small', null, MAQAM_NAME[finfo.maqam]));
    const fpill = el('span', 'pill'); fpill.append(el('i', 'star'), document.createTextNode(fmt(save.stars[fn] || 0) + ' / ' + fmt(3)));
    if (save.scenes.includes(fst.region)) fname.append(taleButton(fst.region));
    if (save.scenes.includes('end')) fname.append(taleButton('end'));
    fhead.append(fname, fpill);
    const fnodes = el('div', 'nodes one');
    const fb = el('button', 'node boss' + (fn === save.unlocked && !save.stars[fn] ? ' next' : ''));
    fb.disabled = fn > save.unlocked;
    const fdisc = el('div', 'disc');
    fdisc.append(img(missionIcon(fst)), el('span', 'num', fmt(fn)));
    fb.append(fdisc, el('div', 'name', fst.name), starRow(save.stars[fn] || 0));
    moon(fb, fn); pieceMark(fb, fn);
    fb.onclick = () => openBrief(fst, 'campaign');
    fnodes.append(fb);
    fin.append(fhead, fnodes);
    box.append(fin);
    // The later chapters: the salt flats, the pearl islands and the City of Brass, six stages each
    box.append(chapterCard(L.chapter2, 'chapter2', 'الجزء الثاني', 'end2', 'يُفتح بعد الملحمة الأخيرة'), chapterCard(L.chapter3, 'chapter3', 'الجزء الثالث', 'end3', 'يُفتح بعد القطار المدرّع'),
      chapterCard(L.chapter4, 'chapter4', 'الجزء الرابع', 'end4', 'يُفتح بعد الغوّاصة العملاقة'));
    if (!onlinePick) box.append(treasureCard());
    const endless = $('b-endless');
    endless.hidden = save.unlocked <= L.count;
    if (!endless.hidden) {
      const n = Math.max(L.count + 1, save.unlocked);
      endless.textContent = 'ما بعد الرحلة: الساحة ' + fmt(n - L.count);
      endless.onclick = () => openBrief(L.get(n), 'endless');
    }
  }

  // ---------- briefing ----------
  let pending = null;
  function goalText(st) {
    const p = st.params || {}, d = TB.consts.DIFF[settings.difficulty] || TB.consts.DIFF.normal;
    const count = ch => st.rows.join('').split(ch).length - 1;
    switch (st.mission) {
      case 'defend': return 'دمّر ' + fmt(Math.round((p.enemies || 20) * (1 + 0.25 * (NET.active ? NET.players.length - 1 : playersWanted === 2 ? 1 : mateWanted() ? 0.8 : 0)))) + ' مركبة واحمِ البئر';
      case 'collect': { const total = count('Q'); return 'اجمع ' + fmt(Math.max(1, total - d.skinAllow)) + ' من ' + fmt(total) + ' قِرَب قبل العقارب'; }
      case 'towers': return 'اهدم ' + fmt(count('T')) + ' أبراج للعقارب';
      case 'escort': return 'أوصل ' + fmt(Math.min(p.camels || 3, d.camels)) + ' من ' + fmt(p.camels || 3) + ' جمال إلى الطرف الآخر';
      case 'survive': return 'اصمد ' + fmt(Math.round((p.seconds || 90) * d.timeMul)) + ' ثانية حتى يطلع الفجر';
      case 'boss': return 'دمّر ' + TB.consts.BOSSES[bossOf(st)].name + ' واحمِ البئر';
      case 'rescue': { const total = count('C'), need = Math.max(1, total - (settings.difficulty === 'hard' || settings.difficulty === 'nightmare' ? 0 : 1) - (p.spare || 0)); return 'حطّم ' + fmt(total) + ' أقفاص وأوصل ' + (need === 1 ? 'أسيراً' : need === 2 ? 'أسيرين' : fmt(need) + ' أسرى') + ' على الأقل إلى البئر'; }
      case 'vip': return 'احمِ عربة القائد سالم حتى تمرّ بـ' + fmt((st.stops || []).length) + ' مواقع وتخرج من الطرف الآخر';
      case 'arena': return 'اصمد أطول ما تستطيع، وبعد كل موجة اختر بطاقة وابنِ دفاعاتك';
      case 'intercept': { const n = p.wagons || 4; return 'أوقف ' + fmt(Math.max(1, n - d.loot)) + ' من ' + fmt(n) + ' عربات غنيمة قبل أن تهرب'; }
    }
    return '';
  }
  function openBrief(stage, mode) {
    // The first stage of a region (and the final battle) opens with a scene, the first time only
    const tale = mode === 'campaign' && !NET.active ? TB.story.keyFor(stage, L) : null;
    if (tale && !save.scenes.includes(tale)) { playScene(tale, () => openBrief(stage, mode)); return; }
    stage = facing(stage, mode);
    pending = { stage, mode };
    const struggling = mode === 'campaign' && !NET.active && (save.fails[stage.n] || 0) >= 3;
    $('br-assist').hidden = !struggling;
    for (const b of $('br-assist').querySelectorAll('button')) b.setAttribute('aria-pressed', 'false');
    $('portrait').src = ICON.commander;
    const info = L.REGIONS[stage.region];
    $('br-where').textContent = info.name + ' · ' + MAQAM_NAME[info.maqam];
    $('br-title').textContent = mode === 'arena' ? 'ساحة الصمود' : mode === 'daily' ? 'تحدي اليوم' : mode === 'custom' ? 'خريطتي' : (mode === 'endless' ? 'الساحة ' + fmt(stage.n - L.count) : 'المرحلة ' + fmt(stage.n)) + ': ' + stage.name;
    const tags = $('br-tags');
    tags.textContent = '';
    for (const t of [L.MISSIONS[stage.mission].name, TIME_NAME[stage.time], DIFF_NAME[settings.difficulty]]) tags.append(el('span', 'tag' + (t === DIFF_NAME.nightmare ? ' nightmare' : ''), t));
    $('br-say').textContent = '«' + stage.brief + '»';
    if (mode === 'rush') { $('br-title').textContent = 'تحدي الزعماء'; $('br-where').textContent = 'عشرة زعماء بلا توقف'; $('br-say').textContent = '«زعماء العقارب كلهم اجتمعوا عليك! اهزمهم واحداً بعد الآخر، وبين كل اثنين خذ بطاقة تقوّيك.»'; }
    if (mode === 'secret') $('br-title').textContent = 'المرحلة السرّية: ' + stage.name;
    $('br-goal').textContent = goalFor(pending);
    preview.preview(stage);
    const mc = $('br-map').getContext('2d');
    mc.imageSmoothingEnabled = false;
    mc.drawImage(preview.renderPreview(), 0, 0);
    const best = $('br-best');
    best.textContent = '';
    if (mode === 'arena') {
      best.append(el('span', 'tag', save.arenaBest ? 'أطول صمود: ' + fmt(save.arenaBest) + ' موجات' : 'كم موجة ستصمد؟'));
    } else if (mode === 'rush') {
      const d = settings.difficulty, b = save.rush.best[d], far = save.rush.far[d];
      best.append(el('span', 'tag', b ? 'أفضل زمن: ' + clock(b) : far ? 'أبعد ما وصلت: ' + fmt(far) + ' من ' + fmt(L.rush.length) : 'من يهزمهم كلهم؟'));
    } else if (mode === 'secret') {
      const k = stage.secret - 1;
      best.append(save.secret[k] ? starRow(save.secret[k]) : el('span', 'tag', 'كنز أول فوز: ' + fmt(stage.reward) + ' درهم'));
    } else if (mode === 'daily') {
      const b = save.dailyBest[stage.daily];
      best.append(el('span', 'tag', b ? 'أفضل نتيجة اليوم: ' + fmt(b) : 'تحدٍّ جديد كل يوم'));
    } else if (save.best[stage.n]) {
      best.append(starRow(save.stars[stage.n] || 0), el('span', 'tag', 'أفضل نتيجة: ' + fmt(save.best[stage.n])));
    }
    if (mode === 'campaign' && !NET.active) best.append(el('span', 'tag', save.pieces.includes(stage.n) ? 'كنزها معك ✓' : 'فيها كنز مدفون'));
    renderPlayers();
    $('br-players').hidden = NET.active;
    const kept = !NET.active && keptBattle();
    $('br-kept').hidden = !kept;
    if (kept) $('br-kept').textContent = 'لديك معركة لم تكتمل (' + battleName(kept) + ')، وبدء معركة جديدة يلغيها.';
    if (NET.active) $('br-goal').textContent = goalText(stage) + '، ' + fmt(NET.players.length) + ' لاعبين';
    $('briefing').hidden = false;
  }
  function renderPlayers() { for (const b of $('br-players').children) b.setAttribute('aria-pressed', String(b.dataset.v === (playersWanted === 2 ? '2' : settings.mate ? 'mate' : '1'))); renderVehicles(); }
  const goalFor = p => (p.mode === 'rush' ? 'اهزم ' + fmt(L.rush.length) + ' زعماء واحداً بعد الآخر، والزمن محسوب' : goalText(p.stage));
  const clock = s => fmt(Math.floor(s / 60)) + ':' + fmt(String(s % 60).padStart(2, '0'));
  let vehShown = 'veh';
  function renderVehicles() {
    const box = $('br-veh');
    box.textContent = '';
    box.hidden = NET.active;
    if (box.hidden) return;
    const duo = playersWanted === 2 || mateWanted();
    const pick = key => v => { save[key] = v; vehShown = key; persist(); renderVehicles(); };
    box.append(vehRow(playersWanted === 2 ? 'الأول' : 'عربتك', save.veh, duo ? [save.veh2] : [], myPaint(), pick('veh')));
    if (duo) box.append(vehRow(playersWanted === 2 ? 'الثاني' : MATE, save.veh2, [save.veh], 'p2', pick('veh2')));
    const v = VEH[duo ? save[vehShown] : save.veh];
    box.append(el('div', 'vdesc', v.name + ' (' + v.tag + '): ' + v.desc));
  }
  $('br-players').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    playersWanted = b.dataset.v === '2' ? 2 : 1;
    settings.mate = b.dataset.v === 'mate';
    store.set('settings', settings);
    renderPlayers();
    if (pending) $('br-goal').textContent = goalFor(pending);
  });
  $('br-back').onclick = () => { $('briefing').hidden = true; };
  $('br-assist').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || !pending) return;
    pending.assist = pending.assist === b.dataset.a ? null : b.dataset.a;
    for (const x of $('br-assist').querySelectorAll('button')) x.setAttribute('aria-pressed', String(x.dataset.a === pending.assist));
    TB.audio.play('appear');
  });
  $('br-start').onclick = () => { $('briefing').hidden = true; if (hosting()) NET.hostStart(pending); else if (pending.mode === 'rush') newRush(); else startStage(pending); };
  $('briefing').addEventListener('click', e => { if (e.target === $('briefing')) $('briefing').hidden = true; });

  // ---------- effects that follow the phone's strength ----------
  // On 'auto' the battle starts with everything. If the phone can't keep up for several seconds the effects
  // are lightened, and the phone is remembered as a slow one for three days before trying again.
  const SLOW_FOR = 3 * 864e5, SLOW_MS = 25, FX_WINDOW = 3000;
  let slowPhone = Date.now() - store.get('fxSlow', 0) < SLOW_FOR;
  const liteFx = () => settings.fx === 'lite' || (settings.fx === 'auto' && slowPhone);
  const pace = { ms: 0, n: 0, bad: 0, skip: 0 };
  function resetPace() { pace.ms = pace.n = pace.bad = 0; pace.skip = 2000; }
  function watchPace(dt) {
    if (settings.fx !== 'auto' || slowPhone || document.hidden) return;
    if (dt >= 200) { resetPace(); return; } // the phone was busy with something else
    if (pace.skip > 0) { pace.skip -= dt; return; }
    pace.ms += dt; pace.n++;
    if (pace.ms < FX_WINDOW) return;
    pace.bad = pace.ms / pace.n > SLOW_MS ? pace.bad + 1 : 0;
    pace.ms = pace.n = 0;
    if (pace.bad < 2) return;
    slowPhone = true;
    store.set('fxSlow', Date.now());
    applySettings(); layout();
    toast('خفّفنا المؤثرات لتبقى اللعبة سلسة');
  }

  // ---------- settings ----------
  const SEGS = [['s-diff', 'difficulty'], ['s-pad', 'pad'], ['s-digits', 'digits'], ['s-move', 'move'], ['s-turn', 'turn'], ['s-tiltsens', 'tiltSens'], ['s-fx', 'fx']];
  const TOGGLES = [['s-sound', 'sound'], ['s-music', 'music'], ['s-engine', 'engine'], ['s-vibrate', 'vibrate'], ['s-lefty', 'lefty'], ['s-full', 'full'], ['s-auto', 'autofire'], ['s-shake', 'shake']];
  function renderSettings() {
    for (const [id, key] of SEGS) for (const b of $(id).children) b.setAttribute('aria-pressed', String(b.dataset.v === settings[key]));
    for (const [id, key] of TOGGLES) $(id).setAttribute('aria-pressed', String(!!settings[key]));
    $('s-tilt-row').hidden = settings.move !== 'tilt';
    $('s-nightmare').classList.toggle('locked', !nightmareOpen());
    $('s-diffnote').textContent = !nightmareOpen() ? 'مستوى «الكابوس» يُفتح بعد إنهاء الجزأين الأول والثاني.' : settings.difficulty === 'nightmare' ? 'الكابوس: خرائط معكوسة، ونخبة أكثر، وعربتان فقط، ودراهم أكثر بالنصف.' : '';
  }
  function applySettings() {
    TB.audio.setSfx(settings.sound);
    TB.audio.setMusic(settings.music);
    TB.audio.setEngineEnabled(settings.engine);
    const pad = { s: 120, m: 150, l: 180 }[settings.pad] || 150;
    document.documentElement.style.setProperty('--pad', pad + 'px');
    document.documentElement.style.setProperty('--fire', Math.round(pad * 0.72) + 'px');
    $('play').classList.toggle('lefty', settings.lefty);
    vfx.shake = !!settings.shake;
    vfx.lite = liteFx();
  }
  function openSettings() { renderSettings(); $('settings').hidden = false; }
  function closeSettings() {
    $('settings').hidden = true;
    store.set('settings', settings);
    applySettings(); hud = {};
    if (screen === 'play') { configureControls(); resetInput(); }
    layout();
    if (screen === 'menu') refreshMenu();
    if (screen === 'journey') buildJourney();
  }
  for (const [id, key] of SEGS) {
    $(id).addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.v === 'nightmare' && !nightmareOpen()) { gtoast(V('nightmare'), 'الكابوس مغلق', 'أنهِ الجزأين الأول والثاني لتفتحه'); TB.audio.play('wall'); return; }
      settings[key] = b.dataset.v;
      renderSettings(); applySettings(); layout();
      if (key === 'move' && b.dataset.v === 'tilt') {
        enableTilt().then(ok => {
          if (ok) { toast('أمِل الجوال لتتحرك الدبابة'); return; }
          settings.move = 'pad';
          renderSettings();
          gtoast(ICON.lantern, 'لا نجد حسّاس الحركة', 'جهازك لا يسمح بقراءة الإمالة، فبقيت لوحة الاتجاهات');
        });
      }
    });
  }
  for (const [id, key] of TOGGLES) {
    $(id).onclick = () => {
      settings[key] = !settings[key];
      renderSettings(); applySettings(); layout();
      if (key === 'sound' && settings.sound) { TB.audio.init(); TB.audio.play('coin'); }
      if (key === 'vibrate' && settings.vibrate && navigator.vibrate) navigator.vibrate(40);
    };
  }
  document.querySelector('#settings [data-close]').onclick = closeSettings;
  // Carrying progress to another phone with a code
  $('s-export').onclick = async () => {
    const code = await P.exportCode(save);
    codeDialog('رمز تقدّمك', 'انسخ هذا الرمز، ثم افتح اللعبة في الجوال الآخر واختر «أدخل رمزاً» من الإعدادات:', code, null);
  };
  $('s-import').onclick = () => codeDialog('أدخل رمز التقدّم', 'الصق الرمز هنا. سيحلّ محل التقدّم المحفوظ في هذا الجوال.', '', async text => {
    const data = await P.importCode(text);
    if (!data) { gtoast(ICON.foe, 'رمز غير صحيح', 'تأكد أنك نسخت الرمز كاملاً'); return false; }
    const fresh = fillSave(data);
    for (const k of Object.keys(save)) delete save[k];
    Object.assign(save, fresh);
    persist();
    // the unfinished battle belonged to the progress that was replaced
    dropBattle();
    if (settings.difficulty === 'nightmare' && !nightmareOpen()) { settings.difficulty = 'normal'; store.set('settings', settings); renderSettings(); }
    refreshMenu();
    gtoast(myTankIcon(), 'انتقل تقدّمك!', fmt(totalStars()) + ' نجمة و' + fmt(save.dirhams) + ' درهم، ' + myRank().name);
    TB.audio.play('medal');
    return true;
  });
  $('settings').addEventListener('click', e => { if (e.target === $('settings')) closeSettings(); });

  // ---------- help ----------
  let helpBuilt = false;
  function buildHelp() {
    if (helpBuilt) return;
    helpBuilt = true;
    const item = (src, title, text) => {
      const d = el('div', 'item'), t = el('div');
      t.append(el('b', null, title), el('span', null, text));
      d.append(typeof src === 'string' ? img(src) : src, t);
      return d;
    };
    const MISSION_HELP = {
      defend: 'دمّر كل المركبات المهاجمة واحمِ البئر.', collect: 'اجمع قِرَب الماء قبل أن يسرقها العقارب.',
      towers: 'اهدم أبراج العقارب التي تخرج منها مركباتهم.', escort: 'احمِ القافلة حتى تعبر الخريطة.',
      survive: 'ليل مظلم: اصمد حتى الفجر، والفوانيس تضيء الطريق.', boss: 'لكل منطقة زعيم ضخم بحيلة مختلفة. اهزمه واحمِ البئر.',
      rescue: 'حطّم الأقفاص بقذائفك، ثم اقترب من الأسير فيمشي خلفك. أوصله إلى البئر واحمه من رصاص العقارب.',
      vip: 'عربة القائد سالم البيضاء تمرّ بمواقع على الطريق. احمها حتى تخرج؛ وهو يطلق على من يقف في خطّه.',
      intercept: 'سرق العقارب الذهب وهربوا به في عربات على الطريق. دمّرها قبل أن تبلغ الأسهم الحمراء، أو قف في طريقها لتوقفها.',
    };
    for (const m in MISSION_HELP) $('help-missions').append(item(MISSION_ICON[m], L.MISSIONS[m].name, MISSION_HELP[m]));
    const TERRAIN = [[1, 'جدار طين', 'يتهدّم بالقذائف'], [2, 'حجر القلاع', 'لا يُكسر إلا بمدفع من ثلاث نجوم'], [3, 'ماء الواحة', 'يمنع الدبابات وتعبره القذائف'],
      [4, 'نخيل', 'يخفي ما تحته'], [5, 'كثبان', 'تُبطئ الدبابات'], [6, 'رمال متحركة', 'تعلق فيها الدبابة لحظات'],
      [7, 'قشرة الملح', 'ملساء: أسرع قليلاً، لكن العربة تنزلق إذا تركت المقود (الجنازير لا تنزلق)'],
      [8, 'جسر خشبي', 'طريقك بين الجزر. تغرقه القنابل والبراميل والطوربيدات، ثم يصلحه الغوّاصون بعد تسع ثوانٍ']];
    for (const [type, name, text] of TERRAIN) $('help-terrain').append(item(V('terrain:' + type), name, text));
    const C = TB.consts;
    const FOE_HELP = ['سريع لكنه ضعيف', 'يطلق رشقتين متتاليتين', 'تقذف من فوق الجدران؛ ابتعد عن الدائرة الحمراء', 'يزرع ألغاماً خلفه؛ دمّرها بقذيفة', 'مدرّع ثقيل يحتاج ٤ إصابات',
      'ترسه الأمامي يصدّ القذائف؛ التفّ حوله وأصبه من جنبه أو خلفه', 'لا يطلق النار، لكنه يضيف درعاً لرفاقه؛ دمّره أولاً', 'يصوّب من بعيد بخط أحمر طويل؛ تحرّك حين يصير الخط أصفر'];
    C.ENEMY.forEach((e, k) => $('help-foes').append(item(V('vehicle:' + e.design + ':enemy'), e.name, FOE_HELP[k] + ' (' + fmt(e.score) + ' نقطة)')));
    const BOSS_HELP = {
      king: 'زعيم الصحراء: يرتجف ثم يندفع نحو من يقف في خطّه ويحطّم الطين، ويطلق من كلّابتيه',
      fort: 'زعيم الواحات: ثلاثة مدافع وقذائف من فوق الجدران',
      catapult: 'زعيم الجبال: يرمي ثلاث صخرات معاً، وبعضها يبقى حجراً حيث يسقط',
      ship: 'زعيم الساحل: يبحر في الماء ويطلق رشقات جانبية نحو الشاطئ',
      chief: 'زعيم المدينة: يغضب كلما أصبته، فيستدعي رجاله ثم يندفع نحوك',
      driller: 'زعيم الوادي: يغوص في الرمل فلا تصيبه قذيفة، ثم يخرج من تحتك. حين ترى الدائرة الحمراء والشقوق، ابتعد!',
    };
    for (const b of BOSS_ORDER) $('help-foes').append(item(ICON.bosses[b], C.BOSSES[b].name, BOSS_HELP[b]));
    $('help-foes').append(item(ICON.bosses.sultan, C.BOSSES.sultan.name, 'المعركة الأخيرة: كلما فقد ربع صحته تعلّم حيلة زعيم آخر؛ يندفع ويقصف، ثم يرمي الصخور ويطلق من جانبيه، ثم يستدعي رجاله، وأخيراً يغوص تحت الرمل'));
    $('help-foes').append(item(ICON.bosses.train, C.BOSSES.train.name, 'زعيم الجزء الثاني: يعبر السكّة ذهاباً وإياباً بأربع عربات؛ عربتا مدفع، وعربة هاون، وعربة تُنزل الجنود. لا تقف على السكّة حين تسمع الصفّارة، وحطّم عرباته ثم القاطرة'));
    $('help-foes').append(item(ICON.bosses.sub, C.BOSSES.sub.name, 'زعيم الجزء الثالث: لا تصيبها قذيفة وهي غاطسة. راقب الفقاعات والدائرة الحمراء لتعرف أين تصعد، واضربها وهي على السطح، وابتعد عن الجسر حين يومض: طوربيدها قادم!'));
    $('help-foes').append(item(ICON.bosses.titan, C.BOSSES.titan.name, 'زعيم الجزء الرابع: ثلاث صفائح تدور حوله وتردّ القذائف، فأطلق من الفراغ بينها، أو استعمل الصاروخ واللغم والصقر. شعاعه ينعكس في المرايا؛ قف على خط المرآة المائل ثم ابتعد فيعود الشعاع إليه (' + fmt(C.BOSSES.titan.score) + ' نقطة)'));
    $('help-foes').append(item(V('mirage'), 'السراب', 'في نهار السبخة تظهر مركبات تتموّج كالحرّ ولا تطلق النار. قذيفة واحدة تبدّدها'));
    for (const k of Object.keys(PU_INFO)) $('help-items').append(item(ICON.pu[k], PU_INFO[k][0], PU_INFO[k][1]));
    const EXTRAS = [
      [ICON.p2, 'الرفيق سند', 'اختر «مع رفيق» قبل المعركة، فيقاتل معك سند. زر الأمر أعلى الشاشة (أو مفتاح C) يغيّر ما يفعله: احمِ البئر، اتبعني، هاجم'],
      [V('treasure'), 'الكنز المدفون', 'في كل مرحلة صندوق تحت الرمل يلمع لمعة خفيفة كل بضع ثوانٍ. قف فوقه لحظة حتى تحفره، ففيه قطعة من خريطة الكنوز'],
      [V('rush'), 'تحدي الزعماء', 'الزعماء العشرة واحداً بعد الآخر. ما معك من عربات وذخيرة ودرجة مدفع يبقى معك، وبين كل زعيمين تختار بطاقة'],
      [V('lights'), 'أضواء العربة', 'في الليل تكشف طريقك أمامك، لكن العقارب يرونك من بعيد. أطفئها فلا يراك إلا القريب، أو من سمع مدفعك. الزر بجانب الأسلحة، أو مفتاح L'],
      [ICON.build.gun, 'بناء الدفاعات', 'في ساحة الصمود، بعد البطاقات: ضع سوراً أو مدفعاً أمام عربتك بالدراهم التي كسبتها في المعركة. قذائفكم تعبر السور، وقذائف العقارب لا تعبره. واضغط أمام قطعة موجودة لترفعها وتستعيد ثمنها'],
      [V('mirror'), 'مرايا النحاس', 'في مدينة النحاس ترتدّ القذائف عن المرايا المائلة، وتضرب قذيفتك بعدها أقوى ولك خمسون نقطة. إذا وجّهت مدفعك إلى مرآة ظهر لك خط منقّط يبيّن أين تذهب القذيفة'],
      [V('pearl'), 'المحّار', 'في جزر اللؤلؤ ثلاث محّارات في كل مرحلة، في كل واحدة لؤلؤة بعشرين درهماً'],
      [ICON.fury, 'سلسلة الضربات', 'دمّر الأعداء واحداً تلو الآخر خلال ثلاث ثوانٍ، فتتضاعف النقاط حتى أربعة أضعاف'],
      [ICON.fury, 'الحميّة', 'كل إصابة تملأ شريطاً تحت دبابتك؛ إذا امتلأ اشتعل مدفعك ثماني ثوانٍ: أسرع، وأقوى، وقذائفه تخترق ثلاثة أعداء'],
      [ICON.barrel, 'براميل الزيت', 'أصبها فتنفجر وتدمّر من حولها، وقد تشعل جاراتها. احذر: تؤذيك أنت أيضاً'],
      [ICON.crate, 'الإمداد الجوي', 'طائرة تُسقط صندوقاً بمظلّة كل حين. سابق العقارب إليه: فيه دراهم أو حميّة أو مكافأة'],
      [ICON.flood, 'السيل', 'في وادي السيول يجري الماء فجأة في المجرى. إذا رأيت الأسهم الحمراء على الضفتين فاخرج منه؛ والسيل يجرف الأعداء أيضاً'],
    ];
    for (const [ic, t, d] of EXTRAS) $('help-extras').append(item(ic, t, d));
    for (const [w, t, d] of [
      ['smoke', 'ستار الدخان', 'سحابة تغطيك سبع ثوانٍ: لا يراك العدو ما دمت فيها، ومن يدخلها منهم يتخبّط ويخطئ'],
      ['mine', 'اللغم', 'يُزرع خلف دبابتك ويستعد بعد لحظة، فإذا مرّ عليه عدو أو عربة غنيمة انفجر بقوة ثلاث قذائف'],
      ['missile', 'الصاروخ الموجَّه', 'يطير فوق الجدران ويلاحق أقرب عدو حتى يصيبه بقوة ثلاث قذائف'],
    ]) $('help-weapons').append(item(ICON.wpn[w], t, d));
  }

  // ---------- souq ----------
  const WARES = [
    { id: 'armor', name: 'الدرع', desc: 'نقطة صحة إضافية لدبابتك في كل معركة.', icon: ICON.pu.shield, max: 3, price: l => [250, 500, 900][l] },
    { id: 'cannon', name: 'المدفع', desc: 'تبدأ كل معركة بمدفع أقوى درجة.', icon: ICON.pu.hammer, max: 2, price: l => [400, 900][l] },
    { id: 'engine', name: 'المحرك', desc: 'دبابتك أسرع بعشرة في المئة لكل درجة.', icon: ICON.engine, max: 3, price: l => [200, 450, 800][l] },
    { id: 'falcon', name: 'الصقر', desc: 'استدعِه بزر الصقر في أي معركة لينقضّ على ثلاثة أعداء.', icon: ICON.falcon, max: 3, price: () => 150 },
    { id: 'kit', name: 'حقيبة العتاد', desc: 'دخان إضافي وصاروخ إضافي في كل معركة.', icon: V('kit'), max: 1, price: () => 1200 },
  ];
  const LINE_NAME = { armor: 'الدرع', cannon: 'المدفع', engine: 'المحرك' };
  const THANKS = ['بارك الله لك يا حارس!', 'صفقة رابحة!', 'هذه من أجود ما عندي.', 'الواحة أقوى بك!'];
  $('merchant-img').src = ICON.pu.coffee;
  // the player's own market makes everything a little cheaper
  const cut = n => TB.village.price(save.village, n);
  function buildSouq() {
    $('s-coins').textContent = fmt(save.dirhams);
    const box = $('shop');
    box.textContent = '';
    for (const w of WARES) {
      const level = w.id === 'falcon' ? save.falcons : w.id === 'kit' ? save.kit : save.upg[w.id];
      const card = el('div', 'ware'), head = el('header'), t = el('div');
      t.append(el('b', null, w.name), el('p', null, w.desc));
      head.append(img(w.icon), t);
      const pips = el('div', 'pips');
      for (let i = 0; i < w.max; i++) pips.append(el('i', i < level ? 'on' : ''));
      const done = level >= w.max, price = done ? 0 : cut(w.price(level));
      const btn = el('button', 'btn' + (done || save.dirhams < price ? ' ghost' : ''));
      btn.textContent = done ? (w.id === 'falcon' ? 'معك ثلاثة صقور' : w.id === 'kit' ? 'الحقيبة معك' : 'اكتملت الدرجات') : 'اشترِ بـ ' + fmt(price) + ' درهم';
      btn.disabled = done || save.dirhams < price;
      btn.onclick = () => {
        if (save.dirhams < price) return;
        save.dirhams -= price;
        if (w.id === 'falcon') save.falcons++; else if (w.id === 'kit') save.kit = 1; else save.upg[w.id]++;
        save.stats.buys++;
        persist();
        TB.audio.init(); TB.audio.play('coin');
        $('merchant-say').textContent = THANKS[Math.floor(Math.random() * THANKS.length)];
        checkMedals(null);
        buildSouq();
      };
      card.append(head, pips, btn);
      box.append(card);
    }
    buildPerks();
    buildSkins();
  }
  // Skills: two for each line, unlocked by its first upgrade; buy once, then pick one per line
  function buildPerks() {
    const box = $('perks');
    box.textContent = '';
    for (const line of ['armor', 'cannon', 'engine']) {
      const col = el('div', 'perkline');
      col.append(el('b', 'perkline-h', LINE_NAME[line]));
      for (const [id, pk] of Object.entries(TB.consts.PERKS)) {
        if (pk.line !== line) continue;
        const owned = save.perks.owned.includes(id), chosen = save.perks[line] === id, open = save.upg[line] >= 1;
        const card = el('div', 'perk' + (chosen ? ' on' : '')), t = el('div');
        t.append(el('b', null, pk.name), el('p', null, pk.desc));
        const head = el('header');
        head.append(img(V(id)), t);
        const btn = el('button', 'btn' + (owned && !chosen ? ' ghost' : ''));
        if (!open) { btn.textContent = 'يحتاج درجة من ' + LINE_NAME[line]; btn.disabled = true; btn.className = 'btn ghost'; }
        else if (chosen) btn.textContent = 'مفعّلة · إلغاء';
        else if (owned) btn.textContent = 'فعّلها';
        else { btn.textContent = 'تعلّمها بـ ' + fmt(cut(pk.price)) + ' درهم'; btn.disabled = save.dirhams < cut(pk.price); if (btn.disabled) btn.className = 'btn ghost'; }
        btn.onclick = () => {
          TB.audio.init();
          if (!owned) {
            if (save.dirhams < cut(pk.price)) return;
            save.dirhams -= cut(pk.price);
            save.perks.owned.push(id);
            save.stats.buys++;
            save.perks[line] = id;
            $('merchant-say').textContent = 'مهارة لا يعرفها إلا القليل من الحرّاس!';
            TB.audio.play('coin');
          } else {
            save.perks[line] = chosen ? '' : id;
            TB.audio.play('pause');
          }
          persist();
          checkMedals(null);
          buildSouq();
        };
        card.append(head, btn);
        col.append(card);
      }
      box.append(col);
    }
  }
  // Paint for the car: buy once, then pick any you own
  function buildSkins() {
    const box = $('skins');
    box.textContent = '';
    const list = [['', { name: 'لون الحارس', price: 0 }]].concat(Object.entries(S.SKINS));
    for (const [id, sk] of list) {
      const owned = !id || save.skins.includes(id), chosen = (save.skin || '') === id;
      const card = el('div', 'skin' + (chosen ? ' on' : ''));
      card.append(img(V('vehicle:A:' + (id ? 'sk_' + id : 'p1'))), el('b', null, sk.name));
      const btn = el('button', 'btn' + (owned && !chosen ? ' ghost' : ''));
      if (chosen) { btn.textContent = 'على عربتك'; btn.disabled = true; }
      else if (owned) btn.textContent = 'اختر';
      else { btn.textContent = fmt(cut(sk.price)) + ' درهم'; btn.disabled = save.dirhams < cut(sk.price); if (btn.disabled) btn.className = 'btn ghost'; }
      btn.onclick = () => {
        if (!owned) {
          if (save.dirhams < cut(sk.price)) return;
          save.dirhams -= cut(sk.price);
          save.skins.push(id);
          save.stats.buys++;
          $('merchant-say').textContent = 'لون يليق بحارس مثلك!';
          TB.audio.init(); TB.audio.play('coin');
        } else TB.audio.play('pause');
        save.skin = id;
        persist();
        checkMedals(null);
        buildSouq();
      };
      card.append(btn);
      box.append(card);
    }
  }

  // ---------- medals ----------
  const MEDALS = [
    { id: 'first', name: 'أول نصر', desc: 'افز بأي مرحلة', icon: ICON.well, test: c => c.r && c.r.won && !c.r.duel },
    { id: 'hunter', name: 'صائد العقارب', desc: 'دمّر مئة مركبة', icon: ICON.foe, test: () => save.stats.kills >= 100 },
    { id: 'keeper', name: 'حارس البئر', desc: 'افز بمهمة دون أن يُصاب البئر', icon: ICON.well, test: c => c.r && c.r.won && c.r.stage.well && !c.r.stats.wellDamaged },
    { id: 'caravan', name: 'قائد القافلة', desc: 'أوصل القافلة كاملة', icon: ICON.camel, test: c => c.r && c.r.won && c.r.mission === 'escort' && c.r.stats.camelsLost === 0 },
    { id: 'liberator', name: 'المحرِّر', desc: 'أوصل كل الأسرى إلى البئر', icon: ICON.cage, test: c => c.r && c.r.won && c.r.mission === 'rescue' && c.r.stats.prisonersLost === 0 && c.r.stats.prisonersSaved >= c.r.stage.rows.join('').split('C').length - 1 },
    { id: 'bodyguard', name: 'الحارس الأمين', desc: 'أنهِ جولة القائد سالم دون أن تُصاب عربته', icon: ICON.vip, test: c => c.r && c.r.won && c.r.mission === 'vip' && !c.r.stats.vipHit },
    { id: 'storm', name: 'ابن العاصفة', desc: 'افز بمرحلة هبّت فيها عاصفة رملية', icon: ICON.pu.whirl, test: c => c.r && c.r.won && c.r.stats.storms > 0 },
    { id: 'towers', name: 'هادم الأبراج', desc: 'اهدم عشرة أبراج', icon: ICON.tower, test: () => save.stats.towers >= 10 },
    { id: 'night', name: 'ابن الليل', desc: 'اصمد حتى الفجر في مرحلة ليلية', icon: ICON.lantern, test: c => c.r && c.r.won && c.r.stage.time === 'night' },
    { id: 'boss', name: 'قاهر الزعيم', desc: 'اهزم أحد زعماء العقارب', icon: ICON.boss, test: () => save.stats.bosses >= 1 },
    { id: 'bosshunter', name: 'صيّاد الزعماء', desc: 'اهزم زعماء المناطق الستة', icon: ICON.bosses.chief, test: () => BOSS_ORDER.every(b => save.stats.bossTypes.includes(b)) },
    { id: 'falconer', name: 'الصقّار', desc: 'أطلق الصقر عشر مرات', icon: ICON.falcon, test: () => save.stats.falcon >= 10 },
    { id: 'merchant', name: 'تاجر السوق', desc: 'اشترِ من السوق خمس مرات', icon: ICON.pu.coffee, test: () => save.stats.buys >= 5 },
    { id: 'architect', name: 'المهندس', desc: 'العب على خريطة من تصميمك', icon: ICON.pu.mason, test: c => c.r && c.r.stage.custom },
    { id: 'duo', name: 'الرفيقان', desc: 'افوزا معاً على جوال واحد', icon: ICON.p2, test: c => c.r && c.r.won && c.r.players === 2 && !c.r.online && !c.r.duel },
    { id: 'daily', name: 'المثابر', desc: 'العب تحدي اليوم في ثلاثة أيام', icon: ICON.pu.dates, test: () => save.stats.daily.length >= 3 },
    { id: 'untouched', name: 'لا يُمَس', desc: 'افز دون أن تُصاب دبابتك', icon: ICON.pu.shield, test: c => c.r && c.r.won && c.r.noDamage },
    { id: 'sniper', name: 'القنّاص', desc: 'دمّر خمس مركبات في عشر ثوانٍ', icon: ICON.pu.hammer, test: c => c.r && c.r.stats.combo },
    { id: 'water', name: 'جامع القِرَب', desc: 'اجمع كل القِرَب في مهمة', icon: ICON.skin, test: c => c.r && c.r.won && c.r.mission === 'collect' && c.r.stats.skinsStolen === 0 && c.r.stats.skinsCollected >= c.r.stage.rows.join('').split('Q').length - 1 },
    { id: 'traveler', name: 'الرحّالة', desc: 'اوصل إلى المدينة القديمة', icon: ICON.lantern, test: () => save.unlocked >= 17 },
    { id: 'hero', name: 'بطل الواحة', desc: 'أكمل الرحلة كلها', icon: ICON.star, test: () => save.unlocked >= L.chapter2[0] },
    { id: 'sultan', name: 'قاهر السلطان', desc: 'اهزم سلطان العقارب في المعركة الأخيرة', icon: ICON.bosses.sultan, test: () => save.stats.bossTypes.includes('sultan') },
    { id: 'nostolen', name: 'لا شيء يهرب', desc: 'أوقف كل عربات الغنيمة في مهمة', icon: ICON.loot, test: c => c.r && c.r.won && c.r.mission === 'intercept' && c.r.stats.wagonsEscaped === 0 },
    { id: 'skills', name: 'معلّم الصنعة', desc: 'تعلّم ثلاث مهارات من السوق', icon: V('reflect'), test: () => save.perks.owned.length >= 3 },
    { id: 'arsenal', name: 'صاحب العتاد', desc: 'استعمل الدخان واللغم والصاروخ في معركة واحدة وانتصر', icon: ICON.wpn.missile, test: c => c.r && c.r.won && c.r.stats.smokes > 0 && c.r.stats.traps > 0 && c.r.stats.missiles > 0 },
    { id: 'flood', name: 'ابن الوادي', desc: 'دع السيل يجرف ثلاثة أعداء في مرحلة واحدة', icon: ICON.flood, test: c => c.r && c.r.stats.drowned >= 3 },
    { id: 'friends', name: 'أصدقاء الواحة', desc: 'افوزوا معاً عبر الإنترنت', icon: ICON.players[2], test: c => c.r && c.r.won && c.r.online && !c.r.duel },
    { id: 'stars', name: 'نجوم الصحراء', desc: 'اجمع ثلاثين نجمة', icon: ICON.star, test: () => totalStars() >= 30 },
    { id: 'student', name: 'تلميذ القائد', desc: 'أنهِ الدرس مع القائد سالم', icon: ICON.commander, test: c => c.r && c.r.tutorial && c.r.won },
    { id: 'officer', name: 'ضابط الواحة', desc: 'ابلغ رتبة ملازم', icon: V('rank:5'), test: () => myRank().index >= 5 },
    { id: 'stylish', name: 'الأنيق', desc: 'اشترِ لوناً لعربتك من السوق', icon: V('vehicle:A:sk_sadu'), test: () => save.skins.length >= 1 },
    { id: 'loyal', name: 'الرفيق الوفي', desc: 'أعطِ رفيقاً عربة من عرباتك', icon: ICON.pu.najda, test: () => (save.stats.gave || 0) >= 1 },
    { id: 'duelist', name: 'بطل المبارزة', desc: 'افز بمبارزة مع أصدقائك', icon: V('duel'), test: c => c.r && c.r.duel && c.r.iWon && !c.r.bots },
    { id: 'bearer', name: 'حامل الراية', desc: 'اخطف ثلاث رايات', icon: V('flag'), test: () => (save.stats.flags || 0) >= 3 },
    { id: 'chain', name: 'سلسلة النار', desc: 'حقّق سلسلة من خمس ضربات متتالية', icon: ICON.fury, test: c => c.r && c.r.stats.maxCombo >= 5 },
    { id: 'fury', name: 'نار لا تنطفئ', desc: 'أشعل الحميّة عشر مرات', icon: ICON.fury, test: () => (save.stats.furies || 0) >= 10 },
    { id: 'powder', name: 'برميل البارود', desc: 'دمّر مركبتين بانفجار برميل واحد', icon: ICON.barrel, test: c => c.r && c.r.stats.barrelBest >= 2 },
    { id: 'supply', name: 'صيّاد الإمدادات', desc: 'التقط خمسة صناديق إمداد', icon: ICON.crate, test: () => (save.stats.crates || 0) >= 5 },
    { id: 'spring', name: 'سيّد البئر', desc: 'افز بمباراة السيطرة على البئر', icon: ICON.well, test: () => (save.stats.hills || 0) >= 1 },
    { id: 'steadfast', name: 'الصامد', desc: 'اصمد خمس موجات في ساحة الصمود', icon: ICON.pu.shield, test: c => c.r && c.r.waves >= 5 },
    { id: 'legend', name: 'أسطورة الساحة', desc: 'اصمد عشر موجات في ساحة الصمود', icon: ICON.bosses.sultan, test: c => c.r && c.r.waves >= 10 },
    { id: 'elite', name: 'صائد النخبة', desc: 'دمّر عشرين عدواً من النخبة', icon: ICON.pu.hammer, test: () => (save.stats.elites || 0) >= 20 },
    { id: 'rails', name: 'موقف القطار', desc: 'دمّر القطار المدرّع في سبخة الملح', icon: ICON.bosses.train, test: () => save.stats.bossTypes.includes('train') },
    { id: 'saltlord', name: 'سيّد السبخة', desc: 'أكمل الجزء الثاني كله', icon: ICON.region.salt, test: () => save.unlocked >= L.chapter3[0] },
    { id: 'clearsight', name: 'عين لا يخدعها السراب', desc: 'بدّد خمسة أطياف من السراب', icon: V('mirage'), test: () => (save.stats.fooled || 0) >= 5 },
    { id: 'subkiller', name: 'صيّاد الأعماق', desc: 'أغرق الغوّاصة العملاقة في جزر اللؤلؤ', icon: ICON.bosses.sub, test: () => save.stats.bossTypes.includes('sub') },
    { id: 'pearllord', name: 'سيّد اللؤلؤ', desc: 'أكمل الجزء الثالث كله', icon: ICON.region.pearl, test: () => save.unlocked >= L.chapter4[0] },
    { id: 'diver', name: 'الغوّاص', desc: 'اجمع عشرين لؤلؤة', icon: V('pearl'), test: () => (save.stats.pearls || 0) >= 20 },
    { id: 'mason', name: 'بنّاء الأسوار', desc: 'ابنِ عشرين قطعة دفاع في ساحة الصمود', icon: ICON.build.gun, test: () => (save.stats.built || 0) >= 20 },
    { id: 'nightmare', name: 'لا يخاف الكابوس', desc: 'افز بخمس مراحل في مستوى الكابوس', icon: V('nightmare'), test: () => Object.keys(save.dark).length >= 5 },
    { id: 'mate', name: 'الظهر والسند', desc: 'افز بخمس معارك مع رفيقك سند', icon: ICON.p2, test: () => (save.stats.mated || 0) >= 5 },
    { id: 'rush', name: 'قاهر الزعماء', desc: 'اهزم الزعماء العشرة في تحدٍّ واحد', icon: V('rush'), test: () => Object.keys(save.rush.best).length > 0 },
    { id: 'digger', name: 'صائد الكنوز', desc: 'اجمع عشر قطع من خريطة الكنوز', icon: V('treasure'), test: () => save.pieces.length >= 10 },
    { id: 'secret', name: 'كاشف الأسرار', desc: 'افز بمرحلة سرّية', icon: V('treasure'), test: () => Object.keys(save.secret).length > 0 },
    { id: 'settler', name: 'عامر الواحة', desc: 'ابلغ عشر درجات من البناء في واحتك', icon: V('oasis'), test: () => TB.village.total(save.village) >= 10 },
    { id: 'flank', name: 'كاسر التروس', desc: 'دمّر خمسة عشر من حاملي الترس', icon: V('vehicle:warden:enemy'), test: () => (save.stats.wardens || 0) >= 15 },
    { id: 'diligent', name: 'المواظب', desc: 'أنجز مهام اليوم كلها في خمسة أيام', icon: ICON.pu.dates, test: () => (save.stats.questDays || 0) >= 5 },
    { id: 'banker', name: 'ضربة مرآة', desc: 'أصب عشرة أهداف بقذائف ارتدّت عن المرايا', icon: V('mirror'), test: () => (save.stats.banks || 0) >= 10 },
    { id: 'titan', name: 'مُسكِت المارد', desc: 'اهزم مارد النحاس', icon: ICON.bosses.titan, test: () => save.stats.bossTypes.includes('titan') },
    { id: 'brasslord', name: 'سيّد النحاس', desc: 'أكمل الجزء الرابع كله', icon: ICON.region.brass, test: () => save.unlocked > L.count },
    { id: 'fleet', name: 'أسطول الواحة', desc: 'خض معركة بكل واحدة من العربات الأربع', icon: V('vehicle:R:p1'), test: () => VEH_ORDER.every(v => (save.stats.vehs || []).includes(v)) },
  ];
  function checkMedals(result) {
    const fresh = [];
    for (const m of MEDALS) {
      if (save.medals[m.id]) continue;
      let ok = false;
      try { ok = !!m.test({ r: result }); } catch (e) { ok = false; }
      if (!ok) continue;
      save.medals[m.id] = L.dayKey();
      fresh.push(m);
    }
    if (fresh.length) {
      persist();
      for (const m of fresh) tell('medal', m.icon, 'وسام جديد: ' + m.name, m.desc, true);
    }
    return fresh;
  }
  function medalEl(m, locked) {
    const d = el('div', 'medal' + (locked ? ' locked' : '')), b = el('div', 'badge'), t = el('div');
    b.append(img(m.icon));
    t.append(el('b', null, m.name), el('span', null, m.desc));
    d.append(b, t);
    return d;
  }
  function buildMedals() {
    const box = $('medal-grid');
    box.textContent = '';
    let n = 0;
    for (const m of MEDALS) { const got = !!save.medals[m.id]; n += got; box.append(medalEl(m, !got)); }
    $('medal-count').textContent = fmt(n) + ' / ' + fmt(MEDALS.length);
  }
  let gtTimer = 0;
  // Medals, daily tasks, a promotion and pieces of the map can all come out of one battle: each waits for the one before it
  const news = [];
  let newsTimer = 0;
  function tell(sound, ...toast) {
    news.push([sound, toast]);
    if (!newsTimer) newsTimer = setTimeout(nextNews, 600);
  }
  function nextNews() {
    const n = news.shift();
    newsTimer = n ? setTimeout(nextNews, 2600) : 0;
    if (n) { gtoast(...n[1]); TB.audio.play(n[0]); }
  }
  function gtoast(icon, title, text, badge) {
    const t = $('gtoast');
    t.textContent = '';
    const holder = badge ? el('div', 'badge') : el('div');
    holder.append(img(icon));
    const body = el('div');
    body.append(el('b', null, title), el('div', null, text));
    t.append(holder, body);
    t.classList.add('show');
    clearTimeout(gtTimer);
    gtTimer = setTimeout(() => t.classList.remove('show'), 2400);
  }

  // ---------- playing a stage ----------
  function enterFullscreen() {
    const root = document.documentElement;
    if (document.fullscreenElement || !root.requestFullscreen) return;
    root.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
  }
  // The "turn the phone sideways" hint for two players on one phone shows for a few seconds only
  let rotateHint = false, rotateTimer = 0;
  $('rotate').addEventListener('pointerdown', e => { e.stopPropagation(); rotateHint = false; $('rotate').hidden = true; });
  // An unfinished battle is kept on the phone, so a call or a closed app doesn't lose it: when it pauses, and
  // every few seconds while it runs. One battle is kept; a finished one, or the start of another, clears it.
  const KEEP_EVERY = 10000;
  let keepT = 0, resuming = false;
  const keepable = () => screen === 'play' && !NET.active && !game.remote && run && run.mode !== 'tutorial' && game.state === 'play';
  function keepBattle() {
    keepT = 0;
    if (!keepable()) return;
    const data = TB.resume.pack(game);
    if (data) store.set('battle', { mode: run.mode, assist: run.assist || null, rush: run.rush || null, falcons: save.falcons, stage: game.stage.name, n: game.stage.n, wave: game.arena ? game.arena.wave : 0, data });
  }
  const dropBattle = () => { try { localStorage.removeItem('waha.battle'); } catch (e) { /* private mode */ } };
  function keptBattle() {
    const b = store.get('battle', null);
    return b && b.data && b.data.v === TB.resume.FORMAT ? b : null;
  }
  const battleName = b => (b.mode === 'rush' ? 'تحدي الزعماء، الزعيم ' + fmt((b.rush ? b.rush.i : 0) + 1) : b.mode === 'secret' ? 'المرحلة السرّية: ' + b.stage : b.mode === 'arena' ? 'ساحة الصمود' + (b.wave ? '، الموجة ' + fmt(b.wave) : '') : b.mode === 'daily' ? 'تحدي اليوم' : b.mode === 'custom' ? 'خريطتي' : b.mode === 'endless' ? 'الساحة ' + fmt(b.n - L.count) : 'المرحلة ' + fmt(b.n) + ': ' + b.stage);
  function resumeBattle() {
    const b = keptBattle();
    if (!b) { refreshMenu(); return; }
    if (b.mode === 'rush') playersWanted = b.rush.people;
    if (b.between) { run = { mode: 'rush', stage: L.rushStage(b.rush.i), rush: b.rush }; showRush(); return; }
    startStage({ mode: b.mode, assist: b.assist, stage: null, rush: b.rush || undefined }, { kept: b });
  }
  $('b-keep').onclick = resumeBattle;

  function startStage(p, extra) {
    extra = extra || {};
    tut = null;
    $('coach').hidden = true;
    $('field').classList.remove('coaching');
    coachOn(null);
    TB.audio.init();
    rotateHint = true;
    clearTimeout(rotateTimer);
    rotateTimer = setTimeout(() => { rotateHint = false; $('rotate').hidden = true; }, 6000);
    // the difficulty may have changed since the briefing or the last try
    if (!extra.remote && !extra.kept) p.stage = facing(p.stage, p.mode);
    applySettings();
    if (settings.full && touch && !standalone) enterFullscreen();
    // once: tell whoever still drives with the buttons that the car now turns any way
    if (settings.turn === 'free' && p.mode !== 'tutorial' && !store.get('tipTurn', false)) {
      store.set('tipTurn', true);
      setTimeout(() => gtoast(myTankIcon(), 'عربتك تدور في كل الاتجاهات', settings.move === 'pad' ? 'جرّب «عصا» من الإعدادات لتقودها بحرية أكبر' : 'ادفع مائلاً لتسير وتطلق بأي زاوية'), 1800);
    }
    run = p;
    myPid = extra.myPid || 0;
    names = extra.names || null;
    if (extra.kept) {
      try { TB.resume.unpack(game, extra.kept.data); } catch (e) {
        dropBattle(); goMenu();
        gtoast(ICON.lantern, 'تعذّر فتح المعركة', 'المعركة المحفوظة لم تعد صالحة');
        return;
      }
      p.stage = game.stage;
      playersWanted = game.people();
      // falcons bought or given since then join the battle
      game.falcons = Math.max(0, game.falcons + save.falcons - extra.kept.falcons);
    } else {
      // a duel can't be put away, so it leaves the battle kept from before alone
      if (!NET.active && p.mode !== 'duel') dropBattle();
      const alone = !NET.active && !extra.remote && p.mode !== 'tutorial', r = p.rush;
      const mates = !alone ? [] : p.rivals ? p.rivals : (r ? r.mate : mateWanted()) ? [{ name: MATE, order: settings.order }] : [];
      game.start({
        mates, carry: r ? r.carry : null,
        chest: alone && p.mode === 'campaign' && !save.pieces.includes(p.stage.n) ? p.stage.n : null,
        stage: p.stage, difficulty: extra.difficulty || (r && r.diff) || p.difficulty || settings.difficulty, players: extra.players || (r ? r.people : p.rivals ? 1 : playersWanted),
        upgrades: myGear(), playerUpgrades: extra.playerUpgrades, falcons: extra.falcons || save.falcons,
        paints: extra.skins || [save.skin || ''],
        vehicles: extra.vehicles || p.vehicles || [save.veh, save.veh2],
        assist: extra.remote ? null : p.assist || null,
      });
    }
    game.remote = !!extra.remote;
    game.logCells = hosting();
    vfx.mine = NET.active ? [myPid] : cardPids();
    hideOverlays();
    // a resumed battle stands still until the curtain opens
    resuming = !!extra.kept;
    paused = resuming;
    keepT = 0;
    resetPace();
    configureControls();
    resetInput();
    hud = {};
    buildPlayerChips();
    show('play');
    curtain();
    musicKey = '';
    musicFor('play');
  }
  function curtain() {
    const c = $('curtain'), st = game.stage;
    $('c-title').textContent = run.mode === 'rush' ? TB.consts.BOSSES[bossOf(st)].name : run.mode === 'daily' ? 'تحدي اليوم' : run.mode === 'custom' ? 'خريطتي' : st.name;
    $('c-sub').textContent = run.mode === 'rush' ? 'الزعيم ' + fmt(run.rush.i + 1) + ' من ' + fmt(L.rush.length) : L.REGIONS[st.region].name + ' · ' + L.MISSIONS[st.mission].name;
    $('banner').classList.remove('rise');
    c.classList.remove('open');
    c.hidden = false;
    clearTimeout(curtainTimer);
    curtainTimer = setTimeout(() => {
      c.classList.add('open');
      calibrate();
      if (resuming) { resuming = false; if (document.hidden) pause(true); else if (!open('pause')) paused = false; }
      else if (!game.remote) game.begin();
      curtainTimer = setTimeout(() => { c.hidden = true; }, 500);
    }, 1500);
  }
  function pause(on) {
    if (screen !== 'play' || game.state === 'ended' || open('result') || open('over')) return;
    // A guest can't stop the host's battle: the menu opens while the fight goes on
    if (!guest()) paused = on;
    $('pause').hidden = !on;
    resetInput();
    $('b-restart').hidden = guest();
    $('b-pset').hidden = guest();
    $('b-resume').textContent = guest() ? 'عُد إلى المعركة' : 'أكمل المعركة';
    $('b-quit').textContent = guest() ? 'اخرج من الغرفة' : hosting() ? 'عُد إلى الغرفة' : toMenu() ? 'الخروج إلى القائمة' : 'الخروج إلى الرحلة';
    $('b-restart').textContent = run.mode === 'rush' ? 'من الزعيم الأول' : run.mode === 'duel' ? 'أعد المبارزة' : 'أعد المرحلة';
    if (hosting()) NET.setPause(on);
    if (on) {
      keepBattle();
      TB.audio.play('pause');
      if (!guest()) { TB.audio.engine('off'); TB.audio.stopMusic(); musicKey = ''; }
      $('pause-info').textContent = guest() ? 'المعركة مستمرة عند أصدقائك' : game.stage.name + '، النقاط ' + fmt(game.score);
    } else {
      calibrate();
      if (!guest()) musicFor('play');
    }
  }
  function remotePause(on) {
    if (screen !== 'play') return;
    if (on) {
      $('pause').hidden = false;
      $('b-restart').hidden = true; $('b-pset').hidden = true; $('b-resume').hidden = true;
      $('b-quit').textContent = 'اخرج من الغرفة';
      $('pause-info').textContent = 'أوقف المضيف المعركة مؤقتاً…';
    } else {
      $('pause').hidden = true; $('b-resume').hidden = false;
    }
  }
  $('b-pause').onclick = () => pause(true);
  $('b-resume').onclick = () => pause(false);
  $('b-restart').onclick = again;
  $('b-pset').onclick = openSettings;
  $('b-quit').onclick = () => (guest() ? NET.leave(false) : quitBattle());

  function dyingBanner(data) {
    const why = { well: 'سقط البئر!', lives: 'نفدت الدبابات!', camels: 'ضاعت القافلة!', skins: 'سُرقت القِرَب!', prisoners: 'ضاع الأسرى!', vip: 'أُصيبت عربة القائد!', loot: 'هربت الغنيمة!' }[data.reason] || '';
    $('banner').textContent = why;
    $('banner').classList.add('rise');
    TB.audio.engine('off');
  }
  const powerupToast = type => { if (TOAST[type]) toast(TOAST[type], ICON.pu[type]); };
  function onGameEvent(name, data) {
    if (hosting() && ['dying', 'toast', 'powerup'].includes(name)) NET.capture(name, data);
    if (['dying', 'gameover', 'clear'].includes(name) && !NET.active) dropBattle();
    if (name === 'dying') dyingBanner(data);
    else if (name === 'gameover' || name === 'clear') {
      if (hosting()) { data.online = true; NET.hostEnd(data); }
      if (name === 'gameover') setTimeout(() => showOver(data), 250); else setTimeout(() => showResult(data), 150);
    } else if (name === 'powerup') { powerupToast(data); if (tut) tut.picked = true; }
    else if (name === 'toast') toast(data);
    else if (name === 'frag' || name === 'capture' || name === 'flagtaken' || name === 'flagback' || name === 'flagdrop' || name === 'hill' || name === 'hillnear') {
      const text = name === 'hill' ? nameOf(data.pid) + ' يسيطر على البئر!' : name === 'hillnear' ? nameOf(data.pid) + ' على بعد عشر ثوانٍ من الفوز!'
        : name === 'frag' ? nameOf(data.by) + ' أصاب ' + nameOf(data.victim) + '!'
        : name === 'capture' ? nameOf(data.pid) + ' خطف الراية! ' + TEAM_NAMES[data.team] + ' ' + fmt(data.caps[data.team])
          : name === 'flagtaken' ? nameOf(data.pid) + ' أخذ راية ' + TEAM_NAMES[data.team]
            : name === 'flagback' ? 'عادت راية ' + TEAM_NAMES[data.team] + ' إلى قاعدتها' : nameOf(data.pid) + ' أسقط الراية';
      toast(text);
      if (hosting()) NET.capture('toast', text);
    } else if (name === 'duelend') {
      if (hosting()) NET.hostEnd(data);
      if (run.rivals) { data.bots = true; data.difficulty = game.difficulty; }
      setTimeout(() => showDuel(data), 150);
    } else if (name === 'rescued') {
      const text = nameOf(data.from) + ' أعطى ' + nameOf(data.to) + ' عربة!';
      toast(text);
      if (hosting()) NET.capture('toast', text);
    } else if (name === 'chest') foundPiece(data.n);
    else if (name === 'foe') {
      const tip = { 5: 'أصبه من جنبه أو من خلفه، فترسه يصدّ ما أمامه', 6: 'يضيف درعاً لرفاقه، فدمّره أولاً', 7: 'إذا صار خطّه الأحمر أصفر فتحرّك فوراً' }[data.kind], foe = TB.consts.ENEMY[data.kind];
      if (tip && !save.met.includes(data.kind)) { save.met.push(data.kind); persist(); gtoast(V('vehicle:' + foe.design + ':enemy'), 'عدو جديد: ' + foe.name, tip); }
    }
    else if (name === 'falcons') {
      if (data.pid === myPid) { save.falcons = data.n; persist(); }
      else if (hosting()) NET.capture('falcons', data);
    }
  }
  // A guest gets the end of the battle from the host
  function remoteEnd(r) {
    if (r.duel) { showDuel(r); return; }
    if (r.won) showResult(r); else { TB.audio.play('over'); showOver(r); }
  }

  function bank(r) {
    const before = myRank();
    r.xpGained = P.xpFor(r);
    save.xp += r.xpGained;
    const after = myRank();
    r.promoted = after.index > before.index ? after : null;
    save.dirhams += r.coins;
    save.stats.kills += (r.stats.kills || []).reduce((a, b) => a + b, 0);
    save.stats.towers += r.stats.towers;
    save.stats.falcon += r.stats.falconUses;
    save.stats.bosses += r.stats.boss;
    save.stats.furies = (save.stats.furies || 0) + (r.stats.furies || 0);
    save.stats.crates = (save.stats.crates || 0) + (r.stats.crates || 0);
    save.stats.elites = (save.stats.elites || 0) + (r.stats.eliteKills || 0);
    save.stats.fooled = (save.stats.fooled || 0) + (r.stats.fooled || 0);
    save.stats.pearls = (save.stats.pearls || 0) + (r.stats.pearls || 0);
    save.stats.built = (save.stats.built || 0) + (r.stats.built || 0);
    const mine = game.players[myPid] && game.players[myPid].veh;
    if (!Array.isArray(save.stats.vehs)) save.stats.vehs = [];
    if (mine && !save.stats.vehs.includes(mine)) save.stats.vehs.push(mine);
    if (r.won && run.mode !== 'rush' && r.bossType && r.stats.boss && !save.stats.bossTypes.includes(r.bossType)) save.stats.bossTypes.push(r.bossType);
    if (r.won && r.mate && !r.duel) save.stats.mated = (save.stats.mated || 0) + 1;
    if (run.mode === 'daily' && !save.stats.daily.includes(r.stage.daily)) save.stats.daily.push(r.stage.daily);
    save.stats.banks = (save.stats.banks || 0) + (r.stats.banks || 0);
    save.stats.wardens = (save.stats.wardens || 0) + ((r.stats.kills || [])[5] || 0);
    countQuests(r);
  }

  // A duel's results: the winner, everyone's hits (and flags), and what I earned
  function showDuel(r) {
    if (screen !== 'play') return;
    TB.audio.engine('off'); TB.audio.stopMusic(); musicKey = '';
    const me = r.ranking.find(x => x.pid === myPid) || { kills: 0, caps: 0, hold: 0 };
    const iWon = !!r.winner && (r.winner.pid === myPid || (r.winner.team != null && (myPid & 1) === r.winner.team));
    Object.assign(r, { myKills: me.kills, iWon, coins: 20 + me.kills * 10 + me.caps * 15 + Math.floor((me.hold || 0) / 2) + (iWon ? 40 : 0), online: !r.bots });
    // against the phone the rewards are smaller, and the medals for friends stay for friends
    if (r.bots) r.coins = Math.round(r.coins * { easy: 0.3, normal: 0.5, hard: 0.7, nightmare: 0.9 }[r.difficulty]);
    if (r.duel === 'hill' && iWon && !r.bots) save.stats.hills = (save.stats.hills || 0) + 1;
    bank(r);
    if (!r.bots) {
      save.stats.duels = (save.stats.duels || 0) + (iWon ? 1 : 0);
      save.stats.flags = (save.stats.flags || 0) + me.caps;
    }
    persist();
    const fresh = checkMedals(r);
    r.freshMedals = fresh;
    lastResult = r;
    $('r-title').textContent = !r.winner ? 'تعادل!' : r.winner.team != null ? 'فاز ' + TEAM_NAMES[r.winner.team] + '!' : r.winner.pid === myPid ? 'فزت بالمبارزة!' : 'فاز ' + nameOf(r.winner.pid) + '!';
    $('r-why').textContent = L.MISSIONS[r.duel].name + (r.duel === 'flag' ? ' · ' + TEAM_NAMES[0] + ' ' + fmt(r.caps[0]) + ' – ' + fmt(r.caps[1]) + ' ' + TEAM_NAMES[1] : '');
    $('r-score').textContent = r.duel === 'hill' ? '⌂ ' + fmt(me.hold || 0) + ' ث' : '⚔ ' + fmt(me.kills);
    document.querySelector('#result .result-stars').hidden = true;
    const box = $('r-rank');
    box.textContent = '';
    const order = r.ranking.slice().sort((a, b) => {
      const wa = r.winner && (r.winner.pid === a.pid || (r.winner.team != null && (a.pid & 1) === r.winner.team)) ? 1 : 0;
      const wb = r.winner && (r.winner.pid === b.pid || (r.winner.team != null && (b.pid & 1) === r.winner.team)) ? 1 : 0;
      return wb - wa || (b.hold || 0) - (a.hold || 0) || b.caps - a.caps || b.kills - a.kills || b.lives - a.lives;
    });
    order.forEach((x, i) => {
      const won = r.winner && (r.winner.pid === x.pid || (r.winner.team != null && (x.pid & 1) === r.winner.team));
      const row = el('div', 'rk' + (won ? ' win' : ''));
      row.append(el('b', null, fmt(i + 1)), img(vehIcon(game.players[x.pid] && game.players[x.pid].veh, game.paletteOf(x.pid))), el('span', null, x.pid === myPid ? 'أنت' : nameOf(x.pid)),
        el('small', null, (r.duel === 'hill' ? 'البئر ' + fmt(x.hold || 0) + ' ث، ' : '') + '⚔ ' + fmt(x.kills) + (r.duel === 'flag' ? '، رايات ' + fmt(x.caps) : '')));
      box.append(row);
    });
    box.hidden = false;
    const earned = $('r-earned');
    earned.textContent = '';
    const coins = el('span', 'pill'); coins.append(el('i', 'coin'), document.createTextNode('+' + fmt(r.coins) + ' درهم'));
    earned.append(coins);
    const medals = $('r-medals');
    medals.textContent = '';
    for (const m of fresh) medals.append(medalEl(m, false));
    showXP('r-xp', r);
    $('r-next').hidden = true;
    $('r-retry').hidden = guest();
    $('r-retry').textContent = 'مبارزة أخرى';
    $('r-map').textContent = guest() ? 'اخرج من الغرفة' : r.bots ? 'القائمة' : 'عُد إلى الغرفة';
    $('r-share').hidden = !iWon;
    $('result').hidden = false;
    TB.audio.play(iWon ? 'clear' : 'pause');
  }

  async function showResult(r) {
    if (screen !== 'play') return;
    if (run.mode === 'rush') { rushWon(r); return; }
    document.querySelector('#result .result-stars').hidden = false;
    $('r-rank').hidden = true;
    $('r-retry').textContent = 'أعد المرحلة';
    TB.audio.engine('off');
    TB.audio.stopMusic(); musicKey = '';
    const n = r.stage.n, mode = run.mode;
    // A guest played the host's stage: it earns dirhams and medals, not a place on its own journey
    if (mode === 'campaign' && !NET.active) delete save.fails[n];
    if ((mode === 'campaign' || mode === 'endless') && !guest()) {
      save.stars[n] = Math.max(save.stars[n] || 0, r.stars);
      save.best[n] = Math.max(save.best[n] || 0, r.score);
      save.unlocked = Math.max(save.unlocked, n + 1);
      if (game.difficulty === 'nightmare') save.dark[n] = 1;
    }
    let treasure = 0;
    if (mode === 'secret') {
      const k = r.stage.secret - 1;
      if (!save.secret[k]) { treasure = r.stage.reward; r.coins += treasure; }
      save.secret[k] = Math.max(save.secret[k] || 0, r.stars);
    }
    if (mode === 'daily' && !guest()) save.dailyBest[r.stage.daily] = Math.max(save.dailyBest[r.stage.daily] || 0, r.score);
    bank(r);
    persist();
    const fresh = checkMedals(r);
    r.freshMedals = fresh;
    lastResult = r;
    showXP('r-xp', r);
    $('r-share').hidden = !!r.duel;
    $('r-title').textContent = mode !== 'campaign' ? 'انتصار!' : n === L.count ? 'اكتمل الجزء الرابع! أنت سيّد النحاس' : n === L.chapter4[0] - 1 ? 'اكتمل الجزء الثالث! أنت سيّد اللؤلؤ' : n === L.chapter3[0] - 1 ? 'اكتمل الجزء الثاني! أنت سيّد السبخة' : n === L.chapter2[0] - 1 ? 'اكتملت الرحلة! أنت بطل الواحة' : 'انتصار!';
    const perfect = r.mission === 'escort' ? 'القافلة كاملة' : r.mission === 'collect' ? 'كل القِرَب' : 'البئر سليم';
    const noLoss = r.stats.deaths === 0, mastered = r.stars - 1 - (noLoss ? 1 : 0) > 0;
    $('r-why').textContent = '★ الفوز · ' + (noLoss ? '★' : '☆') + ' دون خسارة دبابة · ' + (mastered ? '★' : '☆') + ' ' + perfect;
    $('r-score').textContent = fmt(r.score);
    if (treasure) $('r-title').textContent = 'وجدت الكنز! ' + fmt(treasure) + ' درهم';
    const earned = $('r-earned');
    earned.textContent = '';
    const coins = el('span', 'pill'); coins.append(el('i', 'coin'), document.createTextNode('+' + fmt(r.coins) + ' درهم'));
    earned.append(coins);
    if (r.stats.chest) { const c = el('span', 'pill'); c.append(img(V('treasure'), 'mini'), document.createTextNode('قطعة خريطة')); earned.append(c); }
    const box = $('r-medals');
    box.textContent = '';
    for (const m of fresh) box.append(medalEl(m, false));
    const lesson = mode === 'tutorial';
    if (lesson) {
      save.tutorial = 'done'; persist();
      $('coach').hidden = true;
      $('r-title').textContent = 'أحسنت يا حارس!';
      $('r-why').textContent = 'أنهيت الدرس، وأنت جاهز لحماية الواحة.';
    }
    const next = (mode === 'campaign' || mode === 'endless' || lesson) && !guest();
    $('r-next').hidden = !next;
    $('r-retry').hidden = guest();
    $('r-next').textContent = lesson ? 'ابدأ الرحلة' : mode === 'campaign' && n === L.count ? 'إلى ما بعد الرحلة' : mode === 'campaign' && n === L.chapter2[0] - 1 ? 'إلى الجزء الثاني' : mode === 'campaign' && n === L.chapter3[0] - 1 ? 'إلى الجزء الثالث' : mode === 'campaign' && n === L.chapter4[0] - 1 ? 'إلى الجزء الرابع' : 'المرحلة التالية';
    $('r-map').textContent = guest() ? 'اخرج من الغرفة' : hosting() ? 'عُد إلى الغرفة' : mode === 'custom' ? 'المصمّم' : mode === 'daily' || lesson ? 'القائمة' : 'الرحلة';
    if (guest()) $('r-why').textContent += ' · بانتظار المضيف ليختار ما بعدها';
    const stars = [...document.querySelectorAll('#result .result-stars .star')];
    stars.forEach(s => s.classList.remove('on'));
    $('result').hidden = false;
    for (const old of $('result').querySelectorAll('.confetti')) old.remove();
    setTimeout(() => confetti($('result').querySelector('.card')), 180);
    countUp($('r-score'), r.score, 900);
    for (let i = 0; i < r.stars; i++) { await wait(320); if (lastResult !== r || !open('result')) return; stars[i].classList.add('on'); TB.audio.play('coin'); }
  }
  // Experience from the battle, the rank bar, and a word when it brings a promotion
  let lastResult = null;
  function showXP(id, r) {
    const box = $(id);
    box.textContent = '';
    if (!r.xpGained) return;
    const rank = myRank(), bar = el('div', 'bar'), fill = el('i');
    bar.append(fill);
    box.append(img(V('rank:' + rank.index)), el('span', null, '+' + fmt(r.xpGained) + ' خبرة'), bar);
    fill.style.width = '0%';
    setTimeout(() => { fill.style.width = Math.round(rank.progress * 100) + '%'; }, 60);
    if (r.promoted) tell('medal', V('rank:' + r.promoted.index), 'ترقية! أنت الآن ' + r.promoted.name, 'واصل القتال لتبلغ رتبة أعلى', true);
  }
  const myPaint = () => (save.skin && S.SKINS[save.skin] ? 'sk_' + save.skin : 'p1');
  const myTankIcon = () => vehIcon(save.veh, myPaint());
  function stageLabel(st, mode) {
    return mode === 'secret' ? st.name : mode === 'daily' ? 'تحدي اليوم' : mode === 'custom' ? 'خريطتي' : mode === 'endless' ? 'الساحة ' + fmt(st.n - L.count) : 'المرحلة ' + fmt(st.n) + ': ' + st.name;
  }
  $('r-share').onclick = async () => {
    const r = lastResult;
    if (!r) return;
    const st = r.stage, rank = myRank();
    if (r.duel) {
      const canvas = await TB.share.card({
        title: $('r-title').textContent, sub: L.MISSIONS[r.duel].name + (r.bots ? ' · ' + DIFF_NAME[r.difficulty] : ' · مع أصدقائي'), stars: null, score: '⚔ ' + fmt(r.myKills) + ' إصابات',
        name: settings.name || 'حارس', rank: rank.name, rankIcon: V('rank:' + rank.index), tankIcon: myTankIcon(), medals: (r.freshMedals || []).map(m => m.icon),
      });
      showCard(canvas, 'انتصرت في مبارزة «حُرّاس الواحة»! تعال نتبارز: ' + TB.share.SITE);
      return;
    }
    const canvas = await TB.share.card({
      title: r.rushTime ? 'قاهر الزعماء!' : 'انتصار!', sub: r.rushTime ? 'هزمت الزعماء العشرة · ' + DIFF_NAME[r.difficulty] : stageLabel(st, run.mode), stars: r.rushTime ? null : r.stars, score: r.rushTime ? clock(r.rushTime) : fmt(r.score) + ' نقطة',
      extra: L.REGIONS[st.region].name + ' · ' + L.MISSIONS[st.mission].name + (r.online ? ' · مع أصدقائي' : ''),
      name: settings.name || 'حارس', rank: rank.name, rankIcon: V('rank:' + rank.index), tankIcon: myTankIcon(),
      medals: (r.freshMedals || []).map(m => m.icon),
    });
    showCard(canvas, 'انتصرت في «حُرّاس الواحة»! العبها معي: ' + TB.share.SITE);
  };
  function showCard(canvas, text) {
    const url = canvas.toDataURL('image/png');
    $('card-img').src = url;
    $('card-save').href = url;
    $('card-save').hidden = isApp;
    $('card-share').hidden = !isApp && typeof navigator.canShare !== 'function';
    $('card-share').onclick = async () => {
      if (!(await TB.share.image(canvas, text))) gtoast(ICON.star, 'احفظ الصورة', 'ثم أرسلها لأصدقائك من معرض الصور');
    };
    $('cardbox').hidden = false;
  }
  $('card-close').onclick = () => { $('cardbox').hidden = true; };

  const backFromBattle = () => {
    if (guest()) NET.leave(false);
    else if (hosting()) goJourney();
    else if (run.mode === 'custom') { hideOverlays(); game.state = 'idle'; show('editor'); }
    else if (run.mode === 'daily' || run.mode === 'tutorial' || toMenu()) goMenu();
    else goJourney();
  };
  // After the final battle is won, the epilogue plays once before anything else
  const afterFinal = then => {
    const won = run && run.mode === 'campaign' && run.stage.epilogue && lastResult && lastResult.stage === run.stage && !guest();
    if (won && !save.scenes.includes(run.stage.epilogue)) { $('result').hidden = true; playScene(run.stage.epilogue, then); } else then();
  };
  $('r-next').onclick = () => afterFinal(() => { const n = run.stage.n + 1; $('result').hidden = true; if (run.mode === 'tutorial') buildJourney(); openBrief(L.get(n), n > L.count ? 'endless' : 'campaign'); });
  $('r-retry').onclick = () => (run.stage.duel && !run.rivals ? NET.hostStart(NET.arenaRun(run.stage.duel)) : again());
  $('r-map').onclick = () => afterFinal(backFromBattle);

  function showOver(r) {
    if (screen !== 'play') return;
    TB.audio.stopMusic(); musicKey = '';
    TB.audio.play('over');
    bank(r);
    persist();
    checkMedals(r);
    showXP('o-xp', r);
    $('o-reason').textContent = { well: 'سقط البئر في يد العقارب.', lives: NET.active ? 'نفدت دباباتكم.' : 'نفدت دباباتك.', camels: 'لم تصل القافلة.', skins: 'سرق العقارب القِرَب.',
      prisoners: 'لم يبقَ من الأسرى ما يكفي.', vip: 'أُصيبت عربة القائد سالم.', loot: 'هرب العقارب بالغنيمة.' }[r.reason] || '';
    $('o-score').textContent = fmt(r.score);
    const arena = r.waves != null;
    $('o-title').textContent = arena ? 'انتهت ساحة الصمود' : 'خسرنا هذه الجولة';
    if (run.mode === 'rush') rushLost();
    if (arena) {
      const record = !guest() && r.waves > (save.arenaBest || 0) && r.waves > 0;
      if (!guest()) { save.arenaBest = Math.max(save.arenaBest || 0, r.waves); persist(); }
      $('o-reason').textContent = (r.waves ? (NET.active || r.players > 1 ? 'صمدتم ' : 'صمدت ') + fmt(r.waves) + ' ' + (r.waves > 2 && r.waves < 11 ? 'موجات' : 'موجة') : 'سقطت الواحة في الموجة الأولى') +
        (record ? ' · رقم قياسي جديد!' : save.arenaBest ? '، أطول صمود: ' + fmt(save.arenaBest) : '');
    }
    const earned = $('o-earned');
    earned.textContent = '';
    const coins = el('span', 'pill'); coins.append(el('i', 'coin'), document.createTextNode('+' + fmt(r.coins) + ' درهم'));
    if (r.coins > 0) earned.append(coins);
    const TIPS = [
      'اشترِ من السوق درعاً أقوى أو صقراً قبل أن تعود.', 'قِربة الماء ترمّم البئر، والبنّاء يحيطه بالحجر.', 'ابقَ قريباً من البئر حين يكثر الأعداء.',
      'الدائرة الحمراء تعني قذيفة مدفعية قادمة: ابتعد عنها.', 'الصقر يدمّر أقرب ثلاثة أعداء دفعة واحدة.', 'جرّب الصعوبة «سهل» من الإعدادات.',
      ...(r.mission === 'rescue' ? ['قُد الأسرى في طريق آمن؛ رصاص العقارب يصيبهم.', 'إذا سقطت دبابتك توقّف الأسير مكانه حتى يأتيه أحد.'] : []),
      ...(r.mission === 'vip' ? ['امشِ أمام عربة القائد ونظّف الطريق قبل أن تصلها.', 'قِربة الماء تصلح عربة القائد.'] : []),
      ...(r.mission === 'boss' && r.bossType === 'king' ? ['حين يرتجف ملك العقارب ابتعد عن خطّه؛ سيندفع بعد لحظة.'] : []),
      ...(r.mission === 'boss' && r.bossType === 'titan' ? ['أطلق على المارد من الفراغ بين صفائحه، فالصفيحة تردّ القذيفة.', 'حين يثبت خط المارد ويلمع ابتعد عنه فوراً، وانتبه لانعكاسه في المرايا.'] : []),
      ...(r.mission === 'boss' && r.bossType === 'ship' ? ['السفينة تطلق جانباً فقط: هاجمها من مستوى مختلف ثم انعطف نحوها.'] : []),
    ];
    $('o-tip').textContent = 'نصيحة: ' + TIPS[Math.floor(Math.random() * TIPS.length)];
    if (run.mode === 'campaign' && !NET.active && r.stage && r.stage.n) {
      const n = r.stage.n, fails = save.fails[n] = (save.fails[n] || 0) + 1;
      persist();
      if (fails >= 3) $('o-tip').textContent = 'القائد سالم: «لا تيأس! في المحاولة القادمة خذ مني درعاً إضافياً أو صقراً مجانياً.»';
    }
    $('o-map').textContent = guest() ? 'اخرج من الغرفة' : hosting() ? 'عُد إلى الغرفة' : run.mode === 'custom' ? 'المصمّم' : toMenu() ? 'القائمة' : 'الرحلة';
    $('o-retry').hidden = guest();
    $('o-souq').hidden = NET.active;
    if (guest()) $('o-tip').textContent = 'بانتظار المضيف ليبدأ جولة جديدة…';
    $('over').hidden = false;
  }
  $('o-retry').onclick = again;
  $('o-souq').onclick = () => { hideOverlays(); game.state = 'idle'; buildSouq(); show('souq'); };
  $('o-map').onclick = backFromBattle;

  let toastTimer = 0;
  function toast(text, icon) {
    const t = $('toast');
    t.textContent = '';
    if (icon) t.append(img(icon));
    t.append(el('span', null, text));
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 1900);
  }

  // ---------- a word to the companion ----------
  const orderOf = pl => (pl.ai.order === 'guard' && !TB.mate.canGuard(game) ? 'follow' : pl.ai.order);
  const orderName = o => (o === 'follow' ? 'اتبعني' : o === 'attack' ? 'هاجم' : game.mission === 'escort' ? 'احمِ القافلة' : game.mission === 'vip' ? 'احمِ القائد' : 'احمِ البئر');
  function nextOrder() {
    const mate = mateIn();
    if (!mate || paused || game.state !== 'play') return;
    const list = TB.mate.ORDERS.filter(o => o !== 'guard' || TB.mate.canGuard(game)), o = list[(list.indexOf(orderOf(mate)) + 1) % list.length];
    if (!game.giveOrder(o)) return;
    settings.order = o;
    store.set('settings', settings);
    vibrate(15);
  }
  $('b-order').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); TB.audio.init(); nextOrder(); });

  // ---------- leaving and trying again ----------
  const toMenu = () => !!run && (run.mode === 'rush' || run.mode === 'duel');
  const quitBattle = () => (toMenu() && !NET.active ? goMenu() : goJourney());
  function again() {
    if (hosting()) NET.hostStart(run);
    else if (run.mode === 'rush') newRush(run.rush);
    else if (run.mode === 'duel' && open('result')) startDuel();
    else startStage(run);
  }

  // ---------- duels against the phone ----------
  const RIVALS = ['ذيب', 'عاصف', 'برق'];
  const duelSet = () => Object.assign({ mode: 'duel', n: '2', diff: settings.difficulty }, settings.duel);
  function openDuel() {
    const d = duelSet();
    if (d.diff === 'nightmare' && !nightmareOpen()) d.diff = 'normal';
    if (d.mode === 'flag' && d.n === '2') d.n = '3';
    settings.duel = d;
    for (const [id, key] of [['du-mode', 'mode'], ['du-n', 'n'], ['du-diff', 'diff']]) {
      for (const b of $(id).children) {
        b.setAttribute('aria-pressed', String(b.dataset.v === d[key]));
        b.onclick = () => { settings.duel = Object.assign(duelSet(), { [key]: b.dataset.v }); store.set('settings', settings); openDuel(); };
      }
    }
    const flag = d.mode === 'flag';
    for (const b of $('du-n').children) { b.hidden = flag && b.dataset.v === '2'; b.textContent = flag ? (b.dataset.v === '1' ? '١ ضد ١' : '٢ ضد ٢') : { 1: 'خصم واحد', 2: 'خصمان', 3: 'ثلاثة' }[b.dataset.v]; }
    if (settings.digits === 'latin' && flag) for (const b of $('du-n').children) b.textContent = b.dataset.v === '1' ? '1 ضد 1' : '2 ضد 2';
    $('du-dark').hidden = !nightmareOpen();
    $('du-say').textContent = { duel: 'لكل واحد ثلاث عربات. آخر من يبقى في الساحة يفوز.', flag: 'خذ راية الخصم وعُد بها إلى قاعدتك ثلاث مرات.' + (d.n === '3' ? ' سند يلعب في فريقك.' : ''), hill: 'قف وحدك عند البئر. من يجمع دقيقة كاملة يفوز.' }[d.mode];
    const box = $('du-veh');
    box.textContent = '';
    box.append(vehRow('عربتك', save.veh, [], myPaint(), v => { save.veh = v; if (save.veh2 === v) save.veh2 = v === 'gazelle' ? 'guard' : 'gazelle'; persist(); openDuel(); }));
    $('duelbox').hidden = false;
  }
  function startDuel() {
    const d = duelSet(), n = +d.n, others = VEH_ORDER.filter(v => v !== save.veh).sort(() => Math.random() - 0.5), skill = TB.mate.SKILL[d.diff];
    const rivals = Array.from({ length: n }, (_, i) => ({ name: RIVALS[i], skill }));
    // in teams of two the seats go by turns: mine, theirs, my companion's, theirs
    if (d.mode === 'flag' && n === 3) { rivals[2] = rivals[1]; rivals[1] = { name: MATE, skill: 0.6 }; }
    startStage({ mode: 'duel', stage: L.arena(d.mode, 1 + Math.floor(Math.random() * 1e6)), rivals, difficulty: d.diff, vehicles: [save.veh].concat(others) });
  }
  $('du-go').onclick = () => { $('duelbox').hidden = true; startDuel(); };
  $('du-back').onclick = () => { $('duelbox').hidden = true; };
  $('duelbox').addEventListener('click', e => { if (e.target === $('duelbox')) $('duelbox').hidden = true; });

  // ---------- the bosses one after another ----------
  const RUSH_CARDS = TB.consts.CARD_ORDER.filter(id => id !== 'falcon' && id !== 'coins');
  // who plays, what they drive and how hard it is stay the same from the first boss to the last
  function newRush(was) {
    const people = was ? was.people : playersWanted, mate = was ? was.mate : mateWanted();
    startStage({ mode: 'rush', stage: L.rushStage(0), vehicles: [save.veh, save.veh2], rush: { i: 0, time: 0, coins: 0, carry: null, people, mate, diff: settings.difficulty, offers: null, picks: [] } });
  }
  function rushWon(r) {
    TB.audio.engine('off'); TB.audio.stopMusic(); musicKey = '';
    const q = run.rush, last = q.i + 1 >= L.rush.length;
    q.time += Math.round(game.t / 60);
    r.coins = Math.round(r.coins / 2) + (last ? { easy: 300, normal: 500, hard: 800, nightmare: 1200 }[q.diff] : 0);
    q.coins += r.coins;
    save.rush.far[q.diff] = Math.max(save.rush.far[q.diff] || 0, q.i + 1);
    bank(r);
    if (last) {
      const old = save.rush.best[q.diff], record = !old || q.time < old;
      if (record) save.rush.best[q.diff] = q.time;
      persist();
      const fresh = checkMedals(r);
      r.freshMedals = fresh; r.rushTime = q.time; lastResult = r;
      document.querySelector('#result .result-stars').hidden = true;
      $('r-rank').hidden = true;
      $('r-title').textContent = 'هزمت الزعماء العشرة!';
      $('r-why').textContent = DIFF_NAME[q.diff] + '، ' + (record ? 'أفضل زمن لك!' : 'أفضل زمن: ' + clock(old));
      $('r-score').textContent = clock(q.time);
      const earned = $('r-earned'), coins = el('span', 'pill'); earned.textContent = '';
      coins.append(el('i', 'coin'), document.createTextNode('+' + fmt(q.coins) + ' درهم')); earned.append(coins);
      $('r-medals').textContent = '';
      for (const m of fresh) $('r-medals').append(medalEl(m, false));
      showXP('r-xp', r);
      $('r-share').hidden = false; $('r-next').hidden = true; $('r-retry').hidden = false;
      $('r-retry').textContent = 'من الزعيم الأول'; $('r-map').textContent = 'القائمة';
      $('result').hidden = false;
      TB.audio.play('clear');
      setTimeout(() => confetti($('result').querySelector('.card')), 180);
      return;
    }
    q.carry = game.carryOut();
    q.i++;
    // whoever fell in the last battle comes back with one car; the companion takes a card by itself
    q.offers = q.carry.players.map(pl => {
      pl.lives = Math.max(1, pl.lives);
      return RUSH_CARDS.filter(id => (pl.mods[id] || 0) < TB.consts.CARDS[id].max).sort(() => Math.random() - 0.5).slice(0, 3);
    });
    q.picks = [];
    if (q.mate) rushPick(q.people, q.offers[q.people][0]);
    persist();
    checkMedals(r);
    keepRush();
    showRush();
  }
  // between two bosses there is no battle to pack: only the run itself is kept
  const keepRush = () => store.set('battle', { mode: 'rush', between: true, rush: run.rush, n: 0, data: { v: TB.resume.FORMAT } });
  function rushPick(pid, id) {
    const q = run.rush, pl = q.carry.players[pid];
    if (!pl || q.picks[pid] || !q.offers[pid].includes(id)) return;
    q.picks[pid] = id;
    pl.mods[id] = (pl.mods[id] || 0) + 1;
    if (id === 'life') pl.lives++;
    if (id === 'ammo') for (const w in pl.ammo) pl.ammo[w]++;
  }
  function showRush() {
    const q = run.rush, st = L.rushStage(q.i), names2 = TB.consts.BOSSES;
    $('ru-title').textContent = 'سقط ' + names2[bossOf(L.rushStage(q.i - 1))].name + '!';
    $('ru-info').textContent = 'هزمت ' + fmt(q.i) + ' من ' + fmt(L.rush.length) + '، الزمن ' + clock(q.time);
    const row = $('ru-row');
    row.textContent = '';
    L.rush.forEach((n, i) => { const d = el('div', 'rb' + (i < q.i ? ' done' : i === q.i ? ' next' : '')); d.append(img(ICON.bosses[bossOf(L.get(n))] || ICON.boss)); row.append(d); });
    $('ru-next').textContent = 'التالي: ' + names2[bossOf(st)].name;
    const rows = $('ru-cards');
    rows.textContent = '';
    for (let pid = 0; pid < q.people; pid++) {
      const picked = q.picks[pid], line = el('div', 'card-row' + (picked ? ' done' : ''));
      if (q.people > 1) { const who = el('span', 'who', 'اللاعب ' + fmt(pid + 1)); who.style.color = PLAYER_COLORS[pid]; line.append(who); }
      for (const id of q.offers[pid]) {
        const c = CARDS[id], b = el('button', 'acard' + (picked === id ? ' picked' : ''));
        b.append(img(CARD_ICON[id] || ICON.star), el('b', null, c.name), el('small', null, c.desc.replace('كل موجة', 'كل معركة')));
        b.onclick = () => { if (q.picks[pid]) return; TB.audio.init(); TB.audio.play('coin'); vibrate(20); rushPick(pid, id); keepRush(); showRush(); };
        line.append(b);
      }
      rows.append(line);
    }
    const ready = Array.from({ length: q.people }, (_, i) => q.picks[i]).every(Boolean);
    $('ru-go').disabled = !ready;
    $('ru-go').textContent = ready ? 'إلى الزعيم التالي' : q.people > 1 ? 'كل واحد يختار بطاقة' : 'اختر بطاقة';
    $('rushbox').hidden = false;
  }
  $('ru-go').onclick = () => { $('rushbox').hidden = true; startStage({ mode: 'rush', stage: L.rushStage(run.rush.i), rush: run.rush, vehicles: [save.veh, save.veh2] }); };
  $('ru-back').onclick = () => goMenu();
  function rushLost() {
    const q = run.rush, far = save.rush.far[q.diff] || 0;
    $('o-title').textContent = 'انتهى تحدي الزعماء';
    $('o-reason').textContent = q.i ? 'هزمت ' + fmt(q.i) + ' من ' + fmt(L.rush.length) + '، أبعد ما وصلت: ' + fmt(far) : 'غلبك الزعيم الأول هذه المرة';
  }

  // ---------- the treasure map ----------
  function foundPiece(n) {
    if (!n || save.pieces.includes(n)) return;
    const before = save.pieces.length;
    save.pieces.push(n);
    persist();
    const got = before + 1, k = L.secrets.findIndex(s => s.need === got), next = L.secrets.find(s => s.need > got);
    if (k >= 0) gtoast(V('treasure'), 'انفتحت مرحلة سرّية!', L.secrets[k].name + ' تنتظرك في شاشة الرحلة', true);
    else gtoast(V('treasure'), 'قطعة من خريطة الكنوز!', PIECE_WORD(got) + ' معك' + (next ? '، والسرّ التالي عند ' + fmt(next.need) : ''));
    if (checkMedals(null).length) { clearTimeout(newsTimer); newsTimer = setTimeout(nextNews, 2600); }
  }

  // ---------- the player's own oasis ----------
  let oasisAt = 0;
  const dueNow = () => TB.village.due(save, L.dayKey());
  function villageStrip() {
    const d = dueNow(), n = TB.village.total(save.village);
    $('m-oasis-t').textContent = d.dirhams || d.falcon ? 'واحتك: محصول ينتظرك!' : n ? 'واحتك' : 'ابنِ واحتك';
    $('b-oasis').classList.toggle('due', !!(d.dirhams || d.falcon));
    TB.village.draw($('m-oasis'), save.village, performance.now());
  }
  const PLACE_ICON = { palms: ICON.pu.dates, tower: ICON.tower, well: ICON.well, market: V('coin'), falcons: ICON.falcon };
  function buildOasis() {
    const VL = TB.village, v = save.village, d = dueNow();
    $('oa-coins').textContent = fmt(save.dirhams);
    VL.draw($('o-scene'), v, performance.now());
    const take = $('oa-take');
    take.hidden = !d.dirhams && !d.falcon;
    take.textContent = 'اجمع ' + [d.dirhams ? fmt(d.dirhams) + (d.dirhams < 100 ? ' درهماً' : ' درهم') : '', d.falcon ? 'صقراً' : ''].filter(Boolean).join(' و');
    const box = $('oa-list');
    box.textContent = '';
    for (const p of VL.PLACES) {
      const l = v[p.id], done = l >= VL.MAX, price = done ? 0 : p.price[l];
      const card = el('div', 'ware'), head = el('header'), t = el('div');
      t.append(el('b', null, p.name), el('p', null, l ? 'الآن: ' + fmt(p.does(l)) : 'لم يُبنَ بعد'));
      if (!done) t.append(el('p', 'then', (l ? 'بعد التوسعة: ' : 'إذا بنيته: ') + fmt(p.does(l + 1))));
      head.append(img(PLACE_ICON[p.id]), t);
      const pipsBox = el('div', 'pips');
      for (let i = 0; i < VL.MAX; i++) pipsBox.append(el('i', i < l ? 'on' : ''));
      const btn = el('button', 'btn' + (done || save.dirhams < price ? ' ghost' : ''), done ? 'اكتمل البناء' : (l ? 'وسّعه بـ ' : 'ابنِه بـ ') + fmt(price) + ' درهم');
      btn.disabled = done || save.dirhams < price;
      btn.onclick = () => {
        if (!VL.buy(save, p.id, L.dayKey())) return;
        persist();
        TB.audio.init(); TB.audio.play('mason'); vibrate(30);
        checkMedals(null);
        buildOasis();
      };
      card.append(head, pipsBox, btn);
      box.append(card);
    }
  }
  $('oa-take').onclick = () => { TB.village.take(save, L.dayKey()); persist(); TB.audio.init(); TB.audio.play('coin'); buildOasis(); };

  // ---------- HUD ----------
  $('b-order-ico').src = V('order'); $('j-pieces-ico').src = V('treasure');
  $('ico-well').src = ICON.well; $('ico-boss').src = ICON.boss; $('ico-caps').src = V('flag');
  $('ico-falcon').src = ICON.falcon; $('ico-falcon2').src = ICON.falcon;
  let hud = {};
  function pips(box, n, max) {
    if (box.children.length !== max) { box.textContent = ''; for (let i = 0; i < max; i++) box.append(el('i')); }
    [...box.children].forEach((p, i) => p.classList.toggle('on', i < n));
  }
  let chips = [];
  function buildPlayerChips() {
    const box = $('h-players');
    box.textContent = '';
    chips = game.players.map((pl, i) => {
      const c = el('div', 'chip' + (NET.active && i === myPid ? ' me' : ''));
      const lives = el('b'), hp = el('div', 'hp'), lvl = el('div', 'lvl');
      for (let k = 0; k < 3; k++) lvl.append(el('i'));
      c.append(img(vehIcon(pl.veh, game.paletteOf(i))));
      if (names || game.players.some(p => p.ai)) c.append(el('span', 'nm', i === myPid && !localDuo() ? 'أنت' : names ? names[i] || '' : nameOf(i)));
      const give = el('span', 'give', '+ عربة'), kills = el('span', 'kills');
      give.hidden = true;
      kills.hidden = !game.duel;
      const fury = el('div', 'fury');
      fury.append(el('i'));
      c.append(lives, hp, lvl, kills, give, fury);
      if (game.duel === 'flag') c.style.borderColor = TEAM_COLORS[i & 1];
      c.onclick = () => rescue(i);
      box.append(c);
      return { c, lives, hp, lvl, give, kills, fury };
    });
  }
  // ---------- helping teammates: giving a car, quick chat ----------
  const nameOf = pid => (names && names[pid]) || (game.players[pid] && game.players[pid].ai && game.players[pid].ai.name) || (pid === myPid && settings.name) || 'اللاعب ' + fmt(pid + 1);
  // Who would give a car to this knocked-out player: me online, the other player on a shared phone
  function giverFor(pid) {
    const pl = game.players[pid];
    if (!pl || game.duel || game.state !== 'play' || pl.lives > 0 || pl.away || game.nPlayers < 2) return -1;
    const from = localDuo() ? 1 - pid : myPid;
    const g = game.players[from];
    return from !== pid && g && g.lives >= 2 && !g.away ? from : -1;
  }
  function rescue(pid) {
    const from = giverFor(pid);
    if (from < 0) return;
    if (guest()) NET.give(pid); else if (!game.giveLife(from, pid)) return;
    if (game.players[pid].ai) return;
    save.stats.gave = (save.stats.gave || 0) + 1;
    persist();
    checkMedals(null);
  }
  const CHAT = ['احمِ البئر!', 'أنا قادم!', 'ساعدني!', 'أحسنت!', 'هجوم!', 'اتبعني', 'انتبه للمدفعية!', 'شكراً',
    '👍', '😂', '😮', '😡', '🔥', '🐪', '❤️', '👋'];
  let chats = [], chatAt = 0;
  CHAT.forEach((text, i) => {
    const b = el('button', i >= 8 ? 'emo' : null, text);
    b.onclick = e => {
      e.stopPropagation();
      $('chatbox').hidden = true;
      if (performance.now() - chatAt < 1200) return;
      chatAt = performance.now();
      NET.chat(i);
    };
    $('chatbox').append(b);
  });
  $('b-chat').onclick = () => { $('chatbox').hidden = !$('chatbox').hidden; };
  function showChat(pid, i) {
    const text = CHAT[i];
    if (!text || !game.players[pid]) return;
    chats = chats.filter(c => c.pid !== pid);
    chats.push({ pid, text, emo: i >= 8, until: performance.now() + 2600 });
    TB.audio.play('appear');
    if (!game.players[pid].tank) toast(nameOf(pid) + ': ' + text);
  }
  // ---------- the horn: a toot heard by everyone, with rings of sound out of the car ----------
  const HORN_RGB = ['91,209,122', '111,179,242', '185,148,240', '245,162,83'];
  let hornLocal = 0;
  function hornAt(pid) {
    const pl = game.players[pid], t = pl && pl.tank;
    TB.audio.play('horn');
    if (t) vfx.event(['H', Math.round(t.x + 8), Math.round(t.y + 8), HORN_RGB[pid]], game);
    else toast(nameOf(pid) + ' يزمّر!');
  }
  function blowHorn() {
    if (!NET.active || performance.now() - hornLocal < 1500) return;
    hornLocal = performance.now();
    NET.horn();
  }
  $('b-horn').onclick = e => { e.stopPropagation(); blowHorn(); };

  // ---------- the music heats up with the battle ----------
  let musicHeat = 0, heatAt = 0;
  function battleHeat() {
    if (game.state !== 'play') return 0;
    const w = game.well, b = game.boss, mine = cardPids().map(pid => game.players[pid]).filter(Boolean);
    const danger = (w && !w.dead && w.hp <= Math.max(1, Math.floor(w.max / 3))) || (b && b.max && b.hp <= b.max * 0.3) ||
      (game.duel && game.timer > 0 && game.timer < 1800) || (game.mission === 'survive' && game.timer > 0 && game.timer < 1200) ||
      mine.some(pl => pl.tank && pl.tank.hp === 1 && pl.tank.max > 1) || (game.vip && !game.vip.dead && game.vip.hp <= 2);
    if (danger) return 2;
    const foes = game.tanks.filter(t => t.team === 'e').length;
    return b || foes >= 5 || game.players.some(pl => pl.furyT > 0) || (game.combo >= 3 && game.t - game.comboAt < 150) || game.carpet || game.rain > 0 || game.quake > 0 ? 1 : 0;
  }
  function updateHeat() {
    const now = performance.now(), h = battleHeat();
    if (h > musicHeat || (h < musicHeat && now - heatAt > 3500)) { musicHeat = h; TB.audio.intensity(h); }
    if (h >= musicHeat) heatAt = now;
  }

  // ---------- the survival arena: a card for every guardian between waves ----------
  const CARDS = TB.consts.CARDS, CARD_TIME = 60 * 20;
  const CARD_ICON = {
    armor: V('vehicle:H:p1'), reload: ICON.pu.coffee, speed: ICON.engine, power: ICON.pu.hammer, life: ICON.pu.dates, falcon: ICON.falcon,
    ammo: ICON.crate, fury: ICON.fury, guard: ICON.pu.shield, vamp: ICON.pu.qirba, well: ICON.well, mason: ICON.pu.mason, coins: ICON.loot,
  };
  const CARD_KEYS = [['١', '٢', '٣'], ['٨', '٩', '٠']];
  let cardsKey = '', myCardPick = null;
  const cardPids = () => (NET.active ? [myPid] : game.players.filter(p => !p.ai).map(p => p.pid));
  const pickedCard = (a, pid) => a.picks[pid] || (guest() && pid === myPid && myCardPick && myCardPick.wave === a.wave ? myCardPick.id : null);
  function chooseCard(pid, id) {
    const a = game.arena;
    if (!a || a.phase !== 'cards' || !id || pickedCard(a, pid)) return;
    vibrate(20);
    if (guest()) { myCardPick = { wave: a.wave, id }; NET.clientCard(id); } else game.pickCard(pid, id);
    updateCards();
  }
  function updateCards() {
    const a = game.arena, box = $('cards');
    if (!a || a.phase !== 'cards' || game.state !== 'play') {
      if (!box.hidden) { box.hidden = true; cardsKey = ''; }
      return;
    }
    $('cards-time').style.width = Math.max(0, Math.min(100, a.t / CARD_TIME * 100)) + '%';
    const pids = cardPids(), key = a.wave + '|' + pids.map(pid => pickedCard(a, pid)).join() + '|' + JSON.stringify(a.picks) + JSON.stringify(a.offers);
    if (key === cardsKey) return;
    cardsKey = key;
    box.hidden = false;
    box.classList.toggle('many', pids.length > 1);
    $('cards-title').textContent = 'صمدتم الموجة ' + fmt(a.wave) + '! ' + (pids.length > 1 ? 'كل حارس يختار بطاقة' : 'اختر بطاقة');
    const rows = $('cards-rows');
    rows.textContent = '';
    pids.forEach((pid, r) => {
      const offers = a.offers[pid], picked = pickedCard(a, pid);
      if (!offers) return;
      const row = el('div', 'card-row' + (picked ? ' done' : ''));
      if (pids.length > 1) { const who = el('span', 'who', nameOf(pid)); who.style.color = PLAYER_COLORS[pid]; row.append(who); }
      offers.forEach((id, i) => {
        const c = CARDS[id], b = el('button', 'acard' + (picked === id ? ' picked' : ''));
        if (!c) return;
        b.append(img(CARD_ICON[id] || ICON.star), el('b', null, c.name), el('small', null, c.desc));
        if (!touch && r < 2) b.append(el('kbd', null, CARD_KEYS[r][i]));
        b.onclick = e => { e.stopPropagation(); chooseCard(pid, id); };
        row.append(b);
      });
      rows.append(row);
    });
    const others = $('cards-others');
    others.textContent = '';
    if (NET.active) {
      for (const pl of game.players) {
        if (pl.pid === myPid) continue;
        const done = !!a.picks[pl.pid];
        others.append(el('span', done ? 'ok' : null, nameOf(pl.pid) + (done ? ' ✓' : ' …')));
      }
    }
  }
  $('cards').addEventListener('pointerdown', e => e.stopPropagation());

  // ---------- building defences before the next wave ----------
  const BUILDS = TB.consts.BUILDS, BUILD_KEYS = [['١', '٢', '٣'], ['٨', '٩', '٠']], BUILD_OF = { smoke: 'wall', mine: 'gun', missile: 'ready' };
  let buildKey = '';
  const building = () => !!game.arena && game.arena.phase === 'build' && game.state === 'play';
  function buildAct(pid, what) {
    TB.audio.init();
    if (screen !== 'play' || paused || !building()) return;
    if (guest()) { NET.clientBuild(what); return; }
    if (what === 'ready') game.setReady(pid); else if (game.build(pid, what)) vibrate(20); else TB.audio.play('wall');
  }
  function updateBuild() {
    const box = $('build');
    if (!building()) { if (!box.hidden) { box.hidden = true; buildKey = ''; } return; }
    const a = game.arena, pids = cardPids(), left = Math.ceil(a.t / 60), count = t => game.builds.filter(b => b.type === t).length;
    const key = [left, game.coins, count('wall'), count('gun'), (a.ready || []).join()].join('|');
    if (key === buildKey) return;
    const fresh = buildKey === '';
    buildKey = key;
    const duo = pids.length > 1;
    if (fresh) {
      box.textContent = '';
      box.classList.toggle('duo', duo);
      box.hidden = false;
      const head = el('div', 'bhead'); head.append(el('b', null, pids.length > 1 ? 'ابنوا أمام عرباتكم' : 'ابنِ أمام عربتك'), el('span', 'bcoins'), el('small'));
      box.append(head);
      const rows = el('div', 'brows');
      box.append(rows);
      pids.forEach((pid, r) => {
        const row = el('div', 'brow');
        if (duo) row.style.borderColor = PLAYER_COLORS[pid];
        ['wall', 'gun', 'ready'].forEach((what, i) => {
          const b = el('button', 'bbtn' + (what === 'ready' ? ' go' : '')), t = el('span');
          b.dataset.b = what; b.dataset.pid = pid;
          if (what === 'ready') t.append(el('b', null, duo ? 'جاهز' : 'أنا جاهز'), el('small'));
          else { b.append(img(ICON.build[what]), el('i', 'n')); if (!duo) t.append(el('b', null, BUILDS[what].name)); t.append(el('small')); b.setAttribute('aria-label', BUILDS[what].name + ': ' + BUILDS[what].desc); }
          b.append(t);
          if (!touch && r < 2) b.append(el('kbd', null, BUILD_KEYS[r][i]));
          b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); buildAct(pid, what); });
          row.append(b);
        });
        rows.append(row);
      });
    }
    box.querySelector('.bcoins').textContent = fmt(game.coins) + ' درهم';
    box.querySelector('.bhead small').textContent = fmt(left) + ' ث';
    for (const b of box.querySelectorAll('.bbtn')) {
      const what = b.dataset.b, small = b.querySelector('small');
      if (what === 'ready') { const on = !!(a.ready || [])[b.dataset.pid]; b.classList.toggle('on', on); small.textContent = NET.active || duo ? fmt((a.ready || []).filter(Boolean).length) + '/' + fmt(game.players.filter(p => !p.away).length) : on ? '✓' : 'ابدأ'; continue; }
      const cap = game.buildCap(what), n = count(what);
      small.textContent = n >= cap ? 'اكتمل' : fmt(BUILDS[what].cost) + (localDuo() ? '' : ' درهم');
      const badge = b.querySelector('.n'); badge.textContent = fmt(n); badge.hidden = !n;
      b.classList.toggle('poor', game.coins < BUILDS[what].cost || n >= cap);
    }
  }

  // Knocked out: the battle goes on and you watch it, with a word on how you'll come back
  function updateSpectate() {
    let text = '';
    if (game.state === 'play' && !(game.arena && game.arena.phase === 'cards')) {
      const out = cardPids().filter(pid => { const pl = game.players[pid]; return pl && pl.lives <= 0 && !pl.tank && !pl.away; });
      if (out.length && game.nPlayers > 1) {
        const who = NET.active || !localDuo() ? 'خرجتَ من المعركة' : out.map(nameOf).join(' و') + (out.length > 1 ? ' خرجا' : ' خرج') + ' من المعركة';
        text = who + ' · ' + (game.duel ? 'تابِع حتى النهاية' : game.arena ? 'العودة بعد هذه الموجة' : 'تابِع رفاقك، ويمكن لرفيق أن يعطيك عربة');
      }
    }
    const box = $('spectate');
    if ((text !== '') === box.hidden) box.hidden = !text;
    if (text && $('spectate-text').textContent !== text) $('spectate-text').textContent = text;
  }

  function updateHud() {
    updateCards();
    updateBuild();
    updateSpectate();
    if ((game.t & 15) === 0) updateHeat();
    const set = (key, value, fn) => { if (hud[key] !== value) { hud[key] = value; fn(value); } };
    const st = game.stage;
    set('stage', run.mode + st.n + st.region + (run.rush ? run.rush.i : ''), () => {
      $('ico-region').src = ICON.region[st.region];
      $('h-stage').textContent = st.duel === 'duel' ? 'مبارزة' : st.duel === 'flag' ? 'الراية' : st.duel === 'hill' ? 'البئر' : run.mode === 'rush' ? fmt(run.rush.i + 1) + '/' + fmt(L.rush.length) : run.mode === 'secret' ? 'السرّية' : run.mode === 'tutorial' ? 'الدرس' : run.mode === 'daily' ? 'اليوم' : run.mode === 'custom' ? 'خريطتي' : run.mode === 'arena' ? 'الصمود' : run.mode === 'endless' ? 'ساحة ' + fmt(st.n - L.count) : fmt(st.n);
    });
    game.players.forEach((pl, i) => {
      const t = pl.tank, chip = chips[i], max = t ? t.max : 3 + ((pl.upg && pl.upg.armor) || 0);
      if (!chip) return;
      set('p' + i, [pl.lives, t ? t.hp : 0, max, pl.level, names && names[i], pl.kills, Math.floor((pl.hold || 0) / 60)].join(), () => {
        chip.lives.textContent = game.duel === 'flag' || game.duel === 'hill' ? '∞' : fmt(Math.max(0, pl.lives));
        chip.kills.textContent = game.duel === 'hill' ? '⌂ ' + fmt(Math.floor((pl.hold || 0) / 60)) + '  ⚔ ' + fmt(pl.kills || 0) : '⚔ ' + fmt(pl.kills || 0);
        pips(chip.hp, t ? Math.max(0, t.hp) : 0, max);
        [...chip.lvl.children].forEach((s, j) => s.classList.toggle('on', j < pl.level));
        chip.c.classList.toggle('gone', pl.lives <= 0 && !t);
        chip.c.classList.toggle('away', !!pl.away);
      });
      set('f' + i, Math.round(pl.fury || 0) + '/' + (pl.furyT > 0), () => {
        chip.fury.firstChild.style.width = (pl.furyT > 0 ? 100 : Math.round(pl.fury || 0)) + '%';
        chip.c.classList.toggle('fury-on', pl.furyT > 0);
        chip.fury.hidden = !!game.duel || game.mission === 'tutorial';
      });
      const canHelp = giverFor(i) >= 0;
      if (chip.give.hidden === canHelp) { chip.give.hidden = !canHelp; chip.c.classList.toggle('rescue', canHelp); }
    });
    set('score', game.score, v => { $('h-score').textContent = fmt(v); });
    const obj = game.objective();
    set('obj', obj.icon + obj.value + '/' + obj.max + obj.label, () => {
      $('h-obj').hidden = obj.icon === 'boss';
      $('h-obj-ico').src = OBJ_ICON[obj.icon];
      $('h-obj-label').textContent = obj.label;
      $('h-obj-val').textContent = obj.time ? fmt(Math.floor(obj.value / 60)) + ':' + fmt(String(obj.value % 60).padStart(2, '0')) : obj.max ? fmt(obj.value) + '/' + fmt(obj.max) : fmt(obj.value);
      $('h-boss').hidden = obj.icon !== 'boss';
      if (obj.icon === 'boss') {
        $('h-bossbar').style.width = Math.max(0, 100 * obj.value / obj.max) + '%';
        const src = ICON.bosses[obj.boss] || ICON.boss;
        if ($('ico-boss').getAttribute('src') !== src) $('ico-boss').src = src;
      }
    });
    set('caps', obj.caps ? obj.caps.join('-') + game.duel : 'none', () => {
      $('h-caps').hidden = !(obj.caps && game.duel === 'flag');
      if (obj.caps) { $('h-caps0').textContent = fmt(obj.caps[0]); $('h-caps1').textContent = fmt(obj.caps[1]); }
    });
    const w = game.well;
    set('well', w ? w.hp + '/' + w.max : 'none', () => {
      $('h-well').hidden = !w;
      if (w) pips($('h-wellhp'), Math.max(0, w.hp), w.max);
    });
    const mate = mateIn();
    set('order', mate ? orderOf(mate) : '', v => { $('b-order').hidden = !v; if (v) $('b-order-t').textContent = orderName(v); });
    const local2 = localDuo(), falcons = game.falconsOf(myPid);
    const canFalcon = falcons > 0 && game.state === 'play' && game.tanks.some(t => t.team === 'e');
    set('falcon', falcons + '' + canFalcon + local2, () => {
      $('h-falcons').textContent = fmt(falcons);
      $('h-falcons2').textContent = fmt(falcons);
      $('b-falcon').disabled = !canFalcon;
      $('b-falcon').hidden = local2 || !!game.duel || (falcons === 0 && save.falcons === 0);
      $('h-falcon2').hidden = !local2 || falcons === 0;
    });
    // the secondary weapons: one row per player on this phone
    const armed = !game.duel && game.mission !== 'tutorial';
    for (const row of WPN_ROWS) {
      const pid = row === wpnsL ? 0 : local2 ? 1 : myPid, a = game.ammoOf(pid), show = armed && (row === wpnsR || local2);
      const night = game.time === 'night', lit = !!(game.players[pid] && game.players[pid].lights);
      set('wpn' + row.id, show + ',' + pid + ',' + a.smoke + a.mine + a.missile + (game.state === 'play') + night + lit, () => {
        row.hidden = !show;
        row.classList.toggle('four', night);
        row.dataset.pid = pid;
        for (const b of row.children) {
          if (b.dataset.w === 'lights') { b.hidden = !night; b.classList.toggle('on', lit); b.setAttribute('aria-pressed', String(lit)); continue; }
          const n = a[b.dataset.w] || 0;
          b.lastChild.textContent = fmt(n);
          b.disabled = n <= 0 || game.state !== 'play';
        }
      });
    }
  }
  // Small buttons beside the fire button: smoke, mine, rocket
  const wpnsL = $('wpnsL'), wpnsR = $('wpnsR'), WPN_ROWS = [wpnsL, wpnsR];
  const WPN_LABEL = { smoke: 'ستار دخان', mine: 'لغم خلفك', missile: 'صاروخ موجَّه', lights: 'أضواء العربة' };
  for (const row of WPN_ROWS) {
    for (const w of ['smoke', 'mine', 'missile', 'lights']) {
      const b = el('button', 'wpn' + (w === 'lights' ? ' lights' : ''));
      b.dataset.w = w;
      b.setAttribute('aria-label', WPN_LABEL[w]);
      if (w === 'lights') { b.append(img(V('lights'))); b.hidden = true; } else b.append(img(ICON.wpn[w]), el('b', null, fmt(0)));
      b.addEventListener('pointerdown', e => {
        e.preventDefault(); e.stopPropagation();
        b.classList.add('go'); setTimeout(() => b.classList.remove('go'), 120);
        useWeapon(+row.dataset.pid, w);
      });
      row.append(b);
    }
  }
  function useWeapon(pid, w) {
    TB.audio.init();
    if (screen !== 'play' || paused) return;
    if (guest()) { if (w === 'lights' ? game.time === 'night' : game.ammoOf(myPid)[w] > 0) NET.clientWeapon(w); else TB.audio.play('wall'); return; }
    if (!localDuo()) pid = myPid;
    if (game.useWeapon(pid, w)) vibrate(20); else TB.audio.play('wall');
  }
  const callFalcon = () => {
    TB.audio.init();
    if (guest()) { if (game.falconsOf(myPid) > 0) NET.clientFalcon(); else TB.audio.play('wall'); return; }
    if (!game.useFalcon(myPid)) TB.audio.play('wall');
  };
  $('b-falcon').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); callFalcon(); });
  $('h-falcon2').onclick = callFalcon;

  // ---------- layout and drawing ----------
  const border = document.createElement('canvas');
  border.width = border.height = 224;
  (() => {
    const g = border.getContext('2d');
    g.fillStyle = g.createPattern(fx.frame, 'repeat');
    g.fillRect(0, 0, 224, 224);
    g.fillStyle = '#F2B134';
    g.fillRect(6, 6, 212, 1); g.fillRect(6, 217, 212, 1); g.fillRect(6, 6, 1, 212); g.fillRect(217, 6, 1, 212);
  })();
  function fit(box, canvas, size) {
    box.style.width = box.style.height = size + 'px';
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    canvas.width = canvas.height = Math.max(224, Math.round(size * dpr));
  }
  function layout() {
    const vw = window.innerWidth, vh = window.innerHeight, land = vw >= vh;
    const pad = { s: 120, m: 150, l: 180 }[settings.pad] || 150;
    if (screen === 'play') {
      const play = $('play');
      play.classList.toggle('port', !land);
      $('rotate').hidden = land || !localDuo() || !rotateHint;
      const cs = getComputedStyle(play);
      const w = vw - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const h = vh - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      let size;
      if (land) {
        const side = Math.max((localDuo() ? 140 : pad) + 14, Math.min(w * 0.25, 250));
        size = Math.min(h, w - side * 2 - 20);
      } else size = Math.min(w, h - 60 - Math.max(pad + 40, 210));
      fit($('field'), $('cv'), Math.max(180, Math.floor(size)));
      frameDetail();
      draw();
    } else if (screen === 'editor') {
      const ed = $('editor');
      ed.classList.toggle('port', !land);
      const size = land ? Math.min(vh - 28, vw - 370) : Math.min(vw - 32, vh - 380);
      $('board').style.width = $('board').style.height = Math.max(180, Math.floor(size)) + 'px';
      const dpr = Math.min(3, window.devicePixelRatio || 1);
      $('ecv').width = $('ecv').height = Math.max(208, Math.round(Math.max(180, Math.floor(size)) * dpr));
      drawEditor();
    }
  }
  window.addEventListener('resize', layout);
  document.addEventListener('fullscreenchange', layout);

  // How finely the field is drawn: close to the screen's own dots, a little coarser with light effects
  const frameDetail = () => game.setDetail(liteFx() ? 2 : Math.max(2, Math.min(5, Math.round($('cv').width / 224))));
  const cvx = $('cv').getContext('2d');
  function draw() {
    const c = $('cv'), s = c.width / 224;
    cvx.imageSmoothingEnabled = false;
    cvx.drawImage(border, 0, 0, c.width, c.height);
    const cam = vfx.camera();
    cvx.save();
    cvx.beginPath(); cvx.rect(8 * s, 8 * s, 208 * s, 208 * s); cvx.clip();
    if (cam.dx || cam.dy || cam.zoom !== 1) { cvx.fillStyle = '#20160C'; cvx.fillRect(8 * s, 8 * s, 208 * s, 208 * s); }
    cvx.translate((8 + cam.fx + cam.dx) * s, (8 + cam.fy + cam.dy) * s);
    cvx.scale(cam.zoom, cam.zoom);
    cvx.translate(-(8 + cam.fx) * s, -(8 + cam.fy) * s);
    cvx.drawImage(game.render(), 8 * s, 8 * s, 208 * s, 208 * s);
    vfx.draw(cvx, 8 * s, 8 * s, s, game);
    drawLabels(s);
    cvx.restore();
    vfx.overlay(cvx, s, game);
  }
  function drawLabels(s) {
    const phone = !names && game.players.some(p => p.ai);
    if (names || phone) {
      cvx.font = '800 ' + Math.round(6 * s) + 'px ' + getComputedStyle(document.body).fontFamily;
      cvx.textAlign = 'center';
      cvx.lineJoin = 'round';
      cvx.lineWidth = Math.max(2, s * 1.2);
      cvx.strokeStyle = 'rgba(10,16,30,.85)';
      game.players.forEach((pl, i) => {
        const t = pl.tank;
        if (!t) return;
        // beside a companion only the companion is named; in a duel everyone is
        if (phone && !pl.ai && !game.duel) return;
        const text = i === myPid ? 'أنت' : names ? names[i] || '' : nameOf(i);
        cvx.fillStyle = game.duel === 'flag' ? TEAM_COLORS[i & 1] : PLAYER_COLORS[i];
        cvx.direction = TB.reads(text);
        cvx.strokeText(text, (8 + t.x + 8) * s, (8 + t.y - 3) * s);
        cvx.fillText(text, (8 + t.x + 8) * s, (8 + t.y - 3) * s);
      });
    }
    if (chats.length) {
      const now = performance.now();
      chats = chats.filter(c => c.until > now);
      cvx.font = '800 ' + Math.round(6 * s) + 'px ' + getComputedStyle(document.body).fontFamily;
      cvx.textAlign = 'center';
      for (const c of chats) {
        const t = game.players[c.pid] && game.players[c.pid].tank;
        if (!t) continue;
        cvx.font = '800 ' + Math.round((c.emo ? 9 : 6) * s) + 'px ' + getComputedStyle(document.body).fontFamily;
        const w = cvx.measureText(c.text).width + 6 * s, h = (c.emo ? 13 : 10) * s, x = (8 + t.x + 8) * s, y = (8 + t.y - (names ? 15 : 7)) * s;
        cvx.fillStyle = 'rgba(255,250,235,0.95)';
        cvx.strokeStyle = PLAYER_COLORS[c.pid] || '#F2B134'; cvx.lineWidth = Math.max(1.5, s * 0.8);
        cvx.beginPath(); cvx.roundRect(x - w / 2, y - h, w, h, 3 * s); cvx.fill(); cvx.stroke();
        cvx.fillStyle = '#2A1800';
        cvx.direction = TB.reads(c.text);
        cvx.fillText(c.text, x, y - 2.8 * s);
      }
    }
    if (tut && tut.marker) {
      const m = tut.marker, r = (9 + Math.sin(performance.now() / 160) * 1.5) * s;
      cvx.strokeStyle = '#F2B134'; cvx.lineWidth = Math.max(2, s * 1.5);
      cvx.beginPath(); cvx.arc((8 + m.x) * s, (8 + m.y) * s, r, 0, Math.PI * 2); cvx.stroke();
      cvx.globalAlpha = 0.25; cvx.fillStyle = '#F2B134'; cvx.fill(); cvx.globalAlpha = 1;
    }
    if (!game.popups.length) return;
    // Points pop out with a little bounce and float up; big ones are bigger and golden
    cvx.textAlign = 'center';
    cvx.lineJoin = 'round';
    cvx.strokeStyle = '#2A1800';
    for (const p of game.popups) {
      const k = p.t / 50, n = parseInt(String(p.text).replace(/[^0-9]/g, ''), 10) || 0, big = n >= 1000;
      const pop = p.t < 5 ? 0.4 + 0.9 * (p.t / 5) : p.t < 10 ? 1.3 - 0.3 * ((p.t - 5) / 5) : 1;
      cvx.globalAlpha = k > 0.6 ? Math.max(0, 1 - (k - 0.6) / 0.4) : 1;
      cvx.font = '900 ' + Math.round((big ? 10 : n >= 500 ? 8.5 : 7.5) * s * pop) + 'px ' + vfx.font;
      cvx.lineWidth = Math.max(2, s * 1.6);
      const x = (8 + Math.max(14, Math.min(194, p.x))) * s, y = (8 + p.y - 3 - 16 * (1 - Math.pow(1 - k, 3))) * s, text = fmt(p.text);
      cvx.direction = TB.reads(text);
      cvx.strokeText(text, x, y);
      cvx.fillStyle = big ? '#FFC94A' : n >= 500 ? '#FFE27A' : '#FFF3C4';
      cvx.fillText(text, x, y);
    }
    cvx.globalAlpha = 1;
  }

  // ---------- input ----------
  const PAD_SVG = '<svg viewBox="-80 -80 160 160" aria-hidden="true"><circle class="hub" r="74" opacity=".35"/>' +
    '<path class="arm" data-d="0" d="M-22,-8 L-22,-62 Q-22,-70 -14,-70 L14,-70 Q22,-70 22,-62 L22,-8 L0,12 Z"/><path class="arr" d="M0,-58 L11,-42 L-11,-42 Z"/>' +
    '<path class="arm" data-d="1" d="M8,-22 L62,-22 Q70,-22 70,-14 L70,14 Q70,22 62,22 L8,22 L-12,0 Z"/><path class="arr" d="M58,0 L42,11 L42,-11 Z"/>' +
    '<path class="arm" data-d="2" d="M-22,8 L-22,62 Q-22,70 -14,70 L14,70 Q22,70 22,62 L22,8 L0,-12 Z"/><path class="arr" d="M0,58 L11,42 L-11,42 Z"/>' +
    '<path class="arm" data-d="3" d="M-8,-22 L-62,-22 Q-70,-22 -70,-14 L-70,14 Q-70,22 -62,22 L-8,22 L12,0 Z"/><path class="arr" d="M-58,0 L-42,11 L-42,-11 Z"/>' +
    '<circle class="hub" r="18"/></svg>';
  // A thumbstick like a game controller's: the cap follows the thumb in any direction
  const STICK_SVG = k => '<svg viewBox="-80 -80 160 160" aria-hidden="true"><defs>' +
    '<radialGradient id="ske' + k + '" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#55648A"/><stop offset=".55" stop-color="#28324D"/><stop offset="1" stop-color="#121827"/></radialGradient>' +
    '<radialGradient id="skt' + k + '" cx=".5" cy=".62" r=".7"><stop offset="0" stop-color="#1A2236"/><stop offset="1" stop-color="#3A4766"/></radialGradient></defs>' +
    '<circle class="base" r="74"/><circle class="ring" r="48"/>' +
    '<path class="arr" data-d="0" d="M0,-70 L9,-59 L-9,-59 Z"/><path class="arr" data-d="1" d="M70,0 L59,9 L59,-9 Z"/>' +
    '<path class="arr" data-d="2" d="M0,70 L9,59 L-9,59 Z"/><path class="arr" data-d="3" d="M-70,0 L-59,9 L-59,-9 Z"/>' +
    '<g class="knob"><circle r="32" cy="6" fill="rgba(0,0,0,.35)"/><circle r="31" fill="url(#ske' + k + ')" stroke="#0B1020" stroke-width="2"/>' +
    '<circle r="23" fill="url(#skt' + k + ')"/><circle r="23" fill="none" stroke="rgba(255,255,255,.1)" stroke-width="5" stroke-dasharray="1.5 4"/>' +
    '<path d="M-21,-12 A24,24 0 0 1 -6,-23" stroke="rgba(255,255,255,.35)" stroke-width="3" fill="none" stroke-linecap="round"/></g></svg>';
  const STICK_TRAVEL = 46; // how far the cap can leave the center, in the stick's 160-unit drawing
  function padStyle() {
    const kind = settings.move === 'stick' ? 'stick' : 'pad';
    for (const d of document.querySelectorAll('.dpad')) {
      if (d.dataset.kind === kind) continue;
      d.dataset.kind = kind;
      d.innerHTML = kind === 'stick' ? STICK_SVG(d.dataset.pad) : PAD_SVG;
      d.classList.toggle('stick', kind === 'stick');
    }
  }
  padStyle();
  // Pushed between two directions: the other direction counts too when it's clearly part of the push
  function secondDir(dx, dy, d) {
    if (d < 0) return -1;
    const major = d & 1 ? Math.abs(dx) : Math.abs(dy), minor = d & 1 ? dy : dx;
    if (Math.abs(minor) < major * 0.42) return -1;
    return d & 1 ? (minor > 0 ? 2 : 0) : (minor > 0 ? 1 : 3);
  }
  // Free steering: the heading to drive on, in radians clockwise from the right, or null when nothing is pushed.
  // A push close to straight or to a diagonal counts as exactly that, which makes corridors easy to follow.
  const freeTurn = () => settings.turn !== 'four';
  const EIGHTH = Math.PI / 4;
  function headingFrom(dx, dy, eight) {
    const a = Math.atan2(dy, dx), n = Math.round(a / EIGHTH), near = n * EIGHTH;
    return eight || Math.abs(a - near) < (n & 1 ? 0.07 : 0.16) ? near : a;
  }
  const VX = [0, 1, 0, -1], VY = [-1, 0, 1, 0];
  function headingOfKeys(keys) {
    const last = keys[keys.length - 1];
    let x = 0, y = 0;
    for (const d of keys) { x += VX[d]; y += VY[d]; }
    if (!x && !y) { x = VX[last]; y = VY[last]; }
    return Math.atan2(y, x);
  }
  const newInput = () => ({ ang: null, gpAng: null, pad: -1, alt: -1, padId: null, anchor: null, rest: null, padEl: null, fires: new Set(), keys: [], keyFire: false, gp: -1, gpAlt: -1, gpFire: false });
  const inputs = [newInput(), newInput()];
  const pointers = new Map();
  const zoneL = $('zoneL'), zoneR = $('zoneR'), fireR = zoneR.querySelector('[data-fire]'), fireL = zoneL.querySelector('[data-fire]'), padR = zoneR.querySelector('.dpad');
  const padL = zoneL.querySelector('.dpad');

  // ---------- tilt: steer by tilting the phone ----------
  const tiltView = $('tiltview');
  tiltView.innerHTML = '<svg viewBox="-80 -80 160 160" aria-hidden="true"><circle class="ring" r="74"/><circle class="dead" r="20"/>' +
    '<path class="arr" data-d="0" d="M0,-68 L13,-51 L-13,-51 Z"/><path class="arr" data-d="1" d="M68,0 L51,13 L51,-13 Z"/>' +
    '<path class="arr" data-d="2" d="M0,68 L13,51 L-13,51 Z"/><path class="arr" data-d="3" d="M-68,0 L-51,13 L-51,-13 Z"/><circle class="dot" r="13"/></svg>';
  const tiltDot = tiltView.querySelector('.dot'), tiltArrows = [...tiltView.querySelectorAll('.arr')];
  const tilt = { raw: null, zero: null, vec: [0, 0], dir: -1, alt: -1, at: -1e9, listening: false };
  const TILT_ON = { low: 0.2, mid: 0.13, high: 0.08 }; // sine of the tilt that starts the tank: about 12°, 7.5° and 4.5°
  const tiltMode = () => settings.move === 'tilt' && !localDuo();
  function screenAngle() {
    const o = window.screen.orientation, a = o && typeof o.angle === 'number' ? o.angle : +window.orientation || 0;
    return (((a % 360) + 360) % 360) * Math.PI / 180;
  }
  function onOrientation(e) {
    if (e.beta == null || e.gamma == null) return;
    // Which way is downhill across the screen (x to the right, y up), whatever way the phone is turned
    const b = e.beta * Math.PI / 180, g = e.gamma * Math.PI / 180, th = screenAngle();
    const dx = Math.cos(b) * Math.sin(g), dy = -Math.sin(b);
    tilt.raw = [dx * Math.cos(th) - dy * Math.sin(th), dx * Math.sin(th) + dy * Math.cos(th)];
    tilt.at = performance.now();
    if (!tilt.zero) tilt.zero = tilt.raw.slice();
    const vx = tilt.raw[0] - tilt.zero[0], vy = tilt.raw[1] - tilt.zero[1], ax = Math.abs(vx), ay = Math.abs(vy);
    tilt.vec = [vx, vy];
    const on = TILT_ON[settings.tiltSens] || TILT_ON.mid;
    let d = -1;
    // Once moving, the tank keeps going until the phone is nearly back to where it started
    if (Math.max(ax, ay) > (tilt.dir >= 0 ? on * 0.65 : on)) d = ax > ay ? (vx > 0 ? 1 : 3) : (vy > 0 ? 0 : 2);
    if (d >= 0 && tilt.dir >= 0 && (d & 1) !== (tilt.dir & 1) && (tilt.dir & 1 ? ay / Math.max(1e-3, ax) : ax / Math.max(1e-3, ay)) < 1.3) d = tilt.dir;
    tilt.dir = d;
    tilt.alt = secondDir(vx, -vy, d);
  }
  function listenTilt() {
    if (tilt.listening) return;
    tilt.listening = true;
    window.addEventListener('deviceorientation', onOrientation);
  }
  // Whatever way the phone is held now counts as level
  function calibrate() { tilt.zero = tilt.raw ? tilt.raw.slice() : null; tilt.vec = [0, 0]; tilt.dir = -1; tilt.alt = -1; }
  // iPhones ask before sharing the motion sensor, and only after a tap
  async function tiltPermission() {
    const D = window.DeviceOrientationEvent;
    if (!D) return false;
    if (typeof D.requestPermission !== 'function') return true;
    try { return (await D.requestPermission()) === 'granted'; } catch (e) { return false; }
  }
  async function enableTilt() {
    if (!(await tiltPermission())) return false;
    listenTilt();
    const since = performance.now();
    for (let i = 0; i < 15 && tilt.at < since; i++) await wait(100);
    return tilt.at >= since;
  }
  function paintTilt() {
    const on = TILT_ON[settings.tiltSens] || TILT_ON.mid, k = 20 / on;
    let x = tilt.vec[0] * k, y = -tilt.vec[1] * k;
    const m = Math.hypot(x, y);
    if (m > 56) { x *= 56 / m; y *= 56 / m; }
    tiltDot.setAttribute('cx', x.toFixed(1));
    tiltDot.setAttribute('cy', y.toFixed(1));
    for (const a of tiltArrows) a.classList.toggle('on', +a.dataset.d === tilt.dir);
    tiltView.classList.toggle('nosensor', performance.now() - tilt.at > 1500);
  }
  const turned = () => { if (tiltMode()) calibrate(); };
  if (window.screen.orientation && window.screen.orientation.addEventListener) window.screen.orientation.addEventListener('change', turned);
  else window.addEventListener('orientationchange', turned);
  // While steering by tilt, keep the screen from turning when the phone leans far
  function holdOrientation(on) {
    if (window.TankApp && window.TankApp.holdOrientation) { try { window.TankApp.holdOrientation(on); } catch (e) { /* old app */ } return; }
    const o = window.screen.orientation;
    if (!o || !o.lock) return;
    if (on) o.lock(o.type).catch(() => {});
    else { try { o.unlock(); } catch (e) { /* not locked */ } }
  }
  document.addEventListener('fullscreenchange', () => { if (screen === 'play' && tiltMode() && document.fullscreenElement) holdOrientation(true); });
  if (settings.move === 'tilt') {
    listenTilt();
    document.addEventListener('click', () => { tiltPermission(); }, { once: true, capture: true });
  }

  function configureControls() {
    const duo = localDuo(), tilted = tiltMode();
    $('play').classList.toggle('duo', duo);
    $('b-chat').hidden = !NET.active;
    $('b-horn').hidden = !NET.active;
    $('chatbox').hidden = true;
    musicHeat = 0; TB.audio.intensity(0);
    padStyle();
    padL.hidden = tilted;
    tiltView.hidden = !tilted;
    $('hint-move').textContent = tilted ? 'أمِل الجوال · المس لضبطها' : 'الحركة';
    if (tilted) { listenTilt(); calibrate(); }
    holdOrientation(tilted);
    fireL.hidden = !duo;
    padR.hidden = !duo;
    fireR.dataset.fire = duo ? '1' : '0';
    fireR.classList.toggle('p2', duo);
  }
  function resetInput() {
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    for (const st of inputs) {
      st.pad = -1; st.alt = -1; st.ang = null; st.padId = null; st.anchor = null; st.fires.clear(); st.keys = []; st.keyFire = false;
      if (st.padEl) { st.padEl.style.transform = ''; st.padEl.classList.remove('float'); knobTo(st.padEl, 0, 0); }
    }
    pointers.clear();
    paintAll();
  }
  function paintAll() {
    for (const d of document.querySelectorAll('.dpad')) {
      const st = inputs[+d.dataset.pad];
      const mine = st.padEl === d;
      d.querySelectorAll('.arm').forEach(a => a.classList.toggle('on', mine && +a.dataset.d === st.pad));
      d.querySelectorAll('.stick .arr').forEach(a => {
        a.classList.toggle('on', mine && +a.dataset.d === st.pad);
        a.classList.toggle('half', mine && +a.dataset.d === st.alt);
      });
    }
    for (const f of document.querySelectorAll('[data-fire]')) {
      const st = inputs[+f.dataset.fire];
      f.classList.toggle('on', st.fires.size > 0 || st.keyFire || st.gpFire);
    }
  }
  const dirOf = i => {
    const st = inputs[i];
    if (st.pad >= 0) return st.pad;
    if (st.keys.length) return st.keys[st.keys.length - 1];
    if (st.gp >= 0) return st.gp;
    return i === 0 && tiltMode() ? tilt.dir : -1;
  };
  // The heading for free steering: undefined when the player chose four directions
  const angOf = i => {
    if (!freeTurn()) return undefined;
    const st = inputs[i];
    if (st.pad >= 0) return st.ang;
    if (st.keys.length) return headingOfKeys(st.keys);
    if (st.gp >= 0) return st.gpAng;
    return i === 0 && tiltMode() && tilt.dir >= 0 ? headingFrom(tilt.vec[0], -tilt.vec[1]) : null;
  };
  // The second direction of a diagonal push, so the tank can slide around corners
  const altOf = i => {
    const st = inputs[i];
    if (st.pad >= 0) return st.alt;
    if (st.keys.length) {
      const d = st.keys[st.keys.length - 1];
      for (let k = st.keys.length - 2; k >= 0; k--) if ((st.keys[k] & 1) !== (d & 1)) return st.keys[k];
      return -1;
    }
    if (st.gp >= 0) return st.gpAlt;
    return i === 0 && tiltMode() ? tilt.alt : -1;
  };
  function knobTo(pad, x, y) {
    const k = pad && pad.querySelector('.knob');
    if (k) k.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')');
  }
  const fireOf = i => {
    const st = inputs[i];
    if (st.fires.size > 0 || st.keyFire || st.gpFire) return true;
    return settings.autofire && autoAim(localDuo() ? i : myPid);
  };
  // Auto-fire: shoot when a foe stands in line ahead and nothing of ours (walls, the well) is in the way
  function autoAim(pid) {
    const pl = game.players[pid], t = pl && pl.tank;
    if (!t || game.state !== 'play') return false;
    if (game.vehOf(pid).lob) return !!game.lobTarget(t);
    if (freeTurn()) return !!game.aimAt(t, 0.1);
    const C = TB.consts, d = t.dir, cx = t.x + 8, cy = t.y + 8, reach = 150;
    const inLane = (x, y, w, h) => {
      const ox = x + w / 2, oy = y + h / 2;
      if (d & 1) return Math.abs(oy - cy) < h / 2 + 3 && (d === 1 ? ox > cx : ox < cx) && Math.abs(ox - cx) < reach;
      return Math.abs(ox - cx) < w / 2 + 3 && (d === 2 ? oy > cy : oy < cy) && Math.abs(oy - cy) < reach;
    };
    const clear = (x, y, w, h) => {
      const ox = x + w / 2, oy = y + h / 2;
      const rx = d & 1 ? Math.min(cx, ox) : cx - 2, ry = d & 1 ? cy - 2 : Math.min(cy, oy);
      const rw = d & 1 ? Math.abs(ox - cx) - w / 2 : 4, rh = d & 1 ? 4 : Math.abs(oy - cy) - h / 2;
      if (game.cellsIn(rx, ry, Math.max(1, rw), Math.max(1, rh), c => c === C.MUD || c === C.STONE || c >= C.GLASS_A)) return false;
      return !(game.well && !game.well.dead && inLane(game.well.x, game.well.y, 16, 16) && Math.abs(game.well.x + 8 - cx) + Math.abs(game.well.y + 8 - cy) < Math.abs(ox - cx) + Math.abs(oy - cy));
    };
    for (const o of game.tanks) if (!o.dead && game.isFoe(t, o) && inLane(o.x, o.y, o.size, o.size) && clear(o.x, o.y, o.size, o.size)) return true;
    for (const tw of game.towers) if (!tw.dead && inLane(tw.x, tw.y, 16, 16) && clear(tw.x, tw.y, 16, 16)) return true;
    for (const c of game.cages) if (!c.open && inLane(c.x, c.y, 16, 16) && clear(c.x, c.y, 16, 16)) return true;
    return false;
  }
  const inside = (elm, e, slack) => { const r = elm.getBoundingClientRect(); return e.clientX >= r.left - slack && e.clientX <= r.right + slack && e.clientY >= r.top - slack && e.clientY <= r.bottom + slack; };

  function zoneDown(zone, e) {
    if (e.target.closest('#b-falcon') || e.target.closest('.wpns')) return;
    e.preventDefault();
    TB.audio.init();
    if (zone === zoneL && !tiltView.hidden) {
      calibrate();
      toast('ضُبطت الإمالة على وضع جوالك الآن');
      vibrate(25);
      return;
    }
    try { zone.setPointerCapture(e.pointerId); } catch (err) { /* synthetic events */ }
    const duo = localDuo();
    const fire = [...zone.querySelectorAll('[data-fire]')].find(f => !f.hidden);
    const pad = [...zone.querySelectorAll('.dpad')].find(d => !d.hidden);
    // In one-player mode the whole fire side shoots; with two players the fire button is a target of its own
    if (fire && (!pad || (duo && inside(fire, e, 18)))) {
      const pid = +fire.dataset.fire;
      inputs[pid].fires.add(e.pointerId);
      pointers.set(e.pointerId, { type: 'fire', pid });
      paintAll();
      return;
    }
    if (!pad) return;
    const pid = +pad.dataset.pad, st = inputs[pid];
    if (st.padId !== null) return;
    st.padId = e.pointerId; st.padEl = pad;
    pointers.set(e.pointerId, { type: 'pad', pid });
    pad.style.transform = '';
    const r = pad.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    st.rest = { x: cx, y: cy };
    if (Math.hypot(e.clientX - cx, e.clientY - cy) <= r.width * 0.58) st.anchor = { x: cx, y: cy };
    else {
      st.anchor = { x: e.clientX, y: e.clientY };
      pad.classList.add('float');
      pad.style.transform = 'translate(' + (e.clientX - cx) + 'px,' + (e.clientY - cy) + 'px)';
    }
    padMove(pid, e);
  }
  function padMove(pid, e) {
    const st = inputs[pid], w = st.padEl.offsetWidth || 1, stick = st.padEl.classList.contains('stick');
    let dx = e.clientX - st.anchor.x, dy = e.clientY - st.anchor.y, dist = Math.hypot(dx, dy);
    if (stick) {
      // The stick's base follows a thumb that drifts too far, so it never runs off the stick
      const travel = w * STICK_TRAVEL / 160, slack = travel * 1.35;
      if (dist > slack) {
        const k = (dist - slack) / dist;
        st.anchor.x += dx * k; st.anchor.y += dy * k;
        dx -= dx * k; dy -= dy * k; dist = slack;
        st.padEl.classList.add('float');
        st.padEl.style.transform = 'translate(' + (st.anchor.x - st.rest.x) + 'px,' + (st.anchor.y - st.rest.y) + 'px)';
      }
      const m = Math.min(1, travel / Math.max(1e-6, dist)), u = 160 / w;
      knobTo(st.padEl, dx * m * u, dy * m * u);
    }
    let d = -1;
    if (dist > w * (stick ? 0.075 : 0.1)) d = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0);
    // Keep the current axis until the other one clearly wins, so diagonals don't flicker
    if (d >= 0 && st.pad >= 0 && (d & 1) !== (st.pad & 1)) {
      const ratio = st.pad & 1 ? Math.abs(dy) / Math.max(1, Math.abs(dx)) : Math.abs(dx) / Math.max(1, Math.abs(dy));
      if (ratio < 1.3) d = st.pad;
    }
    const alt = secondDir(dx, dy, d);
    st.ang = d < 0 ? null : headingFrom(dx, dy, !stick);
    if (d !== st.pad || alt !== st.alt) { st.pad = d; st.alt = alt; paintAll(); }
  }
  function pointerEnd(e) {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    pointers.delete(e.pointerId);
    const st = inputs[p.pid];
    if (p.type === 'fire') st.fires.delete(e.pointerId);
    else if (st.padId === e.pointerId) {
      st.padId = null; st.pad = -1; st.alt = -1; st.ang = null; st.anchor = null;
      if (st.padEl) { st.padEl.classList.remove('float'); st.padEl.style.transform = ''; knobTo(st.padEl, 0, 0); }
    }
    paintAll();
  }
  for (const zone of [zoneL, zoneR]) {
    zone.addEventListener('pointerdown', e => zoneDown(zone, e));
    zone.addEventListener('pointermove', e => { const p = pointers.get(e.pointerId); if (p && p.type === 'pad') padMove(p.pid, e); });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) zone.addEventListener(ev, pointerEnd);
  }
  document.addEventListener('contextmenu', e => { if (screen === 'play' || screen === 'editor') e.preventDefault(); });

  const KEYS = [{ KeyW: 0, KeyD: 1, KeyS: 2, KeyA: 3 }, { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3 }];
  // smoke, mine, rocket: 1 2 3 (or Q E R) for the first player, 8 9 0 (or the numpad) for the second
  const WPN_KEYS = [
    { Digit1: 'smoke', Digit2: 'mine', Digit3: 'missile', KeyQ: 'smoke', KeyE: 'mine', KeyR: 'missile' },
    { Digit8: 'smoke', Digit9: 'mine', Digit0: 'missile', Numpad1: 'smoke', Numpad2: 'mine', Numpad3: 'missile' },
  ];
  const FIRE = [['Space', 'KeyJ', 'KeyK'], ['Enter', 'NumpadEnter', 'Numpad0', 'Slash', 'ShiftRight']];
  function keyOwner(code) {
    for (let i = 0; i < 2; i++) {
      const pid = localDuo() ? i : 0;
      if (KEYS[i][code] !== undefined) return { pid, dir: KEYS[i][code] };
      if (FIRE[i].includes(code)) return { pid, fire: true };
    }
    return null;
  }
  window.addEventListener('keydown', e => {
    if (screen !== 'play') return;
    if (e.code === 'KeyP' || e.code === 'Escape') {
      e.preventDefault();
      if (open('settings')) closeSettings();
      else if (!open('result') && !open('over')) pause(!paused);
      return;
    }
    if (paused || open('result') || open('over')) return;
    if (e.code === 'KeyC' && mateIn()) { e.preventDefault(); if (!e.repeat) nextOrder(); return; }
    if (e.code === 'KeyF') { e.preventDefault(); callFalcon(); return; }
    if (e.code === 'KeyH') { e.preventDefault(); if (!e.repeat) blowHorn(); return; }
    // between arena waves the number keys pick cards instead of weapons
    const ar = game.arena, ck = ar && ar.phase === 'cards' && { Digit1: [0, 0], Digit2: [0, 1], Digit3: [0, 2], Digit8: [1, 0], Digit9: [1, 1], Digit0: [1, 2], Numpad1: [1, 0], Numpad2: [1, 1], Numpad3: [1, 2] }[e.code];
    if (ck) {
      e.preventDefault();
      const pid = NET.active ? myPid : ck[0];
      if (ar.offers[pid] && !e.repeat) chooseCard(pid, ar.offers[pid][ck[1]]);
      return;
    }
    const wk = WPN_KEYS.findIndex(m => m[e.code]);
    // while building, the weapon keys place a wall, place a gun, and say ready
    if (wk >= 0 && building()) { e.preventDefault(); if (!e.repeat) buildAct(NET.active || !localDuo() ? myPid : wk, BUILD_OF[WPN_KEYS[wk][e.code]]); return; }
    if ((e.code === 'KeyL' || e.code === 'Period') && game.time === 'night') { e.preventDefault(); if (!e.repeat) useWeapon(e.code === 'Period' ? 1 : 0, 'lights'); return; }
    if (wk >= 0) { e.preventDefault(); if (!e.repeat) useWeapon(wk, WPN_KEYS[wk][e.code]); return; }
    const k = keyOwner(e.code);
    if (!k) return;
    e.preventDefault();
    TB.audio.init();
    const st = inputs[k.pid];
    if (k.fire) st.keyFire = true;
    else if (!st.keys.includes(k.dir)) st.keys.push(k.dir);
    paintAll();
  });
  window.addEventListener('keyup', e => {
    const k = keyOwner(e.code);
    if (!k) return;
    const st = inputs[k.pid];
    if (k.fire) st.keyFire = false; else st.keys = st.keys.filter(d => d !== k.dir);
    paintAll();
  });
  window.addEventListener('blur', resetInput);

  let gamepads = false;
  const gpPrev = [{}, {}];
  window.addEventListener('gamepadconnected', () => { gamepads = true; });
  function pollGamepads() {
    const pads = (navigator.getGamepads ? [...navigator.getGamepads()] : []).filter(Boolean);
    for (let i = 0; i < 2; i++) {
      const duoPads = localDuo();
      const gp = pads[i], pid = duoPads ? i : 0, st = inputs[pid];
      if (!gp) { if (i === 0 || duoPads) { st.gp = -1; st.gpFire = false; } continue; }
      const b = k => gp.buttons[k] && gp.buttons[k].pressed;
      let dir = -1, alt = -1, ang = null;
      const held = [b(12) ? 0 : -1, b(15) ? 1 : -1, b(13) ? 2 : -1, b(14) ? 3 : -1].filter(d => d >= 0);
      if (held.length) {
        dir = held[0];
        alt = held.find(d => (d & 1) !== (dir & 1));
        if (alt === undefined) alt = -1;
        ang = headingOfKeys(held);
      } else {
        const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
        if (Math.hypot(ax, ay) > 0.4) ang = headingFrom(ax, ay);
        if (Math.hypot(ax, ay) > 0.4) dir = Math.abs(ax) > Math.abs(ay) ? (ax > 0 ? 1 : 3) : (ay > 0 ? 2 : 0);
        alt = secondDir(ax, ay, dir);
      }
      st.gp = dir; st.gpAlt = alt; st.gpAng = ang;
      const fire = b(0) || b(1) || b(5) || b(7);
      if (fire !== st.gpFire) { st.gpFire = fire; paintAll(); }
      const prev = gpPrev[i];
      if (b(9) && !prev.start && screen === 'play') pause(!paused);
      if (b(3) && !prev.falcon && screen === 'play' && !paused) callFalcon();
      // X: smoke, LB: mine, LT: rocket
      for (const [btn, w] of [[2, 'smoke'], [4, 'mine'], [6, 'missile']]) if (b(btn) && !prev[w] && screen === 'play' && !paused) { if (building()) buildAct(NET.active || !localDuo() ? myPid : pid, BUILD_OF[w]); else useWeapon(pid, w); }
      // Back: headlights
      if (b(8) && !prev.lamp && screen === 'play' && !paused && game.time === 'night') useWeapon(pid, 'lights');
      prev.lamp = b(8);
      prev.start = b(9); prev.falcon = b(3); prev.smoke = b(2); prev.mine = b(4); prev.missile = b(6);
      if (!duoPads) break;
    }
  }

  // ---------- the menu's drifting sand: motes on the wind and the odd glint of gold ----------
  const sandCv = $('menu-sand'), sandCtx = sandCv.getContext('2d');
  let motes = [];
  function menuSand(dt) {
    const dpr = Math.min(2, window.devicePixelRatio || 1), w = Math.round(window.innerWidth * dpr), h = Math.round(window.innerHeight * dpr);
    if (sandCv.width !== w || sandCv.height !== h) { sandCv.width = w; sandCv.height = h; motes = []; }
    const n = Math.round(Math.min(70, (w * h) / (14000 * dpr * dpr)));
    while (motes.length < n) motes.push({ x: Math.random() * w, y: Math.random() * h, v: 0.3 + Math.random() * 1.1, r: (0.6 + Math.random() * 1.8) * dpr, p: Math.random() * 6.3, gold: Math.random() < 0.12 });
    const k = Math.min(3, dt / 16.7);
    sandCtx.clearRect(0, 0, w, h);
    for (const m of motes) {
      m.x += m.v * k * dpr * 0.9; m.y += Math.sin(m.p += 0.02 * k) * 0.25 * dpr;
      if (m.x > w + 10) { m.x = -10; m.y = Math.random() * h; }
      const a = m.gold ? 0.35 + 0.35 * Math.sin(m.p * 3) : 0.22;
      sandCtx.fillStyle = m.gold ? 'rgba(255,210,110,' + a.toFixed(2) + ')' : 'rgba(230,200,150,' + a + ')';
      sandCtx.beginPath(); sandCtx.arc(m.x, m.y, m.r, 0, 6.283); sandCtx.fill();
    }
  }

  // ---------- celebration: confetti over the victory card, numbers that count up ----------
  function confetti(host) {
    const c = el('canvas', 'confetti');
    host.append(c);
    const dpr = Math.min(2, window.devicePixelRatio || 1), w = c.width = Math.round(host.clientWidth * dpr), h = c.height = Math.round(host.clientHeight * dpr), g = c.getContext('2d');
    const cols = ['#F2B134', '#FFE27A', '#3FB36A', '#4A9BE0', '#E0699C', '#FFFFFF', '#FF8A3C'];
    const bits = Array.from({ length: 90 }, () => ({
      x: w / 2 + (Math.random() - 0.5) * w * 0.3, y: h * 0.28, vx: (Math.random() - 0.5) * 14 * dpr, vy: (-4 - Math.random() * 10) * dpr,
      r: Math.random() * 6.3, vr: (Math.random() - 0.5) * 0.4, s: (4 + Math.random() * 5) * dpr, c: cols[Math.floor(Math.random() * cols.length)],
    }));
    let t0 = performance.now();
    const step = now => {
      const t = now - t0;
      g.clearRect(0, 0, w, h);
      for (const b of bits) {
        b.vy += 0.35 * dpr; b.vx *= 0.985; b.vy *= 0.985; b.x += b.vx; b.y += b.vy; b.r += b.vr;
        g.save(); g.translate(b.x, b.y); g.rotate(b.r); g.scale(1, Math.abs(Math.cos(b.r * 2)) * 0.8 + 0.2);
        g.globalAlpha = Math.max(0, 1 - t / 2600);
        g.fillStyle = b.c; g.fillRect(-b.s / 2, -b.s / 4, b.s, b.s / 2);
        g.restore();
      }
      if (t < 2600 && c.isConnected) requestAnimationFrame(step); else c.remove();
    };
    requestAnimationFrame(step);
  }
  function countUp(node, to, ms, prefix, suffix) {
    const t0 = performance.now(), from = 0;
    let lastTick = 0;
    const step = now => {
      const k = Math.min(1, (now - t0) / ms), v = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3)));
      node.textContent = (prefix || '') + fmt(v) + (suffix || '');
      if (now - lastTick > 70 && k < 1) { lastTick = now; TB.audio.play('tick'); node.classList.add('tick'); setTimeout(() => node.classList.remove('tick'), 60); }
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // ---------- main loop ----------
  let last = performance.now(), acc = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(200, now - last);
    last = now;
    if (gamepads) pollGamepads();
    if (screen === 'menu') menuSand(dt);
    if ((screen === 'menu' || screen === 'oasis') && now - oasisAt > 90) { oasisAt = now; TB.village.draw($(screen === 'menu' ? 'm-oasis' : 'o-scene'), save.village, now); }
    if (screen !== 'play') return;
    try { playFrame(now, dt); faults = Math.max(0, faults - 0.2); } catch (e) {
      // one bad moment is skipped; if the battle can't go on, leave it instead of standing still for ever
      if (!faults) console.error(e);
      acc = 0;
      if (++faults > 60) { faults = 0; if (NET.active) NET.leave(true); dropBattle(); goMenu(); gtoast(ICON.lantern, 'توقّفت المعركة', 'حدث خطأ غير متوقع، وتقدّمك محفوظ'); }
    }
  }
  let faults = 0;
  function playFrame(now, dt) {
    if (!paused && game.state === 'play') watchPace(dt); else resetPace();
    if (game.remote) {
      // A guest only draws what the host sends, and sends back its stick and fire button
      if (guest()) NET.clientFrame(now, dirOf(0), fireOf(0), altOf(0), angOf(0));
    } else if (!paused) {
      acc += dt * vfx.timeScale();
      let n = 0;
      const local = NET.active ? 1 : game.people();
      while (acc >= STEP && n < 5) {
        for (let i = 0; i < local; i++) {
          const inp = game.inputs[i], a = angOf(i);
          inp.dir = dirOf(i); inp.alt = altOf(i); inp.free = a !== undefined; inp.ang = inp.free ? a : null; inp.fire = fireOf(i);
        }
        game.update();
        acc -= STEP;
        n++;
      }
      if (n === 5) acc = 0;
      if ((keepT += dt) >= KEEP_EVERY) keepBattle();
      if (hosting()) NET.hostFrame();
    } else acc = 0;
    tutorialTick();
    if (!paused || guest()) vfx.update(dt, game);
    draw();
    updateHud();
    if (!tiltView.hidden) paintTilt();
    const p = game.players && game.players[myPid] && game.players[myPid].tank;
    TB.audio.engine(!paused && game.state === 'play' && p ? (p.moving ? 'move' : 'idle') : 'off');
  }
  requestAnimationFrame(frame);

  // ---------- map editor (26x26 blocks of 8px) ----------
  const BRUSHES = [['#', 1, 'طين'], ['@', 2, 'حجر'], ['~', 3, 'ماء'], ['%', 4, 'نخيل'], ['-', 5, 'كثبان'], ['*', 6, 'رمال متحركة'], ['T', 'tower', 'برج للعقارب'], ['.', 0, 'ممحاة']];
  const emptyMap = () => Array.from({ length: 26 }, () => '.'.repeat(26));
  let edMap = store.get('custom', null);
  if (!Array.isArray(edMap) || edMap.length !== 26) edMap = emptyMap();
  // only what the brushes can lay: maps drawn at random before could hold cages and mirrors
  edMap = edMap.map(r => String(r).replace(/[^.#@~%*T-]/g, '.').padEnd(26, '.').slice(0, 26));
  let brush = '#', brushSize = 2, painting = null;
  const protectedBlock = (bx, by) => (by <= 1 && (bx <= 1 || bx === 12 || bx === 13 || bx >= 24)) || (by >= 24 && (bx === 8 || bx === 9 || bx === 16 || bx === 17)) || (by >= 23 && bx >= 11 && bx <= 14);
  const setBlock = (x, y, ch) => { edMap[y] = edMap[y].slice(0, x) + ch + edMap[y].slice(x + 1); };
  function tilesToBlocks(rows) {
    const half = { '[': ['#', 'l'], ']': ['#', 'r'], '^': ['#', 't'], '_': ['#', 'b'], '{': ['@', 'l'], '}': ['@', 'r'], '/': ['@', 't'], '\\': ['@', 'b'] };
    const out = [];
    for (let y = 0; y < 26; y++) {
      let row = '';
      for (let x = 0; x < 26; x++) {
        let ch = rows[y >> 1][x >> 1];
        const h = half[ch], sx = x & 1, sy = y & 1;
        if (ch === 'T') ch = sx || sy ? '.' : 'T';
        else if ('QLC=:rhubv'.includes(ch)) ch = '.';
        else if (ch === 'B' || ch === 'w') ch = '~';
        else if (ch === 'm' || ch === 'n') ch = '@';
        if (!h) row += ch;
        else row += (h[1] === 'l' && !sx) || (h[1] === 'r' && sx) || (h[1] === 't' && !sy) || (h[1] === 'b' && sy) ? h[0] : '.';
      }
      out.push(row);
    }
    return out;
  }
  const ecv = $('ecv'), ectx = ecv.getContext('2d');
  function drawEditor() {
    if (screen !== 'editor') return;
    preview.preview(L.custom(edMap));
    ectx.imageSmoothingEnabled = false;
    ectx.drawImage(preview.renderPreview(), 0, 0, ecv.width, ecv.height);
    ectx.strokeStyle = 'rgba(0,0,0,.14)';
    ectx.lineWidth = 1;
    ectx.beginPath();
    for (let i = 1; i < 13; i++) {
      const p = Math.round(i * ecv.width / 13) + 0.5;
      ectx.moveTo(p, 0); ectx.lineTo(p, ecv.height);
      ectx.moveTo(0, p); ectx.lineTo(ecv.width, p);
    }
    ectx.stroke();
  }
  function blockAt(e) {
    const r = ecv.getBoundingClientRect();
    return [Math.floor((e.clientX - r.left) / r.width * 26), Math.floor((e.clientY - r.top) / r.height * 26)];
  }
  const towerAt = (x, y) => !!edMap[y & ~1] && edMap[y & ~1][x & ~1] === 'T';
  function paintAt(e) {
    let [bx, by] = blockAt(e);
    if (bx < 0 || by < 0 || bx > 25 || by > 25) return;
    let changed = false;
    if (painting === 'T') {
      bx &= ~1; by &= ~1;
      if ([0, 1].some(dy => [0, 1].some(dx => protectedBlock(bx + dx, by + dy))) || edMap[by][bx] === 'T') return;
      if (edMap.join('').split('T').length - 1 >= 4) { gtoast(ICON.tower, 'أربعة أبراج تكفي', 'امسح برجاً لتضع غيره'); painting = null; return; }
      for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) setBlock(bx + dx, by + dy, '.');
      setBlock(bx, by, 'T');
      changed = true;
    } else {
      if (brushSize === 2) { bx &= ~1; by &= ~1; }
      for (let y = by; y < by + brushSize; y++) {
        for (let x = bx; x < bx + brushSize; x++) {
          // a tower fills its whole tile: painting on any part of it takes it away
          if (towerAt(x, y)) { setBlock(x & ~1, y & ~1, '.'); changed = true; }
          if (protectedBlock(x, y) || edMap[y][x] === painting) continue;
          setBlock(x, y, painting);
          changed = true;
        }
      }
    }
    if (changed) { store.set('custom', edMap); drawEditor(); }
  }
  ecv.addEventListener('pointerdown', e => {
    e.preventDefault();
    try { ecv.setPointerCapture(e.pointerId); } catch (err) { /* synthetic events */ }
    const [bx, by] = blockAt(e);
    // Tapping a block that already holds the brush erases it, so mistakes are quick to undo
    painting = edMap[by] && (brush === 'T' ? towerAt(bx, by) : edMap[by][bx] === brush) && brush !== '.' ? '.' : brush;
    paintAt(e);
  });
  ecv.addEventListener('pointermove', e => { if (painting && painting !== 'T') paintAt(e); });
  for (const ev of ['pointerup', 'pointercancel']) ecv.addEventListener(ev, () => { painting = null; });
  for (const [ch, type, name] of BRUSHES) {
    const b = el('button', 'brush');
    b.title = name;
    b.setAttribute('aria-label', name);
    b.dataset.v = ch;
    if (type === 'tower') b.append(img(ICON.tower));
    else if (type) b.append(img(V('terrain:' + type)));
    else b.append(el('span', 'erase', '✕'));
    b.onclick = () => { brush = ch; renderBrushes(); };
    $('brushes').append(b);
  }
  function renderBrushes() {
    for (const b of $('brushes').children) b.setAttribute('aria-pressed', String(b.dataset.v === brush));
    for (const b of $('e-size').children) b.setAttribute('aria-pressed', String(+b.dataset.v === brushSize));
  }
  $('e-size').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { brushSize = +b.dataset.v; renderBrushes(); } });
  $('e-clear').onclick = () => { edMap = emptyMap(); store.set('custom', edMap); drawEditor(); };
  $('e-random').onclick = () => {
    edMap = tilesToBlocks(L.get(L.count + 1 + Math.floor(Math.random() * 400)).rows);
    store.set('custom', edMap);
    drawEditor();
  };
  $('e-play').onclick = () => { playersWanted = 1; openBrief(L.custom(edMap.slice()), 'custom'); };

  let codeAction = null;
  function codeDialog(title, hint, text, action) {
    $('cb-title').textContent = title;
    $('cb-hint').textContent = hint;
    $('cb-text').value = text;
    $('cb-text').readOnly = !action;
    codeAction = action;
    $('cb-cancel').hidden = !action;
    $('codebox').hidden = false;
    if (!action) setTimeout(() => $('cb-text').select(), 50);
  }
  $('cb-ok').onclick = async () => {
    if (codeAction && (await codeAction($('cb-text').value)) === false) return;
    $('codebox').hidden = true;
  };
  $('cb-cancel').onclick = () => { $('codebox').hidden = true; };
  $('e-share').onclick = async () => {
    const link = SITE + '?map=' + L.encodeMap(edMap);
    if (navigator.share) {
      try { await navigator.share({ title: 'خريطتي في حُرّاس الواحة', text: 'جرّب الخريطة التي صمّمتها!', url: link }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(link); gtoast(ICON.pu.mason, 'نُسخ رابط الخريطة', 'أرسله لأصدقائك ليفتحوها'); return; } catch (e) { /* fall through */ }
    codeDialog('رابط خريطتك', 'انسخ الرابط وأرسله لأصدقائك:', link, null);
  };
  $('e-import').onclick = () => codeDialog('افتح خريطة', 'الصق رابط الخريطة أو رمزها هنا:', '', text => {
    const rows = L.decodeMap(text);
    if (!rows) { gtoast(ICON.tower, 'رمز غير صحيح', 'تأكد أنك نسخت الرمز كاملاً'); return false; }
    edMap = rows; store.set('custom', edMap); drawEditor();
    gtoast(ICON.pu.mason, 'فُتحت الخريطة', 'جرّبها أو عدّل عليها');
  });
  renderBrushes();

  // A shared link (?map=...) opens straight in the editor
  const shared = new URLSearchParams(location.search).get('map');
  if (shared) {
    const rows = L.decodeMap(shared);
    if (rows) { edMap = rows; store.set('custom', edMap); setTimeout(() => { show('editor'); gtoast(ICON.pu.mason, 'خريطة مشتركة', 'صمّمها صديقك: العب عليها!'); }, 50); }
    try { history.replaceState(null, '', location.pathname); } catch (e) { /* file:// */ }
  }

  // ---------- boot ----------
  applySettings();
  show('menu');
  TB.ui = {
    game, show, startStage, openBrief, settings, save, inputs, ICON, fmt, gtoast, toast, powerupToast, dyingBanner, vibrate, codeDialog,
    goMenu, hideOverlays, remoteEnd, remotePause, persist,
    screen: () => screen,
    saveSettings: () => store.set('settings', settings),
    customMap: () => edMap.slice(),
    pickOnline: () => { onlinePick = true; buildJourney(); show('journey'); },
    showChat, chats: () => chats.slice(), vehIcon, vehRow, hornAt,
  };
  NET.init();
  // An invitation link (?room=CODE) opens the room straight away
  const invited = new URLSearchParams(location.search).get('room');
  if (invited) {
    setTimeout(() => NET.open(TB.net.cleanCode(invited)), 60);
    try { history.replaceState(null, '', location.pathname + (new URLSearchParams(location.search).get('peer') ? '?peer=' + new URLSearchParams(location.search).get('peer') : '')); } catch (e) { /* file:// */ }
  }
})();
