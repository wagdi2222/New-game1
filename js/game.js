// Game engine: a 208x208 field of 4px terrain cells, 16px vehicles (32px boss), 60 ticks per second.
// Missions: defend the well, collect water skins, destroy towers, escort a caravan, survive the night, beat the boss,
// free the prisoners and bring them to the well, and guard Commander Salem's car on its rounds.
(function () {
  'use strict';
  const TB = window.TB = window.TB || {};
  const S = TB.sprites;

  const FIELD = 208, NC = 52;
  const EMPTY = 0, MUD = 1, STONE = 2, WATER = 3, PALM = 4, DUNE = 5, QUICK = 6, SALT = 7, BRIDGE = 8, GLASS_A = 9, GLASS_B = 10;
  // a copper mirror fills a whole tile and stands on its diagonal: A leans like \ and B like /
  const glass = c => c === GLASS_A || c === GLASS_B;
  const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
  const WELL = { x: 96, y: 192 };
  const P_SPAWN = [{ x: 64, y: 192 }, { x: 128, y: 192 }, { x: 32, y: 192 }, { x: 160, y: 192 }];
  const PALETTES = ['p1', 'p2', 'p3', 'p4'];
  const TOP_SPAWNS = [{ x: 96, y: 0 }, { x: 192, y: 0 }, { x: 0, y: 0 }];
  const PLAYER_SPEED = 0.75;
  // Duels between friends: corners for 'last one standing'; two teams (seats 1+3, 2+4) and their bases for the flag
  const DUEL_SPAWN = [{ x: 0, y: 192 }, { x: 192, y: 0 }, { x: 192, y: 192 }, { x: 0, y: 0 }];
  const FLAG_SPAWN = [{ x: 32, y: 192 }, { x: 160, y: 0 }, { x: 0, y: 160 }, { x: 192, y: 32 }];
  const BASES = [{ x: 0, y: 192 }, { x: 192, y: 0 }];
  const DUEL_TIME = { duel: 180, flag: 240, hill: 180 }, CAPS_TO_WIN = 3;
  // Hold the well: the spring in the middle scores for whoever holds it alone
  const FIREWORK_RGB = ['91,209,122', '111,179,242', '185,148,240', '245,162,83'], TEAM_RGB = ['87,192,114', '90,168,234'];
  const HILL = { x: 104, y: 104, r: 24 }, HOLD_TO_WIN = 60 * 60, HILL_COLORS = ['#5BD17A', '#6FB3F2', '#B994F0', '#F5A253'];
  const DUEL_POWERUPS = ['shield', 'hammer', 'dates', 'coffee', 'qirba', 'triple'];

  const ENEMY = [
    { id: 'jeep', name: 'الجوّال', design: 'jeep', speed: 1.05, bullet: 2.2, hp: 1, score: 100, coins: 5, fire: 1 },
    { id: 'scorpion', name: 'العقرب', design: 'scorpion', speed: 0.6, bullet: 2.6, hp: 2, score: 200, coins: 10, fire: 1, burst: true },
    { id: 'mortar', name: 'المدفعية', design: 'mortar', speed: 0.45, bullet: 0, hp: 2, score: 300, coins: 15, fire: 0, mortar: true },
    { id: 'miner', name: 'زارع الألغام', design: 'miner', speed: 0.7, bullet: 2.2, hp: 2, score: 250, coins: 12, fire: 0.5, mines: true },
    { id: 'heavy', name: 'الحصن', design: 'heavy', speed: 0.42, bullet: 2.6, hp: 4, score: 400, coins: 20, fire: 1 },
    // met later on the journey: a shield in front that only a flank gets round, a mechanic who plates the others, a long gun
    { id: 'warden', name: 'حامل الترس', design: 'warden', speed: 0.5, bullet: 2.2, hp: 2, score: 350, coins: 16, fire: 0.7, shield: true },
    { id: 'fixer', name: 'المُصلِح', design: 'fixer', speed: 0.66, bullet: 0, hp: 2, score: 300, coins: 18, fire: 0, fixer: true },
    { id: 'sniper', name: 'القنّاص', design: 'sniper', speed: 0.5, bullet: 5.2, hp: 1, score: 300, coins: 16, fire: 0, sniper: true },
  ];
  // From which level on the newer kinds join in, and how often next to the region's own mix
  const NEWCOMERS = [{ kind: 5, from: 6, w: 1.4 }, { kind: 6, from: 9, w: 0.9 }, { kind: 7, from: 12, w: 1.1 }];
  const SHIELD_ARC = 0.42, FIX_REACH = 44, FIX_TIME = 150, SNIPE_TIME = 74, SNIPE_LOCK = 20;
  // A different boss for each region: the moving fort, the Scorpion King who charges, the giant catapult that
  // throws boulders, the pirate ship off the coast, and the gang's chief who fights in three phases
  const BOSSES = {
    fort: { id: 'fort', tag: 'حصن يمشي على عجلات', name: 'القلعة المتحركة', short: 'القلعة', arrives: 'وصلت', design: 'boss', pal: 'enemy', speed: 0.38, bullet: 2.6, score: 3000, coins: 150, fire: 1 },
    king: { id: 'king', tag: 'سيّد الرمال ذو الكلّابات', name: 'ملك العقارب', short: 'الملك', arrives: 'وصل', design: 'king', pal: 'enemy', speed: 0.46, bullet: 2.6, score: 3000, coins: 150, fire: 1 },
    catapult: { id: 'catapult', tag: 'يرمي الصخور من بعيد', name: 'المنجنيق العملاق', short: 'المنجنيق', arrives: 'وصل', design: 'catapult', pal: 'wood', speed: 0.3, bullet: 2.4, score: 3200, coins: 160, fire: 0.5 },
    ship: { id: 'ship', tag: 'تقصف الشاطئ من البحر', name: 'سفينة القراصنة', short: 'السفينة', arrives: 'وصلت', design: 'ship', pal: 'ship', speed: 0.34, bullet: 2.6, score: 3400, coins: 170, fire: 1 },
    chief: { id: 'chief', tag: 'رأس عصابة العقارب', name: 'زعيم العقارب', short: 'الزعيم', arrives: 'وصل', design: 'chief', pal: 'enemy', speed: 0.4, bullet: 2.8, score: 5000, coins: 250, fire: 1 },
    driller: { id: 'driller', tag: 'يغوص في الرمل ويخرج من تحتك', name: 'الحفّار العملاق', short: 'الحفّار', arrives: 'وصل', design: 'driller', pal: 'enemy', speed: 0.42, bullet: 2.6, score: 5500, coins: 280, fire: 1 },
    // the final battle: the gang's sultan, who learns another boss's trick each time he is hurt
    sultan: { id: 'sultan', tag: 'سيّد العصابة وصاحب كل الحيل', name: 'سلطان العقارب', short: 'السلطان', arrives: 'وصل', design: 'sultan', pal: 'enemy', speed: 0.44, bullet: 2.8, score: 9000, coins: 500, fire: 1 },
    // the second chapter: the vizier's armoured train runs back and forth on its line across the salt flats
    train: { id: 'train', tag: 'قلعة تجري على سكّة حديد', name: 'القطار المدرّع', short: 'القطار', arrives: 'وصل', design: 'train', pal: 'enemy', speed: 0.5, bullet: 2.8, score: 7000, coins: 350, fire: 1 },
  };
  // the third chapter: the vizier's submarine, out of reach under water, surfacing around the islands to fire
  BOSSES.sub = { id: 'sub', tag: 'تغوص وتصعد حيث لا تتوقع', name: 'الغوّاصة العملاقة', short: 'الغوّاصة', arrives: 'وصلت', design: 'sub', pal: 'sea', speed: 1.1, bullet: 2.8, score: 8000, coins: 400, fire: 1 };
  // the fourth chapter: the brass giant, with plates turning about it and a beam that the city's mirrors throw around
  BOSSES.titan = { id: 'titan', tag: 'حارس المدينة الذي لا ينام', name: 'مارد النحاس', short: 'المارد', arrives: 'استيقظ', design: 'titan', pal: 'brass', speed: 0.36, bullet: 2.6, score: 9000, coins: 450, fire: 0.8 };
  // its three plates: how far out they turn and half the arc each covers; the beam: the warning, the moment it holds still, the fire
  const PLATE_R = 21, PLATE_ARC = 0.52, BEAM_WARN = 58, BEAM_LOCK = 22, BEAM_FIRE = 48, MAX_TURNS = 6;
  // her decks: x of the two bridgeless berths in the middle strait, the side channels, and the three bridges (x of their middle)
  const SUB_ROW = 80, SUB_MID = [64, 112], SUB_SIDE = [0, 176], SUB_BRIDGES = [56, 104, 152], BRIDGE_REPAIR = 540;
  // What the guardians can build between waves of the survival arena, with the dirhams the battle has earned
  const BUILDS = {
    wall: { name: 'سور', desc: 'يوقف المركبات والقذائف، وتعبره قذائفكم', cost: 15, hp: 6, max: 18 },
    gun: { name: 'مدفع حارس', desc: 'يطلق وحده على أقرب عدو', cost: 50, hp: 6, max: 4 },
  };
  const BUILD_ORDER = Object.keys(BUILDS), BUILD_TIME = 60 * 25, GUN_REACH = 80;
  // the armoured train's cars, behind the locomotive
  const TRAIN_CARS = ['gun', 'mortar', 'troop', 'gun'], CAR_NAME = { gun: 'عربة المدفع', mortar: 'عربة الهاون', troop: 'عربة الجنود' };
  // What the sultan learns at each quarter of his health, and how the announcer calls it
  const SULTAN_PHASES = [null,
    ['يندفع كالملك ويقصف كالقلعة', 'السلطان'],
    ['يرمي الصخور ويطلق من جانبيه', 'غضب السلطان'],
    ['يستدعي رجاله ويطلق مروحة نار', 'جنون السلطان'],
    ['يغوص في الرمل كالحفّار', 'آخر حيل السلطان'],
  ];
  const BOSS = BOSSES.fort;
  // Cannon levels from the blacksmith's hammer (and the souq): faster shells, two shells, then shells that break stone
  const PLAYER = [
    { design: 'A', bullet: 2.5, max: 1, dmg: 1, power: false },
    { design: 'B', bullet: 4, max: 1, dmg: 1, power: false },
    { design: 'C', bullet: 4, max: 2, dmg: 1, power: false },
    { design: 'D', bullet: 4, max: 2, dmg: 2, power: true },
  ];
  const DIFF = {
    easy: { lives: 4, eSpeed: 0.85, eFire: 0.55, eBullet: 0.85, maxOn: 3, spawnMul: 1.3, shield: 300, chase: 0.6, wellHp: 6, skinAllow: 3, camels: 1, bossMul: 0.75, timeMul: 0.85, loot: 2, elite: 0.6 },
    normal: { lives: 3, eSpeed: 1, eFire: 1, eBullet: 1, maxOn: 4, spawnMul: 1, shield: 180, chase: 1, wellHp: 4, skinAllow: 2, camels: 2, bossMul: 1, timeMul: 1, loot: 1, elite: 1 },
    hard: { lives: 3, eSpeed: 1.12, eFire: 1.45, eBullet: 1.1, maxOn: 5, spawnMul: 0.8, shield: 150, chase: 1.3, wellHp: 3, skinAllow: 1, camels: 2, bossMul: 1.3, timeMul: 1.15, loot: 1, elite: 1.5 },
    // opened by finishing the first two parts: the journey in the mirror, with elites everywhere
    nightmare: { lives: 2, eSpeed: 1.2, eFire: 1.7, eBullet: 1.18, maxOn: 5, spawnMul: 0.72, shield: 130, chase: 1.45, wellHp: 3, skinAllow: 1, camels: 2, bossMul: 1.5, timeMul: 1.2, loot: 1, elite: 3 },
  };
  const POWERUPS = ['shield', 'whirl', 'mason', 'hammer', 'falcon', 'dates', 'coffee', 'qirba', 'najda', 'triple'];
  // A chain of kills close together multiplies the points; the announcer names each link
  const COMBO_GAP = 180, COMBO_TEXT = ['', '', 'ضربة مزدوجة!', 'ثلاثية!', 'رباعية!', 'خماسية!', 'لا يُوقَف!'];
  const FURY_TIME = 480, TRIPLE_TIME = 720;
  // Secondary weapons, a few of each per battle: a smoke pot that hides the guardians and blinds the gang,
  // a mine laid behind the car, and a guided rocket that flies over walls to the nearest raider
  const WEAPONS = ['smoke', 'mine', 'missile'];
  const AMMO = { smoke: 1, mine: 2, missile: 1 };
  const WEAPON_NAME = { smoke: 'دخان', mine: 'لغم', missile: 'صاروخ' };
  // Skills from the souq: two for each of armour, cannon and engine, one of them in use at a time
  const PERKS = {
    reflect: { line: 'armor', name: 'الدرع العاكس', desc: 'ثلث قذائف العدو التي تصيبك ترتدّ عليه بدل أن تؤذيك.', price: 700 },
    mend: { line: 'armor', name: 'الدرع المرمِّم', desc: 'تستعيد نقطة صحة كل ثماني ثوانٍ لا تُصاب فيها.', price: 800 },
    bounce: { line: 'cannon', name: 'القذيفة المرتدّة', desc: 'قذيفتك ترتدّ مرة عن الحجر وحافة الميدان فتصيب من خلفه.', price: 700 },
    shrapnel: { line: 'cannon', name: 'القذيفة المتشظّية', desc: 'تتطاير شظايا قذيفتك فتصيب كل عدو قريب من الهدف.', price: 900 },
    tracks: { line: 'engine', name: 'جنزير الكثبان', desc: 'لا تبطئك الكثبان ولا تمسكك الرمال المتحركة ولا يجرفك السيل.', price: 600 },
    nitro: { line: 'engine', name: 'محرك النيترو', desc: 'كلما أُصبت اندفعت بسرعة مضاعفة ثانيتين لتفلت من الخطر.', price: 650 },
  };

  // The guardians' four vehicles; a team never takes two of the same. Each changes how the battle plays:
  // the guardian fills its fury faster, the gazelle is quick and slips past shells while moving, the mountain
  // carries extra armour and two guns and crushes mud walls, and the archer lobs shells over walls.
  const VEHICLES = {
    guard: { name: 'الحارس', tag: 'متوازن', icon: 'A', speed: 1, hp: 0, reload: 1, shell: 1, fury: 1.35,
      desc: 'متوازن في السرعة والدرع والنار، وحميّته تمتلئ أسرع من غيره.' },
    gazelle: { name: 'الغزال', tag: 'خفيف وسريع', icon: 'G', speed: 1.3, hp: -1, reload: 0.7, shell: 1.2, fury: 1, dodge: 0.3,
      desc: 'أسرع العربات وأسرعها إطلاقاً، ويراوغ نحو ثلث القذائف وهو يتحرك، لكن درعه أخفّ.' },
    mountain: { name: 'الجبل', tag: 'ثقيل', icon: 'H', speed: 0.78, hp: 2, reload: 1.45, shell: 1, fury: 1, twin: true, ram: true,
      desc: 'درع إضافي ومدفعان معاً في كل إطلاقة، ويدهس جدران الطين، لكنه بطيء.' },
    archer: { name: 'الرامي', tag: 'مدفعية', icon: 'R', speed: 0.92, hp: 0, reload: 1, shell: 1, fury: 1, lob: true,
      desc: 'يقذف قنابل تطير فوق الجدران وتنفجر في الهدف وما حوله، لكنها أبطأ وصولاً.' },
  };
  const VEHICLE_ORDER = ['guard', 'gazelle', 'mountain', 'archer'];

  // Elite raiders: now and then a raider comes with a trait, a coloured aura and a bigger reward
  const ELITES = {
    gold: { name: 'مدرّع ذهبي', color: '#FFD45A', glow: '255,212,90', score: 2.5, coins: 3 },
    ghost: { name: 'شبح', color: '#C3B2FF', glow: '195,178,255', score: 2, coins: 2 },
    split: { name: 'منقسم', color: '#7CF29A', glow: '124,242,154', score: 1.5, coins: 2 },
    bomber: { name: 'انتحاري', color: '#FF6A3C', glow: '255,106,60', score: 2, coins: 2 },
  };
  const ELITE_ORDER = ['gold', 'ghost', 'split', 'bomber'];
  const GHOST_CYCLE = 200, GHOST_OFF = 120;

  // The survival arena: wave after wave; after each one every guardian picks one of three cards
  const CARDS = {
    armor: { name: 'درع أثقل', desc: 'نقطة صحة إضافية لعربتك', max: 3 },
    reload: { name: 'يد سريعة', desc: 'إطلاق أسرع بنحو الخُمس', max: 3 },
    speed: { name: 'محرّك مشحون', desc: 'عربتك أسرع', max: 3 },
    power: { name: 'قذائف ثقيلة', desc: 'كل قذيفة تضرب أقوى', max: 2 },
    life: { name: 'نَفَس جديد', desc: 'حياة إضافية', max: 9 },
    falcon: { name: 'صقر الصحراء', desc: 'صقر إضافي ترسله متى شئت', max: 9 },
    ammo: { name: 'صندوق ذخيرة', desc: 'دخان وفخ وصاروخ إضافي', max: 9 },
    fury: { name: 'قلب حامٍ', desc: 'الحميّة تمتلئ أسرع', max: 2 },
    guard: { name: 'درع الموجة', desc: 'درع لست ثوانٍ في بداية كل موجة', max: 1 },
    vamp: { name: 'غنيمة الحرب', desc: 'كل ست قتلات تعيد نقطة صحة', max: 1 },
    well: { name: 'بنّاء الواحة', desc: 'يرمّم البئر ويزيد تحمّله', max: 9, team: true },
    mason: { name: 'سور الحجر', desc: 'سور حجري حول البئر في أول كل موجة', max: 1, team: true },
    coins: { name: 'كيس الدراهم', desc: 'دراهم أكثر من كل غنيمة', max: 2 },
  };
  const CARD_ORDER = Object.keys(CARDS);
  const ARENA_BOSSES = ['king', 'fort', 'catapult', 'chief', 'driller', 'sultan'];
  const CARD_TIME = 60 * 20, ARENA_REST = 150;
  const arabic = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);

  // 8px ring of mud around the well
  const FORTRESS = [];
  for (const bx of [88, 96, 104, 112]) {
    for (const by of [184, 192, 200]) {
      if (bx !== 88 && bx !== 112 && by !== 184) continue;
      for (const [ox, oy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) FORTRESS.push([bx / 4 + ox, by / 4 + oy]);
    }
  }

  let shade = null;
  const cloudShade = () => {
    if (shade) return shade;
    shade = document.createElement('canvas');
    shade.width = 96; shade.height = 60;
    const c = shade.getContext('2d');
    for (const [x, y, r] of [[30, 32, 26], [52, 24, 23], [68, 34, 24], [46, 38, 21]]) {
      const q = c.createRadialGradient(x, y, 1, x, y, r);
      q.addColorStop(0, 'rgba(20,16,40,0.75)'); q.addColorStop(0.55, 'rgba(20,16,40,0.45)'); q.addColorStop(1, 'rgba(20,16,40,0)');
      c.fillStyle = q; c.fillRect(0, 0, 96, 60);
    }
    return shade;
  };
  const hit = (ax, ay, aw, ah, bx, by, bw, bh) => ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  const solid = c => c === MUD || c === STONE || c === WATER || c >= GLASS_A;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  // Headings: 0 points right and they grow clockwise; ANG holds the four old directions (up, right, down, left)
  const ANG = [-Math.PI / 2, 0, Math.PI / 2, Math.PI];
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const unit = a => { const c = Math.cos(a), q = Math.sin(a); return [Math.abs(c) < 1e-6 ? 0 : c, Math.abs(q) < 1e-6 ? 0 : q]; };
  const toward = (a, want, step) => { const d = wrap(want - a); return Math.abs(d) <= step ? want : wrap(a + Math.sign(d) * step); };
  // The nearest of the four directions; the old one holds on until the heading is well past the diagonal
  const nearDir = (a, was) => {
    if (was >= 0 && Math.abs(wrap(a - ANG[was])) < 0.92) return was;
    return (Math.round(wrap(a) / (Math.PI / 2)) + 5) % 4;
  };
  // A heading as one small number for the effects: 0 to 3 are the four directions, 4 and up are 64 steps round the circle
  const headCode = a => { for (let d = 0; d < 4; d++) if (Math.abs(wrap(a - ANG[d])) < 0.01) return d; return 4 + ((Math.round(a / (Math.PI / 32)) % 64) + 64) % 64; };
  const ASSIST = 0.13; // how far (about 7 degrees) a shell may lean towards a foe the car is nearly facing
  const TURN = 0.27; // how fast a car swings round, in radians a tick
  const TINT = { dawn: ['#FFE4D4', 'rgba(255,170,120,0.07)'], dusk: ['#F6C496', 'rgba(110,50,140,0.09)'] };

  class Game {
    constructor(hooks) {
      this.hooks = hooks || {};
      const mk = () => { const c = document.createElement('canvas'); c.width = c.height = FIELD; return c; };
      this.frame = mk(); this.fctx = this.frame.getContext('2d');
      this.bg = mk(); this.bgctx = this.bg.getContext('2d'); this.bgImg = this.bgctx.createImageData(FIELD, FIELD);
      this.trees = mk(); this.treectx = this.trees.getContext('2d'); this.treeImg = this.treectx.createImageData(FIELD, FIELD);
      this.dark = mk(); this.darkctx = this.dark.getContext('2d');
      // tyre tracks and scorch marks, painted by the effects layer and slowly fading
      this.decal = mk(); this.decalctx = this.decal.getContext('2d');
      this.detail = 1;
      this.vq = []; this.vqNet = []; this.loadId = 0;
      this.map = new Uint8Array(NC * NC);
      this.road = new Uint8Array(NC * NC);
      this.fx = S.effects();
      this.inputs = [0, 1, 2, 3].map(() => ({ dir: -1, alt: -1, ang: null, free: false, fire: false }));
      this.state = 'idle';
      this.region = 'desert';
      this.waterFrame = 0;
      this.clearEntities();
    }

    sound(n) { if (this.hooks.sound) this.hooks.sound(n); }
    vibrate(p) { if (this.hooks.vibrate) this.hooks.vibrate(p); }
    emit(n, d) { if (this.hooks.event) this.hooks.event(n, d); }
    // Visual events for the high-resolution effects layer; the host also sends them to its guests
    vfx(...ev) {
      this.vq.push(ev);
      if (this.vq.length > 400) this.vq.splice(0, 200);
      if (this.logCells) { this.vqNet.push(ev); if (this.vqNet.length > 200) this.vqNet.splice(0, 100); }
    }
    addEffect(e, quiet) {
      this.effects.push(e);
      if (quiet) return;
      const x = Math.round(e.x), y = Math.round(e.y);
      if (e.kind === 'big') this.vfx('B', x, y, e.scale || 1);
      else if (e.kind === 'small') this.vfx('b', x, y);
      else this.vfx('d', x, y);
    }

    // Draw the field with k x k dots for each of its pixels, so that turned cars and small moves look smooth
    setDetail(k) {
      if (k === this.detail) return;
      this.detail = k;
      this.frame.width = this.frame.height = FIELD * k;
      this.fctx.setTransform(k, 0, 0, k, 0, 0);
      this.fctx.imageSmoothingEnabled = false;
    }

    clearEntities() {
      this.turns = new Map();
      this.tanks = []; this.bullets = []; this.shells = []; this.mines = []; this.towers = []; this.camels = [];
      this.skins = []; this.lanterns = []; this.dhows = []; this.effects = []; this.popups = []; this.spawns = []; this.birds = [];
      this.powerup = null; this.well = null; this.t = 0;
      this.cages = []; this.prisoners = []; this.vip = null; this.storm = 0; this.lastKill = null;
      this.barrels = []; this.drop = null; this.combo = 0; this.comboAt = -999;
      this.wagons = []; this.flood = null; this.floodBand = null; this.floodNext = -1;
      this.clouds = []; this.traps = []; this.missiles = [];
      this.rain = 0; this.bolts = []; this.flashT = 0; this.quake = 0; this.carpet = null; this.evNext = -1;
      this.mirages = []; this.train = null;
      this.pearls = []; this.chest = null; this.broken = []; this.builds = []; this.lampA = [];
      this.vq.length = 0; this.vqNet.length = 0;
      this.decalctx.clearRect(0, 0, FIELD, FIELD);
    }

    // ---------- setup ----------
    start(opts) {
      this.difficulty = DIFF[opts.difficulty] ? opts.difficulty : 'normal';
      this.diff = DIFF[this.difficulty];
      // people first, then those the phone drives; a helper counts as a little less than a player in how much stronger the gang comes
      const people = Math.max(1, Math.min(4, opts.players || 1)), mates = (opts.mates || []).slice(0, 4 - people);
      this.nPlayers = people + mates.length;
      this.extra = people - 1 + mates.length * 0.8;
      // Falcons: one shared pool on a single phone, or each online player's own
      this.sharedFalcons = !Array.isArray(opts.falcons);
      this.falcons = this.sharedFalcons ? opts.falcons || 0 : 0;
      this.stage = opts.stage;
      this.paints = Array.isArray(opts.paints) ? opts.paints.slice(0, 4) : [];
      this.score = 0; this.coins = 0; this.nextId = 1; this.cellLog = [];
      this.players = [];
      for (let i = 0; i < this.nPlayers; i++) {
        const upg = Object.assign({ armor: 0, cannon: 0, engine: 0 }, (opts.playerUpgrades && opts.playerUpgrades[i]) || opts.upgrades || {});
        const veh = opts.vehicles && VEHICLES[opts.vehicles[i]] ? opts.vehicles[i] : 'guard';
        this.players.push({ pid: i, upg, veh, lives: opts.stage && opts.stage.mission === 'tutorial' ? 9 : this.diff.lives, level: Math.min(3, upg.cannon), tank: null, respawn: 0, coffee: 0, falcons: this.sharedFalcons ? 0 : opts.falcons[i] || 0 });
      }
      mates.forEach((m, i) => { this.players[people + i].ai = TB.mate.make(m); });
      this.chestFor = opts.chest || null;
      this.carry = opts.carry || null;
      // Commander Salem's help after a few losses: a sturdier car, or a falcon
      this.assist = opts.assist === 'shield' || opts.assist === 'falcon' ? opts.assist : null;
      if (this.assist === 'falcon') { if (this.sharedFalcons) this.falcons++; else for (const pl of this.players) pl.falcons++; }
      this.load();
    }

    load() {
      const st = this.stage, p = st.params || {};
      this.region = st.region; this.mission = st.mission; this.time = st.time;
      this.clearEntities();
      this.loadId++;
      this.whirl = 0; this.mason = 0;
      // The hardest missions give the well a little more to withstand
      const wellHp = this.diff.wellHp + (this.mission === 'boss' || this.mission === 'survive' ? 2 : this.mission === 'arena' ? 3 : 0) + (p.well || 0);
      this.well = st.well ? { x: WELL.x, y: WELL.y, hp: wellHp, max: wellHp, dead: false, flash: 0, calm: 0 } : null;
      this.parse(st.rows, st.waypoints, !!st.well);
      const coop = 1 + 0.3 * this.extra;
      this.queue = []; this.spawnCount = 0; this.need = 0; this.timer = 0; this.boss = null; this.waveSent = false;
      if (this.mission === 'defend') this.queue = this.makeQueue(Math.round((p.enemies || 20) * (1 + 0.25 * this.extra)));
      if (this.mission === 'collect') this.need = Math.max(1, this.skins.length - this.diff.skinAllow);
      if (this.mission === 'towers') for (const tw of this.towers) { tw.hp = tw.max = Math.round((p.towerHp || 6) * coop); }
      if (this.mission === 'survive') this.timer = this.timerMax = Math.round((p.seconds || 90) * 60 * this.diff.timeMul);
      if (this.mission === 'escort') {
        this.need = Math.min(p.camels || 3, this.diff.camels);
        const [sx, sy] = st.waypoints[0];
        for (let i = 0; i < (p.camels || 3); i++) {
          this.camels.push({ x: sx * 16 - i * 26, y: sy * 16, hp: p.camelHp || 3, max: p.camelHp || 3, wp: 1, left: false, anim: 0, flash: 0, waited: 0, dead: false, arrived: false });
        }
        this.waypoints = st.waypoints.map(([x, y]) => [x * 16, y * 16]);
      }
      if (this.mission === 'rescue') {
        for (const c of this.cages) c.hp = c.max = p.cageHp || 3;
        this.need = Math.max(1, this.cages.length - (this.difficulty === 'hard' || this.difficulty === 'nightmare' ? 0 : 1) - (p.spare || 0));
      }
      if (this.mission === 'intercept') {
        this.waypoints = st.waypoints.map(([x, y]) => [x * 16, y * 16]);
        const n = p.wagons || 4, hp = Math.round((p.wagonHp || 5) * coop), [sx, sy] = this.waypoints[0];
        this.need = Math.max(1, n - this.diff.loot);
        for (let i = 0; i < n; i++) this.wagons.push({ x: sx, y: sy, hp, max: hp, wp: 1, dir: 1, delay: 180 + i * 400, anim: 0, flash: 0, dead: false, escaped: false, moving: false });
      }
      if (this.mission === 'vip') {
        this.waypoints = st.waypoints.map(([x, y]) => [x * 16, y * 16]);
        this.stops = st.stops || [];
        const [sx, sy] = this.waypoints[0], hp = Math.round((p.vipHp || 6) * (this.difficulty === 'easy' ? 1.5 : 1));
        this.vip = { team: 'p', vip: true, size: 16, x: sx, y: sy, hp, max: hp, wp: 1, dir: 1, wait: 0, waited: 0, flash: 0, dead: false, arrived: false, cooldown: 90, bullets: 0, anim: 0, stopsDone: 0 };
      }
      for (const pl of this.players) { pl.trail = []; pl.mods = {}; pl.spoils = 0; pl.lights = true; pl.loud = 0; }
      this.arena = this.mission === 'arena' ? { wave: 0, cleared: 0, phase: 'rest', t: ARENA_REST + 60, offers: [], picks: [], ready: [] } : null;
      // A sandstorm may blow through daytime battles once the journey is under way
      this.storm = 0; this.stormDir = 1; this.stormMax = 0;
      this.stormNext = !st.duel && this.mission !== 'tutorial' && st.time !== 'night' && (st.level || 0) >= 2 ? Math.round(60 * (25 + Math.random() * 35)) : -1;
      // A wadi runs across the field: now and then a flash flood sweeps down it
      this.floodBand = st.wadi != null && !st.duel ? { y0: st.wadi * 16, y1: st.wadi * 16 + 32 } : null;
      this.floodNext = this.floodBand && this.mission !== 'tutorial' ? Math.round(60 * (16 + Math.random() * 10)) : -1;
      // Now and then something happens: a thunderstorm after dark, an earthquake, a merchant's flying carpet
      this.evDone = {};
      this.evNext = !st.duel && this.mission !== 'tutorial' && (st.level || 0) >= 3 ? Math.round(60 * (28 + Math.random() * 30)) : -1;
      if (this.evNext > 0 && this.region === 'salt' && st.time === 'day') this.evNext = Math.round(60 * (12 + Math.random() * 10));
      if (this.mission === 'boss') {
        // two cars on one boss tell more than anywhere else, so a companion makes it tougher too
        this.bossHp = Math.round((p.bossHp || 24) * this.diff.bossMul * (coop + 0.3 * this.players.filter(pl => pl.ai).length));
        this.bossType = BOSSES[p.boss] ? p.boss : 'fort';
        // The ship needs open water down the left edge; any other map gets the fort instead
        if (this.bossType === 'ship' && !this.shipLane()) this.bossType = 'fort';
        // The train needs its railway; a map without one gets the fort instead
        if (this.bossType === 'train' && st.rails == null) this.bossType = 'fort';
        // The submarine needs her lagoon
        if (this.bossType === 'sub' && !st.lagoon) this.bossType = 'fort';
        this.rocks = 0;
      }
      this.spawnTimer = 40;
      this.spawnInterval = Math.round(Math.max(60, 175 - (st.level || 0) * 4) * this.diff.spawnMul * (p.spawn || 1));
      this.met = {};
      this.stats = {
        kills: ENEMY.map(() => 0), boss: 0, towers: 0, falconUses: 0, deaths: 0, hpLost: 0, wellDamaged: false,
        camelsLost: 0, camelsArrived: 0, skinsCollected: 0, skinsStolen: 0, combo: false, recentKills: [],
        prisonersSaved: 0, prisonersLost: 0, cagesOpened: 0, vipHit: false, storms: 0,
        maxCombo: 0, furies: 0, crates: 0, barrels: 0, barrelBest: 0,
        wagonsStopped: 0, wagonsEscaped: 0, floods: 0, drowned: 0,
        smokes: 0, traps: 0, missiles: 0, weaponKills: 0,
      };
      this.endTimer = 0; this.result = null;
      this.duel = st.duel || null; this.flags = []; this.caps = null; this.winner = null;
      if (this.duel) {
        // Everyone starts equal: no bought armour, cannon or engine, and no falcons
        this.timer = this.timerMax = DUEL_TIME[this.duel] * 60;
        this.caps = [0, 0];
        if (this.duel === 'flag') this.flags = BASES.map((b, team) => ({ team, x: b.x, y: b.y, carrier: -1, home: true }));
        this.hill = this.duel === 'hill' ? { holder: -1, contested: false } : null;
        this.puTimer = 360;
        for (const pl of this.players) {
          pl.upg = { armor: 0, cannon: 0, engine: 0 }; pl.level = 0; pl.kills = 0; pl.caps = 0; pl.hold = 0;
          pl.lives = this.duel === 'flag' || this.duel === 'hill' ? 99 : 3;
        }
      }
      for (const pl of this.players) {
        pl.fury = 0; pl.furyT = 0; pl.triple = 0; pl.wcd = 0;
        const armed = !this.duel && this.mission !== 'tutorial', extra = (pl.upg && pl.upg.ammo) || {};
        pl.ammo = {};
        for (const w of WEAPONS) pl.ammo[w] = armed ? AMMO[w] + Math.max(0, Math.min(3, extra[w] | 0)) : 0;
      }
      // Oil barrels on the field, and now and then a supply plane, outside duels and the lesson
      const extras = !this.duel && this.mission !== 'tutorial';
      if (extras) this.placeBarrels(p.barrels ? p.barrels : this.mission === 'boss' ? 3 : 2 + ((st.level || 0) >= 6 ? 1 : 0) + ((st.level || 0) >= 12 ? 1 : 0));
      if (extras && this.region === 'pearl') this.placePearls(3);
      if (extras && this.chestFor) this.placeChest(this.chestFor);
      if (this.carry) this.takeCarry(this.carry);
      this.dropNext = extras ? Math.round(60 * (28 + Math.random() * 16)) : -1;
      for (const inp of this.inputs) { inp.dir = -1; inp.ang = null; inp.fire = false; }
      this.state = 'intro';
    }

    begin() {
      if (this.state !== 'intro') return;
      this.state = 'play';
      for (const pl of this.players) this.spawnPlayer(pl);
      if (this.carry && this.well && this.players.some(pl => pl.mods.mason)) { this.mason = 900; this.setFortress(STONE); }
      if (this.mission === 'boss') {
        const at = this.bossType === 'ship' ? { x: 0, y: 64 } : this.bossType === 'train' ? { x: FIELD + 8, y: this.stage.rails * 16 } : this.bossType === 'sub' ? { x: SUB_MID[0], y: SUB_ROW } : { x: 88, y: 0 };
        this.spawns.push({ team: 'e', kind: -1, x: at.x, y: at.y, t: 90, big: true, btype: this.bossType });
      }
      this.sound('start');
    }

    makeQueue(n) {
      const kinds = [];
      for (let i = 0; i < n; i++) kinds.push(this.pickKind());
      kinds.sort((a, b) => a + Math.random() * 2.5 - (b + Math.random() * 2.5));
      return kinds.map((kind, i) => ({ kind, bonus: i % 7 === 3 }));
    }

    pickKind() {
      const mix = this.stage.mix || [6, 4, 0, 0, 1], lvl = this.lvl();
      const w = mix.map((m, k) => m * (1 + lvl * 0.025 * k));
      while (w.length < 5) w.push(0);
      for (const c of NEWCOMERS) w[c.kind] = lvl >= c.from && this.mission !== 'tutorial' ? c.w * Math.min(1.6, 0.8 + (lvl - c.from) * 0.05) : 0;
      let r = Math.random() * w.reduce((a, b) => a + b, 0);
      for (let k = 0; k < w.length; k++) if ((r -= w[k]) <= 0) return k;
      return 0;
    }

    parse(rows, waypoints, well) {
      this.map.fill(EMPTY);
      this.road.fill(0);
      const TYPES = { '#': MUD, '@': STONE, '~': WATER, '%': PALM, '-': DUNE, '*': QUICK, ':': SALT, B: WATER, w: WATER, b: BRIDGE, v: BRIDGE, m: GLASS_A, n: GLASS_B };
      // road codes: 3 railway, 4 and 5 planks laid for crossing sideways and up or down
      const ROAD = { '=': 2, r: 3, h: 4, u: 5, b: 4, v: 5 };
      const HALF = {
        '[': [MUD, 0, 0, 2, 4], ']': [MUD, 2, 0, 2, 4], '^': [MUD, 0, 0, 4, 2], '_': [MUD, 0, 2, 4, 2],
        '{': [STONE, 0, 0, 2, 4], '}': [STONE, 2, 0, 2, 4], '/': [STONE, 0, 0, 4, 2], '\\': [STONE, 0, 2, 4, 2],
      };
      const k = rows.length === 26 ? 2 : 4;
      for (let ty = 0; ty < rows.length; ty++) {
        for (let tx = 0; tx < rows[ty].length; tx++) {
          const ch = rows[ty][tx], px = tx * k * 4, py = ty * k * 4;
          if (ch === 'T') this.towers.push({ x: px, y: py, hp: 6, max: 6, flash: 0, dead: false });
          else if (ch === 'Q') this.skins.push({ x: px, y: py, taken: false });
          else if (ch === 'L') this.lanterns.push({ x: px + 3, y: py + 2 });
          else if (ch === 'B') this.dhows.push({ x: px, y: py });
          else if (ch === 'C') this.cages.push({ x: px, y: py, hp: 3, max: 3, open: false, flash: 0 });
          if (ROAD[ch]) {
            for (let y = 0; y < k; y++) for (let x = 0; x < k; x++) this.road[(ty * k + y) * NC + tx * k + x] = ROAD[ch];
            if (!TYPES[ch]) continue;
          }
          let type = TYPES[ch], x0 = 0, y0 = 0, w = k, h = k;
          if (!type && HALF[ch]) {
            [type, x0, y0, w, h] = HALF[ch];
            if (k === 2) { x0 /= 2; y0 /= 2; w /= 2; h /= 2; }
          }
          if (!type) continue;
          for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) this.map[(ty * k + y0 + y) * NC + tx * k + x0 + x] = type;
        }
      }
      if (well) for (const [cx, cy] of FORTRESS) this.map[cy * NC + cx] = MUD;
      if (waypoints) {
        for (let i = 0; i + 1 < waypoints.length; i++) {
          const [ax, ay] = waypoints[i], [bx, by] = waypoints[i + 1];
          for (let tx = Math.min(ax, bx); tx <= Math.max(ax, bx); tx++) {
            for (let ty = Math.min(ay, by); ty <= Math.max(ay, by); ty++) {
              if (tx < 0 || tx > 12) continue;
              for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
                const idx = (ty * 4 + y) * NC + tx * 4 + x;
                if (this.road[idx] < 4) this.road[idx] = 1;
                this.map[idx] = EMPTY;
              }
            }
          }
        }
      }
      this.refreshGround();
    }

    // After the whole map changes: list the cells that move, and paint everything again
    refreshGround() {
      this.animCells = [];
      for (let i = 0; i < this.map.length; i++) if (this.map[i] === WATER || this.map[i] === QUICK || this.map[i] === BRIDGE || glass(this.map[i])) this.animCells.push(i);
      this.redrawTerrain();
    }

    // ---------- terrain drawing ----------
    paintCell(cx, cy) {
      const i0 = cy * NC + cx, type = this.map[i0], road = this.road[i0], d = this.bgImg.data;
      const drawn = type === MUD || type === STONE || type === WATER || type === DUNE || type === QUICK || type === SALT || type === BRIDGE || glass(type) ? type : EMPTY;
      const low = drawn !== MUD && drawn !== STONE;
      // water is pale and foamy where it meets the ground (and lava has a dark crust there)
      const sea = drawn === WATER, dry = (ax, ay) => { if (ax < 0 || ay < 0 || ax >= NC || ay >= NC) return false; const c = this.map[ay * NC + ax]; return c !== WATER && c !== BRIDGE && this.road[ay * NC + ax] < 4; };
      // the edges of sand drifts, quicksand and salt crumble into the ground around them
      const loose = (drawn === DUNE || drawn === QUICK || drawn === SALT) && [[0, -1], [1, 0], [0, 1], [-1, 0]].map(([ox, oy]) => { const ax = cx + ox, ay = cy + oy; return ax >= 0 && ay >= 0 && ax < NC && ay < NC && this.map[ay * NC + ax] !== drawn; });
      const shore = sea && [dry(cx, cy - 1), dry(cx + 1, cy), dry(cx, cy + 1), dry(cx - 1, cy)];
      for (let y = cy * 4; y < cy * 4 + 4; y++) {
        for (let x = cx * 4; x < cx * 4 + 4; x++) {
          const i = (y * FIELD + x) * 4;
          let col = S.terrainPixel(drawn, x, y, this.waterFrame, this.region, road);
          if (sea) {
            const off = Math.min(shore[0] ? y & 3 : 9, shore[1] ? 3 - (x & 3) : 9, shore[2] ? 3 - (y & 3) : 9, shore[3] ? x & 3 : 9);
            if (off < 9) col = S.shorePixel(off, x, y, this.waterFrame, this.region) || col;
            // round the corners of a pool
            const u = shore[3] ? x & 3 : shore[1] ? 3 - (x & 3) : 9, v = shore[0] ? y & 3 : shore[2] ? 3 - (y & 3) : 9;
            if (u + v < 2) col = S.terrainPixel(EMPTY, x, y, 0, this.region, 0); else if (u + v === 2 && u < 3 && v < 3) col = S.shorePixel(0, x, y, this.waterFrame, this.region) || col;
          }
          if (loose) {
            const off = Math.min(loose[0] ? y & 3 : 9, loose[1] ? 3 - (x & 3) : 9, loose[2] ? 3 - (y & 3) : 9, loose[3] ? x & 3 : 9);
            const both = (loose[0] || loose[2]) && (loose[1] || loose[3]) ? Math.min(loose[3] ? x & 3 : 9, loose[1] ? 3 - (x & 3) : 9) + Math.min(loose[0] ? y & 3 : 9, loose[2] ? 3 - (y & 3) : 9) : 9;
            if (off < 3 && S.hash(x * 7 + 3, y * 11 + 5) > 0.3 + off * 0.27 || both < 3) col = S.terrainPixel(EMPTY, x, y, 0, this.region, road);
          }
          // walls and palms cast a short shadow down and to the right
          const k = low && this.shaded(x, y) ? (drawn === WATER ? 0.82 : 0.76) : 1;
          d[i] = col[0] * k; d[i + 1] = col[1] * k; d[i + 2] = col[2] * k; d[i + 3] = 255;
        }
      }
      this.bgDirty = true;
    }

    shaded(x, y) {
      const tall = (px, py) => {
        if (px < 0 || py < 0) return false;
        const c = this.map[(py >> 2) * NC + (px >> 2)];
        return c === MUD || c === STONE;
      };
      if (tall(x - 1, y - 1) || tall(x - 2, y - 2)) return true;
      const px = x - 3, py = y - 3;
      return px >= 0 && py >= 0 && this.map[(py >> 2) * NC + (px >> 2)] === PALM && !!S.terrainPixel(PALM, px, py, 0, this.region);
    }

    paintAround(cx, cy) {
      this.paintCell(cx, cy);
      if (cx + 1 < NC) this.paintCell(cx + 1, cy);
      if (cy + 1 < NC) { this.paintCell(cx, cy + 1); if (cx + 1 < NC) this.paintCell(cx + 1, cy + 1); }
    }

    redrawTerrain() {
      for (let cy = 0; cy < NC; cy++) for (let cx = 0; cx < NC; cx++) this.paintCell(cx, cy);
      const d = this.treeImg.data;
      for (let y = 0; y < FIELD; y++) {
        for (let x = 0; x < FIELD; x++) {
          const i = (y * FIELD + x) * 4;
          const col = this.map[(y >> 2) * NC + (x >> 2)] === PALM ? S.terrainPixel(PALM, x, y, 0, this.region) : null;
          if (col) { d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255; } else d[i + 3] = 0;
        }
      }
      this.treectx.putImageData(this.treeImg, 0, 0);
    }

    setCell(cx, cy, type) {
      const i = cy * NC + cx;
      if (this.map[i] === type) return;
      this.map[i] = type;
      this.paintAround(cx, cy);
      if (this.logCells) this.cellLog.push(i, type);
    }

    cellAt(x, y) {
      const cx = Math.floor(x / 4), cy = Math.floor(y / 4);
      if (cx < 0 || cy < 0 || cx >= NC || cy >= NC) return STONE;
      return this.map[cy * NC + cx];
    }

    cellsIn(x, y, w, h, test) {
      const cx0 = Math.max(0, Math.floor(x / 4)), cy0 = Math.max(0, Math.floor(y / 4));
      const cx1 = Math.min(NC - 1, Math.floor((x + w - 0.001) / 4)), cy1 = Math.min(NC - 1, Math.floor((y + h - 0.001) / 4));
      let n = 0;
      for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) if (test(this.map[cy * NC + cx])) n++;
      return n;
    }

    setFortress(type) {
      for (const [cx, cy] of FORTRESS) {
        if (this.tanks.some(t => !t.dead && hit(cx * 4, cy * 4, 4, 4, t.x, t.y, t.size, t.size))) continue;
        this.setCell(cx, cy, type);
      }
    }

    // ---------- vehicles ----------
    makeTank(team, kind, x, y, extra) {
      const spec = team === 'p' ? null : kind < 0 ? BOSS : ENEMY[kind];
      const t = {
        team, kind, x, y, size: kind < 0 && team === 'e' ? 32 : 16, dir: team === 'p' ? 0 : 2,
        id: this.nextId++, hp: spec ? (kind < 0 ? this.bossHp : spec.hp) : 3, bonus: false,
        bullets: 0, cooldown: 0, anim: 0, moving: false, blocked: false, shield: 0, flash: 0, stun: 0,
        sink: 0, sandFree: 0, dead: false, aiTimer: 0, stuck: 0, burst: 0, burstTimer: 0, special: 60 + Math.random() * 120,
      };
      t.max = t.hp;
      Object.assign(t, extra || {});
      // a: the way it faces; diag: a second direction it drives in at the same time; ox, oy: a jump still being smoothed over
      t.a = ANG[t.dir]; t.diag = -1; t.free = false; t.ox = t.oy = 0; t.aimT = 0; t.aimA = 0; t.aimCd = 120 + Math.random() * 200;
      return t;
    }

    spawnPoint(pid) { return (this.duel === 'flag' ? FLAG_SPAWN : this.duel ? DUEL_SPAWN : P_SPAWN)[pid]; }
    spawnPlayer(pl) {
      const sp = this.spawnPoint(pl.pid);
      this.spawns.push({ team: 'p', pid: pl.pid, x: sp.x, y: sp.y, t: 36 });
    }

    // The vehicle a guardian drives
    vehOf(pid) { const pl = pid == null ? null : this.players[pid]; return VEHICLES[pl && pl.veh] || VEHICLES.guard; }

    // The skill a guardian has chosen for one line of upgrades (none in duels)
    perkOf(pid, line) {
      const pl = pid == null ? null : this.players[pid], k = pl && pl.upg && pl.upg.perks;
      return k && PERKS[k[line]] && PERKS[k[line]].line === line ? k[line] : null;
    }

    // Whether vehicle b is an enemy of vehicle a
    isFoe(a, b) {
      if (!a || !b || a === b) return false;
      if (this.duel && a.team === 'p' && b.team === 'p') return this.duel === 'flag' ? (a.pid & 1) !== (b.pid & 1) : true;
      return a.team !== b.team;
    }
    teamOf(pid) { return pid & 1; }

    tankBlocked(t, x, y) {
      const s = t.size;
      if (x < 0 || y < 0 || x > FIELD - s || y > FIELD - s) return true;
      // a car steered freely is a hair slimmer against walls, so it needn't line up exactly with a gap
      const i = t.free ? 1 : 0, bx = x + i, by = y + i, bs = s - i * 2;
      if (this.cellsIn(bx, by, bs, bs, solid)) return true;
      if (this.well && hit(bx, by, bs, bs, this.well.x, this.well.y, 16, 16)) return true;
      for (const tw of this.towers) if (!tw.dead && hit(bx, by, bs, bs, tw.x, tw.y, 16, 16)) return true;
      for (const c of this.cages) if (!c.open && hit(bx, by, bs, bs, c.x, c.y, 16, 16)) return true;
      for (const ba of this.barrels) if (!ba.dead && hit(bx, by, bs, bs, ba.x, ba.y, 8, 8)) return true;
      const v = this.vip;
      if (v && t !== v && !v.dead && !v.arrived && v.x > -16 && hit(x, y, s, s, v.x, v.y, 16, 16) && !hit(t.x, t.y, s, s, v.x, v.y, 16, 16)) return true;
      for (const c of this.camels) {
        if (c.dead || c.arrived || c.x <= -16 || !hit(x, y, s, s, c.x, c.y, 16, 16)) continue;
        // A tank a camel walked past can always drive away from it
        if (!hit(t.x, t.y, s, s, c.x, c.y, 16, 16)) return true;
      }
      for (const b of this.builds) if (hit(x, y, s, s, b.x, b.y, 16, 16) && !hit(t.x, t.y, s, s, b.x, b.y, 16, 16)) return true;
      if (this.train) for (const c of this.train.cars) if (hit(x, y, s, s, c.x + 1, c.y + 1, 30, 30) && !hit(t.x, t.y, s, s, c.x + 1, c.y + 1, 30, 30)) return true;
      for (const o of this.tanks) {
        if (o === t || o.dead || o.dig >= 2) continue;
        // Vehicles that already overlap (fresh spawns) may drive apart
        if (hit(x, y, s, s, o.x, o.y, o.size, o.size) && !hit(t.x, t.y, s, s, o.x, o.y, o.size, o.size)) return true;
      }
      return false;
    }

    // Turning onto the other axis snaps to the 8px grid so vehicles slip into corridors easily
    turn(t, dir) {
      if ((dir & 1) !== (t.dir & 1)) {
        const axis = t.dir & 1 ? 'x' : 'y', v = t[axis];
        const near = Math.round(v / 8) * 8, far = near > v ? Math.floor(v / 8) * 8 : Math.ceil(v / 8) * 8;
        for (const c of [near, far]) {
          const nx = axis === 'x' ? c : t.x, ny = axis === 'y' ? c : t.y;
          if (c === v || !this.tankBlocked(t, nx, ny)) { t[axis] = c; t[axis === 'x' ? 'ox' : 'oy'] += v - c; break; }
        }
      }
      t.dir = dir;
    }

    // ---------- driving at any angle ----------
    // The way a vehicle faces as a unit vector: exact for cars steered freely or cutting across, else one of the four directions
    headingOf(t) {
      if (t.free) return t.a;
      if (t.diag >= 0) return Math.atan2(DY[t.dir] + DY[t.diag], DX[t.dir] + DX[t.diag]);
      return t.dir == null ? t.a || 0 : ANG[t.dir];
    }
    face(t) { return unit(this.headingOf(t)); }

    // Move along any heading. Against a wall the car slides along it, and a gap just off to the side draws it in.
    drive(t, a, dist) {
      const [cx, cy] = unit(a), n = Math.max(1, Math.ceil(dist)), s = dist / n;
      let moved = false;
      t.hitX = t.hitY = t.blocked = false;
      for (let i = 0; i < n; i++) {
        const dx = cx * s, dy = cy * s;
        if (!this.tankBlocked(t, t.x + dx, t.y + dy)) { t.x += dx; t.y += dy; moved = true; continue; }
        const xMain = Math.abs(cx) >= Math.abs(cy), minor = xMain ? cy : cx;
        const okX = dx !== 0 && !this.tankBlocked(t, t.x + dx, t.y), okY = dy !== 0 && !this.tankBlocked(t, t.x, t.y + dy);
        if (!okX && dx) t.hitX = true;
        if (!okY && dy) t.hitY = true;
        if (xMain ? !okX : !okY) t.blocked = true;
        // nearly straight into a wall: look for a gap within half a car to either side before anything else
        if (t.blocked && Math.abs(minor) < 0.4) {
          const side = this.gapBeside(t, xMain, Math.sign(xMain ? cx : cy), minor);
          if (side) {
            const k = Math.sign(side) * Math.min(s * 0.9, Math.abs(side)), nx = xMain ? t.x : t.x + k, ny = xMain ? t.y + k : t.y;
            if (!this.tankBlocked(t, nx, ny)) { t.x = nx; t.y = ny; moved = true; t.blocked = false; continue; }
          }
        }
        // slide along it, a little faster than that share of the push alone would give
        if (okX && (xMain || !okY)) {
          const full = Math.sign(dx) * Math.min(s, Math.abs(dx) * 1.3);
          t.x += this.tankBlocked(t, t.x + full, t.y) ? dx : full; moved = true; continue;
        }
        if (okY) {
          const full = Math.sign(dy) * Math.min(s, Math.abs(dy) * 1.3);
          t.y += this.tankBlocked(t, t.x, t.y + full) ? dy : full; moved = true; continue;
        }
        break;
      }
      return moved;
    }
    // How far to step sideways to get past what is ahead (0: no gap close enough)
    gapBeside(t, xMain, sign, lean) {
      const near = lean < 0 ? [-1, 1] : [1, -1];
      for (let k = 1; k <= 7; k++) for (const q of near) {
        const o = k * q, x = xMain ? t.x : t.x + o, y = xMain ? t.y + o : t.y;
        if (Math.abs(lean) > 0.26 && q !== near[0] && k > 3) continue;
        if (!this.tankBlocked(t, xMain ? x + sign * 2 : x, xMain ? y : y + sign * 2) && !this.tankBlocked(t, x, y)) return o;
      }
      return 0;
    }
    // Back onto the 8px grid, for raiders after cutting across and for a car going back to four directions
    straighten(t) {
      t.diag = -1;
      for (const axis of ['x', 'y']) {
        const v = t[axis], near = Math.round(v / 8) * 8, far = near > v ? Math.floor(v / 8) * 8 : Math.ceil(v / 8) * 8;
        for (const c of [near, far]) {
          if (c === v) break;
          if (this.tankBlocked(t, axis === 'x' ? c : t.x, axis === 'y' ? c : t.y)) continue;
          t[axis] = c; t[axis === 'x' ? 'ox' : 'oy'] += v - c;
          break;
        }
      }
    }
    // Every tick: hulls swing round to the way they are going, and grid jumps fade out
    swing(t) {
      t.ox = Math.abs(t.ox) < 0.05 ? 0 : t.ox * 0.72; t.oy = Math.abs(t.oy) < 0.05 ? 0 : t.oy * 0.72;
      if (t.free) return;
      if (t.aimT > 0) { t.a = toward(t.a, t.aimA, 0.2); return; }
      if (t.kick > 0) { t.kick--; return; }
      t.a = toward(t.a, this.headingOf(t), t.size > 16 ? 0.14 : 0.34);
    }

    // Nothing hard between two points
    openLine(x0, y0, x1, y1, stop) {
      const d = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / (d || 1), uy = (y1 - y0) / (d || 1);
      for (let k = 8; k < d - stop; k += 3) {
        const x = x0 + ux * k, y = y0 + uy * k, c = this.cellAt(x, y);
        if (c === MUD || c === STONE || glass(c)) return false;
        if (this.well && !this.well.dead && hit(x - 2, y - 2, 4, 4, this.well.x, this.well.y, 16, 16)) return false;
      }
      return true;
    }
    // The foe a guardian is facing, within a narrow cone and with a clear line to it
    aimAt(t, cone) {
      const cx = t.x + 8, cy = t.y + 8, a = this.headingOf(t);
      let best = null, bs = 1e9;
      const consider = (x, y, r) => {
        const d = Math.hypot(x - cx, y - cy);
        if (d < 4 || d > 150 || x < 0 || y < 0 || x > FIELD || y > FIELD) return;
        const at = Math.atan2(y - cy, x - cx), off = Math.abs(wrap(at - a));
        if (off > Math.atan2(r, d) + cone) return;
        const score = d + off * 90;
        if (score < bs && this.openLine(cx, cy, x, y, r)) { bs = score; best = { x, y, a: at, d }; }
      };
      for (const o of this.tanks) if (!o.dead && !(o.dig >= 2) && !o.faded && this.isFoe(t, o)) consider(o.x + o.size / 2, o.y + o.size / 2, o.size / 2);
      for (const tw of this.towers) if (!tw.dead) consider(tw.x + 8, tw.y + 8, 8);
      for (const c of this.cages) if (!c.open) consider(c.x + 8, c.y + 8, 7);
      for (const w of this.wagons) if (!w.dead && !w.escaped && w.delay <= 0 && w.x >= 0) consider(w.x + 8, w.y + 8, 7);
      if (this.train) for (const c of this.train.cars) if (!c.dead) consider(c.x + 16, c.y + 16, 14);
      return best;
    }
    // The heading a guardian's shell leaves on: where the car points, leaning a little towards a foe it nearly faces
    steer(t) {
      if (!t.free || this.duel) return this.headingOf(t);
      const tg = this.aimAt(t, ASSIST);
      return tg ? toward(t.a, tg.a, ASSIST) : t.a;
    }
    // A boss turns its guns on the nearest guardian, as far as they reach round from the way it faces
    bossAim(e, face, reach) {
      const cx = e.x + e.size / 2, cy = e.y + e.size / 2;
      let best = null, bd = 170;
      for (const pl of this.players) {
        const p = pl.tank;
        if (!p || this.hidden(p) || this.unseen(p, e)) continue;
        const d = Math.hypot(p.x + 8 - cx, p.y + 8 - cy), a = Math.atan2(p.y + 8 - cy, p.x + 8 - cx);
        if (d < bd && Math.abs(wrap(a - face)) < reach) { bd = d; best = a; }
      }
      return best;
    }

    // Could the vehicle take a step that way, after the grid snap a turn would make?
    canGo(t, dir) {
      let x = t.x, y = t.y;
      if ((dir & 1) !== (t.dir & 1)) {
        const alongX = (t.dir & 1) === 1, v = alongX ? x : y;
        const near = Math.round(v / 8) * 8, far = near > v ? Math.floor(v / 8) * 8 : Math.ceil(v / 8) * 8;
        for (const c of [near, far]) {
          const nx = alongX ? c : x, ny = alongX ? y : c;
          if (c === v || !this.tankBlocked(t, nx, ny)) { x = nx; y = ny; break; }
        }
      }
      return !this.tankBlocked(t, x + DX[dir], y + DY[dir]);
    }

    moveTank(t, dist) {
      const dx = DX[t.dir], dy = DY[t.dir];
      let moved = false;
      t.blocked = false;
      while (dist > 1e-6) {
        const s = Math.min(1, dist), nx = t.x + dx * s, ny = t.y + dy * s;
        if (!this.tankBlocked(t, nx, ny)) { t.x = nx; t.y = ny; moved = true; dist -= s; continue; }
        const cur = dx ? t.x : t.y, sign = dx || dy;
        const target = sign > 0 ? Math.ceil(cur - 1e-6) : Math.floor(cur + 1e-6);
        if (Math.abs(target - cur) > 1e-6) {
          const tx = dx ? target : t.x, ty = dy ? target : t.y;
          if (!this.tankBlocked(t, tx, ty)) { t.x = tx; t.y = ty; moved = true; }
        }
        t.blocked = true;
        break;
      }
      return moved;
    }

    // Dunes slow vehicles down; quicksand holds them for a moment
    terrainFactor(t) {
      if (t.team === 'p' && this.perkOf(t.pid, 'engine') === 'tracks') return 1;
      return (this.cellAt(t.x + t.size / 2, t.y + t.size / 2) === DUNE ? 0.55 : 1) * (t.wet > 0 ? 0.6 : 1);
    }
    sinking(t) {
      if (t.dig >= 2) return false;
      if (t.team === 'p' && this.perkOf(t.pid, 'engine') === 'tracks') return false;
      if (t.sink > 0) { if (--t.sink === 0) t.sandFree = 90; return true; }
      if (t.sandFree > 0) { t.sandFree--; return false; }
      if (this.cellAt(t.x + t.size / 2, t.y + t.size / 2) === QUICK) {
        t.sink = 45;
        if (t.team === 'p') { this.sound('sand'); this.toast('رمال متحركة!'); }
        return true;
      }
      return false;
    }

    fire(t) {
      if (t.cooldown > 0 || t.stun > 0) return;
      if (t.team === 'p') {
        this.players[t.pid].loud = 50;
        const pl = this.players[t.pid], spec = PLAYER[pl.level], fury = pl.furyT > 0, triple = pl.triple > 0, veh = this.vehOf(t.pid);
        if (veh.lob) return this.lob(t, pl, spec, fury, triple);
        const aim = this.steer(t);
        const offs = veh.twin ? (triple ? [-8, -3, 3, 8] : [-3, 3]) : triple ? [-5, 0, 5] : [0];
        if (t.bullets + offs.length > (spec.max + (fury ? 1 : 0)) * offs.length) return;
        for (const off of offs) {
          const b = this.shoot(t, off, spec.bullet * veh.shell * (fury ? 1.15 : 1), spec.dmg + (fury ? 1 : 0) + this.mod(t.pid, 'power'), spec.power || fury, aim);
          if (fury) b.fury = true;
        }
        t.cooldown = Math.round((spec.max > 1 ? 10 : 6) * veh.reload * (1 - 0.17 * this.mod(t.pid, 'reload')) * (pl.coffee > 0 ? 0.5 : 1) * (fury ? 0.55 : 1));
        this.sound(triple ? 'triple' : veh.twin ? 'twin' : 'shoot');
        return;
      }
      const spec = this.specOf(t);
      if (t.kind < 0) {
        if (t.bullets > 0) return;
        const speed = spec.bullet * this.diff.eBullet;
        if (t.btype === 'ship') return this.broadside(t);
        // the king snaps both claws; the chief fires a wider fan once he is angry
        const fan = (t.btype === 'chief' || t.btype === 'sultan') && t.phase >= 3;
        const offs = t.btype === 'titan' ? (t.phase >= 3 ? [-15, -5, 5, 15] : [-13, 13]) : t.btype === 'king' ? [-12, 12] : t.btype === 'catapult' ? [0] : fan ? [-14, -7, 0, 7, 14] : [-10, 0, 10];
        // the guns follow a guardian who stands off to one side
        const front = ANG[t.dir], seen = this.whirl > 0 || t.btype === 'train' ? null : this.bossAim(t, front, 0.9), aim = seen == null ? front : seen;
        for (const off of offs) this.shoot(t, fan ? off * 0.7 : off, speed, 1, false, fan ? aim + off * 0.016 : aim);
        if (seen != null) { t.a = aim; t.kick = 14; }
        t.cooldown = (t.btype === 'chief' || t.btype === 'sultan') && t.phase >= 2 ? 50 : 70;
      } else {
        if (t.bullets >= (spec.burst ? 2 : 1)) return;
        this.shoot(t, 0, spec.bullet * this.diff.eBullet, 1, false);
        t.cooldown = 25;
        if (spec.burst && !t.burst) { t.burst = 1; t.burstTimer = 9; }
      }
      this.sound('eshoot');
    }

    shoot(t, offset, speed, dmg, power, angle) {
      const half = t.size / 2, a = angle == null ? this.headingOf(t) : angle, [vx, vy] = unit(a);
      const b = {
        id: this.nextId++, x: t.x + half + vx * (half - 2) - vy * offset, y: t.y + half + vy * (half - 2) + vx * offset,
        vx, vy, dir: nearDir(a, -1), speed, dmg, power, owner: t, team: t.team, dead: false, age: 0,
      };
      this.bullets.push(b);
      t.bullets++;
      this.vfx('M', Math.round(b.x), Math.round(b.y), headCode(a), t.team === 'p' ? 1 : 0);
      t.recoil = 6;
      return b;
    }

    // The foe an archer would lob at: the nearest one in a cone ahead, walls or not
    lobTarget(t) {
      const cx = t.x + 8, cy = t.y + 8, [hx, hy] = this.face(t);
      let best = null, bd = 1e9;
      // a big target (a boss, a train car) is easier to find: a wider cone, a little further, and a little preferred
      const consider = (x, y, o, big) => {
        if (x < 0 || y < 0 || x > FIELD || y > FIELD) return;
        const fwd = (x - cx) * hx + (y - cy) * hy, side = Math.abs((x - cx) * hy - (y - cy) * hx);
        if (fwd < 14 || fwd > 110 + (big ? 24 : 0) || side > 18 + fwd * 0.3 + (big ? 14 : 0)) return;
        const score = fwd + side * (big ? 1 : 1.5) - (big ? 10 : 0);
        if (score < bd) { bd = score; best = { x, y, o }; }
      };
      for (const o of this.tanks) if (!o.dead && !(o.dig >= 2) && !o.faded && this.isFoe(t, o)) consider(o.x + o.size / 2, o.y + o.size / 2, o, o.size > 16);
      if (this.train) for (const c of this.train.cars) if (!c.dead) consider(c.x + 16, c.y + 16, null, true);
      for (const tw of this.towers) if (!tw.dead) consider(tw.x + 8, tw.y + 8);
      for (const c of this.cages) if (!c.open) consider(c.x + 8, c.y + 8);
      for (const w of this.wagons) if (!w.dead && !w.escaped && w.delay <= 0 && w.x >= 0) consider(w.x + 8, w.y + 8);
      return best;
    }

    // The archer's cannon: a shell that flies over walls to the nearest foe ahead, or a fixed range if none
    lob(t, pl, spec, fury, triple) {
      const mine = this.shells.filter(x => x.pid === t.pid).length;
      if (mine >= spec.max + (fury ? 1 : 0) + (triple ? 2 : 0)) return;
      const cx = t.x + 8, cy = t.y + 8, [hx, hy] = this.face(t), best = this.lobTarget(t);
      const tg = best || { x: cx + hx * 64, y: cy + hy * 64 };
      // lead a moving foe by about half of where it will be when the shell comes down
      const o = tg.o;
      if (o && o.moving) {
        const v = o.team === 'p' ? PLAYER_SPEED : this.specOf(o).speed * this.diff.eSpeed, k = (34 + Math.hypot(tg.x - cx, tg.y - cy) * 0.22) * v * 0.55;
        const [ox, oy] = this.face(o);
        tg.x += ox * k; tg.y += oy * k;
      }
      const fly = (ox, oy) => {
        const tx = Math.max(4, Math.min(FIELD - 4, tg.x + ox)), ty = Math.max(4, Math.min(FIELD - 4, tg.y + oy));
        const sx = cx + hx * 6, sy = cy + hy * 6;
        this.shells.push({ sx, sy, tx, ty, t: 0, dur: Math.round(34 + Math.hypot(tx - sx, ty - sy) * 0.22), pid: t.pid, dmg: spec.dmg + 1 + (fury ? 1 : 0) + this.mod(t.pid, 'power'), power: spec.power || fury });
      };
      fly(0, 0);
      if (triple) { fly(-hy * 12, hx * 12); fly(hy * 12, -hx * 12); }
      this.vfx('M', Math.round(cx + hx * 6), Math.round(cy + hy * 6), headCode(this.headingOf(t)), 1);
      t.recoil = 6;
      t.cooldown = Math.round(24 * (1 - 0.17 * this.mod(t.pid, 'reload')) * (pl.coffee > 0 ? 0.5 : 1) * (fury ? 0.55 : 1));
      this.sound('mortar');
    }

    // A guardian's lobbed shell lands: it hurts every foe close by, breaks mud (and stone when powerful), sets off barrels
    lobLand(s) {
      const by = s.pid, r = 12, owner = this.players[by] && this.players[by].tank;
      this.addEffect({ x: s.tx, y: s.ty, kind: 'big', t: 0, light: true, scale: 0.9 });
      this.sound('boom');
      for (const e of this.tanks) {
        if (e.dead || e.dig >= 2 || e.faded || e.team !== 'e' && !(this.duel && e.team === 'p' && owner && this.isFoe(owner, e))) continue;
        const dd = Math.hypot(e.x + e.size / 2 - s.tx, e.y + e.size / 2 - s.ty);
        if (dd > r + e.size / 2 - 2) continue;
        const dmg = dd < 6 + e.size / 4 ? s.dmg : Math.max(1, s.dmg - 1);
        if (e.team === 'p') { if (!(e.shield > 0)) this.damagePlayer(e, 1, by); }
        else this.damageEnemy(e, dmg, by);
      }
      for (const w of this.wagons) if (!w.dead && !w.escaped && w.delay <= 0 && Math.hypot(w.x + 8 - s.tx, w.y + 8 - s.ty) < r + 6) this.damageWagon(w, s.dmg, by);
      for (const tw of this.towers) if (!tw.dead && Math.hypot(tw.x + 8 - s.tx, tw.y + 8 - s.ty) < r + 6) this.damageTower(tw, s.dmg);
      if (this.train) for (const c of this.train.cars) if (!c.dead && Math.hypot(c.x + 16 - s.tx, c.y + 16 - s.ty) < r + 14) this.damageCar(c, s.dmg, by);
      for (const m of this.mirages) if (!m.gone && Math.hypot(m.x + 8 - s.tx, m.y + 8 - s.ty) < r + 6) this.vanishMirage(m);
      for (const c of this.cages) if (!c.open && Math.hypot(c.x + 8 - s.tx, c.y + 8 - s.ty) < r + 4) this.damageCage(c, s.dmg);
      for (const ba of this.barrels) if (!ba.dead && Math.hypot(ba.x + 4 - s.tx, ba.y + 4 - s.ty) < r + 4) this.igniteBarrel(ba, by, 6);
      for (const m of this.mines) if (!m.done && Math.hypot(m.x + 4 - s.tx, m.y + 4 - s.ty) < r) { this.explodeMine(m); this.addScore(25, m.x + 4, m.y + 4); }
      const cx0 = Math.floor((s.tx - 8) / 4), cy0 = Math.floor((s.ty - 8) / 4);
      for (let cy = cy0; cy < cy0 + 4; cy++) for (let cx = cx0; cx < cx0 + 4; cx++) {
        if (cx < 0 || cy < 0 || cx >= NC || cy >= NC || Math.hypot(cx * 4 + 2 - s.tx, cy * 4 + 2 - s.ty) >= 9) continue;
        const c = this.map[cy * NC + cx];
        if (c === MUD || (c === STONE && s.power)) this.setCell(cx, cy, EMPTY);
      }
    }

    updatePlayer(pl) {
      if (pl.coffee > 0) pl.coffee--;
      if (pl.wcd > 0) pl.wcd--;
      if (pl.loud > 0) pl.loud--;
      if (pl.triple > 0) pl.triple--;
      if (pl.furyT > 0 && --pl.furyT === 0 && pl.tank) { pl.tank.fury = false; this.vfx('T', Math.round(pl.tank.x + 8), Math.round(pl.tank.y - 4), 'هدأت الحميّة', '#F4E6C8'); }
      const p = pl.tank, inp = this.inputs[pl.pid];
      if (!p) return;
      if (p.shield > 0) p.shield--;
      if (p.cooldown > 0) p.cooldown--;
      if (p.flash > 0) p.flash--;
      if (p.nitro > 0) p.nitro--;
      // the mending armour patches the car up after a quiet spell
      if (p.hp < p.max && this.state === 'play' && this.perkOf(pl.pid, 'armor') === 'mend' && (p.calm = (p.calm || 0) + 1) >= 480) {
        p.hp++; p.calm = 0;
        this.vfx('T', Math.round(p.x + 8), Math.round(p.y - 2), '+١ صحة', '#7DFFB0');
        this.sound('shield');
      }
      if (p.stun > 0) { p.stun--; p.moving = false; return; }
      if (this.state !== 'play') { p.moving = false; return; }
      if (this.sinking(p)) { p.moving = false; if (inp.fire) this.fire(p); return; }
      const veh = this.vehOf(pl.pid);
      const speed = PLAYER_SPEED * veh.speed * (1 + 0.1 * pl.upg.engine + 0.12 * this.mod(pl.pid, 'speed')) * (pl.coffee > 0 ? 1.6 : 1) * (pl.furyT > 0 ? 1.2 : 1) * (p.nitro > 0 ? 1.7 : 1) * this.terrainFactor(p);
      if (inp.free) this.steerFree(pl, p, inp, veh, speed);
      else this.steerFour(pl, p, inp, veh, speed);
      if (p.moving) p.anim++;
      if (this.mission === 'rescue') this.markTrail(pl, p);
      if (inp.fire) this.fire(p);
      this.pickUp(p);
    }

    // Free steering: the car goes wherever the stick points, at any angle, and its gun with it
    steerFree(pl, p, inp, veh, speed) {
      p.free = true;
      const icy = this.cellAt(p.x + 8, p.y + 8) === SALT && this.perkOf(pl.pid, 'engine') !== 'tracks';
      if (inp.ang != null) {
        const off = Math.abs(wrap(inp.ang - p.a));
        p.a = toward(p.a, inp.ang, TURN * Math.sqrt(veh.speed));
        if (icy && off > 1.1 && p.slide > 12) this.vfx('d', Math.round(p.x + 8), Math.round(p.y + 8));
        p.mv = inp.ang;
        // a sharp turn costs a little speed until the hull has come round
        p.moving = this.drive(p, inp.ang, speed * (icy ? 1.08 : 1) * (0.55 + 0.45 * Math.max(0, Math.cos(off))));
        if (veh.ram && p.blocked) this.ram(p);
        p.slide = icy && p.moving ? 26 : 0;
      } else this.coast(p, icy, () => this.drive(p, p.mv == null ? p.a : p.mv, speed * (0.25 + p.slide / 34)));
      p.dir = nearDir(p.a, p.dir);
    }
    // On the salt crust a car keeps sliding for a moment after the stick is let go
    coast(p, icy, move) {
      if (!icy || !(p.slide > 0)) { p.moving = false; p.slide = 0; return; }
      p.slide--;
      p.moving = move();
      if (!p.moving) p.slide = 0;
      else if (p.slide === 24) { this.sound('slide'); if (!this.stats.slid) { this.stats.slid = 1; this.vfx('T', Math.round(p.x + 8), Math.round(p.y - 2), 'زلق!', '#DDF2FF'); } }
    }

    steerFour(pl, p, inp, veh, speed) {
      if (p.free) { p.free = false; this.straighten(p); }
      let dir = inp.dir;
      // Stick pushed between two directions: while the main way is blocked, slide along the other one
      if (dir >= 0 && inp.alt >= 0 && (inp.alt & 1) !== (dir & 1) && !this.canGo(p, dir) && this.canGo(p, inp.alt)) dir = inp.alt;
      const icy = this.cellAt(p.x + 8, p.y + 8) === SALT && this.perkOf(pl.pid, 'engine') !== 'tracks';
      if (dir >= 0) {
        if (dir !== p.dir) { this.turn(p, dir); if (icy && p.slide > 12) this.vfx('d', Math.round(p.x + 8), Math.round(p.y + 8)); }
        p.moving = this.moveTank(p, speed * (icy ? 1.08 : 1));
        if (veh.ram && p.blocked) this.ram(p);
        p.slide = icy && p.moving ? 26 : 0;
      } else this.coast(p, icy, () => this.moveTank(p, speed * (0.25 + p.slide / 34)));
    }

    pickUp(p) {
      for (const q of this.pearls) {
        if (q.taken || !hit(p.x + 1, p.y + 1, 14, 14, q.x, q.y, 10, 10)) continue;
        q.taken = true;
        this.stats.pearls = (this.stats.pearls || 0) + 1;
        this.addScore(200, q.x + 5, q.y + 4);
        this.coins += 20;
        this.vfx('T', q.x + 5, q.y - 4, 'لؤلؤة!', '#FFF3F8');
        this.sound('pearl');
        this.vibrate(20);
      }
      for (const sk of this.skins) {
        if (sk.taken || !hit(p.x + 2, p.y + 2, 12, 12, sk.x + 2, sk.y + 2, 12, 12)) continue;
        sk.taken = 'p';
        this.stats.skinsCollected++;
        this.addScore(150, sk.x + 8, sk.y + 8);
        this.coins += 5;
        this.sound('water');
        this.vibrate(20);
      }
    }

    // The mountain pushes into a mud wall and crumbles it, a strip at a time
    ram(p) {
      if ((p.ramT = (p.ramT || 0) + 1) % 10) return;
      if (p.free) {
        const [hx, hy] = this.face(p), x = p.x + 2 + hx * 6, y = p.y + 2 + hy * 6;
        let broke = false;
        for (let cy = Math.max(0, Math.floor(y / 4)); cy <= Math.min(NC - 1, Math.floor((y + 11.99) / 4)); cy++) for (let cx = Math.max(0, Math.floor(x / 4)); cx <= Math.min(NC - 1, Math.floor((x + 11.99) / 4)); cx++) {
          if (this.map[cy * NC + cx] === MUD) { this.setCell(cx, cy, EMPTY); broke = true; }
        }
        if (broke) { this.vfx('W', Math.round(p.x + 8 + hx * 9), Math.round(p.y + 8 + hy * 9), headCode(p.a), 0); this.sound('mud'); }
        return;
      }
      const d = p.dir, x = d === 1 ? p.x + 16 : d === 3 ? p.x - 4 : p.x, y = d === 2 ? p.y + 16 : d === 0 ? p.y - 4 : p.y;
      const w = d & 1 ? 4 : 16, h = d & 1 ? 16 : 4;
      let broke = false;
      for (let cy = Math.floor(y / 4); cy <= Math.floor((y + h - 0.01) / 4); cy++) for (let cx = Math.floor(x / 4); cx <= Math.floor((x + w - 0.01) / 4); cx++) {
        if (cx >= 0 && cy >= 0 && cx < NC && cy < NC && this.map[cy * NC + cx] === MUD) { this.setCell(cx, cy, EMPTY); broke = true; }
      }
      if (!broke) return;
      this.vfx('W', Math.round(x + w / 2), Math.round(y + h / 2), d, 0);
      this.sound('mud');
    }

    // How far into the journey the battle feels: the arena climbs with its waves
    lvl() { return this.arena ? Math.min(30, 2 + this.arena.wave * 2) : this.stage.level || 0; }
    oasis(pid, k) { const o = ((this.players[pid] || {}).upg || {}).oasis; return (o && o[k]) || 0; }
    mod(pid, k) { const pl = this.players[pid]; return (pl && pl.mods && pl.mods[k]) || 0; }

    // ---------- the survival arena ----------
    updateArena() {
      const a = this.arena;
      if (a.phase === 'build') {
        if (--a.t <= 0 || this.players.every(pl => pl.away || pl.ai || a.ready[pl.pid] || (!pl.tank && pl.respawn <= 0))) { a.phase = 'rest'; a.t = ARENA_REST; }
        return;
      }
      if (a.phase === 'rest') { if (--a.t <= 0) this.startWave(); return; }
      if (a.phase === 'fight') {
        if (!this.queue.length && !this.tanks.some(t => t.team === 'e') && !this.spawns.some(s => s.team === 'e')) this.waveCleared();
        return;
      }
      // choosing cards: those who haven't picked when time runs out get a random one
      const waiting = this.players.filter(pl => !a.picks[pl.pid]);
      for (const pl of waiting) if (pl.away && a.offers[pl.pid].length) this.pickCard(pl.pid, a.offers[pl.pid][0]);
      if (--a.t <= 0) {
        for (const pl of this.players) { const of = a.offers[pl.pid]; if (!a.picks[pl.pid] && of.length) this.pickCard(pl.pid, of[Math.floor(Math.random() * of.length)]); }
        this.startBuilding();
      }
    }
    startWave() {
      const a = this.arena, coop = 1 + 0.35 * this.extra;
      a.wave++; a.phase = 'fight';
      const boss = a.wave % 5 === 0;
      this.queue = this.makeQueue(Math.round((boss ? 3 + a.wave : 4 + a.wave * 2) * coop));
      this.spawnInterval = Math.round(Math.max(40, 150 - a.wave * 8) * this.diff.spawnMul);
      this.spawnTimer = 30;
      if (boss) {
        this.bossType = ARENA_BOSSES[(a.wave / 5 - 1) % ARENA_BOSSES.length];
        this.bossHp = Math.round((12 + a.wave * 2) * this.diff.bossMul * coop);
        this.rocks = 0;
        this.spawns.push({ team: 'e', kind: -1, x: 88, y: 0, t: 90, big: true, btype: this.bossType });
      }
      for (const pl of this.players) if (pl.tank && pl.mods.guard) pl.tank.shield = Math.max(pl.tank.shield, 360);
      if (this.players.some(pl => pl.mods.mason) && this.well) { this.mason = 900; this.setFortress(STONE); }
      this.vfx('C', 'الموجة ' + arabic(a.wave), boss ? 'ومعها زعيم!' : '', boss ? '255,122,74' : undefined);
      this.sound(boss ? 'bossin' : 'start');
    }
    waveCleared() {
      const a = this.arena;
      a.phase = 'cards'; a.t = CARD_TIME; a.cleared = a.wave;
      this.coins += 30 + a.wave * 8;
      this.addScore(200 * a.wave, 104, 90);
      // a breather: the well and every guardian mend a little, and those knocked out come back with one life
      if (this.well && !this.well.dead) this.well.hp = Math.min(this.well.max, this.well.hp + 2);
      for (const b of this.builds) b.hp = Math.min(b.max, b.hp + 2);
      for (const pl of this.players) {
        if (pl.tank) pl.tank.hp = Math.min(pl.tank.max, pl.tank.hp + 1);
        else if (pl.lives <= 0 && !pl.away) { pl.lives = 1; pl.respawn = 40; }
      }
      a.offers = this.players.map(pl => {
        const can = CARD_ORDER.filter(id => {
          const c = CARDS[id], have = c.team ? this.players.reduce((n, q) => n + (q.mods[id] || 0), 0) : pl.mods[id] || 0;
          return have < c.max && !(id === 'well' && !this.well);
        });
        for (let i = can.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [can[i], can[j]] = [can[j], can[i]]; }
        return can.slice(0, 3);
      });
      a.picks = this.players.map(() => null);
      const some = a.offers.some(o => o.length);
      this.vfx('C', 'صمدتم!', some ? 'اختاروا بطاقة' : '', '124,242,154');
      this.sound('clear');
      // everyone holds every card there is: straight to building
      if (!some) { this.startBuilding(); return; }
      this.emit('cards', { wave: a.wave });
    }
    pickCard(pid, id) {
      const a = this.arena, pl = this.players[pid];
      if (!a || a.phase !== 'cards' || !pl || a.picks[pid] || !a.offers[pid] || !a.offers[pid].includes(id)) return false;
      a.picks[pid] = id;
      pl.mods[id] = (pl.mods[id] || 0) + 1;
      const p = pl.tank;
      switch (id) {
        case 'armor': if (p) { p.max++; p.hp++; } break;
        case 'life': pl.lives++; if (!p && !pl.away && pl.respawn <= 0) pl.respawn = 30; break;
        case 'falcon': if (this.sharedFalcons) this.falcons++; else pl.falcons++; this.emit('falcons', { pid, n: this.falconsOf(pid) }); break;
        case 'ammo': for (const w of WEAPONS) pl.ammo[w]++; break;
        case 'well': if (this.well) { this.well.max++; this.well.hp = this.well.max; } break;
      }
      if (p) this.vfx('T', Math.round(p.x + 8), Math.round(p.y - 2), CARDS[id].name, '#FFE27A');
      this.sound('appear');
      // everyone chose: on to the next wave after a short pause
      if (this.players.every(q => a.picks[q.pid] || !a.offers[q.pid].length)) this.startBuilding();
      return true;
    }

    // ---------- defences between waves ----------
    startBuilding() {
      const a = this.arena;
      if (a.phase === 'build') return;
      a.phase = 'build'; a.t = BUILD_TIME; a.ready = this.players.map(() => false);
    }
    // Where a piece would go: the 16px square just ahead of the car, on the 8px grid
    buildSpot(p) {
      const near = v => Math.round(v / 8) * 8;
      return p.dir === 0 ? { x: near(p.x), y: Math.floor((p.y - 16) / 8) * 8 } : p.dir === 2 ? { x: near(p.x), y: Math.ceil((p.y + 16) / 8) * 8 } :
        p.dir === 1 ? { x: Math.ceil((p.x + 16) / 8) * 8, y: near(p.y) } : { x: Math.floor((p.x - 16) / 8) * 8, y: near(p.y) };
    }
    canBuild(x, y) {
      // the gates along the top and the guardians' own starting squares stay open
      if (x < 0 || y < 24 || x > FIELD - 16 || y > FIELD - 16) return false;
      if (this.cellsIn(x, y, 16, 16, c => solid(c) || c === QUICK || c === BRIDGE)) return false;
      if (this.well && hit(x, y, 16, 16, this.well.x, this.well.y, 16, 16)) return false;
      if (P_SPAWN.slice(0, this.nPlayers).some(sp => hit(x, y, 16, 16, sp.x, sp.y, 16, 16))) return false;
      if (this.builds.some(b => hit(x, y, 16, 16, b.x, b.y, 16, 16)) || this.tanks.some(t => !t.dead && hit(x, y, 16, 16, t.x, t.y, t.size, t.size))) return false;
      if (this.barrels.some(b => !b.dead && hit(x, y, 16, 16, b.x, b.y, 8, 8))) return false;
      return !(this.drop && this.drop.phase > 0 && hit(x, y, 16, 16, this.drop.x, this.drop.y, 16, 16));
    }
    buildCap(type) { return BUILDS[type].max + (type === 'gun' ? this.nPlayers - 1 : 0); }
    build(pid, type) {
      const a = this.arena, pl = this.players[pid], p = pl && pl.tank, spec = BUILDS[type];
      if (!a || a.phase !== 'build' || this.state !== 'play' || !p || !spec) return false;
      const spot = this.buildSpot(p);
      // facing a piece that already stands there takes it down again, for what is left of it
      const old = this.builds.find(b => Math.abs(b.x - spot.x) < 8 && Math.abs(b.y - spot.y) < 8);
      if (old) {
        const back = Math.floor(BUILDS[old.type].cost * old.hp / old.max);
        this.builds = this.builds.filter(b => b !== old);
        this.stats.built--;
        this.coins += back;
        this.vfx('d', old.x + 8, old.y + 8);
        this.vfx('T', old.x + 8, old.y - 2, '+' + arabic(back), '#BFF7CE');
        this.sound('mud');
        return true;
      }
      const why = this.coins < spec.cost ? 'الدراهم لا تكفي' : this.builds.filter(b => b.type === type).length >= this.buildCap(type) ? 'بلغتم الحد' : !this.canBuild(spot.x, spot.y) ? 'لا مكان هنا' : '';
      if (why) { this.vfx('T', Math.round(p.x + 8), Math.round(p.y - 2), why, '#FFB59A'); return false; }
      this.coins -= spec.cost;
      this.builds.push({ type, x: spot.x, y: spot.y, hp: spec.hp, max: spec.hp, flash: 0, a: -Math.PI / 2, cd: 0, shot: 0, tx: 0, ty: 0, pid });
      this.stats.built = (this.stats.built || 0) + 1;
      this.vfx('d', spot.x + 8, spot.y + 8);
      this.vfx('T', spot.x + 8, spot.y - 2, '−' + arabic(spec.cost), '#FFE27A');
      this.sound('mason');
      return true;
    }
    setReady(pid) {
      const a = this.arena;
      if (!a || a.phase !== 'build' || !this.players[pid] || a.ready[pid]) return false;
      a.ready[pid] = true;
      this.sound('appear');
      return true;
    }
    damageBuild(b, n) {
      if (b.dead) return;
      b.hp -= n; b.flash = 10;
      if (b.hp > 0) { this.sound('wall'); return; }
      b.dead = true;
      this.addEffect({ x: b.x + 8, y: b.y + 8, kind: 'big', t: 0, light: true });
      this.sound(b.type === 'gun' ? 'tower' : 'mud');
    }
    // Nothing solid between two points (guns shoot in straight lines, at any angle)
    clearLine(x0, y0, x1, y1) {
      const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 3);
      for (let i = 1; i < n; i++) { const c = this.cellAt(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n); if (c === MUD || c === STONE || glass(c)) return false; }
      return true;
    }
    updateBuilds() {
      for (const b of this.builds) {
        if (b.flash > 0) b.flash--;
        if (b.shot > 0) b.shot--;
        // a giant leans on whatever stands in its way until it gives
        if (this.t % 20 === 0) for (const e of this.tanks) if (e.size > 16 && !e.dead && !(e.dig === 2) && hit(b.x - 2, b.y - 2, 20, 20, e.x, e.y, e.size, e.size)) this.damageBuild(b, 2);
        if (b.type !== 'gun' || b.dead) continue;
        if (b.cd > 0) b.cd--;
        let best = null, bd = GUN_REACH;
        for (const e of this.tanks) {
          if (e.team !== 'e' || e.dead || e.dig >= 2 || e.faded) continue;
          const ex = e.x + e.size / 2, ey = e.y + e.size / 2, d = Math.hypot(ex - b.x - 8, ey - b.y - 8);
          if (d < bd && this.clearLine(b.x + 8, b.y + 8, ex, ey)) { bd = d; best = e; }
        }
        if (!best) continue;
        const tx = best.x + best.size / 2, ty = best.y + best.size / 2, want = Math.atan2(ty - b.y - 8, tx - b.x - 8);
        const turn = Math.atan2(Math.sin(want - b.a), Math.cos(want - b.a));
        b.a += Math.max(-0.12, Math.min(0.12, turn));
        if (b.cd > 0 || Math.abs(turn) > 0.2) continue;
        b.cd = 55; b.shot = 7; b.tx = Math.round(tx); b.ty = Math.round(ty);
        this.vfx('b', b.tx, b.ty);
        this.sound('shoot');
        this.damageEnemy(best, 1, b.pid);
      }
      this.builds = this.builds.filter(b => !b.dead);
    }

    // ---------- elite raiders ----------
    eliteChance() {
      if (this.duel || this.mission === 'tutorial') return 0;
      const base = Math.min(0.18, 0.04 + this.lvl() * 0.006) * (this.diff.elite || 1);
      return this.arena ? Math.min(0.45, base + this.arena.wave * 0.025) : base;
    }
    makeElite(e, kind) {
      e.elite = kind;
      if (kind === 'gold') e.hp = e.max = e.hp * 2 + 1;
      if (kind === 'bomber') e.hp = e.max = 1;
      if (kind === 'ghost') e.ghostT = Math.floor(Math.random() * 60);
      this.stats.elites = (this.stats.elites || 0) + 1;
      this.vfx('T', Math.round(e.x + 8), Math.round(e.y - 2), ELITES[kind].name + '!', ELITES[kind].color);
      this.sound('elite');
    }
    // The first time one of the newer kinds shows up in a battle, whoever plays may want to hear about it
    meet(kind) { if (kind >= 5 && !this.met[kind]) { this.met[kind] = 1; this.emit('foe', { kind }); } }

    // The shield covers the front of a warden; a shell in fury, one from the side or behind, and anything from above get past it
    shields(t, vx, vy) {
      if (t.team !== 'e' || t.kind < 0 || !ENEMY[t.kind].shield || t.dead || t.stun > 0) return false;
      const [hx, hy] = unit(t.a), n = Math.hypot(vx, vy) || 1;
      return -(vx * hx + vy * hy) / n > SHIELD_ARC;
    }
    // Would a shell from here run into the shield?
    shieldedFrom(t, x, y) { return this.shields(t, t.x + t.size / 2 - x, t.y + t.size / 2 - y); }

    // The mechanic stops beside another raider and bolts a plate on it: one more hit to take
    needsPlate(e, o) { return o !== e && o.team === 'e' && !o.dead && o.kind >= 0 && !ENEMY[o.kind].fixer && o.hp < ENEMY[o.kind].hp + 1 + (o.elite === 'gold' ? ENEMY[o.kind].hp + 1 : 0) && o.elite !== 'bomber'; }
    fix(e) {
      let o = e.link ? this.tanks.find(t => t.id === e.link) : null;
      const near = q => Math.hypot(q.x - e.x, q.y - e.y) < FIX_REACH;
      if (!o || !this.needsPlate(e, o) || !near(o)) {
        o = this.tanks.filter(q => this.needsPlate(e, q) && near(q)).sort((a, b) => dist(a, e) - dist(b, e))[0];
        e.link = o ? o.id : 0; e.fixT = 0;
      }
      if (!o) return false;
      e.moving = false;
      if (++e.fixT % 24 === 1) this.vfx('b', Math.round(o.x + 8), Math.round(o.y + 8));
      if (e.fixT < FIX_TIME) return true;
      e.fixT = 0; e.link = 0;
      o.hp++; o.max = Math.max(o.max, o.hp);
      this.vfx('T', Math.round(o.x + 8), Math.round(o.y - 2), 'درع +١', '#7FE0C8');
      this.sound('mud');
      return true;
    }

    // The nearest guardian the kamikaze can see
    nearestGuardian(e) {
      let best = null, bd = 1e9;
      for (const pl of this.players) {
        const p = pl.tank;
        if (!p || p.dead || this.hidden(p)) continue;
        const d = Math.hypot(p.x - e.x, p.y - e.y);
        if (d < bd) { bd = d; best = p; }
      }
      return best;
    }
    // The kamikaze reaches a guardian (or the well) and blows itself up
    bomberBlow(e) {
      const cx = e.x + 8, cy = e.y + 8;
      for (const b of this.builds) if (Math.hypot(b.x + 8 - cx, b.y + 8 - cy) < 24) this.damageBuild(b, 3);
      this.killEnemy(e, true);
      this.vfx('B', Math.round(cx), Math.round(cy), 1.3);
      this.vfx('S', 5);
      this.sound('boom');
      for (const pl of this.players) {
        const p = pl.tank;
        if (p && !p.dead && Math.hypot(p.x + 8 - cx, p.y + 8 - cy) < 22) this.damagePlayer(p, 2);
      }
      if (this.well && !this.well.dead && Math.hypot(this.well.x + 8 - cx, this.well.y + 8 - cy) < 22) this.damageWell(1);
      for (const c of this.camels) if (!c.dead && !c.arrived && Math.hypot(c.x + 8 - cx, c.y + 8 - cy) < 20) this.damageCamel(c, 1);
      const v = this.vip;
      if (v && !v.dead && !v.arrived && Math.hypot(v.x + 8 - cx, v.y + 8 - cy) < 20) this.damageVip(1);
      for (let y = Math.floor((cy - 10) / 4); y <= Math.floor((cy + 10) / 4); y++) for (let x = Math.floor((cx - 10) / 4); x <= Math.floor((cx + 10) / 4); x++) {
        if (x >= 0 && y >= 0 && x < NC && y < NC && this.map[y * NC + x] === MUD && Math.hypot(x * 4 + 2 - cx, y * 4 + 2 - cy) < 11) this.setCell(x, y, EMPTY);
      }
    }
    // Each elite's own behaviour, every tick; returns false when the raider is done for this tick
    eliteAct(e) {
      if (e.elite === 'ghost') {
        e.ghostT = (e.ghostT + 1) % GHOST_CYCLE;
        const off = e.ghostT >= GHOST_OFF;
        if (off !== !!e.faded) { e.faded = off; if (off) this.vfx('d', Math.round(e.x + 8), Math.round(e.y + 8)); }
      }
      if (e.elite === 'bomber') {
        const p = this.nearestGuardian(e), w = this.well && !this.well.dead ? this.well : null;
        if ((p && Math.hypot(p.x - e.x, p.y - e.y) < 15) || (w && Math.hypot(w.x - e.x, w.y - e.y) < 15)) { this.bomberBlow(e); return false; }
        if (e.aiTimer > 30) e.aiTimer = 30;
      }
      return true;
    }

    // ---------- enemies ----------
    enemySpawner() {
      if (this.duel) return;
      const queued = this.mission === 'defend' || this.mission === 'tutorial' || this.mission === 'arena';
      const spawning = queued ? this.queue.length > 0 : this.state === 'play';
      if (!spawning) return;
      let cap = Math.max(2, this.diff.maxOn + Math.floor(this.extra) - ((this.stage.params || {}).fewer || 0));
      if (this.mission === 'boss') cap = Math.max(1, cap - 2);
      if (this.mission === 'towers') cap = Math.min(cap, this.towers.filter(t => !t.dead).length + 2);
      const onField = this.tanks.filter(t => t.team === 'e' && !t.dead && t.kind >= 0).length + this.spawns.filter(s => s.team === 'e' && !s.big).length;
      if (onField >= cap || --this.spawnTimer > 0) return;
      let points = TOP_SPAWNS;
      if (this.mission === 'towers') points = this.towers.filter(t => !t.dead).map(t => ({ x: t.x, y: t.y + 16 }));
      if (!points.length) return;
      for (let k = 0; k < points.length; k++) {
        const sp = points[(this.spawnCount + k) % points.length];
        if (sp.y > FIELD - 16) continue;
        const busy = this.tanks.some(t => !t.dead && hit(sp.x, sp.y, 16, 16, t.x, t.y, t.size, t.size)) ||
          this.spawns.some(s => hit(sp.x, sp.y, 16, 16, s.x, s.y, s.big ? 32 : 16, s.big ? 32 : 16)) || this.cellsIn(sp.x, sp.y, 16, 16, solid) > 0;
        if (busy) continue;
        const next = queued ? this.queue.shift() : { kind: this.pickKind(), bonus: this.spawnCount % 6 === 3 };
        this.spawns.push({ team: 'e', x: sp.x, y: sp.y, t: 60, kind: next.kind, bonus: next.bonus });
        this.spawnCount++;
        let interval = this.spawnInterval;
        if (this.mission === 'survive') interval = Math.round(interval * (0.55 + 0.45 * this.timer / this.timerMax));
        this.spawnTimer = interval;
        return;
      }
      this.spawnTimer = 10;
    }

    updateSpawns() {
      for (const s of this.spawns) {
        if (--s.t > 0) continue;
        if (s.team === 'p') {
          const pl = this.players[s.pid], p = this.makeTank('p', 0, s.x, s.y, { pid: s.pid, dir: s.y < 96 ? 2 : 0 });
          p.hp = p.max = Math.max(2, 3 + pl.upg.armor + this.vehOf(s.pid).hp) + this.mod(s.pid, 'armor') + (this.assist === 'shield' ? 1 : 0);
          p.shield = this.diff.shield * (this.assist === 'shield' ? 2 : 1);
          // the watchtower of the player's own oasis keeps the shield up a little longer; so does a card carried between bosses
          p.shield += 60 * this.oasis(s.pid, 'shield');
          if (this.carry && this.mod(s.pid, 'guard')) p.shield = Math.max(p.shield, 360);
          p.fury = pl.furyT > 0;
          pl.tank = p;
          this.tanks.push(p);
        } else {
          const e = this.makeTank('e', s.kind, s.x, s.y);
          e.bonus = !!s.bonus;
          this.meet(s.kind);
          if (s.kind >= 0 && (s.elite || (this.stage.params || {}).elite || Math.random() < this.eliteChance())) this.makeElite(e, s.elite || (this.stage.params || {}).elite || ELITE_ORDER[Math.floor(Math.random() * ELITE_ORDER.length)]);
          if (s.kind < 0) {
            e.btype = s.btype || 'fort'; e.phase = 1;
            this.boss = e;
            if (e.btype === 'train') this.setupTrain(e);
            if (e.btype === 'sub') { e.dig = 3; e.digT = e.digMax = 70; e.goal = { x: e.x, y: e.y }; }
            const spec = BOSSES[e.btype];
            this.toast(spec.name + ' ' + spec.arrives + '!');
            this.vfx('O', e.btype);
            this.sound('bossin');
          }
          this.tanks.push(e);
        }
      }
      this.spawns = this.spawns.filter(s => s.t > 0);
    }

    // Something ahead that shooting cannot clear: field edge, stone or water
    hardBlocked(e, d) {
      const s = e.size, x = e.x + DX[d] * 4, y = e.y + DY[d] * 4;
      if (x < 0 || y < 0 || x > FIELD - s || y > FIELD - s) return true;
      return this.cellsIn(x, y, s, s, c => c === STONE || c === WATER || glass(c)) > 0;
    }

    brickAhead(e) {
      const s = e.size, x = e.x + DX[e.dir] * 4, y = e.y + DY[e.dir] * 4;
      if (this.cellsIn(x, y, s, s, c => c === MUD) > 0) return true;
      if (this.builds.some(b => hit(x, y, s, s, b.x, b.y, 16, 16))) return true;
      return !!(this.well && !this.well.dead && hit(x, y, s, s, this.well.x, this.well.y, 16, 16));
    }

    // In the dark, a guardian with the headlights off is seen only from close by, or for a moment after firing
    unseen(p, e) {
      if (this.time !== 'night' || p.team !== 'p' || this.flashT > 0) return false;
      const pl = this.players[p.pid];
      return !!pl && pl.lights === false && !(pl.loud > 0) && Math.hypot(p.x + 8 - e.x - e.size / 2, p.y + 8 - e.y - e.size / 2) > 44 + e.size / 2;
    }
    // Neither smoke nor the dark hides this guardian from that raider
    sees(e, p) { return !this.hidden(p) && !this.unseen(p, e); }
    toggleLights(pid) {
      const pl = this.players[pid];
      if (!pl || this.time !== 'night' || this.state !== 'play') return false;
      pl.lights = !pl.lights;
      this.sound('switch');
      if (pl.tank) this.vfx('T', Math.round(pl.tank.x + 8), Math.round(pl.tank.y - 2), pl.lights ? 'الأضواء تعمل' : 'اختبأتَ في الظلام', pl.lights ? '#FFE9A8' : '#A9C4FF');
      return true;
    }

    // The way over the islands: from every 16px tile, how far a goal is over ground and bridges (mud counts extra)
    route(e, goal) {
      const N = 13, tile = v => Math.max(0, Math.min(N - 1, Math.round(v / 16)));
      const cost = new Array(N * N).fill(1);
      for (let ty = 0; ty < N; ty++) for (let tx = 0; tx < N; tx++) for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
        const c = this.map[(ty * 4 + y) * NC + tx * 4 + x], i = ty * N + tx;
        if (c === WATER || c === STONE || glass(c)) cost[i] = Infinity; else if (c === MUD) cost[i] = Math.max(cost[i], 3); else if (c === DUNE) cost[i] = Math.max(cost[i], 1.6);
      }
      const dist = new Array(N * N).fill(Infinity), open = [tile(goal.y) * N + tile(goal.x)];
      dist[open[0]] = 0;
      while (open.length) {
        let k = 0;
        for (let i = 1; i < open.length; i++) if (dist[open[i]] < dist[open[k]]) k = i;
        const at = open.splice(k, 1)[0], x = at % N, y = (at - x) / N;
        for (let d = 0; d < 4; d++) {
          const nx = x + DX[d], ny = y + DY[d], i = ny * N + nx;
          if (nx < 0 || ny < 0 || nx >= N || ny >= N || cost[i] === Infinity || dist[at] + cost[i] >= dist[i]) continue;
          if (dist[i] === Infinity) open.push(i);
          dist[i] = dist[at] + cost[i];
        }
      }
      const tx = tile(e.x), ty = tile(e.y);
      const best = (x, y) => {
        let dir = -1, bd = dist[y * N + x];
        for (let d = 0; d < 4; d++) { const nx = x + DX[d], ny = y + DY[d]; if (nx >= 0 && ny >= 0 && nx < N && ny < N && dist[ny * N + nx] < bd) { bd = dist[ny * N + nx]; dir = d; } }
        return dir;
      };
      const dir = best(tx, ty);
      if (dir < 0) return null;
      // line up with the lane first, then go straight to the next bend
      const off = dir & 1 ? ty * 16 - e.y : tx * 16 - e.x;
      if (Math.abs(off) > 2) return { dir: dir & 1 ? (off > 0 ? 2 : 0) : off > 0 ? 1 : 3, len: Math.abs(off) };
      let x = tx, y = ty, n = 0;
      while (n < 12 && best(x, y) === dir) { x += DX[dir]; y += DY[dir]; n++; }
      return { dir, len: Math.abs(x * 16 - e.x) * Math.abs(DX[dir]) + Math.abs(y * 16 - e.y) * Math.abs(DY[dir]) };
    }

    targetsFor(e) {
      const list = [], boss = e.kind < 0;
      // The boss duels the tanks; its raiders go for the well
      if (this.well && !this.well.dead) list.push({ x: this.well.x, y: this.well.y, w: boss ? 0.1 : 0.35 });
      const chase = boss ? 0.75 : Math.min(0.45, 0.15 + this.lvl() * 0.02) * this.diff.chase;
      // headlights draw the gang in the dark
      for (const pl of this.players) if (pl.tank && this.sees(e, pl.tank)) list.push({ x: pl.tank.x, y: pl.tank.y, w: chase * (this.time === 'night' && pl.lights ? 1.25 : 1) / this.nPlayers });
      if (this.builds.length && !boss) {
        const gun = this.builds.reduce((a, b) => (b.type === 'gun' && (!a || dist(b, e) < dist(a, e)) ? b : a), null);
        if (gun) list.push({ x: gun.x, y: gun.y, w: 0.15 });
      }
      for (const c of this.camels) if (!c.dead && !c.arrived && c.x >= 0) list.push({ x: c.x, y: c.y, w: 0.4 / this.camels.length });
      const v = this.vip;
      if (v && !v.dead && !v.arrived && v.x >= 0) list.push({ x: v.x, y: v.y, w: boss ? 0.15 : 0.3 });
      if (this.drop && this.drop.phase === 2 && !boss) list.push({ x: this.drop.x, y: this.drop.y, w: 0.3 });
      const mc = this.carpet;
      if (mc && mc.x > 0 && mc.x < FIELD - 16 && !boss) list.push({ x: mc.x + 8 * mc.dir, y: mc.y, w: 0.3 });
      if (e.kind === 0 && this.t > 600) {
        let best = null;
        for (const sk of this.skins) if (!sk.taken && (!best || dist(sk, e) < dist(best, e))) best = sk;
        if (best) list.push({ x: best.x, y: best.y, w: 0.35 });
      }
      return list;
    }

    think(e) {
      if (e.diag >= 0) this.straighten(e);
      let target = e.elite === 'bomber' && !(this.whirl > 0) ? this.nearestGuardian(e) : null;
      // the mechanic drives after its own side, and never into a fight alone
      if (!target && e.kind >= 0 && ENEMY[e.kind].fixer && !(this.whirl > 0)) target = this.tanks.filter(o => this.needsPlate(e, o)).sort((a, b) => dist(a, e) - dist(b, e))[0] || null;
      if (!target && !(this.whirl > 0)) {
        const list = this.targetsFor(e);
        let r = Math.random();
        for (const t of list) if ((r -= t.w) <= 0) { target = t; break; }
      }
      // among the islands, find the bridges
      if (this.region === 'pearl' && target && e.size === 16 && Math.random() < 0.8) {
        const way = this.route(e, target);
        if (way) {
          this.turn(e, way.dir);
          e.aiTimer = Math.max(4, Math.min(140, Math.ceil(way.len / Math.max(0.2, this.specOf(e).speed * this.diff.eSpeed * (1 + Math.min(0.25, this.lvl() * 0.01))))));
          e.stuck = 0;
          return;
        }
      }
      let options;
      if (target) {
        const dx = target.x - e.x, dy = target.y - e.y, h = dx > 0 ? 1 : 3, v = dy > 0 ? 2 : 0;
        options = Math.abs(dx) > Math.abs(dy) ? [h, v] : [v, h];
        if (Math.abs(dx) < 4) options = [v, h];
        else if (Math.abs(dy) < 4) options = [h, v];
        if (Math.random() < 0.25) options.reverse();
      } else options = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
      let dir = options[0];
      for (const d of options.concat([2, 1, 3, 0].sort(() => Math.random() - 0.5))) {
        if (!this.hardBlocked(e, d)) { dir = d; break; }
      }
      if (e.blocked && dir === e.dir && !this.brickAhead(e)) dir = (dir + (Math.random() < 0.5 ? 1 : 3)) % 4;
      this.turn(e, dir);
      // when the target lies off to one side, cut across the open sand towards it
      if (target && e.size === 16 && Math.abs(target.x - e.x) > 20 && Math.abs(target.y - e.y) > 20 && Math.random() < (e.elite === 'bomber' ? 0.9 : 0.6)) {
        const side = dir & 1 ? (target.y > e.y ? 2 : 0) : target.x > e.x ? 1 : 3;
        const ahead = dir & 1 ? target.x > e.x === (dir === 1) : target.y > e.y === (dir === 2);
        if (ahead && !this.tankBlocked(e, e.x + (DX[dir] + DX[side]) * 4, e.y + (DY[dir] + DY[side]) * 4)) e.diag = side;
      }
      e.aiTimer = 40 + Math.floor(Math.random() * 120);
      e.stuck = 0;
    }

    inSight(e) {
      const targets = [];
      if (this.well && !this.well.dead) targets.push(this.well);
      for (const pl of this.players) if (pl.tank && !this.hidden(pl.tank) && !this.unseen(pl.tank, e)) targets.push(pl.tank);
      for (const b of this.builds) if (b.type === 'gun') targets.push(b);
      for (const c of this.camels) if (!c.dead && !c.arrived) targets.push(c);
      if (this.vip && !this.vip.dead && !this.vip.arrived) targets.push(this.vip);
      if (this.carpet) targets.push(this.carpet);
      const half = e.size / 2 - 8;
      if (e.diag >= 0) {
        const [hx, hy] = this.face(e);
        return targets.some(t => { const dx = t.x - e.x, dy = t.y - e.y; return dx * hx + dy * hy > 0 && Math.abs(dx * hy - dy * hx) < 11; });
      }
      if (e.kind < 0 && Math.random() < 0.5 && this.bossAim(e, ANG[e.dir], 0.9) != null) return true;
      for (const t of targets) {
        const ax = Math.abs(t.x - e.x - half) < 10 + half, ay = Math.abs(t.y - e.y - half) < 10 + half;
        if ((e.dir === 0 && ax && t.y < e.y) || (e.dir === 2 && ax && t.y > e.y) ||
          (e.dir === 1 && ay && t.x > e.x) || (e.dir === 3 && ay && t.x < e.x)) return true;
      }
      return false;
    }

    updateEnemy(e) {
      if (e.flash > 0) e.flash--;
      if (e.dummy) { e.moving = false; return; }
      if (e.shield > 0) e.shield--;
      if (e.cooldown > 0) e.cooldown--;
      if (e.stun > 0) { e.stun--; e.moving = false; return; }
      if (e.burst && --e.burstTimer <= 0) { e.burst = 0; this.shoot(e, 0, ENEMY[1].bullet * this.diff.eBullet, 1, false); this.sound('eshoot'); }
      if (this.sinking(e)) { e.moving = false; return; }
      if (e.elite && !this.eliteAct(e)) return;
      const spec = this.specOf(e);
      // the whirlwind or a cloud of smoke leaves the gang groping about
      const confused = this.whirl > 0 || this.inCloud(e);
      if (e.kind < 0 && this.bossAct(e, spec, confused)) return;
      if (spec.fixer) { if (confused) e.link = 0; else if (this.fix(e)) return; }
      const speed = spec.speed * this.diff.eSpeed * (1 + Math.min(0.25, this.lvl() * 0.01)) * this.terrainFactor(e) * (confused ? 0.6 : 1) * (e.phase >= 2 ? 1.25 : 1) * (e.elite === 'bomber' ? 1.7 : e.elite === 'ghost' ? 1.15 : 1);
      // The mortar stops to fire; the miner drops mines as it goes
      if (spec.mortar || (e.kind < 0 && e.btype !== 'king' && e.btype !== 'driller')) {
        const boulders = e.btype === 'catapult' || (e.btype === 'sultan' && e.phase >= 2 && Math.random() < 0.5);
        if (--e.special <= 0 && !confused && (boulders ? this.launchVolley(e) : this.launchShell(e))) {
          e.special = (e.kind < 0 ? (e.btype === 'catapult' ? 170 : e.phase >= 2 ? 150 : 200) : 230) + Math.random() * 120;
        }
        if (e.hold > 0) { e.hold--; e.moving = false; return; }
      }
      if (spec.mines && --e.special <= 0) { this.dropMine(e); e.special = 240 + Math.random() * 140; }
      if (e.aimT > 0 || (!confused && this.takeAim(e, spec))) { this.holdAim(e, spec); return; }
      e.aiTimer--;
      if (e.aiTimer <= 0 || (e.blocked && (e.stuck > 12 || Math.random() < 0.04))) this.think(e);
      if (confused && Math.random() < 0.02) this.think(e);
      if (e.diag >= 0) {
        e.moving = this.drive(e, this.headingOf(e), speed);
        // met a wall: carry on straight along the side that is still open
        if (e.hitX || e.hitY) {
          const across = (e.dir & 1) === 1, stop = across ? e.hitX : e.hitY, keep = stop ? e.diag : e.dir;
          this.straighten(e);
          e.dir = keep; e.blocked = e.hitX && e.hitY;
        }
      } else e.moving = this.moveTank(e, speed);
      e.stuck = e.blocked ? e.stuck + 1 : 0;
      if (e.moving) e.anim++;
      if (!spec.fire || e.elite === 'bomber' || e.faded) return;
      let chance = 0.018 * spec.fire * this.diff.eFire * (1 + Math.min(1, this.lvl() * 0.04));
      if (e.blocked && this.brickAhead(e)) chance *= 4;
      if (!confused && this.inSight(e)) chance *= 5;
      if (confused) chance *= 0.3;
      if (this.storm > 60) chance *= 0.55;
      if (Math.random() < chance) this.fire(e);
    }

    // A raider that spots a guardian off to one side stops, turns its gun on them and fires: the turn is the warning
    takeAim(e, spec) {
      if (e.size !== 16 || (!spec.fire && !spec.sniper) || spec.mortar || e.elite === 'bomber' || e.faded || this.mission === 'tutorial') return false;
      if (--e.aimCd > 0 || e.cooldown > 0 || e.bullets > 0) return false;
      e.aimCd = 20;
      if (this.lvl() < 2) return false;
      const p = this.nearestGuardian(e), cx = e.x + 8, cy = e.y + 8;
      if (!p || this.unseen(p, e)) return false;
      const d = Math.hypot(p.x + 8 - cx, p.y + 8 - cy);
      if (d < 26 || d > (spec.sniper ? 210 : 112) || !this.openLine(cx, cy, p.x + 8, p.y + 8, 8)) return false;
      e.aimCd = (170 + Math.random() * 190) / Math.max(0.5, this.diff.eFire * (1 + Math.min(0.6, this.lvl() * 0.02)));
      e.aimA = Math.atan2(p.y + 8 - cy, p.x + 8 - cx);
      e.aimT = spec.sniper ? SNIPE_TIME : 32;
      if (spec.sniper) this.sound('appear');
      return true;
    }
    holdAim(e, spec) {
      e.moving = false;
      // the long gun follows its mark, then holds still for a moment before it fires: that is when to move
      if (spec.sniper && e.aimT > SNIPE_LOCK) {
        const p = this.nearestGuardian(e);
        if (p) e.aimA = toward(e.aimA, Math.atan2(p.y - e.y, p.x - e.x), 0.035);
      }
      if (--e.aimT > 0) return;
      this.shoot(e, 0, spec.bullet * this.diff.eBullet, 1, false, e.aimA);
      this.sound('eshoot');
      e.a = e.aimA; e.kick = 8; e.cooldown = 30;
    }

    specOf(t) { return t.kind < 0 ? BOSSES[t.btype] || BOSS : ENEMY[t.kind]; }

    // ---------- the region bosses ----------
    // Returns true when the boss's own move took this tick (a charge, sailing, a wind-up)
    bossAct(e, spec, confused) {
      if (e.btype === 'ship') { this.sail(e, spec, confused); return true; }
      if (e.btype === 'train') { this.rail(e, spec, confused); return true; }
      if (e.btype === 'sub') { this.dive(e, spec, confused); return true; }
      if (e.btype === 'driller') return this.drill(e, spec, confused);
      if (e.btype === 'titan') return this.titanAct(e, spec, confused);
      if (e.btype === 'sultan' && this.sultanAct(e, spec, confused)) return true;
      if (e.btype !== 'king' && e.btype !== 'sultan' && !(e.btype === 'chief' && e.phase >= 3)) return false;
      if (e.windup > 0) {
        e.moving = false;
        if (--e.windup === 0) { e.charge = 80; this.sound('mortar'); }
        return true;
      }
      if (e.charge > 0) {
        e.charge--;
        this.smashAhead(e);
        e.moving = this.moveTank(e, spec.speed * this.diff.eSpeed * 3.2);
        if (e.moving) e.anim += 2;
        const s = e.size;
        for (const pl of this.players) {
          const p = pl.tank;
          if (!p || !hit(e.x + DX[e.dir] * 3, e.y + DY[e.dir] * 3, s, s, p.x, p.y, 16, 16)) continue;
          this.damagePlayer(p, 2);
          e.charge = 0; e.hold = 40;
          this.addEffect({ x: p.x + 8, y: p.y + 8, kind: 'small', t: 0, light: true });
        }
        const w = this.well;
        if (e.charge > 0 && w && !w.dead && hit(e.x + DX[e.dir] * 3, e.y + DY[e.dir] * 3, s, s, w.x, w.y, 16, 16)) { this.damageWell(1); e.charge = 0; e.hold = 40; }
        if (e.charge > 0 && e.blocked && !this.brickAhead(e)) { e.charge = 0; e.hold = 30; this.addEffect({ x: e.x + s / 2 + DX[e.dir] * s / 2, y: e.y + s / 2 + DY[e.dir] * s / 2, kind: 'dust', t: 0 }); }
        if (e.charge === 0) e.rush = 200 + Math.random() * 120;
        return true;
      }
      if (e.hold > 0) { e.hold--; e.moving = false; return true; }
      if (e.rush == null) e.rush = 150;
      if (!confused && --e.rush <= 0) {
        // Charges down a lane at a guardian lined up with it, after a short warning
        const cx = e.x + e.size / 2, cy = e.y + e.size / 2;
        for (const pl of this.players) {
          const p = pl.tank;
          if (!p || this.hidden(p)) continue;
          const dx = p.x + 8 - cx, dy = p.y + 8 - cy;
          let dir = -1;
          if (Math.abs(dx) < 14 && Math.abs(dy) < 150) dir = dy < 0 ? 0 : 2;
          else if (Math.abs(dy) < 14 && Math.abs(dx) < 150) dir = dx < 0 ? 3 : 1;
          if (dir < 0 || this.hardBlocked(e, dir)) continue;
          this.turn(e, dir);
          e.windup = 36;
          e.moving = false;
          this.sound('roar');
          return true;
        }
        e.rush = 20;
      }
      return false;
    }

    // While charging, the boss smashes through mud walls in its way
    smashAhead(e) {
      const s = e.size, x = e.x + DX[e.dir] * 4, y = e.y + DY[e.dir] * 4;
      const cx0 = Math.max(0, Math.floor(x / 4)), cy0 = Math.max(0, Math.floor(y / 4));
      const cx1 = Math.min(NC - 1, Math.floor((x + s - 0.001) / 4)), cy1 = Math.min(NC - 1, Math.floor((y + s - 0.001) / 4));
      let broke = false;
      for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) if (this.map[cy * NC + cx] === MUD) { this.setCell(cx, cy, EMPTY); broke = true; }
      if (broke) this.sound('mud');
    }

    // The two leftmost tiles are open water from top to bottom (the coast's boss map)
    shipLane() {
      for (let cy = 4; cy < NC; cy++) for (let cx = 0; cx < 8; cx++) if (this.map[cy * NC + cx] !== WATER) return false;
      return true;
    }

    // The pirate ship sails up and down the water, keeping level with a guardian, and fires broadsides at the shore
    sail(e, spec, confused) {
      let target = null;
      for (const pl of this.players) if (pl.tank && (!target || Math.abs(pl.tank.y - e.y) < Math.abs(target.y - e.y))) target = pl.tank;
      if (confused || !target) { if (--e.aiTimer <= 0) { e.goal = 16 + Math.random() * 160; e.aiTimer = 120; } }
      else e.goal = Math.max(16, Math.min(FIELD - 32, target.y - 8));
      if (e.goal == null) e.goal = e.y;
      const dy = e.goal - e.y, step = spec.speed * this.diff.eSpeed * (confused ? 0.6 : 1);
      e.moving = Math.abs(dy) > 1;
      if (e.moving) {
        e.dir = dy < 0 ? 0 : 2;
        const ny = e.y + Math.sign(dy) * Math.min(step, Math.abs(dy));
        if (!this.tanks.some(o => o !== e && !o.dead && hit(e.x, ny, 32, 32, o.x, o.y, o.size, o.size))) e.y = ny;
        e.anim++;
      }
      if (--e.special <= 0 && !confused && this.launchShell(e)) e.special = 260 + Math.random() * 120;
      if (e.hold > 0) e.hold--;
      // A broadside when a guardian is level with the gun ports, now and then otherwise
      const level = target && Math.abs(target.y + 8 - (e.y + 16)) < 22;
      if (e.cooldown <= 0 && (level ? Math.random() < 0.08 : Math.random() < 0.006)) this.broadside(e);
    }

    // ---------- the giant submarine ----------
    // dig: 0 on the surface, 1 going down, 2 deep under water (out of reach), 3 bubbles where she is about to come up
    dive(e, spec, confused) {
      const angry = e.phase >= 2;
      if (e.dig === 2) {
        // she keeps to the deep water: along a side channel, or through the strait across the middle
        const go = e.goal, sp = spec.speed * this.diff.eSpeed * (angry ? 1.25 : 1);
        const [ax, to] = Math.abs(go.x - e.x) < 0.5 ? ['y', go.y] : Math.abs(e.y - SUB_ROW) > 0.5 ? ['y', SUB_ROW] : ['x', go.x];
        const d = to - e[ax];
        e.moving = Math.abs(d) > 0.5;
        if (e.moving) { e[ax] += Math.sign(d) * Math.min(sp, Math.abs(d)); e.dir = ax === 'x' ? (d > 0 ? 1 : 3) : d > 0 ? 2 : 0; e.anim++; }
        if (e.torp > 0 && --e.torpT <= 0) { this.torpedo(e); e.torp--; e.torpT = 70; }
        if (--e.digT <= 0 && !e.moving && !(e.torp > 0)) { e.dig = 3; e.digT = e.digMax = Math.round(65 / this.diff.eSpeed); this.sound('bubbles'); }
        return;
      }
      e.moving = false;
      if (e.dig === 3) {
        if (--e.digT > 0) return;
        e.dig = 0; e.up = Math.round((angry ? 210 : 260) + Math.random() * 50); e.cooldown = 35; e.special = 90;
        e.dir = e.x === SUB_SIDE[0] || e.x === SUB_SIDE[1] ? 0 : 1;
        this.vfx('R', Math.round(e.x + 16), Math.round(e.y + 16));
        this.sound('splash');
        return;
      }
      if (e.dig === 1) {
        if (--e.digT > 0) return;
        e.dig = 2; e.flash = 0; e.digT = angry ? 60 : 100;
        e.torp = angry ? 2 : Math.random() < 0.6 ? 1 : 0; e.torpT = 45;
        e.goal = this.berth(e);
        return;
      }
      if (--e.up <= 0) { e.dig = 1; e.digT = 45; this.sound('splash'); return; }
      if (confused) return;
      if (--e.special <= 0 && this.launchShell(e)) { if (angry) this.launchShell(e); e.special = 150 + Math.random() * 60; }
      // her deck guns swing towards the shore where a guardian stands
      let tg = null;
      for (const pl of this.players) if (pl.tank && !this.hidden(pl.tank) && (!tg || dist(pl.tank, e) < dist(tg, e))) tg = pl.tank;
      const side = e.x === SUB_SIDE[0] ? 1 : e.x === SUB_SIDE[1] ? 3 : tg && tg.y < e.y ? 0 : 2;
      const level = tg && Math.abs(side & 1 ? tg.y - 8 - e.y : tg.x - 8 - e.x) < 26;
      const seen = this.bossAim(e, ANG[side], 0.75), aim = seen == null ? ANG[side] : seen;
      if (e.cooldown > 0 || e.bullets > 0 || Math.random() > (level ? 0.09 : seen != null ? 0.03 : 0.012) * this.diff.eFire) return;
      for (const off of angry ? [-14, -5, 5, 14] : [-10, 0, 10]) this.shoot(e, off, spec.bullet * this.diff.eBullet, 1, false, aim);
      e.cooldown = angry ? 48 : 62;
      this.sound('mortar');
    }
    // Where to come up next: level with a guardian in a side channel, or between the bridges, never the same place twice
    berth(e) {
      const tanks = this.players.filter(pl => pl.tank).map(pl => pl.tank), tg = tanks[Math.floor(Math.random() * tanks.length)];
      const spots = SUB_MID.map(x => ({ x, y: SUB_ROW }));
      for (const x of SUB_SIDE) {
        const y = tg ? tg.y - 8 + (Math.random() - 0.5) * 32 : 16 + Math.random() * 150;
        spots.push({ x, y: Math.round(Math.max(16, Math.min(FIELD - 32, y)) / 8) * 8 });
      }
      const far = spots.filter(s => Math.hypot(s.x - e.x, s.y - e.y) > 40);
      return far[Math.floor(Math.random() * far.length)] || spots[0];
    }
    // A torpedo runs under the surface to one of the bridges: whichever a guardian is on or nearest to
    torpedo(e) {
      const up = SUB_BRIDGES.filter(x => this.cellAt(x, 96) === BRIDGE);
      if (!up.length) return;
      const tanks = this.players.filter(pl => pl.tank).map(pl => pl.tank);
      const near = x => tanks.reduce((m, t) => Math.min(m, Math.hypot(t.x + 8 - x, t.y + 8 - 96)), 999);
      up.sort((a, b) => near(a) - near(b));
      const tx = Math.random() < 0.75 ? up[0] : up[Math.floor(Math.random() * up.length)], from = e.x + 16 < tx ? -1 : 1;
      this.shells.push({ sx: Math.max(6, Math.min(FIELD - 6, tx + from * Math.max(44, Math.abs(e.x + 16 - tx)))), sy: 96, tx, ty: 96, t: 0, dur: 95, torp: true });
      this.sound('torpedo');
    }
    subPhase(e) {
      if (e.phase >= 2 || e.hp > e.max / 2) return;
      e.phase = 2;
      this.vfx('C', 'الغوّاصة غاضبة!', 'طوربيداتها تنسف الجسور', '255,122,74');
      this.sound('roar');
      this.vibrate([80, 40, 80]);
      let n = 0;
      for (const sp of TOP_SPAWNS) {
        if (n >= 2) break;
        if (this.tanks.some(t => !t.dead && hit(sp.x, sp.y, 16, 16, t.x, t.y, t.size, t.size)) || this.cellsIn(sp.x, sp.y, 16, 16, solid)) continue;
        this.spawns.push({ team: 'e', x: sp.x, y: sp.y, t: 60, kind: n ? 1 : 0, bonus: n === 0 });
        n++;
      }
    }

    // ---------- the City of Brass: mirrors, and the giant ----------
    // Something at x, y flying along vx, vy: the way it goes on after the mirror it is about to cross, or null
    glance(x, y, vx, vy, step) {
      const c = this.cellAt(x, y);
      if (!glass(c)) return null;
      const lx = x - Math.floor(x / 16) * 16, ly = y - Math.floor(y / 16) * 16;
      const off = c === GLASS_A ? ly - lx : lx + ly - 16, rate = c === GLASS_A ? vy - vx : vx + vy;
      if (off * rate >= 0 || Math.abs(off) > Math.abs(rate) * step) return null;
      return c === GLASS_A ? [vy, vx] : [-vy || 0, -vx || 0];
    }
    // A shell off a mirror keeps its owner and hits harder the first time
    turnShell(b, v) {
      b.vx = v[0]; b.vy = v[1];
      b.dir = nearDir(Math.atan2(b.vy, b.vx), -1);
      b.turns = (b.turns || 0) + 1;
      b.hits = null;
      this.vfx('A', Math.round(b.x), Math.round(b.y), headCode(Math.atan2(b.vy, b.vx)));
      this.sound('glance');
      if (b.turns > MAX_TURNS) this.killBullet(b, true);
    }
    // The line a beam (or a shell) would follow from a point: the corners it turns at, and what stops it
    trace(x, y, a, turns, reach) {
      let [vx, vy] = unit(a), n = 0;
      const pts = [[x, y]];
      for (let k = 0; k < reach; k += 2) {
        x += vx * 2; y += vy * 2;
        if (x < 0 || y < 0 || x > FIELD || y > FIELD) { pts.push([x, y]); return { pts, end: 'edge', n }; }
        const c = this.cellAt(x, y);
        if (c === MUD || c === STONE) { pts.push([x, y]); return { pts, end: c === MUD ? 'mud' : 'stone', n }; }
        if (this.well && !this.well.dead && hit(x - 1, y - 1, 2, 2, this.well.x, this.well.y, 16, 16)) { pts.push([x, y]); return { pts, end: 'well', n }; }
        const v = this.glance(x, y, vx, vy, 2.02);
        if (v) { pts.push([x, y]); if (++n > turns) return { pts, end: 'glass', n }; [vx, vy] = v; }
      }
      pts.push([x, y]);
      return { pts, end: 'far', n };
    }
    // How far a point is from such a line, counting from its segment number 'from'
    offLine(pts, px, py, from) {
      let best = 1e9;
      for (let i = from || 0; i + 1 < pts.length; i++) {
        const [ax, ay] = pts[i], bx = pts[i + 1][0] - ax, by = pts[i + 1][1] - ay, n = bx * bx + by * by;
        const u = n ? Math.max(0, Math.min(1, ((px - ax) * bx + (py - ay) * by) / n)) : 0;
        best = Math.min(best, Math.hypot(px - ax - bx * u, py - ay - by * u));
      }
      return best;
    }
    // The plates turn with the clock, so a guest's phone shows them just where the host has them
    plateA(e) { return e.phase >= 2 ? -this.t * 0.021 : this.t * 0.013; }
    plated(e, x, y, vx, vy) {
      if (e.dead || e.phase >= 3 || e.stun > 0) return null;
      const dx = x - e.x - 16, dy = y - e.y - 16, d = Math.hypot(dx, dy);
      if (d > PLATE_R + 2 || d < PLATE_R - 6 || dx * vx + dy * vy >= 0) return null;
      const a = Math.atan2(dy, dx) - this.plateA(e);
      for (let k = 0; k < 3; k++) if (Math.abs(wrap(a - k * Math.PI * 2 / 3)) < PLATE_ARC) {
        const nx = dx / d, ny = dy / d, q = 2 * (vx * nx + vy * ny);
        return [vx - q * nx, vy - q * ny];
      }
      return null;
    }
    beams(e) { return e.phase >= 3 ? [e.a, e.a + Math.PI] : [e.a]; }
    titanAct(e, spec, confused) {
      if (e.rage > 0) { e.rage--; e.moving = false; e.anim++; return true; }
      if (e.beamCd == null) e.beamCd = 200;
      if (e.aimT > 0) {
        e.moving = false;
        const p = this.nearestGuardian(e), left = e.aimT - BEAM_FIRE;
        if (p && !confused && (left > BEAM_LOCK || left <= 0)) e.aimA = toward(e.aimA, Math.atan2(p.y + 8 - e.y - 16, p.x + 8 - e.x - 16), left > 0 ? 0.03 : 0.0045);
        if (left === 0) { this.sound('beam'); this.vfx('S', 3); }
        if (left <= 0) this.burn(e);
        if (--e.aimT <= 0) { e.beamCd = (e.phase >= 3 ? 170 : e.phase >= 2 ? 220 : 280) + Math.random() * 90; e.cooldown = 40; }
        return true;
      }
      if (--e.beamCd <= 0 && !confused && !(e.hold > 0)) {
        const p = this.nearestGuardian(e);
        if (!p) { e.beamCd = 40; return false; }
        e.aimA = Math.atan2(p.y + 8 - e.y - 16, p.x + 8 - e.x - 16);
        e.aimT = BEAM_WARN + BEAM_FIRE;
        e.burnt = [];
        e.moving = false;
        this.sound('charge');
        return true;
      }
      // its fists go through walls of clay and copper sheet
      if (e.blocked) this.smashAhead(e);
      return false;
    }
    // One tick of the beam: each thing it touches is hurt once per beam
    burn(e) {
      const once = k => { if (e.burnt.includes(k)) return false; e.burnt.push(k); return true; };
      for (const a of this.beams(e)) {
        const b = this.trace(e.x + 16 + Math.cos(a) * 15, e.y + 16 + Math.sin(a) * 15, a, 4, 420), [ex, ey] = b.pts[b.pts.length - 1];
        if (e.aimT % 5 === 0) this.vfx('b', Math.round(Math.max(2, Math.min(FIELD - 2, ex))), Math.round(Math.max(2, Math.min(FIELD - 2, ey))));
        for (const t of this.tanks) {
          if (t === e || t.dead || t.dig >= 2 || t.shield > 0 || this.offLine(b.pts, t.x + t.size / 2, t.y + t.size / 2) > 7 || !once(t.id)) continue;
          if (t.team === 'p') this.damagePlayer(t, 1, null); else this.damageEnemy(t, 1, null);
        }
        if (b.end === 'well' && once('well')) this.damageWell(1);
        if (b.end === 'mud' && e.aimT % 6 === 0) {
          const cx = Math.floor(ex / 4) & ~1, cy = Math.floor(ey / 4) & ~1;
          for (const [ox, oy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (this.map[(cy + oy) * NC + cx + ox] === MUD) this.setCell(cx + ox, cy + oy, EMPTY);
        }
        // thrown back at it by the mirrors: nothing hurts the giant more
        if (b.n && this.offLine(b.pts, e.x + 16, e.y + 16, 1) < 12 && once('self')) {
          this.vfx('T', Math.round(e.x + 16), Math.round(e.y - 4), 'أصابه شعاعه!', '#FFE27A');
          this.stats.backfire = (this.stats.backfire || 0) + 1;
          this.addFury(this.nearestGuardian(e) ? this.nearestGuardian(e).pid : 0, 20);
          this.damageEnemy(e, Math.max(4, Math.round(e.max * 0.08)), null);
          if (e.dead) return;
        }
      }
    }
    titanPhase(e) {
      const next = e.hp <= e.max * 0.33 ? 3 : e.hp <= e.max * 0.67 ? 2 : 1;
      if (next <= e.phase) return;
      e.phase = next;
      e.rage = 50; e.aimT = 0; e.beamCd = 90;
      this.vfx('C', next === 2 ? 'المارد غاضب!' : 'سقطت صفائحه!', next === 2 ? 'انعكس دوران الصفائح، ونادى حرّاسه' : 'صار مكشوفاً، لكن شعاعه من الجهتين', '255,122,74');
      this.vfx('R', Math.round(e.x + 16), Math.round(e.y + 16));
      this.vfx('S', 5);
      this.sound('roar');
      this.vibrate([80, 40, 120]);
      if (next === 3) for (let k = 0; k < 3; k++) { const a = this.plateA(e) + k * 2.09; this.vfx('b', Math.round(e.x + 16 + Math.cos(a) * PLATE_R), Math.round(e.y + 16 + Math.sin(a) * PLATE_R)); }
      let n = 0;
      for (const sp of TOP_SPAWNS) {
        if (n >= 2) break;
        if (this.tanks.some(t => !t.dead && hit(sp.x, sp.y, 16, 16, t.x, t.y, t.size, t.size)) || this.cellsIn(sp.x, sp.y, 16, 16, solid)) continue;
        this.spawns.push({ team: 'e', x: sp.x, y: sp.y, t: 60, kind: next === 2 ? [5, 1][n] : [0, 6][n], bonus: n === 0 });
        n++;
      }
    }
    drawPlates(g, e, x, y) {
      const a0 = this.plateA(e);
      g.lineCap = 'butt';
      for (let k = 0; k < 3; k++) {
        const a = a0 + k * Math.PI * 2 / 3, cx = x + 16, cy = y + 16, arc = (r, w, c, s0, s1) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(cx, cy, r, a - s0, a + s1); g.stroke(); };
        g.globalAlpha = 0.3; g.strokeStyle = '#000'; g.lineWidth = 4; g.beginPath(); g.arc(cx + 1, cy + 2, PLATE_R, a - PLATE_ARC, a + PLATE_ARC); g.stroke(); g.globalAlpha = 1;
        arc(PLATE_R, 5, '#3A2508', PLATE_ARC + 0.03, PLATE_ARC + 0.03);
        arc(PLATE_R, 3.4, '#C08A2C', PLATE_ARC, PLATE_ARC);
        arc(PLATE_R + 1, 1.1, '#FFE9A0', PLATE_ARC * 0.9, PLATE_ARC * 0.5);
        for (const q of [-0.36, 0, 0.36]) { g.fillStyle = '#5A3E0E'; g.fillRect(this.fine(cx + Math.cos(a + q) * PLATE_R) - 0.6, this.fine(cy + Math.sin(a + q) * PLATE_R) - 0.6, 1.2, 1.2); }
      }
    }
    drawBeams(g, e) {
      const left = e.aimT - BEAM_FIRE;
      for (const a of this.beams(e)) {
        const { pts } = this.trace(e.x + 16 + Math.cos(a) * 15, e.y + 16 + Math.sin(a) * 15, a, 4, 420);
        const path = (w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
        g.lineCap = g.lineJoin = 'round';
        if (left > 0) {
          const lock = left <= BEAM_LOCK;
          g.setLineDash(lock ? [] : [3, 3]); g.lineDashOffset = -this.t * 0.5;
          path(lock ? 1.6 : 1, lock ? ((this.t >> 1) & 1 ? '#FFF0B0' : '#FF9A4A') : 'rgba(255,70,50,0.85)');
          g.setLineDash([]);
        } else {
          const w = Math.min(1, (BEAM_FIRE - e.aimT + 2) / 6, e.aimT / 8), wob = 0.85 + 0.15 * Math.sin(this.t * 1.3);
          path(11 * w * wob, 'rgba(255,110,40,0.28)'); path(6.5 * w * wob, 'rgba(255,170,70,0.75)'); path(2.6 * w, '#FFFBE0');
        }
      }
    }
    // Where a guardian's shell would go after the mirror it is pointed at: a faint dotted line
    drawBank(g, t) {
      const [hx, hy] = unit(t.a), b = this.trace(t.x + 8 + hx * 8, t.y + 8 + hy * 8, t.a, 2, 190);
      if (!b.n) return;
      g.fillStyle = '#FFE9A0';
      let k = 0;
      for (let i = 1; i + 1 < b.pts.length; i++) {
        const [ax, ay] = b.pts[i], dx = b.pts[i + 1][0] - ax, dy = b.pts[i + 1][1] - ay, n = Math.hypot(dx, dy);
        for (let q = 5; q < n; q += 5, k++) { g.globalAlpha = Math.max(0, 0.8 - k * 0.035); g.fillRect(this.fine(ax + dx * q / n) - 0.6, this.fine(ay + dy * q / n) - 0.6, 1.2, 1.2); }
      }
      g.globalAlpha = 1;
    }

    // ---------- the islands' bridges and pearls ----------
    // A blast sinks the planks around it, but never the ones a car stands on; the divers mend them after a while
    breakBridge(x, y, reach) {
      const cells = [];
      const under = (px, py) => [...this.tanks.filter(t => !t.dead && !(t.dig >= 0 && t.btype === 'sub')), ...this.camels.filter(c => !c.dead), ...this.wagons.filter(w => !w.dead), ...(this.vip ? [this.vip] : []), ...this.spawns.filter(s => !s.big), ...this.prisoners.filter(q => !q.dead && !q.saved)]
        .some(o => hit(px, py, 8, 8, o.x, o.y, o.size || 16, o.size || 16));
      for (let by = Math.floor((y - reach) / 8) * 8; by < y + reach; by += 8) for (let bx = Math.floor((x - reach) / 8) * 8; bx < x + reach; bx += 8) {
        if (this.cellAt(bx, by) !== BRIDGE || Math.hypot(bx + 4 - x, by + 4 - y) > reach || under(bx, by)) continue;
        for (const [ox, oy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { this.setCell(bx / 4 + ox, by / 4 + oy, WATER); cells.push(bx / 4 + ox, by / 4 + oy); }
      }
      if (!cells.length) return;
      this.broken.push({ cells, t: BRIDGE_REPAIR });
      this.stats.bridges = (this.stats.bridges || 0) + 1;
      this.vfx('T', Math.round(x), Math.round(y - 6), 'غرق الجسر!', '#BDEBFF');
      this.sound('splash');
    }
    updateBridges() {
      for (const b of this.broken) {
        if (--b.t > 0) continue;
        for (let i = 0; i < b.cells.length; i += 2) this.setCell(b.cells[i], b.cells[i + 1], BRIDGE);
        this.sound('mason');
      }
      this.broken = this.broken.filter(b => b.t > 0);
    }
    placePearls(n) {
      for (let tries = 0; tries < 300 && this.pearls.length < n; tries++) {
        const x = 3 + Math.floor(Math.random() * 25) * 8, y = 19 + Math.floor(Math.random() * 20) * 8;
        if (this.cellsIn(x, y, 10, 10, c => c !== EMPTY)) continue;
        if (this.cellsIn(x - 3, y - 3, 16, 16, solid)) continue;
        if (this.well && hit(x, y, 10, 10, 72, 168, 64, 40)) continue;
        if ([...this.towers, ...this.cages, ...this.skins].some(o => hit(x, y, 10, 10, o.x, o.y, 16, 16)) || this.barrels.some(o => hit(x, y, 10, 10, o.x - 2, o.y - 2, 12, 12))) continue;
        if (this.pearls.some(o => Math.hypot(o.x - x, o.y - y) < 56)) continue;
        this.pearls.push({ x, y, taken: false });
      }
    }

    // ---------- the buried chest: a faint glint in the sand, and a piece of the treasure map for whoever stops to dig ----------
    // It lies in the same place every time a stage is played, somewhere a car can reach
    placeChest(seed) {
      let s = (seed * 7919 + 101) >>> 0;
      const rand = () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
      const M = 25;
      // where a car can get to; without breaking walls at first
      const flood = mud => {
        const reach = new Set(), todo = [[P_SPAWN[0].x / 8, P_SPAWN[0].y / 8]];
        while (todo.length) {
          const [x, y] = todo.pop(), k = y * M + x;
          if (x < 0 || y < 0 || x >= M || y >= M || reach.has(k) || this.cellsIn(x * 8, y * 8, 16, 16, c => c === STONE || c === WATER || glass(c) || (!mud && c === MUD))) continue;
          reach.add(k);
          todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
        }
        return reach;
      };
      const things = [...this.towers, ...this.cages, ...this.skins, ...TOP_SPAWNS, ...P_SPAWN];
      for (let pass = 0; pass < 2; pass++) for (let i = 0, reach = flood(pass > 0); i < 400; i++) {
        const x = Math.floor(rand() * M), y = 2 + Math.floor(rand() * 20);
        if (!reach.has(y * M + x) || this.cellsIn(x * 8, y * 8, 16, 16, c => c !== EMPTY && c !== DUNE && c !== SALT)) continue;
        if (!pass) { let road = false; for (let j = y * 2; j < y * 2 + 4; j++) for (let q = x * 2; q < x * 2 + 4; q++) if (this.road[j * NC + q]) road = true; if (road) continue; }
        if (Math.hypot(x * 8 - WELL.x, y * 8 - WELL.y) < 60 || Math.hypot(x * 8 - P_SPAWN[0].x, y * 8 - P_SPAWN[0].y) < 70 || things.some(o => hit(x * 8, y * 8, 16, 16, o.x, o.y, 16, 16))) continue;
        this.barrels = this.barrels.filter(b => !hit(x * 8 - 2, y * 8 - 2, 20, 20, b.x, b.y, 8, 8));
        this.pearls = this.pearls.filter(q => !hit(x * 8, y * 8, 16, 16, q.x, q.y, 10, 10));
        this.chest = { x: x * 8, y: y * 8, dig: 0, found: 0 };
        return;
      }
    }
    updateChest() {
      const c = this.chest;
      if (c.found) { if (++c.found > 150) this.chest = null; return; }
      const on = this.players.some(pl => !pl.ai && pl.tank && Math.hypot(pl.tank.x - c.x, pl.tank.y - c.y) < 9);
      if (!on) { if (c.dig > 0) c.dig--; return; }
      if (++c.dig % 12 === 1) { this.vfx('d', c.x + 8, c.y + 10); this.sound('mud'); }
      if (c.dig < 50) return;
      c.found = 1;
      this.stats.chest = 1;
      this.coins += 40;
      this.vfx('T', c.x + 8, c.y - 14, 'كنز!', '#FFE27A');
      this.sound('medal');
      this.vibrate([30, 30, 60]);
      this.emit('chest', { n: this.chestFor });
    }
    // Its glint: a short sparkle every few seconds
    glinting() { const c = this.chest; return !!c && !c.found && (this.t + c.x * 3) % 210 < 40; }
    drawChest(g) {
      const c = this.chest, x = c.x, y = c.y;
      if (!c.found) {
        g.fillStyle = 'rgba(70,45,20,0.2)'; g.fillRect(x + 4, y + 6, 8, 5); g.fillRect(x + 5, y + 5, 6, 7);
        if (this.glinting()) {
          const k = (this.t + c.x * 3) % 210, r = k < 20 ? k / 5 : (40 - k) / 5;
          g.fillStyle = '#FFF6C8'; g.fillRect(x + 8 - r, y + 8, r * 2 + 1, 1); g.fillRect(x + 8, y + 8 - r, 1, r * 2 + 1);
        }
        if (c.dig > 0) { g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(x, y - 5, 16, 3); g.fillStyle = '#FFD45A'; g.fillRect(x + 1, y - 4, Math.round(14 * c.dig / 50), 1); }
        return;
      }
      const up = Math.min(15, c.found / 2), q = Math.round(y - up);
      g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x + 2, y + 13, 13, 2);
      g.fillStyle = '#2A1608'; g.fillRect(x + 1, q + 3, 14, 11);
      g.fillStyle = '#8A4E22'; g.fillRect(x + 2, q + 8, 12, 5);
      g.fillStyle = '#A8642E'; g.fillRect(x + 2, q + 4, 12, 3);
      g.fillStyle = '#F2B134'; g.fillRect(x + 2, q + 7, 12, 1); g.fillRect(x + 4, q + 4, 1, 9); g.fillRect(x + 11, q + 4, 1, 9);
      g.fillStyle = '#FFF0B0'; g.fillRect(x + 7, q + 6, 2, 4);
    }

    // ---------- the bosses one after another: what is brought from one battle to the next ----------
    takeCarry(c) {
      this.players.forEach((pl, i) => {
        const q = (c.players || [])[i];
        if (!q) return;
        pl.mods = Object.assign({}, q.mods); pl.lives = q.lives; pl.level = Math.max(pl.level, q.level); pl.ammo = Object.assign({}, q.ammo); pl.fury = q.fury || 0;
      });
      const more = this.players.reduce((n, pl) => n + (pl.mods.well || 0), 0);
      if (this.well) { this.well.max += more; this.well.hp += more; }
    }
    carryOut() { return { players: this.players.map(pl => ({ mods: Object.assign({}, pl.mods), lives: pl.lives, level: pl.level, ammo: Object.assign({}, pl.ammo), fury: pl.fury })) }; }

    broadside(e) {
      if (e.bullets > 0 || e.cooldown > 0) return;
      const speed = this.specOf(e).bullet * this.diff.eBullet, seen = this.bossAim(e, 0, 0.6), aim = seen == null ? 0 : seen, [vx, vy] = unit(aim);
      for (const oy of [6, 16, 26]) {
        this.bullets.push({ id: this.nextId++, x: e.x + 34, y: e.y + oy, vx, vy, dir: 1, speed, dmg: 1, power: false, owner: e, team: e.team, dead: false, age: 0 });
        e.bullets++;
        this.vfx('M', Math.round(e.x + 34), Math.round(e.y + oy), headCode(aim), 0);
      }
      e.cooldown = 80;
      this.addEffect({ x: e.x + 34, y: e.y + 16, kind: 'dust', t: 0 });
      this.sound('mortar');
    }

    // The giant catapult throws three boulders around a guardian; some stay where they land as rocks
    launchVolley(e) {
      const options = [];
      for (const pl of this.players) if (pl.tank && this.sees(e, pl.tank)) options.push(pl.tank);
      for (const c of this.camels) if (!c.dead && !c.arrived && c.x >= 0) options.push(c);
      if (!options.length) return false;
      const tg = options[Math.floor(Math.random() * options.length)];
      const sx = e.x + e.size / 2, sy = e.y + 4;
      for (let i = 0; i < 3; i++) {
        const tx = Math.max(6, Math.min(FIELD - 6, tg.x + 8 + (i - 1) * 18 + (Math.random() - 0.5) * 8));
        const ty = Math.max(6, Math.min(FIELD - 6, tg.y + 8 + (Math.random() - 0.5) * 16));
        const dur = Math.round(70 + Math.hypot(tx - sx, ty - sy) * 0.15) + i * 8;
        this.shells.push({ sx, sy, tx, ty, t: 0, dur, rock: true });
      }
      e.hold = 40;
      this.sound('mortar');
      this.sound('whistle');
      return true;
    }

    dropRock(s) {
      if (this.rocks >= 10 || Math.random() > 0.35) return;
      const cx = Math.floor((s.tx - 4) / 8) * 2, cy = Math.floor((s.ty - 4) / 8) * 2, x = cx * 4, y = cy * 4;
      if (cx < 0 || cy < 4 || cx > NC - 2 || cy > NC - 6) return;
      if (this.well && hit(x, y, 8, 8, 72, 168, 64, 40)) return;
      if (this.tanks.some(t => !t.dead && hit(x, y, 8, 8, t.x, t.y, t.size, t.size)) || this.spawns.some(sp => hit(x, y, 8, 8, sp.x, sp.y, 32, 32))) return;
      if (this.powerup && hit(x, y, 8, 8, this.powerup.x, this.powerup.y, 16, 16)) return;
      for (const c of this.camels) if (hit(x, y, 8, 8, c.x - 8, c.y - 8, 32, 32)) return;
      if (this.road[cy * NC + cx] || this.builds.some(b => hit(x, y, 8, 8, b.x, b.y, 16, 16))) return;
      for (const [ox, oy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) this.setCell(cx + ox, cy + oy, STONE);
      this.rocks++;
    }

    // The chief grows angrier as he is hurt: at 60% he calls his raiders and speeds up, at 25% he charges
    chiefPhase(e) {
      const next = e.hp <= e.max * 0.25 ? 3 : e.hp <= e.max * 0.6 ? 2 : 1;
      if (next <= e.phase) return;
      e.phase = next;
      this.toast(next === 2 ? 'الزعيم غاضب! استدعى رجاله' : 'الزعيم يقاتل بآخر ما لديه!');
      this.sound('roar');
      this.vibrate([80, 40, 80]);
      e.special = 120;
      const kinds = next === 2 ? [0, 1] : [4, 1];
      let k = 0;
      for (const sp of TOP_SPAWNS) {
        if (k >= kinds.length) break;
        if (this.tanks.some(t => !t.dead && hit(sp.x, sp.y, 16, 16, t.x, t.y, t.size, t.size)) || this.cellsIn(sp.x, sp.y, 16, 16, solid)) continue;
        this.spawns.push({ team: 'e', x: sp.x, y: sp.y, t: 60, kind: kinds[k++], bonus: k === 1 });
      }
    }

    // The sultan: a roar when he learns a new trick, side volleys like the pirate ship, and in the end
    // he burrows like the driller. His charge, shells and boulders come through the other bosses' code.
    sultanAct(e, spec, confused) {
      if (e.rage > 0) { e.rage--; e.moving = false; e.anim++; return true; }
      const busy = e.windup > 0 || e.charge > 0 || e.hold > 0;
      if (e.phase >= 4) {
        if (e.dig == null) { e.dig = 0; e.digT = 90; }
        if (e.dig > 0) return this.drill(e, spec, confused);
        if (!busy && this.drill(e, spec, confused)) return true;
      }
      if (e.phase >= 2 && !busy && !confused && e.cooldown <= 0 && --e.flankT <= 0) {
        this.flankVolley(e);
        e.flankT = 170 + Math.random() * 110;
      }
      return false;
    }

    sultanPhase(e) {
      const k = e.hp / e.max, next = k <= 0.25 ? 4 : k <= 0.5 ? 3 : k <= 0.75 ? 2 : 1;
      if (next <= e.phase) return;
      e.phase = next;
      e.rage = 55; e.windup = 0; e.charge = 0; e.flankT = 90;
      const [what, title] = SULTAN_PHASES[next];
      this.vfx('C', title, what, '255,122,74');
      this.vfx('R', Math.round(e.x + 16), Math.round(e.y + 16));
      this.vfx('S', 5);
      this.sound('roar');
      this.vibrate([80, 40, 120]);
      if (next === 3) {
        // he calls his best raiders
        e.called = true;
        const kinds = [4, 1, 3];
        let k2 = 0;
        for (const sp of TOP_SPAWNS) {
          if (k2 >= kinds.length) break;
          if (this.tanks.some(t => !t.dead && t.dig !== 2 && hit(sp.x, sp.y, 16, 16, t.x, t.y, t.size, t.size)) || this.cellsIn(sp.x, sp.y, 16, 16, solid)) continue;
          this.spawns.push({ team: 'e', x: sp.x, y: sp.y, t: 60, kind: kinds[k2++], bonus: k2 === 1 });
        }
      }
      if (next === 4) { e.dig = 0; e.digT = 70; }
    }

    // Shells out of both flanks at once
    flankVolley(e) {
      const speed = BOSSES.sultan.bullet * this.diff.eBullet, d0 = e.dir;
      for (const side of [1, 3]) { e.dir = (d0 + side) % 4; this.shoot(e, -9, speed, 1, false); this.shoot(e, 9, speed, 1, false); }
      e.dir = d0;
      e.cooldown = 45;
      this.sound('mortar');
    }

    // The giant driller bores under the sand, tunnels toward a guardian and bursts out beneath them.
    // dig: 0 on the surface, 1 boring down, 2 tunnelling (out of reach), 3 about to break out
    drill(e, spec, confused) {
      if (e.dig == null) { e.dig = 0; e.digT = 300; }
      if (e.dig === 0) {
        if (--e.digT > 0 || confused) return false;
        e.dig = 1; e.digT = 45; e.moving = false;
        this.sound('drill');
        return true;
      }
      if (e.dig === 1) {
        e.moving = false; e.anim += 2;
        if (e.digT % 9 === 0) this.addEffect({ x: e.x + 4 + Math.random() * 24, y: e.y + 4 + Math.random() * 24, kind: 'dust', t: 0 });
        if (--e.digT <= 0) { e.dig = 2; e.digT = 150 + Math.round(Math.random() * 90); e.flash = 0; this.sound('rumble'); }
        return true;
      }
      if (e.dig === 2) {
        let tg = null;
        for (const pl of this.players) if (pl.tank && !this.hidden(pl.tank) && (!tg || dist(pl.tank, e) < dist(tg, e))) tg = pl.tank;
        if (!tg || confused) tg = { x: 96, y: 80 };
        const gx = Math.max(0, Math.min(FIELD - 32, tg.x - 8)), gy = Math.max(0, Math.min(FIELD - 32, tg.y - 8));
        const dx = gx - e.x, dy = gy - e.y, d = Math.hypot(dx, dy), sp = 0.85;
        if (d > 0.5) {
          e.x += dx / d * Math.min(sp, d); e.y += dy / d * Math.min(sp, d);
          e.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0);
        }
        e.moving = true; e.anim++;
        if (--e.digT <= 0 || d < 4) {
          const spot = this.surfaceSpot(e.x, e.y);
          e.x = spot.x; e.y = spot.y;
          e.dig = 3; e.digT = e.digMax = Math.round(60 / this.diff.eSpeed); e.moving = false;
          this.sound('drill');
        }
        return true;
      }
      e.moving = false;
      if (--e.digT <= 0) this.erupt(e);
      return true;
    }

    // Somewhere near (x, y) with room for the driller to come up: no stone, water or well in the way
    surfaceSpot(x, y) {
      for (const [reach, step] of [[40, 8], [112, 16]]) {
        let best = null, bd = 1e9;
        for (let oy = -reach; oy <= reach; oy += step) for (let ox = -reach; ox <= reach; ox += step) {
          const sx = Math.round((x + ox) / 4) * 4, sy = Math.round((y + oy) / 4) * 4, d = Math.hypot(ox, oy);
          if (d >= bd || sx < 0 || sy < 0 || sx > FIELD - 32 || sy > FIELD - 32) continue;
          if (this.cellsIn(sx, sy, 32, 32, c => c === STONE || c === WATER || glass(c))) continue;
          if (this.well && hit(sx, sy, 32, 32, this.well.x - 8, this.well.y - 8, 32, 32)) continue;
          if (this.barrels.some(b => !b.dead && hit(sx, sy, 32, 32, b.x, b.y, 8, 8))) continue;
          best = { x: sx, y: sy }; bd = d;
        }
        if (best) return best;
      }
      return { x: 88, y: 0 };
    }

    erupt(e) {
      const cx = e.x + 16, cy = e.y + 16, angry = e.hp <= e.max / 2;
      e.dig = 0; e.digT = (angry ? 210 : 320) + Math.round(Math.random() * 60);
      for (let y = (cy >> 2) - 6; y <= (cy >> 2) + 6; y++) for (let x = (cx >> 2) - 6; x <= (cx >> 2) + 6; x++) {
        if (x >= 0 && y >= 0 && x < NC && y < NC && this.map[y * NC + x] === MUD && Math.hypot(x * 4 + 2 - cx, y * 4 + 2 - cy) < 22) this.setCell(x, y, EMPTY);
      }
      this.addEffect({ x: cx, y: cy, kind: 'big', t: 0, light: true, scale: 2.2 });
      this.vfx('S', 6);
      this.sound('boom'); this.sound('roar');
      this.vibrate([100, 50, 160]);
      for (const pl of this.players) {
        const p = pl.tank;
        if (!p) continue;
        const under = hit(p.x, p.y, 16, 16, e.x, e.y, 32, 32);
        if (under || Math.hypot(p.x + 8 - cx, p.y + 8 - cy) < 30) this.damagePlayer(p, under ? 2 : 1);
      }
      for (const t of this.tanks) if (t !== e && t.team === 'e' && !t.dead && hit(t.x, t.y, t.size, t.size, e.x, e.y, 32, 32)) this.killEnemy(t, true);
      for (const ba of this.barrels) if (!ba.dead && Math.hypot(ba.x + 4 - cx, ba.y + 4 - cy) < 34) this.igniteBarrel(ba, null, 8);
      // a ring of shells in every direction
      const d0 = e.dir, speed = BOSSES.driller.bullet * this.diff.eBullet;
      for (const d of [0, 1, 2, 3]) { e.dir = d; this.shoot(e, -8, speed, 1, false); this.shoot(e, 8, speed, 1, false); if (angry) this.shoot(e, 0, speed, 1, false, ANG[d] + Math.PI / 4).soft = true; }
      e.dir = d0;
      e.cooldown = 60;
      if (angry && !e.called) {
        // hurt, it calls up its raiders once
        e.called = true;
        this.toast('الحفّار يستدعي رجاله!');
        let n = 0;
        for (const sp of TOP_SPAWNS) {
          if (n >= 2) break;
          if (this.tanks.some(t => !t.dead && t.dig !== 2 && hit(sp.x, sp.y, 16, 16, t.x, t.y, t.size, t.size)) || this.cellsIn(sp.x, sp.y, 16, 16, solid)) continue;
          this.spawns.push({ team: 'e', x: sp.x, y: sp.y, t: 60, kind: n ? 1 : 0, bonus: n === 0 });
          n++;
        }
      }
    }

    // ---------- the wadi's flash floods ----------
    // Is this vehicle in running water: inside the riverbed and behind the flood's front?
    inFlood(t) {
      const f = this.flood, b = this.floodBand;
      if (!f || f.phase !== 2 || !b) return false;
      if (t.y + t.size <= b.y0 + 4 || t.y >= b.y1 - 4) return false;
      const cx = t.x + t.size / 2;
      return f.dir > 0 ? cx < f.front : cx > FIELD - f.front;
    }

    updateFlood() {
      const f = this.flood;
      if (!f) {
        if (--this.floodNext > 0) return;
        this.flood = { phase: 1, t: 0, dir: Math.random() < 0.5 ? 1 : -1, front: 0 };
        this.stats.floods++;
        this.toast('سيل قادم! اخرج من مجرى الوادي');
        this.sound('rumble');
        this.vibrate([40, 60, 40]);
        return;
      }
      f.t++;
      if (f.phase === 1) {
        if (f.t >= 150) { f.phase = 2; f.t = 0; this.sound('flood'); this.vfx('S', 3); }
        return;
      }
      if (f.phase === 2) {
        f.front = Math.min(FIELD + 24, f.t * 3);
        this.sweep(f);
        if (f.t >= 480) { f.phase = 3; f.t = 0; for (const t of this.tanks) t.wet = 0; }
        return;
      }
      if (f.t >= 90) { this.flood = null; this.floodNext = Math.round(60 * (30 + Math.random() * 18)); }
    }

    // The water carries vehicles downstream and batters them; a boss stands firm
    sweep(f) {
      for (const t of this.tanks) {
        if (t.dead || (t.kind < 0 && t.team === 'e')) continue;
        if (!this.inFlood(t)) { t.wet = 0; continue; }
        t.wet = (t.wet || 0) + 1;
        const nx = t.x + f.dir * 0.8;
        if (!(t.team === 'p' && this.perkOf(t.pid, 'engine') === 'tracks') && !this.tankBlocked(t, nx, t.y)) t.x = nx;
        if (t.wet % 70 !== 40) continue;
        if (t.team === 'p') { this.damagePlayer(t, 1); continue; }
        this.damageEnemy(t, 1, null);
        if (t.dead) { this.stats.drowned++; this.vfx('T', Math.round(t.x + 8), Math.round(t.y), 'جرفه السيل!', '#9ED8FF'); }
      }
      const b = this.floodBand;
      for (const m of this.mines.concat(this.traps)) {
        if (m.done || m.y + 8 <= b.y0 || m.y >= b.y1 || (f.dir > 0 ? m.x + 4 >= f.front : m.x + 4 <= FIELD - f.front)) continue;
        m.done = true;
        this.addEffect({ x: m.x + 4, y: m.y + 4, kind: 'dust', t: 0 });
      }
    }

    // ---------- the gang's loot wagons, fleeing along the road ----------
    updateWagons() {
      const last = this.waypoints.length - 1;
      this.wagons.forEach((w, idx) => {
        if (w.dead || w.escaped) return;
        if (w.flash > 0) w.flash--;
        if (w.delay > 0) { if (--w.delay === 0 && idx === 0) this.toast('عربات الغنيمة تتحرك! أوقفها'); return; }
        const [tx, ty] = this.waypoints[w.wp];
        const dx = tx - w.x, dy = ty - w.y;
        if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) {
          w.x = tx; w.y = ty;
          if (++w.wp > last) {
            w.escaped = true;
            this.stats.wagonsEscaped++;
            this.toast('هربت عربة بالغنيمة!');
            this.sound('escape');
            if (this.stats.wagonsEscaped > this.wagons.length - this.need) this.lose('loot');
          }
          return;
        }
        const horiz = Math.abs(dx) >= 0.5, step = 0.32;
        const nx = horiz ? w.x + Math.sign(dx) * Math.min(step, Math.abs(dx)) : w.x;
        const ny = horiz ? w.y : w.y + Math.sign(dy) * Math.min(step, Math.abs(dy));
        w.dir = horiz ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0);
        // a guardian parked on the road stops it; the wagons keep their distance from each other
        const blocked = this.players.some(pl => pl.tank && hit(nx + 1, ny + 1, 14, 14, pl.tank.x, pl.tank.y, 16, 16)) ||
          this.wagons.some((o, j) => j < idx && !o.dead && !o.escaped && o.delay <= 0 && Math.hypot(o.x - nx, o.y - ny) < 20);
        w.moving = !blocked;
        if (blocked) return;
        w.x = nx; w.y = ny; w.anim++;
      });
      if (this.wagons.every(w => w.dead || w.escaped) && this.stats.wagonsStopped >= this.need) this.win();
    }

    damageWagon(w, dmg, by) {
      if (w.dead || w.escaped) return;
      w.hp -= dmg;
      w.flash = 12;
      if (w.hp > 0) { this.sound('armor'); return; }
      w.dead = true;
      this.stats.wagonsStopped++;
      const x = w.x + 8, y = w.y + 8;
      this.addEffect({ x, y, kind: 'big', t: 0, light: true });
      this.vfx('P', Math.round(x), Math.round(y));
      this.vfx('T', Math.round(x), Math.round(y - 6), 'استعدنا الغنيمة!', '#FFD25A');
      this.addScore(Math.round(600 * this.chain()), x, y);
      this.addFury(by, 16);
      this.coins += 25;
      this.sound('tower');
      this.vibrate([60, 40, 120]);
      if (Math.random() < 0.35) this.spawnPowerup(Math.max(0, Math.min(FIELD - 16, Math.round(w.x / 8) * 8)), Math.max(0, Math.min(FIELD - 16, Math.round(w.y / 8) * 8)));
      this.toast('أوقفت عربة! ' + this.stats.wagonsStopped + ' من ' + this.need);
    }

    // ---------- mortar shells and mines ----------
    launchShell(e) {
      const options = [];
      for (const pl of this.players) if (pl.tank && this.sees(e, pl.tank)) options.push(pl.tank, pl.tank, pl.tank);
      // Shells fly over walls, so only ordinary mortars aim at the well, and not often; the boss aims at tanks
      if (this.well && !this.well.dead && e.kind >= 0) options.push(this.well);
      for (const c of this.camels) if (!c.dead && !c.arrived && c.x >= 0) options.push(c, c);
      if (this.vip && !this.vip.dead && !this.vip.arrived && this.vip.x >= 0) options.push(this.vip, this.vip);
      if (!options.length) return false;
      const tg = options[Math.floor(Math.random() * options.length)];
      const sx = e.x + e.size / 2, sy = e.y + e.size / 2;
      const tx = tg.x + 8 + (Math.random() - 0.5) * 10, ty = tg.y + 8 + (Math.random() - 0.5) * 10;
      const dur = Math.round(60 + Math.hypot(tx - sx, ty - sy) * 0.15);
      this.shells.push({ sx, sy, tx, ty, t: 0, dur });
      e.hold = 30;
      this.sound('mortar');
      this.sound('whistle');
      return true;
    }

    updateShells() {
      for (const s of this.shells) {
        if (++s.t < s.dur) continue;
        s.done = true;
        if (s.pid != null) { this.lobLand(s); continue; }
        this.addEffect({ x: s.tx, y: s.ty, kind: 'big', t: 8, light: true });
        this.sound('boom');
        if (s.rock) this.dropRock(s);
        if (this.region === 'pearl') this.breakBridge(s.tx, s.ty, s.torp ? 20 : 11);
        for (const b of this.builds) if (Math.hypot(b.x + 8 - s.tx, b.y + 8 - s.ty) < 16) this.damageBuild(b, 2);
        const r = 12;
        for (const pl of this.players) {
          const p = pl.tank;
          if (p && Math.hypot(p.x + 8 - s.tx, p.y + 8 - s.ty) < r + 4) this.damagePlayer(p, 2);
        }
        for (const c of this.camels) if (!c.dead && !c.arrived && Math.hypot(c.x + 8 - s.tx, c.y + 8 - s.ty) < r + 4) this.damageCamel(c, 1);
        const v = this.vip;
        if (v && !v.dead && !v.arrived && Math.hypot(v.x + 8 - s.tx, v.y + 8 - s.ty) < r + 4) this.damageVip(1);
        for (const q of this.prisoners) if (!q.dead && !q.saved && Math.hypot(q.x + 8 - s.tx, q.y + 8 - s.ty) < r) this.damagePrisoner(q);
        if (this.well && !this.well.dead && Math.hypot(this.well.x + 8 - s.tx, this.well.y + 8 - s.ty) < r + 2) this.damageWell(1);
        for (const ba of this.barrels) if (!ba.dead && Math.hypot(ba.x + 4 - s.tx, ba.y + 4 - s.ty) < r + 4) this.igniteBarrel(ba, null, 6);
        const cx0 = Math.floor((s.tx - 8) / 4), cy0 = Math.floor((s.ty - 8) / 4);
        for (let cy = cy0; cy < cy0 + 4; cy++) for (let cx = cx0; cx < cx0 + 4; cx++) {
          if (cx >= 0 && cy >= 0 && cx < NC && cy < NC && this.map[cy * NC + cx] === MUD && Math.hypot(cx * 4 + 2 - s.tx, cy * 4 + 2 - s.ty) < 9) this.setCell(cx, cy, EMPTY);
        }
      }
      this.shells = this.shells.filter(s => !s.done);
    }

    dropMine(e) {
      if (this.mines.length >= 6) return;
      const x = e.x + 8 - DX[e.dir] * 12 - 4, y = e.y + 8 - DY[e.dir] * 12 - 4;
      if (x < 0 || y < 0 || x > FIELD - 8 || y > FIELD - 8 || this.cellsIn(x, y, 8, 8, c => c !== EMPTY && c !== DUNE)) return;
      if (y < 20 || this.mines.some(m => Math.hypot(m.x - x, m.y - y) < 24)) return;
      if (this.well && hit(x, y, 8, 8, 80, 176, 48, 32)) return;
      this.mines.push({ x, y, t: 0 });
      this.sound('mine');
    }

    updateMines() {
      for (const m of this.mines) {
        if (++m.t < 40 || m.done) continue;
        for (const pl of this.players) {
          const p = pl.tank;
          if (p && !m.done && hit(p.x + 2, p.y + 2, 12, 12, m.x + 1, m.y + 1, 6, 6)) { this.explodeMine(m); this.damagePlayer(p, 2); }
        }
        for (const c of this.camels) {
          if (!m.done && !c.dead && !c.arrived && hit(c.x + 2, c.y + 2, 12, 12, m.x + 1, m.y + 1, 6, 6)) { this.explodeMine(m); this.damageCamel(c, 1); }
        }
        const v = this.vip;
        if (v && !m.done && !v.dead && !v.arrived && hit(v.x + 2, v.y + 2, 12, 12, m.x + 1, m.y + 1, 6, 6)) { this.explodeMine(m); this.damageVip(1); }
      }
      this.mines = this.mines.filter(m => !m.done);
    }

    explodeMine(m) {
      if (m.done) return;
      m.done = true;
      this.addEffect({ x: m.x + 4, y: m.y + 4, kind: 'small', t: 0, light: true });
      this.sound('boom');
    }

    // ---------- bullets ----------
    killBullet(b, boom, dust, quiet) {
      if (b.dead) return;
      b.dead = true;
      b.owner.bullets = Math.max(0, b.owner.bullets - 1);
      if (boom) this.addEffect({ x: b.x, y: b.y, kind: dust ? 'dust' : 'small', t: 0 }, quiet);
    }

    updateBullets() {
      for (const b of this.bullets) {
        b.age++;
        const steps = Math.ceil(b.speed / 2), s = b.speed / steps;
        for (let i = 0; i < steps && !b.dead; i++) {
          b.x += b.vx * s; b.y += b.vy * s;
          const v = this.region === 'brass' && this.glance(b.x, b.y, b.vx, b.vy, s * 1.01);
          if (v) { if (!b.turns && b.team === 'p') { b.dmg++; b.bank = true; } this.turnShell(b, v); if (b.dead) break; }
          this.bulletStep(b);
        }
      }
      this.bullets = this.bullets.filter(b => !b.dead);
    }

    bulletStep(b) {
      if (b.x - 2 < 0 || b.y - 2 < 0 || b.x + 2 > FIELD || b.y + 2 > FIELD) {
        const ex = b.x - 2 < 0 || b.x + 2 > FIELD, ey = b.y - 2 < 0 || b.y + 2 > FIELD;
        b.x = Math.max(2, Math.min(FIELD - 2, b.x)); b.y = Math.max(2, Math.min(FIELD - 2, b.y));
        if (this.bounces(b)) { this.bounce(b, ex, ey); return; }
        this.killBullet(b, true);
        if (b.team === 'p') this.sound('wall');
        return;
      }
      const giant = this.boss;
      if (giant && giant.btype === 'titan' && b.team === 'p' && !b.fury) {
        const v = this.plated(giant, b.x, b.y, b.vx, b.vy);
        if (v) {
          if (!(giant.shieldT > this.t)) { giant.shieldT = this.t + 70; this.vfx('T', Math.round(giant.x + 16), Math.round(giant.y - 4), 'ارتدّت عن الصفيحة', '#FFE9A0'); }
          this.turnShell(b, v);
          return;
        }
      }
      const terrain = this.bulletTerrain(b);
      if (terrain) {
        this.vfx('W', Math.round(b.x), Math.round(b.y), headCode(Math.atan2(b.vy, b.vx)), b.mat || 0);
        if (terrain === 'stone' && this.bounces(b)) { this.bounce(b, ...this.wallSide(b)); return; }
        this.killBullet(b, true, terrain === 'mud', true);
        return;
      }
      const bx = b.x - 2, by = b.y - 2;
      if (this.well && hit(bx, by, 4, 4, this.well.x, this.well.y, 16, 16)) {
        this.killBullet(b, true);
        // The players' own shells never hurt the well
        if (!this.well.dead && b.team !== 'p' && !b.soft) this.damageWell(1);
        return;
      }
      for (const c of this.cages) {
        if (c.open || !hit(bx, by, 4, 4, c.x + 1, c.y + 1, 14, 14)) continue;
        this.killBullet(b, true);
        if (b.team === 'p') this.damageCage(c, b.dmg);
        return;
      }
      for (const ba of this.barrels) {
        if (ba.dead || !hit(bx, by, 4, 4, ba.x, ba.y, 8, 8)) continue;
        this.killBullet(b, true);
        this.igniteBarrel(ba, b.team === 'p' && b.owner && b.owner.pid != null ? b.owner.pid : null, 14);
        return;
      }
      if (b.team === 'e') for (const w of this.builds) {
        if (w.dead || !hit(bx, by, 4, 4, w.x, w.y, 16, 16)) continue;
        this.killBullet(b, true);
        this.damageBuild(w, 1);
        return;
      }
      if (b.team === 'p') {
        for (const m of this.mirages) {
          if (m.gone || !hit(bx, by, 4, 4, m.x + 2, m.y + 2, 12, 12)) continue;
          this.killBullet(b, false);
          this.vanishMirage(m);
          return;
        }
        if (this.train) for (const c of this.train.cars) {
          if (!hit(bx, by, 4, 4, c.x + 2, c.y + 2, 28, 28)) continue;
          this.killBullet(b, true);
          this.damageCar(c, b.dmg, b.owner && b.owner.pid != null ? b.owner.pid : null);
          return;
        }
        for (const w of this.wagons) {
          if (w.dead || w.escaped || w.delay > 0 || w.x < -12 || !hit(bx, by, 4, 4, w.x + 1, w.y + 1, 14, 14)) continue;
          this.killBullet(b, true);
          this.damageWagon(w, b.dmg, b.owner && b.owner.pid != null ? b.owner.pid : null);
          return;
        }
        for (const tw of this.towers) {
          if (tw.dead || !hit(bx, by, 4, 4, tw.x, tw.y, 16, 16)) continue;
          this.killBullet(b, true);
          this.damageTower(tw, b.dmg);
          return;
        }
        for (const m of this.mines) {
          if (m.done || !hit(bx, by, 4, 4, m.x, m.y, 8, 8)) continue;
          this.killBullet(b, false);
          this.explodeMine(m);
          this.addScore(25, m.x + 4, m.y + 4);
          return;
        }
      } else {
        for (const c of this.camels) {
          if (c.dead || c.arrived || !hit(bx, by, 4, 4, c.x + 2, c.y + 2, 12, 12)) continue;
          this.killBullet(b, true);
          this.damageCamel(c, 1);
          return;
        }
        const v = this.vip;
        if (v && !v.dead && !v.arrived && hit(bx, by, 4, 4, v.x + 1, v.y + 1, 14, 14)) { this.killBullet(b, true); this.damageVip(1); return; }
        const mc = this.carpet;
        if (mc && hit(bx, by, 4, 4, mc.x, mc.y + 4, 16, 9)) { this.killBullet(b, true); this.damageCarpet(1); return; }
        for (const q of this.prisoners) {
          if (q.dead || q.saved || !hit(bx, by, 4, 4, q.x + 4, q.y + 4, 8, 8)) continue;
          this.killBullet(b, true);
          this.damagePrisoner(q);
          return;
        }
      }
      for (const t of this.tanks) {
        if (t.dead || t === b.owner || t.dig >= 2 || !hit(bx, by, 4, 4, t.x + 1, t.y + 1, t.size - 2, t.size - 2)) continue;
        if (b.owner.proxy && t.team === 'p' && t.pid === b.owner.pid) continue;
        if (t.faded) continue;
        // the gazelle slips past shells while it is on the move
        if (t.team === 'p' && b.dodged === t.id) continue;
        if (t.team === 'p' && t.moving && !(t.shield > 0) && b.rolled !== t.id && this.isFoe(b.owner, t) && this.vehOf(t.pid).dodge) {
          b.rolled = t.id;
          if (Math.random() < this.vehOf(t.pid).dodge) {
            b.dodged = t.id;
            this.vfx('T', Math.round(t.x + 8), Math.round(t.y - 2), 'راوغ!', '#9FF0FF');
            this.sound('dodge');
            continue;
          }
        }
        // a shell fired in fury goes straight through up to three raiders
        if (b.fury && t.team === 'e') {
          b.hits = b.hits || [];
          if (b.hits.includes(t.id)) continue;
          b.hits.push(t.id);
          this.hitTank(t, b);
          if (b.hits.length >= 3 || t.kind < 0) this.killBullet(b, true);
          return;
        }
        if (!this.isFoe(b.owner, t)) {
          // Salem's shells fly past the guardians
          if (t.team !== 'p' || b.team !== 'p' || b.owner.vip) continue;
          // Those the phone drives never get in the way of a shell from their own side, nor stop anyone with theirs
          if (this.players[t.pid].ai || (b.owner.pid != null && this.players[b.owner.pid].ai)) continue;
          // A teammate's shell only stuns
          this.killBullet(b, true);
          t.stun = 45;
          return;
        }
        this.killBullet(b, true);
        this.hitTank(t, b);
        return;
      }
      for (const o of this.bullets) {
        if (o === b || o.dead || !this.isFoe(o.owner, b.owner) || !hit(bx, by, 4, 4, o.x - 2, o.y - 2, 4, 4)) continue;
        this.killBullet(b, false); this.killBullet(o, false);
        return;
      }
    }

    // A shell checks the cells under its nose; on impact it clears a 16px-wide band of mud
    bulletTerrain(b) {
      if (b.vx && b.vy) return this.slantTerrain(b);
      const vertical = (b.dir & 1) === 0;
      const lead = b.dir === 0 ? b.y - 2 : b.dir === 2 ? b.y + 1.999 : b.dir === 1 ? b.x + 1.999 : b.x - 2;
      const lc = Math.floor(lead / 4), perp = vertical ? b.x : b.y;
      const at = (p, l) => (vertical ? this.map[l * NC + p] : this.map[p * NC + l]);
      let hitAny = false, stone = false;
      for (let p = Math.floor((perp - 4) / 4); p <= Math.floor((perp + 3.999) / 4); p++) {
        if (p < 0 || p >= NC || lc < 0 || lc >= NC) continue;
        const c = at(p, lc);
        if (c === MUD) hitAny = true;
        else if (c === STONE) { hitAny = true; stone = true; }
      }
      if (!hitAny) return false;
      const fwd = b.dir === 0 || b.dir === 3 ? -1 : 1, depth = b.power ? 2 : 1;
      const w0 = Math.max(0, Math.floor((perp - 8) / 4)), w1 = Math.min(NC - 1, Math.floor((perp + 7.999) / 4));
      let broke = false, brokeStone = false;
      for (let d = 0; d < depth; d++) {
        const l = lc + d * fwd;
        if (l < 0 || l >= NC) continue;
        for (let p = w0; p <= w1; p++) {
          const cx = vertical ? p : l, cy = vertical ? l : p, c = this.map[cy * NC + cx];
          if (c === MUD) { this.setCell(cx, cy, EMPTY); broke = true; }
          else if (c === STONE && b.power) {
            const bx = cx & ~1, by = cy & ~1;
            for (const [ox, oy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (this.map[(by + oy) * NC + bx + ox] === STONE) this.setCell(bx + ox, by + oy, EMPTY);
            brokeStone = true;
          }
        }
      }
      if (b.team === 'p') this.sound(stone && !brokeStone ? 'stone' : 'mud');
      else if (broke) this.sound('wall');
      b.mat = brokeStone ? 2 : stone ? 1 : 0;
      return stone && !brokeStone ? 'stone' : 'mud';
    }

    // The same for a shell flying at an angle: it bites a band out of the mud square to its path
    slantTerrain(b) {
      const inside = (x, y, r) => {
        const list = [];
        for (let cy = Math.max(0, Math.floor((y - r) / 4)); cy <= Math.min(NC - 1, Math.floor((y + r - 0.001) / 4)); cy++)
          for (let cx = Math.max(0, Math.floor((x - r) / 4)); cx <= Math.min(NC - 1, Math.floor((x + r - 0.001) / 4)); cx++) list.push([cx, cy, this.map[cy * NC + cx]]);
        return list;
      };
      const met = inside(b.x, b.y, 2).filter(c => c[2] === MUD || c[2] === STONE);
      if (!met.length) return false;
      const stone = met.some(c => c[2] === STONE);
      let broke = false, brokeStone = false;
      for (const [cx, cy, c] of inside(b.x, b.y, 12)) {
        if (c !== MUD && !(c === STONE && b.power)) continue;
        const rx = cx * 4 + 2 - b.x, ry = cy * 4 + 2 - b.y, fwd = rx * b.vx + ry * b.vy;
        if (fwd < -6 || fwd > (b.power ? 9 : 5.7) || Math.abs(rx * b.vy - ry * b.vx) > 8) continue;
        if (c === MUD) { this.setCell(cx, cy, EMPTY); broke = true; continue; }
        const bx = cx & ~1, by = cy & ~1;
        for (const [ox, oy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (this.map[(by + oy) * NC + bx + ox] === STONE) this.setCell(bx + ox, by + oy, EMPTY);
        brokeStone = true;
      }
      if (b.team === 'p') this.sound(stone && !brokeStone ? 'stone' : 'mud');
      else if (broke) this.sound('wall');
      b.mat = brokeStone ? 2 : stone ? 1 : 0;
      return stone && !brokeStone ? 'stone' : 'mud';
    }
    // Which side of the stone a shell met: whether its sideways and its up-and-down travel are stopped
    wallSide(b) {
      const k = 3, wall = (x, y) => this.cellsIn(x - 2, y - 2, 4, 4, c => c === STONE) > 0;
      const x = !!b.vx && wall(b.x, b.y - b.vy * k), y = !!b.vy && wall(b.x - b.vx * k, b.y);
      return x || y ? [x, y] : [true, true];
    }

    hitTank(t, b) {
      this.vfx('A', Math.round(b.x), Math.round(b.y), headCode(Math.atan2(b.vy, b.vx)));
      if (t.team === 'p') {
        if (t.shield > 0) { this.sound('stone'); return; }
        // the reflecting armour sends one shell in three straight back where it came from
        if (b.team === 'e' && this.perkOf(t.pid, 'armor') === 'reflect' && Math.random() < 0.34) {
          this.bullets.push({ id: this.nextId++, x: b.x - b.vx * 4, y: b.y - b.vy * 4, vx: -b.vx, vy: -b.vy, dir: (b.dir + 2) % 4, speed: Math.max(2.6, b.speed * 1.2), dmg: 1, power: false,
            owner: { team: 'p', pid: t.pid, bullets: 1, size: 16, x: t.x, y: t.y, proxy: true }, team: 'p', dead: false, age: 0 });
          this.vfx('T', Math.round(t.x + 8), Math.round(t.y - 2), 'ارتدّت!', '#FFE27A');
          this.sound('stone');
          return;
        }
        this.damagePlayer(t, b.dmg, b.owner && b.owner.team === 'p' ? b.owner.pid : null);
        return;
      }
      const by = b.owner && b.owner.team === 'p' && b.owner.pid != null ? b.owner.pid : null;
      if (!b.fury && this.shields(t, b.vx, b.vy)) {
        this.stats.shielded = (this.stats.shielded || 0) + 1;
        if (!(t.shieldT > this.t)) { t.shieldT = this.t + 50; this.vfx('T', Math.round(t.x + 8), Math.round(t.y - 2), 'صدّها الترس', '#C9D6E8'); }
        this.sound('stone');
        return;
      }
      if (b.bank && by != null) {
        this.stats.banks = (this.stats.banks || 0) + 1;
        this.addScore(50);
        this.vfx('T', Math.round(t.x + t.size / 2), Math.round(t.y - 6), 'ضربة مرآة! +٥٠', '#FFE27A');
      }
      // whoever this hit splits into starts whole: the shrapnel reaches only those already there
      const near = this.tanks.slice();
      this.damageEnemy(t, b.dmg, by);
      if (by != null && this.perkOf(by, 'cannon') === 'shrapnel') this.splinter(b.x, b.y, by, t, near);
    }

    // Shrapnel: a light hit on every other raider close to the blast
    splinter(x, y, by, except, near) {
      this.vfx('b', Math.round(x), Math.round(y));
      for (const o of near) {
        if (o === except || o.team !== 'e' || o.dead || o.dig >= 2) continue;
        if (Math.hypot(o.x + o.size / 2 - x, o.y + o.size / 2 - y) > 12 + o.size / 2) continue;
        this.damageEnemy(o, 1, by);
      }
    }

    // A shell from a cannon with the bouncing skill springs off once instead of bursting
    bounces(b) {
      if (b.team !== 'p' || b.bounced || !b.owner || b.owner.pid == null || b.owner.vip) return false;
      return this.perkOf(b.owner.pid, 'cannon') === 'bounce';
    }
    bounce(b, flipX, flipY) {
      b.bounced = true;
      this.vfx('A', Math.round(b.x), Math.round(b.y), headCode(Math.atan2(b.vy, b.vx)));
      // step back out of the wall, then off it like a ball
      b.x -= b.vx * 2; b.y -= b.vy * 2;
      if (flipX) b.vx = -b.vx || 0;
      if (flipY) b.vy = -b.vy || 0;
      b.dir = nearDir(Math.atan2(b.vy, b.vx), -1);
      b.x += b.vx * 2; b.y += b.vy * 2;
      b.hits = null;
      this.sound('stone');
    }

    damageEnemy(e, dmg, by) {
      if (e.dead) return;
      // a raider that stole the supplies: its bubble takes the hits while it lasts
      if (e.shield > 0) { this.sound('stone'); return; }
      if (e.bonus) { e.bonus = false; this.spawnPowerup(); }
      e.hp -= dmg;
      if (e.hp > 0) {
        e.flash = 12; this.sound('armor');
        if (e.btype === 'chief') this.chiefPhase(e);
        if (e.btype === 'sultan') this.sultanPhase(e);
        if (e.btype === 'sub') this.subPhase(e);
        if (e.btype === 'titan') this.titanPhase(e);
        if (e.kind < 0 && by != null) this.addFury(by, 2);
        return;
      }
      this.killEnemy(e, false, by);
    }

    // Kills in quick succession make a chain: each link multiplies the points
    chain() {
      if (this.duel || this.mission === 'tutorial') return 1;
      this.combo = this.t - this.comboAt <= COMBO_GAP ? this.combo + 1 : 1;
      this.comboAt = this.t;
      if (this.combo > this.stats.maxCombo) this.stats.maxCombo = this.combo;
      if (this.combo < 2) return 1;
      const n = Math.min(6, this.combo), mult = Math.min(4, 1 + 0.5 * (this.combo - 1));
      this.vfx('C', COMBO_TEXT[n], '×' + mult);
      this.sound('combo' + n);
      return mult;
    }

    // Fury builds with every kill; when full the guardian's cannon burns for a few seconds
    addFury(pid, n) {
      const pl = pid != null ? this.players[pid] : null;
      if (!pl || this.duel || this.mission === 'tutorial' || pl.furyT > 0 || this.state !== 'play') return;
      pl.fury = Math.min(100, (pl.fury || 0) + n * this.vehOf(pid).fury * (1 + 0.4 * this.mod(pid, 'fury')));
      if (pl.fury < 100 || !pl.tank) return;
      pl.fury = 0;
      pl.furyT = FURY_TIME;
      pl.tank.fury = true;
      this.stats.furies++;
      const t = pl.tank;
      this.vfx('R', Math.round(t.x + 8), Math.round(t.y + 8));
      this.vfx('T', Math.round(t.x + 8), Math.round(t.y - 4), 'الحميّة!', '#FF9A3C');
      this.sound('fury');
      this.vibrate([40, 30, 80]);
      this.emit('fury', { pid });
    }

    killEnemy(e, silent, by) {
      e.dead = true;
      const spec = this.specOf(e);
      this.addEffect({ x: e.x + e.size / 2, y: e.y + e.size / 2, kind: 'big', t: 0, light: true, scale: e.size / 16 });
      if (!silent) {
        if (e.kind < 0) this.stats.boss++; else this.stats.kills[e.kind] = (this.stats.kills[e.kind] || 0) + 1;
        const mult = this.chain(), el = ELITES[e.elite];
        this.addScore(Math.round(spec.score * mult * (el ? el.score : 1)), e.x + e.size / 2, e.y + e.size / 2);
        this.addFury(by, (e.kind < 0 ? 40 : el ? 20 : 12) + 4 * Math.max(0, Math.min(4, this.combo - 1)));
        this.coins += Math.round(spec.coins * (el ? el.coins : 1) * (1 + 0.5 * this.mod(by, 'coins')));
        const killer = by != null && this.players[by];
        if (killer && killer.mods && killer.mods.vamp && killer.tank && ++killer.spoils % 6 === 0 && killer.tank.hp < killer.tank.max) {
          killer.tank.hp++;
          this.vfx('T', Math.round(killer.tank.x + 8), Math.round(killer.tank.y - 2), '+١', '#7CF29A');
        }
        if (el) {
          this.stats.eliteKills = (this.stats.eliteKills || 0) + 1;
          if (e.elite === 'gold' && Math.random() < 0.5) this.spawnPowerup(e.x, e.y);
          // a kamikaze shot down goes up among its own gang
          if (e.elite === 'bomber') { this.vfx('B', Math.round(e.x + 8), Math.round(e.y + 8), 1.2); this.blast(e.x + 8, e.y + 8, 16, 2, by); }
        }
        const recent = this.stats.recentKills;
        recent.push(this.t);
        while (recent.length && this.t - recent[0] > 600) recent.shift();
        if (recent.length >= 5) this.stats.combo = true;
      }
      this.sound(e.kind < 0 ? 'tower' : 'boom');
      this.vibrate(e.kind < 0 ? [120, 60, 200] : 12);
      // the splitter breaks into two fast jeeps
      if (e.elite === 'split') {
        for (const o of [-5, 5]) {
          const j = this.makeTank('e', 0, Math.max(0, Math.min(FIELD - 16, e.x + (e.dir & 1 ? 0 : o))), Math.max(0, Math.min(FIELD - 16, e.y + (e.dir & 1 ? o : 0))), { dir: (e.dir + (o < 0 ? 3 : 1)) % 4, stun: 20 });
          this.tanks.push(j);
        }
        this.vfx('T', Math.round(e.x + 8), Math.round(e.y - 2), 'انقسم!', ELITES.split.color);
      }
      if (e.btype === 'train' && this.train) { this.train.over = true; for (const c of this.train.cars) if (!c.dead) { c.dead = true; this.addEffect({ x: c.x + 16, y: c.y + 16, kind: 'big', t: 0, light: true, scale: 1.6 }); } }
      if (e.kind < 0) { this.boss = null; this.stats.bossType = e.btype; this.vfx('K', Math.round(e.x + 16), Math.round(e.y + 16)); this.sound('slowmo'); }
      else if (!silent) this.lastKill = { x: Math.round(e.x + 8), y: Math.round(e.y + 8), t: this.t };
    }

    damagePlayer(p, dmg, by) {
      if (p.dead || p.shield > 0 || this.state === 'won') return;
      p.hp -= dmg;
      p.flash = 14;
      p.calm = 0;
      if (p.hp > 0 && this.perkOf(p.pid, 'engine') === 'nitro') {
        if (!(p.nitro > 0)) this.vfx('T', Math.round(p.x + 8), Math.round(p.y - 2), 'نيترو!', '#8FD0FF');
        p.nitro = 120;
      }
      this.vfx('S', 3, p.pid);
      this.sound('hurt');
      if (!this.players[p.pid].ai) { this.stats.hpLost += dmg; this.vibrate(60); }
      if (p.hp <= 0) this.killPlayer(p, by);
    }

    killPlayer(p, by) {
      const pl = this.players[p.pid];
      p.dead = true;
      pl.tank = null;
      this.vfx('S', 7, p.pid);
      pl.furyT = 0; pl.fury = Math.round((pl.fury || 0) / 2); pl.triple = 0;
      this.addEffect({ x: p.x + 8, y: p.y + 8, kind: 'big', t: 0, light: true });
      this.sound('die');
      if (!pl.ai) this.vibrate(220);
      pl.level = Math.min(3, pl.upg.cannon);
      if (!pl.ai) this.stats.deaths++;
      this.dropPrisoners(pl);
      if (this.duel) {
        if (by != null && by !== pl.pid && this.players[by]) { this.players[by].kills++; this.emit('frag', { by, victim: pl.pid }); }
        this.dropFlag(pl.pid);
        if (this.duel === 'flag' || this.duel === 'hill') { pl.respawn = this.duel === 'hill' ? 120 : 180; return; }
        pl.lives--;
        if (pl.lives > 0) pl.respawn = 120;
        else if (this.players.filter(q => q.lives > 0 && !q.away).length <= 1) this.endDuel();
        return;
      }
      pl.lives--;
      if (pl.lives > 0) pl.respawn = 50;
      else {
        // a companion with a car to spare gives it to a player who has none left
        const spare = !pl.ai && this.players.find(q => q.ai && q.lives >= 2);
        if (spare) this.giveLife(spare.pid, pl.pid);
        else if (this.allOut()) this.lose('lives');
      }
    }
    // Nobody left to fight: a companion alone goes on only in the arena, where the next wave brings the player back
    allOut() { return this.players.every(q => q.lives <= 0 || q.away || (q.ai && !this.arena)); }

    damageWell(n) {
      const w = this.well;
      // a battle already won can't be spoiled by what is still in the air
      if (this.state === 'won') return;
      w.hp -= n;
      w.flash = 16;
      w.calm = 0;
      this.stats.wellDamaged = true;
      this.sound('wellhit');
      this.vibrate(80);
      if (w.hp > 0) { this.toast('البئر في خطر!'); return; }
      w.dead = true;
      this.addEffect({ x: w.x + 8, y: w.y + 8, kind: 'big', t: 0, light: true });
      this.sound('welldown');
      this.vibrate([180, 80, 320]);
      this.lose('well');
    }

    damageCamel(c, n) {
      if (this.state === 'won') return;
      c.hp -= n;
      c.flash = 14;
      this.sound('camel');
      if (c.hp > 0) return;
      c.dead = true;
      this.stats.camelsLost++;
      this.addEffect({ x: c.x + 8, y: c.y + 8, kind: 'dust', t: 0 });
      this.toast('سقط جمل من القافلة!');
      const alive = this.camels.filter(k => !k.dead && !k.arrived).length;
      if (this.stats.camelsArrived + alive < this.need) this.lose('camels');
    }

    damageTower(tw, dmg) {
      tw.hp -= dmg;
      tw.flash = 10;
      if (tw.hp > 0) { this.sound('armor'); return; }
      tw.dead = true;
      this.stats.towers++;
      this.addEffect({ x: tw.x + 8, y: tw.y + 8, kind: 'big', t: 0, light: true });
      this.addScore(500, tw.x + 8, tw.y + 8);
      this.coins += 30;
      this.sound('tower');
      this.vibrate([60, 40, 120]);
      if (Math.random() < 0.5) this.spawnPowerup(tw.x, tw.y);
      const left = this.towers.filter(t => !t.dead).length;
      this.toast(left ? 'تهدّم برج! بقي ' + left : 'تهدّمت كل الأبراج!');
    }

    lose(reason) {
      // Once the stage is won, a stray bullet or mine during the victory moment can't undo it
      if (this.state !== 'play') return;
      this.state = 'over';
      this.endTimer = 0;
      this.loseReason = reason;
      this.emit('dying', { reason });
    }

    win() {
      if (this.state !== 'play') return;
      this.state = 'won';
      this.endTimer = 0;
      // The blow that wins the battle plays out in slow motion
      if (this.lastKill && this.t - this.lastKill.t < 3 && this.mission !== 'boss') { this.vfx('K', this.lastKill.x, this.lastKill.y); this.sound('slowmo'); }
      // The remaining raiders scatter
      for (const e of this.tanks) if (e.team === 'e' && !e.dead) this.killEnemy(e, true);
      this.spawns = this.spawns.filter(s => s.team === 'p');
      this.shells = [];
      this.sound('clear');
      if (this.mission !== 'tutorial') this.vfx('Z', this.players.map(pl => FIREWORK_RGB[pl.pid]).concat(['242,177,52']));
    }

    addScore(n, x, y) {
      this.score += n;
      if (x != null) this.popups.push({ x, y, text: '+' + n, t: 0 });
    }

    toast(text) { this.emit('toast', text); }

    // ---------- the caravan ----------
    updateCamels() {
      this.camels.forEach((c, idx) => {
        if (c.dead || c.arrived) return;
        if (c.flash > 0) c.flash--;
        const [tx, ty] = this.waypoints[c.wp];
        const dx = tx - c.x, dy = ty - c.y, step = 0.24;
        if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) {
          c.x = tx; c.y = ty;
          if (++c.wp >= this.waypoints.length) {
            c.arrived = true;
            this.stats.camelsArrived++;
            this.addScore(300, Math.min(200, c.x), c.y + 8);
            this.coins += 15;
            this.sound('coin');
            this.toast('وصل جمل بسلام! ' + this.stats.camelsArrived + ' من ' + this.need);
          }
          return;
        }
        const nx = c.x + Math.sign(dx) * Math.min(step, Math.abs(dx)), ny = Math.abs(dx) >= 0.5 ? c.y : c.y + Math.sign(dy) * Math.min(step, Math.abs(dy));
        const mx = Math.abs(dx) >= 0.5 ? nx : c.x;
        // Camels wait for anything standing on the road ahead, and keep behind the camel in front
        let ahead = null;
        for (let j = idx - 1; j >= 0 && !ahead; j--) if (!this.camels[j].dead && !this.camels[j].arrived) ahead = this.camels[j];
        // Camels walk past the players' tanks but wait for raiders, who soon move aside
        const blocker = this.tanks.find(t => !t.dead && t.team === 'e' && hit(mx + 1, ny + 1, 14, 14, t.x, t.y, t.size, t.size));
        if (blocker && ++c.waited > 45) {
          blocker.dir = (blocker.dir + 2) % 4;
          blocker.aiTimer = 90;
          c.waited = 0;
        }
        if (blocker || (ahead && Math.hypot(ahead.x - mx, ahead.y - ny) < 22)) return;
        c.waited = 0;
        if (Math.abs(dx) >= 0.5) c.left = dx < 0;
        c.x = mx; c.y = ny;
        c.anim++;
      });
      if (this.stats.camelsArrived >= this.need && this.camels.every(c => c.dead || c.arrived)) this.win();
    }

    // ---------- prisoners of the gang ----------
    damageCage(c, dmg) {
      c.hp -= dmg;
      c.flash = 10;
      this.sound('cage');
      if (c.hp > 0) return;
      c.open = true;
      this.stats.cagesOpened++;
      const tough = 3 + ((this.stage.params || {}).tough || 0);
      this.prisoners.push({ x: c.x, y: c.y, hp: tough, max: tough, follow: -1, ti: 0, dead: false, saved: false, anim: 0, left: false, flash: 0 });
      this.addEffect({ x: c.x + 8, y: c.y + 8, kind: 'dust', t: 0 });
      this.addScore(300, c.x + 8, c.y);
      this.sound('freed');
      this.vibrate([30, 30, 30]);
      this.toast('تحرّر أسير! اقترب منه ليتبعك إلى البئر');
    }

    // Each guardian leaves a trail of the spots they drove through; prisoners walk along it
    markTrail(pl, p) {
      const tr = pl.trail, last = tr[tr.length - 1];
      if (last && Math.abs(last.x - p.x) + Math.abs(last.y - p.y) < 2) return;
      tr.push({ x: p.x, y: p.y });
      if (tr.length > 240) {
        tr.shift();
        for (const r of this.prisoners) if (r.follow === pl.pid) r.ti = Math.max(0, r.ti - 1);
      }
    }

    dropPrisoners(pl) {
      for (const r of this.prisoners) if (r.follow === pl.pid) r.follow = -1;
      pl.trail = [];
    }

    updatePrisoners() {
      const taken = [0, 0, 0, 0], w = this.well;
      for (const r of this.prisoners) {
        if (r.dead || r.saved) continue;
        // Home once they reach the well's walls (its centre is at +8,+8 like theirs)
        if (w && !w.dead && Math.hypot(r.x - w.x, r.y - w.y) < 40) {
          r.saved = true;
          this.stats.prisonersSaved++;
          this.addScore(500, r.x + 8, r.y);
          this.coins += 20;
          this.sound('coin');
          this.toast('وصل أسير إلى الواحة! ' + this.stats.prisonersSaved + ' من ' + this.need);
          continue;
        }
        if (r.follow < 0) {
          // waits until a guardian comes close
          let best = null, bd = 26;
          for (const pl of this.players) {
            const d = pl.tank ? Math.hypot(pl.tank.x - r.x, pl.tank.y - r.y) : 99;
            if (d < bd) { best = pl; bd = d; }
          }
          if (!best) continue;
          const k = this.prisoners.filter(o => o.follow === best.pid && !o.dead && !o.saved).length;
          if (!best.trail.length) best.trail.push({ x: best.tank.x, y: best.tank.y });
          r.follow = best.pid;
          r.ti = Math.max(0, best.trail.length - 1 - 9 * (k + 1));
          this.sound('pickup');
          continue;
        }
        const lead = this.players[r.follow], tr = lead.trail, k = taken[r.follow]++;
        const limit = tr.length - 1 - 9 * (k + 1);
        const tg = tr[Math.min(r.ti, tr.length - 1)];
        // never walks into the guardian it follows (when they back up, it waits)
        if (!tg || (lead.tank && Math.hypot(lead.tank.x - r.x, lead.tank.y - r.y) < 13)) continue;
        const dx = tg.x - r.x, dy = tg.y - r.y, d = Math.hypot(dx, dy), sp = 0.9;
        if (d <= sp) { r.x = tg.x; r.y = tg.y; if (r.ti < limit) r.ti++; }
        else { r.x += dx / d * sp; r.y += dy / d * sp; }
        if (d > 0.2) { r.anim++; if (Math.abs(dx) > 0.3) r.left = dx < 0; }
      }
    }

    damagePrisoner(r) {
      if (r.dead || r.saved || this.state === 'won') return;
      r.flash = 14;
      if (--r.hp > 0) { this.sound('camel'); if (r.hp === 1) this.toast('أسير مصاب! أوصله بسرعة'); return; }
      r.dead = true;
      this.stats.prisonersLost++;
      this.addEffect({ x: r.x + 8, y: r.y + 8, kind: 'dust', t: 0 });
      this.sound('hurt');
      this.toast('أُصيب أحد الأسرى!');
      const left = this.cages.filter(c => !c.open).length + this.prisoners.filter(q => !q.dead).length;
      if (left < this.need) this.lose('prisoners');
    }

    // ---------- Commander Salem's car ----------
    updateVip() {
      const v = this.vip;
      if (v.dead || v.arrived) return;
      if (v.flash > 0) v.flash--;
      if (v.cooldown > 0) v.cooldown--;
      // Salem fires back at raiders lined up with his car
      if (v.cooldown <= 0 && v.bullets === 0 && v.x >= 0) {
        for (const e of this.tanks) {
          if (e.team !== 'e' || e.dead) continue;
          const dx = e.x + e.size / 2 - v.x - 8, dy = e.y + e.size / 2 - v.y - 8;
          if (Math.hypot(dx, dy) > 96 || e.dig >= 2 || !this.openLine(v.x + 8, v.y + 8, e.x + e.size / 2, e.y + e.size / 2, e.size / 2)) continue;
          this.shoot(v, 0, 2.6, 1, false, Math.atan2(dy, dx));
          v.cooldown = 80;
          this.sound('shoot');
          break;
        }
      }
      if (v.wait > 0) { v.wait--; return; }
      const [tx, ty] = this.waypoints[v.wp];
      const dx = tx - v.x, dy = ty - v.y, step = 0.27;
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) {
        v.x = tx; v.y = ty;
        if (this.stops.includes(v.wp)) {
          v.wait = 240;
          v.stopsDone++;
          this.addScore(200, v.x + 8, v.y);
          this.sound('coin');
          this.toast('القائد سالم يتفقّد الموقع ' + v.stopsDone + ' من ' + this.stops.length);
        }
        if (++v.wp >= this.waypoints.length) {
          v.arrived = true;
          this.addScore(1000, Math.min(200, v.x), v.y + 8);
          this.coins += 40;
          this.toast('أنهى القائد سالم جولته بسلام!');
          this.win();
        }
        return;
      }
      const across = Math.abs(dx) >= 0.5;
      const nx = across ? v.x + Math.sign(dx) * Math.min(step, Math.abs(dx)) : v.x;
      const ny = across ? v.y : v.y + Math.sign(dy) * Math.min(step, Math.abs(dy));
      v.dir = across ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0);
      // The car waits for anything on the road; raiders in the way soon turn aside
      const blocker = this.tanks.find(t => !t.dead && hit(nx + 1, ny + 1, 14, 14, t.x, t.y, t.size, t.size) && !hit(v.x + 1, v.y + 1, 14, 14, t.x, t.y, t.size, t.size));
      if (blocker) {
        if (blocker.team === 'e' && ++v.waited > 45) { blocker.dir = (blocker.dir + 2) % 4; blocker.aiTimer = 90; v.waited = 0; }
        return;
      }
      v.waited = 0;
      v.x = nx; v.y = ny;
      v.anim++;
    }

    damageVip(n) {
      const v = this.vip;
      if (!v || v.dead || v.arrived || this.state === 'won') return;
      v.hp -= n;
      v.flash = 14;
      this.stats.vipHit = true;
      this.sound('hurt');
      this.vibrate(60);
      if (v.hp > 0) { if (v.hp === Math.ceil(v.max / 2) || v.hp === 1) this.toast('عربة القائد سالم في خطر!'); return; }
      v.dead = true;
      this.addEffect({ x: v.x + 8, y: v.y + 8, kind: 'big', t: 0, light: true });
      this.sound('die');
      this.lose('vip');
    }

    // ---------- the sandstorm ----------
    startStorm() {
      this.storm = this.stormMax = 900;
      this.stormDir = Math.random() < 0.5 ? 1 : 3;
      this.stats.storms++;
      this.toast('عاصفة رملية! الرؤية ضعيفة والريح تدفع المركبات');
      this.sound('storm');
      this.vibrate([40, 60, 40]);
    }

    updateStorm() {
      if (--this.storm <= 0) {
        this.storm = 0;
        this.toast('انقشعت العاصفة… وكشفت الرمال شيئاً');
        if (!this.powerup && this.state === 'play') this.spawnPowerup();
        this.stormNext = Math.round(60 * (50 + Math.random() * 40));
        return;
      }
      if (this.storm % 130 === 0) this.sound('storm');
      // the wind pushes every vehicle a little, except the bosses and anything stuck in the sand
      if (this.storm < 60 || this.storm > this.stormMax - 60) return;
      const w = this.stormDir === 1 ? 0.12 : -0.12;
      for (const t of this.tanks) {
        if (t.dead || t.kind < 0 || t.sink > 0) continue;
        if (!this.tankBlocked(t, t.x + w, t.y)) t.x += w;
      }
    }

    // ---------- power-ups ----------
    spawnPowerup(nx, ny) {
      if (this.duel) {
        const pool = DUEL_POWERUPS.filter(p => p !== 'dates' || this.duel === 'duel');
        return this.placePowerup(pool[Math.floor(Math.random() * pool.length)], nx, ny);
      }
      const out = this.players.some(q => q.lives <= 0 && !q.away);
      const pool = POWERUPS.filter(p => (p !== 'mason' || this.well) && (p !== 'falcon' || this.tanks.some(t => t.team === 'e')) && p !== 'najda');
      const type = out && Math.random() < 0.7 ? 'najda' : pool[Math.floor(Math.random() * pool.length)];
      this.placePowerup(type, nx, ny);
    }

    placePowerup(type, nx, ny) {
      for (let i = 0; i < 60; i++) {
        const x = i === 0 && nx != null ? nx : Math.floor(Math.random() * 25) * 8, y = i === 0 && ny != null ? ny : Math.floor(Math.random() * 25) * 8;
        if (this.well && hit(x, y, 16, 16, 80, 176, 48, 32)) continue;
        if (this.cellsIn(x, y, 16, 16, c => c === STONE || c === WATER || glass(c)) > 2) continue;
        if (this.towers.some(t => !t.dead && hit(x, y, 16, 16, t.x, t.y, 16, 16))) continue;
        if (this.cages.some(c => !c.open && hit(x, y, 16, 16, c.x, c.y, 16, 16))) continue;
        this.powerup = { type, x, y, t: 0 };
        this.sound('appear');
        return;
      }
    }

    updatePowerup() {
      const pu = this.powerup;
      if (!pu) return;
      if (++pu.t > 1200) { this.powerup = null; return; }
      for (const pl of this.players) {
        const p = pl.tank;
        if (!p || !hit(p.x + 2, p.y + 2, 12, 12, pu.x, pu.y, 16, 16)) continue;
        this.powerup = null;
        this.addScore(500, pu.x + 8, pu.y + 8);
        this.coins += 5;
        this.vibrate(25);
        this.applyPowerup(pu.type, pl);
        this.emit('powerup', pu.type);
        return;
      }
    }

    applyPowerup(type, pl) {
      const p = pl.tank;
      switch (type) {
        case 'shield': p.shield = 600; this.sound('shield'); break;
        case 'whirl': this.whirl = 600; this.sound('whirl'); break;
        case 'mason': this.mason = 1200; this.setFortress(STONE); this.sound('mason'); break;
        case 'hammer': pl.level = Math.min(3, pl.level + 1); this.sound('hammer'); break;
        case 'falcon': this.launchFalcon(p); break;
        case 'dates': pl.lives++; p.hp = p.max; this.sound('life'); break;
        case 'coffee': pl.coffee = 600; this.sound('coffee'); break;
        case 'triple': pl.triple = TRIPLE_TIME; this.sound('hammer'); break;
        case 'qirba':
          if (this.duel) { p.hp = p.max; this.sound('water'); break; }
          if (this.well && !this.well.dead) this.well.hp = this.well.max;
          else if (this.camels.length) for (const c of this.camels) { if (!c.dead && !c.arrived) c.hp = c.max; }
          else if (this.vip && !this.vip.dead) this.vip.hp = this.vip.max;
          else for (const q of this.players) if (q.tank) q.tank.hp = q.tank.max;
          this.sound('water');
          break;
        case 'najda':
          for (const q of this.players) if (q.lives <= 0 && !q.away) { q.lives = 1; q.respawn = 30; }
          this.sound('life');
          break;
      }
    }

    // ---------- oil barrels ----------
    placeBarrels(n) {
      const objects = [...this.towers, ...this.cages, ...this.skins, ...this.dhows, ...this.lanterns.map(l => ({ x: l.x - 3, y: l.y - 2 }))];
      for (let tries = 0; tries < 400 && this.barrels.length < n; tries++) {
        const x = 8 + Math.floor(Math.random() * 24) * 8, y = 24 + Math.floor(Math.random() * 18) * 8;
        if (this.cellsIn(x - 4, y - 4, 16, 16, c => c !== EMPTY && c !== DUNE)) continue;
        let road = false;
        for (let cy = (y >> 2) - 1; cy <= (y >> 2) + 2 && !road; cy++) for (let cx = (x >> 2) - 1; cx <= (x >> 2) + 2; cx++) if (cx >= 0 && cy >= 0 && cx < NC && cy < NC && this.road[cy * NC + cx]) { road = true; break; }
        if (road) continue;
        if (this.well && Math.hypot(x + 4 - (WELL.x + 8), y + 4 - (WELL.y + 8)) < 56) continue;
        if (P_SPAWN.some(sp => hit(x - 8, y - 8, 24, 24, sp.x, sp.y, 16, 16))) continue;
        if (objects.some(o => hit(x - 6, y - 6, 20, 20, o.x, o.y, 16, 16))) continue;
        if (this.barrels.some(o => Math.hypot(o.x - x, o.y - y) < 20)) continue;
        this.barrels.push({ x, y, fuse: 0, dead: false, by: null });
      }
    }

    igniteBarrel(ba, by, fuse) {
      if (ba.dead || ba.fuse > 0) return;
      ba.fuse = fuse;
      ba.by = by;
      this.sound('fuse');
    }

    updateBarrels() {
      for (const ba of this.barrels) if (!ba.dead && ba.fuse > 0 && --ba.fuse === 0) this.explodeBarrel(ba);
    }

    // A barrel goes up: it hurts every vehicle near it, clears mud and sets off its neighbours
    explodeBarrel(ba) {
      ba.dead = true;
      const cx = ba.x + 4, cy = ba.y + 4, R = 24;
      this.addEffect({ x: cx, y: cy, kind: 'big', t: 0, light: true, scale: 1.5 }, true);
      this.vfx('X', cx, cy);
      this.sound('barrel');
      if (this.region === 'pearl') this.breakBridge(cx, cy, 20);
      for (const b of this.builds) if (Math.hypot(b.x + 8 - cx, b.y + 8 - cy) < R) this.damageBuild(b, 3);
      this.vibrate([60, 30, 100]);
      this.stats.barrels++;
      let kills = 0;
      for (const t of this.tanks.slice()) {
        if (t.dead || t.dig >= 2 || Math.hypot(t.x + t.size / 2 - cx, t.y + t.size / 2 - cy) > R + t.size / 2 - 4) continue;
        if (t.team === 'e') { this.damageEnemy(t, t.kind < 0 ? 4 : 3, ba.by); if (t.dead) kills++; }
        else if (!(t.shield > 0)) this.damagePlayer(t, 1);
      }
      for (const c of this.camels) if (!c.dead && !c.arrived && Math.hypot(c.x + 8 - cx, c.y + 8 - cy) < R) this.damageCamel(c, 1);
      const v = this.vip;
      if (v && !v.dead && !v.arrived && Math.hypot(v.x + 8 - cx, v.y + 8 - cy) < R) this.damageVip(1);
      for (const w of this.wagons) if (!w.dead && !w.escaped && w.delay <= 0 && Math.hypot(w.x + 8 - cx, w.y + 8 - cy) < R + 4) this.damageWagon(w, 3, ba.by);
      for (let y = (cy >> 2) - 4; y <= (cy >> 2) + 4; y++) for (let x = (cx >> 2) - 4; x <= (cx >> 2) + 4; x++) {
        if (x >= 0 && y >= 0 && x < NC && y < NC && this.map[y * NC + x] === MUD && Math.hypot(x * 4 + 2 - cx, y * 4 + 2 - cy) < 15) this.setCell(x, y, EMPTY);
      }
      for (const o of this.barrels) if (!o.dead && Math.hypot(o.x - ba.x, o.y - ba.y) < 34) this.igniteBarrel(o, ba.by, 9);
      if (kills > this.stats.barrelBest) this.stats.barrelBest = kills;
      if (kills >= 2) this.vfx('T', cx, cy - 8, 'انفجار مدمّر!', '#FFB04A');
    }

    // ---------- supply drops: a plane crosses the sky and drops a crate on a parachute ----------
    updateDrop() {
      if (!this.drop) {
        if (--this.dropNext === 0) this.startDrop();
        return;
      }
      const d = this.drop;
      d.t++;
      if (d.plane) {
        d.px += d.pdir * 1.5;
        if (d.px < -48 || d.px > FIELD + 16) d.plane = false;
      }
      if (d.phase === 0) {
        if (d.pdir > 0 ? d.px + 16 >= d.x + 8 : d.px + 16 <= d.x + 8) { d.phase = 1; d.t = 0; this.sound('chute'); }
        return;
      }
      if (d.phase === 1) {
        if (d.t >= 150) { d.phase = 2; d.t = 0; this.vfx('D', d.x + 8, d.y + 12); this.sound('mason'); }
        return;
      }
      if (d.t > 900) { this.drop = null; this.dropNext = Math.round(60 * (45 + Math.random() * 30)); return; }
      for (const pl of this.players) {
        const p = pl.tank;
        if (p && hit(p.x + 2, p.y + 2, 12, 12, d.x + 2, d.y + 2, 12, 12)) return this.openCrate(pl);
      }
      for (const e of this.tanks) {
        if (e.team !== 'e' || e.dead || !hit(e.x + 2, e.y + 2, e.size - 4, e.size - 4, d.x + 2, d.y + 2, 12, 12)) continue;
        e.shield = 360; e.bonus = true;
        this.toast('العقارب خطفوا الإمداد!');
        this.addEffect({ x: d.x + 8, y: d.y + 8, kind: 'dust', t: 0 });
        this.sound('appear');
        this.drop = null;
        this.dropNext = Math.round(60 * (45 + Math.random() * 30));
        return;
      }
    }

    startDrop() {
      for (let i = 0; i < 80; i++) {
        const x = 8 + Math.floor(Math.random() * 23) * 8, y = 32 + Math.floor(Math.random() * 17) * 8;
        if (this.cellsIn(x, y, 16, 16, solid)) continue;
        if (this.well && hit(x, y, 16, 16, 72, 168, 64, 40)) continue;
        if ([...this.towers, ...this.cages].some(o => !o.dead && !o.open && hit(x, y, 16, 16, o.x, o.y, 16, 16))) continue;
        if (this.barrels.some(o => !o.dead && hit(x - 2, y - 2, 20, 20, o.x, o.y, 8, 8))) continue;
        if (this.floodBand && hit(x, y, 16, 16, 0, this.floodBand.y0, FIELD, 32)) continue;
        const pdir = Math.random() < 0.5 ? 1 : -1;
        this.drop = { x, y, phase: 0, t: 0, px: pdir > 0 ? -44 : FIELD + 12, pdir, plane: true };
        this.toast('طائرة إمداد في الطريق!');
        this.sound('plane');
        return;
      }
      this.dropNext = 600;
    }

    // Whoever gets to the crate first: coins, a burst of fury or a random gift
    openCrate(pl) {
      const d = this.drop, p = pl.tank, x = d.x + 8, y = d.y + 8;
      this.drop = null;
      this.dropNext = Math.round(60 * (45 + Math.random() * 30));
      this.stats.crates++;
      this.vfx('P', x, y);
      this.sound('crate');
      this.vibrate(30);
      const roll = Math.random();
      if (roll < 0.62 && roll >= 0.42 && pl.ammo) {
        const w = WEAPONS[Math.floor(Math.random() * WEAPONS.length)], n = w === 'mine' ? 2 : 1;
        pl.ammo[w] += n;
        this.vfx('T', x, y - 10, WEAPON_NAME[w] + ' +' + n, '#BDEBFF');
        this.emit('weapon', { pid: pl.pid, w, n: pl.ammo[w] });
      } else if (roll < 0.3) {
        this.coins += 40;
        this.addScore(1000, x, y);
        this.vfx('T', x, y - 10, 'صندوق دراهم!', '#FFD45C');
      } else if (roll < 0.42 && pl.furyT <= 0) {
        this.vfx('T', x, y - 10, 'وقود الحميّة!', '#FF9A3C');
        this.addFury(pl.pid, 100);
      } else {
        const out = this.players.some(q => q.lives <= 0 && !q.away);
        const pool = POWERUPS.filter(t => (t !== 'mason' || this.well) && (t !== 'falcon' || this.tanks.some(e => e.team === 'e')) && t !== 'najda');
        const type = out && Math.random() < 0.6 ? 'najda' : pool[Math.floor(Math.random() * pool.length)];
        this.addScore(500, x, y);
        this.applyPowerup(type, pl);
        this.emit('powerup', type);
      }
      if (p) this.coins += 5;
    }

    // ---------- secondary weapons ----------
    inCloud(t) {
      if (!this.clouds.length) return false;
      const cx = t.x + t.size / 2, cy = t.y + t.size / 2;
      return this.clouds.some(c => c.t > 6 && Math.hypot(cx - c.x, cy - c.y) < c.r);
    }
    // A guardian inside the smoke can't be seen by the gang
    hidden(t) { return t.team === 'p' && this.inCloud(t); }

    ammoOf(pid) { const pl = this.players[pid]; return pl && pl.ammo ? pl.ammo : { smoke: 0, mine: 0, missile: 0 }; }

    useWeapon(pid, w) {
      if (w === 'lights') return this.toggleLights(pid);
      const pl = this.players[pid], p = pl && pl.tank;
      if (!p || this.state !== 'play' || this.duel || !WEAPONS.includes(w) || !pl.ammo || !(pl.ammo[w] > 0) || pl.wcd > 0 || p.stun > 0) return false;
      const ok = w === 'smoke' ? this.throwSmoke(p) : w === 'mine' ? this.layTrap(p) : this.fireMissile(p);
      if (!ok) return false;
      pl.ammo[w]--;
      pl.wcd = 24;
      this.emit('weapon', { pid, w, n: pl.ammo[w] });
      return true;
    }

    throwSmoke(p) {
      if (this.clouds.length >= 3) this.clouds.shift();
      const x = Math.round(p.x + 8), y = Math.round(p.y + 8);
      this.clouds.push({ x, y, r: 26, t: 0, life: 400, pid: p.pid });
      this.stats.smokes++;
      this.vfx('D', x, y);
      this.vfx('T', x, y - 12, 'ستار دخان!', '#E8E2D6');
      this.sound('smoke');
      return true;
    }

    updateClouds() {
      for (const c of this.clouds) {
        c.t++;
        // the cloud swells, then thins out at the end
        c.r = c.t < 30 ? 14 + 12 * c.t / 30 : c.t > c.life - 60 ? 26 * Math.max(0.2, (c.life - c.t) / 60) : 26;
      }
      this.clouds = this.clouds.filter(c => c.t < c.life);
    }

    layTrap(p) {
      if (this.traps.length >= 5) { this.toast('ألغامك كثيرة في الميدان'); return false; }
      const [hx, hy] = this.face(p);
      let x = Math.round(p.x + 8 - hx * 13 - 4), y = Math.round(p.y + 8 - hy * 13 - 4);
      if (x < 0 || y < 0 || x > FIELD - 8 || y > FIELD - 8 || this.cellsIn(x, y, 8, 8, solid)) { x = Math.round(p.x + 4); y = Math.round(p.y + 4); }
      this.traps.push({ id: this.nextId++, x, y, t: 0, pid: p.pid });
      this.stats.traps++;
      this.sound('mineset');
      return true;
    }

    updateTraps() {
      for (const m of this.traps) {
        if (++m.t < 50 || m.done) continue;
        for (const e of this.tanks) {
          if (e.team !== 'e' || e.dead || e.dig >= 2 || !hit(e.x + 2, e.y + 2, e.size - 4, e.size - 4, m.x + 1, m.y + 1, 6, 6)) continue;
          this.explodeTrap(m);
          break;
        }
        for (const w of this.wagons) {
          if (m.done) break;
          if (!w.dead && !w.escaped && w.delay <= 0 && hit(w.x + 2, w.y + 2, 12, 12, m.x + 1, m.y + 1, 6, 6)) this.explodeTrap(m);
        }
      }
      this.traps = this.traps.filter(m => !m.done);
    }

    // A blast that hurts every raider (and loot wagon) close by
    blast(x, y, reach, dmg, pid, direct) {
      for (const e of this.tanks.slice()) {
        if (e.team !== 'e' || e.dead || e.dig >= 2) continue;
        const d = Math.hypot(e.x + e.size / 2 - x, e.y + e.size / 2 - y);
        if (d > reach + e.size / 2) continue;
        this.damageEnemy(e, e === direct ? dmg : Math.max(1, dmg - 1), pid);
        if (e.dead) this.stats.weaponKills++;
      }
      for (const w of this.wagons) {
        if (w.dead || w.escaped || w.delay > 0 || Math.hypot(w.x + 8 - x, w.y + 8 - y) > reach + 8) continue;
        this.damageWagon(w, dmg, pid);
      }
    }

    explodeTrap(m) {
      if (m.done) return;
      m.done = true;
      this.addEffect({ x: m.x + 4, y: m.y + 4, kind: 'big', t: 0, scale: 0.8 });
      this.blast(m.x + 4, m.y + 4, 10, 3, m.pid, null);
      this.sound('boom');
    }

    // The nearest raider or loot wagon the rocket could chase
    missileTarget(x, y) {
      let best = null, bd = 1e9;
      for (const e of this.tanks) {
        if (e.team !== 'e' || e.dead || e.dig >= 2 || !this.onField(e)) continue;
        const d = Math.hypot(e.x + e.size / 2 - x, e.y + e.size / 2 - y);
        if (d < bd) { bd = d; best = e; }
      }
      for (const w of this.wagons) {
        if (w.dead || w.escaped || w.delay > 0 || w.x < 0) continue;
        const d = Math.hypot(w.x + 8 - x, w.y + 8 - y);
        if (d < bd) { bd = d; best = w; }
      }
      return best;
    }

    fireMissile(p) {
      const a = this.headingOf(p), [hx, hy] = unit(a), x = p.x + 8 + hx * 9, y = p.y + 8 + hy * 9;
      const tgt = this.missileTarget(x, y);
      if (!tgt) { this.toast('لا هدف للصاروخ'); return false; }
      this.missiles.push({ id: this.nextId++, x, y, a, t: 0, tgt, pid: p.pid });
      this.stats.missiles++;
      this.vfx('M', Math.round(x), Math.round(y), headCode(a), 1);
      this.sound('missile');
      return true;
    }

    updateMissiles() {
      for (const m of this.missiles) {
        m.t++;
        const tg = m.tgt;
        if (!tg || tg.dead || tg.escaped || tg.dig >= 2) m.tgt = this.missileTarget(m.x, m.y);
        const size = m.tgt ? m.tgt.size || 16 : 0;
        if (m.tgt && m.t > 8) {
          const want = Math.atan2(m.tgt.y + size / 2 - m.y, m.tgt.x + size / 2 - m.x);
          let d = want - m.a;
          while (d > Math.PI) d -= Math.PI * 2;
          while (d < -Math.PI) d += Math.PI * 2;
          m.a += Math.max(-0.1, Math.min(0.1, d));
        }
        const sp = Math.min(2.6, 1.4 + m.t * 0.04);
        m.x += Math.cos(m.a) * sp; m.y += Math.sin(m.a) * sp;
        const out = m.x < -8 || m.y < -8 || m.x > FIELD + 8 || m.y > FIELD + 8;
        const struck = m.tgt && Math.hypot(m.tgt.x + size / 2 - m.x, m.tgt.y + size / 2 - m.y) < size / 2 + 2;
        if (struck || out || m.t > 360) {
          m.done = true;
          if (out) continue;
          this.addEffect({ x: m.x, y: m.y, kind: 'big', t: 0, scale: 0.9 });
          this.blast(m.x, m.y, 8, 3, m.pid, struck ? m.tgt : null);
          this.sound('boom');
        }
      }
      this.missiles = this.missiles.filter(m => !m.done);
    }

    // ---------- the falcon ----------
    launchFalcon(from) {
      const enemies = this.tanks.filter(t => t.team === 'e' && !t.dead && !(t.dig >= 2) && this.onField(t));
      if (!enemies.length || !from) return false;
      enemies.sort((a, b) => dist(a, from) - dist(b, from));
      this.birds.push({ id: this.nextId++, x: from.x + 8, y: from.y + 8, targets: enemies.slice(0, 3), i: 0, t: 0, angle: -Math.PI / 2, leaving: false, pid: from.pid });
      this.stats.falconUses++;
      this.sound('falcon');
      return true;
    }

    // A player with cars to spare gives one to a teammate who is out of the battle
    giveLife(from, to) {
      const a = this.players[from], b = this.players[to];
      if (this.state !== 'play' || !a || !b || a === b || a.lives < 2 || b.lives > 0 || b.away) return false;
      a.lives--;
      b.lives = 1;
      b.respawn = 30;
      this.sound('life');
      this.emit('rescued', { from, to });
      return true;
    }

    people() { return this.players.filter(pl => !pl.ai).length; }
    // A word to the companion; it answers from its car
    giveOrder(order) {
      const pl = this.players.find(q => q.ai);
      if (!pl || this.duel || !TB.mate.ORDERS.includes(order)) return false;
      pl.ai.order = order; pl.ai.wait = 0;
      if (pl.tank) this.vfx('T', Math.round(pl.tank.x + 8), Math.round(pl.tank.y - 2), { guard: 'أحرس!', follow: 'معك!', attack: 'إلى الهجوم!' }[order], '#8FD0FF');
      this.sound('appear');
      return true;
    }

    // An online player whose connection dropped: their seat waits for them until the battle ends
    setAway(pid, away) {
      const pl = this.players[pid];
      if (!pl) return;
      pl.away = away;
      if (away) {
        if (pl.tank) { pl.tank.dead = true; pl.tank = null; }
        pl.respawn = 0;
        this.spawns = this.spawns.filter(s => !(s.team === 'p' && s.pid === pid));
        this.dropPrisoners(pl);
        this.inputs[pid].dir = -1; this.inputs[pid].alt = -1; this.inputs[pid].ang = null; this.inputs[pid].fire = false;
        if (this.state === 'play' && this.duel) { this.dropFlag(pid); if (this.duel === 'duel' && this.players.filter(q => q.lives > 0 && !q.away).length <= 1) this.endDuel(); }
        else if (this.state === 'play' && this.allOut()) this.lose('lives');
      } else if (pl.lives > 0 && !pl.tank) pl.respawn = 30;
    }

    falconsOf(pid) { return this.sharedFalcons ? this.falcons : (this.players[pid] || {}).falcons || 0; }

    useFalcon(pid) {
      const pl = this.players[pid || 0];
      if (this.state !== 'play' || this.duel || this.falconsOf(pid || 0) <= 0 || !pl || !pl.tank) return false;
      if (!this.launchFalcon(pl.tank)) return false;
      if (this.sharedFalcons) this.falcons--; else pl.falcons--;
      this.emit('falcons', { pid: pid || 0, n: this.falconsOf(pid || 0), shared: this.sharedFalcons });
      return true;
    }

    updateBirds() {
      for (const b of this.birds) {
        b.t++;
        let tx, ty;
        if (!b.leaving) {
          while (b.i < b.targets.length && (b.targets[b.i].dead || b.targets[b.i].dig >= 2)) b.i++;
          if (b.i >= b.targets.length) b.leaving = true;
        }
        if (b.leaving) { tx = b.x + Math.cos(b.angle) * 50; ty = -40; }
        else { const e = b.targets[b.i]; tx = e.x + e.size / 2; ty = e.y + e.size / 2; }
        const dx = tx - b.x, dy = ty - b.y, d = Math.hypot(dx, dy), sp = 3.6;
        b.angle = Math.atan2(dy, dx);
        if (!b.leaving && d < 6) {
          const e = b.targets[b.i];
          this.addEffect({ x: b.x, y: b.y, kind: 'small', t: 0, light: true });
          this.sound('strike');
          this.damageEnemy(e, e.kind < 0 ? 4 : 3, b.pid);
          b.i++;
          continue;
        }
        b.x += (dx / (d || 1)) * Math.min(sp, d);
        b.y += (dy / (d || 1)) * Math.min(sp, d);
        if (b.leaving && b.y < -30) b.done = true;
        if (b.t > 900) b.done = true;
      }
      this.birds = this.birds.filter(b => !b.done);
    }

    // ---------- main tick ----------
    update() {
      if (this.state === 'intro' || this.state === 'idle' || this.state === 'ended' || this.state === 'clear') return;
      this.t++;
      if (this.t % 40 === 0) {
        this.waterFrame = (this.waterFrame + 1) & 7;
        for (const i of this.animCells) this.paintCell(i % NC, Math.floor(i / NC));
      }
      if (this.whirl > 0) this.whirl--;
      if (this.mason > 0) {
        this.mason--;
        if (this.mason === 0) this.setFortress(MUD);
        else if (this.mason < 180 && this.mason % 15 === 0) this.setFortress((this.mason / 15) % 2 ? MUD : STONE);
      }
      if (this.well && this.well.flash > 0) this.well.flash--;
      // The oasis folk patch the well up after a quiet spell
      if (this.well && !this.well.dead && this.well.hp < this.well.max && ++this.well.calm >= 900 - 150 * Math.max(...this.players.map(pl => this.oasis(pl.pid, 'mend')))) {
        this.well.hp++;
        this.well.calm = 0;
        this.toast('أهل الواحة رمّموا البئر');
        this.sound('water');
      }
      for (const pl of this.players) if (pl.respawn > 0 && --pl.respawn === 0 && this.state === 'play' && !pl.away) this.spawnPlayer(pl);
      if (this.state === 'play') this.enemySpawner();
      this.updateSpawns();
      for (const pl of this.players) if (pl.ai) TB.mate.think(this, pl);
      for (const pl of this.players) this.updatePlayer(pl);
      for (const t of this.tanks) if (t.team === 'e' && !t.dead) this.updateEnemy(t);
      for (const t of this.tanks) this.swing(t);
      if (this.camels.length && this.state === 'play') this.updateCamels();
      if (this.prisoners.length && this.state === 'play') this.updatePrisoners();
      if (this.vip && this.state === 'play') this.updateVip();
      if (this.wagons.length && this.state === 'play') this.updateWagons();
      if (this.state === 'play' && this.floodBand && (this.flood || this.floodNext > 0)) this.updateFlood();
      if (this.state === 'play' && this.stormNext > 0 && --this.stormNext === 0) this.startStorm();
      if (this.storm > 0) this.updateStorm();
      if (this.state === 'play' && this.evNext > 0 && --this.evNext === 0) this.startEvent();
      if (this.rain > 0 || this.bolts.length) this.updateRain();
      if (this.quake > 0) this.updateQuake();
      if (this.carpet && this.state === 'play') this.updateCarpet();
      if (this.mirages.length) this.updateMirages();
      if (this.broken.length) this.updateBridges();
      if (this.builds.length) this.updateBuilds();
      if (this.flashT > 0) this.flashT--;
      if (this.barrels.length) this.updateBarrels();
      if (this.state === 'play' && (this.drop || this.dropNext > 0)) this.updateDrop();
      if (this.chest) this.updateChest();
      if (this.duel && this.state === 'play') this.updateDuel();
      if (this.arena && this.state === 'play') this.updateArena();
      this.updateBullets();
      this.updateShells();
      this.updateMines();
      if (this.traps.length) this.updateTraps();
      if (this.missiles.length) this.updateMissiles();
      if (this.clouds.length) this.updateClouds();
      this.updateBirds();
      this.updatePowerup();
      this.updateSkins();
      for (const tw of this.towers) if (tw.flash > 0) tw.flash--;
      for (const c of this.cages) if (c.flash > 0) c.flash--;
      for (const r of this.prisoners) if (r.flash > 0) r.flash--;
      for (const e of this.effects) e.t++;
      this.effects = this.effects.filter(e => e.t < (e.kind === 'big' ? 35 : 12));
      for (const p of this.popups) p.t++;
      this.popups = this.popups.filter(p => p.t < 50);
      this.tanks = this.tanks.filter(t => !t.dead);
      for (const t of this.tanks) if (t.recoil > 0) t.recoil--;
      if (this.state === 'play') this.checkMission();
      if (this.state === 'won' && ++this.endTimer === 120) this.finish(true);
      if (this.state === 'over' && ++this.endTimer === 200) this.finish(false);
    }

    // ---------- random events ----------
    startEvent() {
      if (this.storm > 0 || this.flood || (this.arena && this.arena.phase !== 'fight')) { this.evNext = 240; return; }
      const can = [];
      if ((this.time === 'night' || this.time === 'dusk') && !this.evDone.thunder) can.push('thunder');
      if (!this.evDone.quake) can.push('quake');
      if (!this.evDone.carpet && this.time !== 'night') can.push('carpet');
      // on the salt flats by day, the heat makes mirages: first of all, and once more later
      if (this.region === 'salt' && this.time === 'day' && (this.evDone.mirage || 0) < 2) {
        if (!this.evDone.mirage) { can.length = 0; can.push('mirage'); } else can.push('mirage');
      }
      this.evNext = can.length > 1 ? Math.round(60 * (40 + Math.random() * 35)) : -1;
      if (!can.length) return;
      const k = can[Math.floor(Math.random() * can.length)];
      this.evDone[k] = k === 'mirage' ? (this.evDone.mirage || 0) + 1 : true;
      if (this.region === 'salt' && this.time === 'day' && this.evDone.mirage < 2) this.evNext = Math.round(60 * (35 + Math.random() * 20));
      if (k === 'thunder') this.startThunder(); else if (k === 'quake') this.startQuake(); else if (k === 'mirage') this.startMirage(); else this.startCarpet();
    }

    // A thunderstorm: rain, and lightning that lights the whole field and strikes the ground (and whatever stands there)
    startThunder() {
      this.rain = Math.round(60 * (35 + Math.random() * 15));
      this.boltNext = 90;
      this.stats.thunder = (this.stats.thunder || 0) + 1;
      this.toast('عاصفة رعدية! احذروا الصواعق');
      this.sound('thunder');
    }
    updateRain() {
      if (this.rain > 0) this.rain--;
      if (this.rain > 0 && this.state === 'play' && --this.boltNext <= 0) {
        this.boltNext = 140 + Math.floor(Math.random() * 170);
        const pool = this.tanks.filter(t => !t.dead && !(t.dig >= 2));
        let x = 16 + Math.random() * 176, y = 16 + Math.random() * 176;
        if (pool.length && Math.random() < 0.6) {
          const t = pool[Math.floor(Math.random() * pool.length)];
          x = Math.max(8, Math.min(FIELD - 8, t.x + t.size / 2 + (Math.random() - 0.5) * 24));
          y = Math.max(8, Math.min(FIELD - 8, t.y + t.size / 2 + (Math.random() - 0.5) * 24));
        }
        this.bolts.push({ x, y, t: 0 });
      }
      for (const b of this.bolts) if (++b.t === 55) this.strike(b);
      this.bolts = this.bolts.filter(b => b.t < 60);
    }
    strike(b) {
      this.flashT = 12;
      this.vfx('L', Math.round(b.x), Math.round(b.y));
      this.vfx('S', 4);
      this.sound('thunder');
      this.addEffect({ x: b.x, y: b.y, kind: 'big', t: 0, light: true });
      for (const t of this.tanks.slice()) {
        if (t.dead || t.dig >= 2 || Math.hypot(t.x + t.size / 2 - b.x, t.y + t.size / 2 - b.y) > 10 + t.size / 2) continue;
        if (t.team === 'e') this.damageEnemy(t, 2, null);
        else if (!(t.shield > 0)) this.damagePlayer(t, 1);
      }
      for (let y = Math.floor((b.y - 8) / 4); y <= Math.floor((b.y + 8) / 4); y++) for (let x = Math.floor((b.x - 8) / 4); x <= Math.floor((b.x + 8) / 4); x++) {
        if (x >= 0 && y >= 0 && x < NC && y < NC && this.map[y * NC + x] === MUD && Math.hypot(x * 4 + 2 - b.x, y * 4 + 2 - b.y) < 9) this.setCell(x, y, EMPTY);
      }
    }

    // An earthquake: the ground shakes and walls crack and crumble here and there
    startQuake() {
      this.quake = 160;
      const fort = new Set(FORTRESS.map(([x, y]) => y * NC + x)), blocks = [];
      for (let by = 1; by < NC / 2 - 1; by++) for (let bx = 0; bx < NC / 2; bx++) {
        const i = by * 2 * NC + bx * 2;
        if (fort.has(i)) continue;
        const c = this.map[i];
        if (c === MUD || c === STONE) blocks.push([bx * 2, by * 2]);
      }
      for (let i = blocks.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [blocks[i], blocks[j]] = [blocks[j], blocks[i]]; }
      this.quakeBlocks = blocks.slice(0, Math.min(36, Math.ceil(blocks.length * 0.18)));
      this.stats.quakes = (this.stats.quakes || 0) + 1;
      this.toast('زلزال! الأرض تهتزّ والجدران تتصدّع');
      this.sound('quake');
    }
    updateQuake() {
      this.quake--;
      if (this.quake % 14 === 0) this.vfx('S', 3.5);
      if (this.quake % 8 === 4 && this.quakeBlocks && this.quakeBlocks.length) {
        for (let n = 0; n < 3 && this.quakeBlocks.length; n++) {
          const [x, y] = this.quakeBlocks.pop();
          for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
            const c = this.map[(y + dy) * NC + x + dx];
            if (c === MUD) this.setCell(x + dx, y + dy, EMPTY); else if (c === STONE) this.setCell(x + dx, y + dy, MUD);
          }
          this.vfx('d', x * 4 + 4, y * 4 + 4);
        }
        this.sound('mud');
      }
      if (this.quake === 0) this.toast('هدأت الأرض');
    }

    // The merchant's flying carpet crosses the field; the raiders shoot at it. Bring it through for a gift
    startCarpet() {
      const dir = Math.random() < 0.5 ? 1 : -1, y = 52 + Math.floor(Math.random() * 6) * 20, hp = 5 + Math.min(2, Math.floor(this.extra));
      this.carpet = { x: dir > 0 ? -18 : FIELD + 2, y, dir, hp, max: hp, flash: 0, t: 0 };
      this.toast('بساط التاجر قادم! احموه من العقارب');
      this.sound('carpet');
    }
    updateCarpet() {
      const c = this.carpet;
      c.t++;
      if (c.flash > 0) c.flash--;
      c.x += 0.34 * c.dir;
      if ((c.dir > 0 && c.x > FIELD + 2) || (c.dir < 0 && c.x < -18)) {
        this.carpet = null;
        this.coins += 60;
        this.addScore(600, Math.max(20, Math.min(188, c.x)), c.y);
        this.spawnPowerup();
        this.stats.carpets = (this.stats.carpets || 0) + 1;
        this.toast('وصل التاجر سالماً وترك لكم هدية!');
        this.sound('freed');
      }
    }
    damageCarpet(n) {
      const c = this.carpet;
      c.hp -= n; c.flash = 10;
      this.sound('armor');
      if (c.hp > 0) return;
      this.carpet = null;
      this.addEffect({ x: c.x + 8, y: c.y + 6, kind: 'big', t: 0, light: true });
      this.toast('أسقط العقارب بساط التاجر!');
      this.sound('boom');
    }
    drawCarpet(g, c) {
      const x = Math.round(c.x), y = Math.round(c.y + Math.sin(c.t / 9) * 1.5), hit = c.flash > 0 && (c.flash >> 1) & 1;
      g.fillStyle = 'rgba(0,0,0,0.25)';
      g.beginPath(); g.ellipse(x + 8, Math.round(c.y) + 15, 8, 2.5, 0, 0, Math.PI * 2); g.fill();
      const wave = k => Math.round(Math.sin(c.t / 5 + k) * 1);
      for (let i = 0; i < 16; i++) {
        const yy = y + 6 + wave(i * 0.6);
        g.fillStyle = hit ? '#FFFFFF' : i === 0 || i === 15 ? '#5A1418' : '#A3242C';
        g.fillRect(x + i, yy, 1, 5);
        g.fillStyle = hit ? '#FFFFFF' : i % 4 === 1 ? '#F2B134' : '#7A1A20';
        g.fillRect(x + i, yy + 2, 1, 1);
        if (i % 3 === 0) { g.fillStyle = '#F6E3BE'; g.fillRect(x + i, yy + 5, 1, 1); }
      }
      // the merchant: a white turban, a green robe, a bundle of goods
      const my = y + 1 + wave(5);
      g.fillStyle = '#1C1712'; g.fillRect(x + 5, my + 1, 5, 6);
      g.fillStyle = '#1F7A45'; g.fillRect(x + 6, my + 3, 3, 4);
      g.fillStyle = '#E0B48A'; g.fillRect(x + 6, my + 1, 3, 2);
      g.fillStyle = '#F6F2E8'; g.fillRect(x + 5, my - 1, 5, 2);
      g.fillStyle = '#8E6A3C'; g.fillRect(x + 10, my + 3, 4, 3);
      g.fillStyle = '#C9A06A'; g.fillRect(x + 10, my + 3, 4, 1);
      if (c.hp < c.max) {
        g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(x + 2, y - 4, 12, 2);
        g.fillStyle = '#5BD17A'; g.fillRect(x + 2, y - 4, Math.max(1, Math.round(12 * c.hp / c.max)), 2);
      }
    }
    drawBolts(g) {
      for (const b of this.bolts) {
        if (b.t < 20 || (b.t >> 2) & 1) continue;
        g.strokeStyle = '#9FE8FF'; g.lineWidth = 1;
        g.beginPath(); g.arc(Math.round(b.x) + 0.5, Math.round(b.y) + 0.5, 3 + (55 - b.t) / 8, 0, Math.PI * 2); g.stroke();
      }
    }

    // ---------- the mirage: shimmering raiders that are not there, which swallow a shell and vanish ----------
    startMirage() {
      const n = 3 + Math.min(2, Math.floor(this.extra));
      for (let i = 0, tries = 0; i < n && tries < 60; tries++) {
        const x = 8 + Math.floor(Math.random() * 176), y = 56 + Math.floor(Math.random() * 110);
        if (this.cellsIn(x, y, 16, 16, solid) || this.tanks.some(t => !t.dead && hit(x, y, 16, 16, t.x - 8, t.y - 8, t.size + 16, t.size + 16))) continue;
        this.mirages.push({ x, y, dir: Math.floor(Math.random() * 4), t: 0, life: 60 * (13 + Math.random() * 5), kind: Math.floor(Math.random() * 5), anim: 0, gone: false });
        i++;
      }
      this.stats.mirages = (this.stats.mirages || 0) + 1;
      this.toast('سراب! بعض هذه المركبات لا وجود لها');
      this.sound('mirage');
    }
    updateMirages() {
      for (const m of this.mirages) {
        m.t++; m.anim++;
        const nx = m.x + DX[m.dir] * 0.4, ny = m.y + DY[m.dir] * 0.4;
        if (m.t % 100 === 0 || nx < 0 || ny < 0 || nx > FIELD - 16 || ny > FIELD - 16 || this.cellsIn(nx, ny, 16, 16, solid)) m.dir = Math.floor(Math.random() * 4);
        else { m.x = nx; m.y = ny; }
      }
      this.mirages = this.mirages.filter(m => !m.gone && m.t < m.life);
    }
    vanishMirage(m) {
      m.gone = true;
      this.stats.fooled = (this.stats.fooled || 0) + 1;
      this.vfx('T', Math.round(m.x + 8), Math.round(m.y), 'سراب!', '#FFE0EA');
      this.vfx('d', Math.round(m.x + 8), Math.round(m.y + 8));
      this.sound('mirage');
    }
    drawMirage(g, m) {
      const k = Math.min(1, m.t / 50, (m.life - m.t) / 50), wob = Math.sin(m.t / 6) * 1.2;
      g.globalAlpha = Math.max(0, k) * (0.7 + 0.14 * Math.sin(m.t / 4));
      const spr = S.vehicle(ENEMY[m.kind].design, 'enemy', (m.anim >> 2) & 1, m.dir);
      // the picture wavers in thin bands, like heat over the salt
      for (let y = 0; y < 16; y += 4) g.drawImage(spr, 0, y, 16, 4, Math.round(m.x + wob * Math.sin(m.t / 5 + y)), Math.round(m.y) + y, 16, 4);
      g.globalAlpha = 1;
    }

    // ---------- the armoured train ----------
    setupTrain(e) {
      const coop = 1 + 0.3 * this.extra, hp = Math.max(4, Math.round(9 * this.diff.bossMul * coop));
      e.dir = 3;
      this.train = { dir: 3, wait: 170, pass: 0, over: false, cars: TRAIN_CARS.map((kind, i) => ({ kind, i, x: e.x + 34 * (i + 1), y: e.y, hp, max: hp, flash: 0, cd: 80 + i * 30, dead: false, aim: 2, team: 'e', bullets: 0, kindN: -1, size: 32 })) };
    }
    rail(e, spec, confused) {
      const tr = this.train;
      if (!tr) return;
      e.dir = tr.dir;
      const place = () => tr.cars.forEach((c, i) => { c.x = e.x - DX[tr.dir] * 34 * (i + 1); c.y = e.y; });
      if (tr.wait > 0) {
        e.moving = false;
        if (--tr.wait === 90) {
          this.sound('trainhorn');
          this.toast(tr.pass === 0 ? 'القطار قادم! ابتعد عن السكّة' : 'القطار يعود!');
        }
        place();
        return;
      }
      if (e.phase === 1 && e.hp <= e.max / 2) {
        e.phase = 2;
        this.vfx('C', 'القطار يسرّع!', 'ونيرانه أكثف', '255,122,74');
        this.sound('bossin');
      }
      const speed = spec.speed * this.diff.eSpeed * (confused ? 0.6 : 1) * (e.phase >= 2 ? 1.3 : 1);
      const nx = e.x + DX[tr.dir] * speed;
      const blocker = this.tanks.find(o => o !== e && !o.dead && o.dig !== 2 && hit(nx, e.y, 32, 32, o.x, o.y, o.size, o.size));
      if (!blocker) { e.x = nx; e.moving = true; e.anim++; if (e.anim % 26 === 0 && this.onRails(e.x)) this.sound('chug'); }
      else if (blocker.team === 'e' && blocker.kind >= 0 && (e.honk = (e.honk || 0) + 1) > 40) {
        // the vizier's own raiders get out of the way, or get run over
        e.honk = 0;
        this.killEnemy(blocker, true);
        this.vfx('T', Math.round(blocker.x + 8), Math.round(blocker.y - 2), 'دهسه القطار!', '#FFB36B');
      } else {
        e.moving = false;
        // someone stands on the line: the whistle, then a shell straight at them
        if (blocker.team === 'p' && (e.honk = (e.honk || 0) + 1) % 70 === 1) this.sound('trainhorn');
        if (e.cooldown <= 0 && e.bullets === 0 && this.onRails(e.x)) this.fire(e);
      }
      place();
      // the whole train has left the field: it waits, then runs back the other way
      const tail = tr.cars.length ? tr.cars[tr.cars.length - 1].x : e.x;
      if ((tr.dir === 3 && tail < -40) || (tr.dir === 1 && tail > FIELD + 8)) {
        tr.dir = tr.dir === 3 ? 1 : 3;
        e.x = tr.dir === 3 ? FIELD + 8 : -40;
        e.dir = tr.dir;
        tr.wait = e.phase >= 2 ? 120 : 170;
        tr.pass++;
        place();
        return;
      }
      if (!confused) for (const c of tr.cars) this.carAct(c, e);
      if (!confused && this.onRails(e.x) && e.cooldown <= 0 && e.bullets === 0 && Math.random() < 0.012) this.fire(e);
    }
    onRails(x) { return x > -26 && x < FIELD - 6; }
    // the armoured train waits off the edge of the field between its runs
    onField(t) { const c = t.x + t.size / 2; return c >= 0 && c <= FIELD; }
    carAct(c, e) {
      if (c.flash > 0) c.flash--;
      if (c.dead || !this.onRails(c.x)) return;
      if (c.cd > 0) { c.cd--; return; }
      const fast = e.phase >= 2 ? 0.7 : 1;
      if (c.kind === 'gun') {
        // a guardian roughly in line below (or above) the car: fire straight at them
        let tgt = null;
        for (const pl of this.players) { const p = pl.tank; if (p && !this.hidden(p) && Math.abs(p.x + 8 - (c.x + 16)) < Math.max(13, Math.abs(p.y - c.y) * 0.45)) tgt = p; }
        if (!tgt && this.well && !this.well.dead && Math.abs(this.well.x + 8 - (c.x + 16)) < 10 && Math.random() < 0.3) tgt = this.well;
        if (!tgt && Math.random() > 0.004) return;
        const d = tgt && tgt.y < c.y ? 0 : 2;
        c.aim = d;
        const speed = BOSSES.train.bullet * this.diff.eBullet, gy = d === 2 ? c.y + 34 : c.y - 2;
        const [vx, vy] = tgt ? unit(Math.atan2(tgt.y + 8 - gy, tgt.x + 8 - c.x - 16)) : [0, DY[d]];
        this.bullets.push({ id: this.nextId++, x: c.x + 16, y: gy, vx, vy, dir: d, speed, dmg: 1, power: false, owner: c, team: 'e', dead: false, age: 0 });
        c.bullets++;
        this.vfx('M', Math.round(c.x + 16), Math.round(d === 2 ? c.y + 32 : c.y), d, 0);
        this.sound('eshoot');
        c.cd = Math.round((tgt ? 70 : 110) * fast + Math.random() * 40);
      } else if (c.kind === 'mortar') {
        if (Math.random() < 0.02 && this.launchShell({ x: c.x, y: c.y, size: 32, kind: -1 })) c.cd = Math.round(210 * fast + Math.random() * 80);
      } else if (c.kind === 'troop' && c.x > 24 && c.x < FIELD - 56 && Math.random() < 0.02) {
        // the troop car drops a raider down beside the line
        const x = Math.round(c.x + 8), y = c.y + 34;
        if (!this.cellsIn(x, y, 16, 16, solid) && !this.tanks.some(t => !t.dead && hit(x, y, 16, 16, t.x, t.y, t.size, t.size)) && this.tanks.filter(t => t.team === 'e').length < 7) {
          this.spawns.push({ team: 'e', x, y, t: 40, kind: Math.random() < 0.5 ? 0 : 1 });
          c.cd = Math.round(420 * fast);
        }
      }
    }
    damageCar(c, dmg, by) {
      if (c.dead || this.train.over) return;
      c.hp -= dmg; c.flash = 10;
      if (c.hp > 0) { this.sound('armor'); return; }
      c.dead = true;
      this.addEffect({ x: c.x + 16, y: c.y + 16, kind: 'big', t: 0, light: true, scale: 1.6 });
      this.vfx('S', 3);
      this.addScore(600, c.x + 16, c.y + 16);
      this.coins += 15;
      this.stats.cars = (this.stats.cars || 0) + 1;
      this.toast(CAR_NAME[c.kind] + ' تحطّمت!');
      this.sound('boom');
      if (by != null) this.addFury(by, 25);
      // the blast runs down the couplings and shakes the locomotive too
      const loco = this.boss;
      if (loco && loco.btype === 'train' && !loco.dead) this.damageEnemy(loco, Math.max(1, Math.round(loco.max * 0.12)), by);
    }
    drawTrain(g) {
      const tr = this.train, frame = (this.t >> 3) & 1;
      for (const c of tr.cars) {
        if (c.x < -34 || c.x > FIELD + 2) continue;
        const x = Math.round(c.x), y = Math.round(c.y), hitPal = c.flash > 0 && (c.flash >> 1) & 1;
        g.drawImage(S.vehicle('traincar', hitPal ? 'hit' : 'enemy', c.dead || !this.boss || !this.boss.moving ? 0 : frame, tr.dir), x, y);
        if (c.dead) {
          g.fillStyle = 'rgba(24,16,10,0.55)'; g.fillRect(x + 2, y + 2, 28, 28);
          if ((this.t >> 2) & 1) { g.fillStyle = '#FF8A2A'; g.fillRect(x + 14, y + 13, 3, 3); g.fillStyle = '#FFE07A'; g.fillRect(x + 15, y + 14, 1, 1); }
          continue;
        }
        // the turret's barrel, or the mortar tube, or the troop car's hatch
        g.fillStyle = '#1C1712';
        if (c.kind === 'gun') { g.fillRect(x + 15, c.aim === 2 ? y + 18 : y + 5, 3, 9); g.fillStyle = '#5A4A40'; g.fillRect(x + 16, c.aim === 2 ? y + 19 : y + 6, 1, 7); }
        else if (c.kind === 'mortar') { g.fillRect(x + 13, y + 13, 6, 6); g.fillStyle = '#5A4A40'; g.fillRect(x + 14, y + 14, 4, 4); g.fillStyle = '#000'; g.fillRect(x + 15, y + 15, 2, 2); }
        else { g.fillStyle = '#F2B134'; g.fillRect(x + 12, y + 15, 8, 2); g.fillRect(x + 15, y + 12, 2, 8); }
        if (c.hp < c.max) {
          g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(x + 6, y - 4, 20, 2);
          g.fillStyle = '#FF6A3C'; g.fillRect(x + 6, y - 4, Math.max(1, Math.round(20 * c.hp / c.max)), 2);
        }
      }
      // red chevrons flash on the line where the train is about to come in
      if (tr.wait > 0 && tr.wait <= 90 && (this.t >> 3) & 1 && !tr.over) {
        const y = Math.round(this.train.cars.length ? this.train.cars[0].y : 0) + 10, right = tr.dir === 3;
        g.fillStyle = '#FF4A3C';
        for (let k = 0; k < 2; k++) {
          const x0 = right ? FIELD - 12 - k * 8 : 4 + k * 8;
          for (let j = 0; j < 6; j++) { const w = right ? j : 5 - j; g.fillRect(x0 + (right ? -w : w), y + j, 2, 1); g.fillRect(x0 + (right ? -w : w), y + 11 - j, 2, 1); }
        }
      }
    }

    // ---------- duels ----------
    updateDuel() {
      if (--this.timer <= 0) { this.timer = 0; this.endDuel(); return; }
      if (this.timer === 1800) this.toast('بقيت نصف دقيقة!');
      if (!this.powerup && --this.puTimer <= 0) { this.spawnPowerup(); this.puTimer = 540; }
      if (this.duel === 'flag') this.updateFlags();
      if (this.duel === 'hill') this.updateHill();
    }

    // Whoever stands alone at the spring gains a second for every second held; two or more there and nobody scores
    updateHill() {
      const h = this.hill, inside = this.players.filter(pl => pl.tank && !pl.tank.dead && Math.hypot(pl.tank.x + 8 - HILL.x, pl.tank.y + 8 - HILL.y) < HILL.r);
      const was = h.holder;
      h.contested = inside.length > 1;
      h.holder = inside.length === 1 ? inside[0].pid : -1;
      if (h.holder >= 0) {
        const pl = this.players[h.holder];
        pl.hold++;
        if (pl.hold % 60 === 0) this.sound('tick');
        if (pl.hold === HOLD_TO_WIN - 600) this.emit('hillnear', { pid: pl.pid });
        if (pl.hold >= HOLD_TO_WIN) { this.endDuel(); return; }
      }
      if (h.holder !== was && h.holder >= 0) { this.emit('hill', { pid: h.holder }); this.sound('appear'); }
    }

    updateFlags() {
      for (const f of this.flags) {
        if (f.carrier >= 0) {
          const t = this.players[f.carrier] && this.players[f.carrier].tank;
          if (!t) { f.carrier = -1; continue; }
          f.x = t.x; f.y = t.y;
          // Captured: the carrier is home while their own team's flag is safe at home too
          const team = f.team ^ 1, base = BASES[team];
          if (this.flags[team].home && hit(t.x, t.y, 16, 16, base.x, base.y, 16, 16)) {
            this.caps[team]++;
            this.players[f.carrier].caps++;
            this.emit('capture', { pid: f.carrier, team, caps: this.caps.slice() });
            this.sound('clear');
            this.vibrate([60, 40, 120]);
            f.carrier = -1; f.home = true; f.x = BASES[f.team].x; f.y = BASES[f.team].y;
            if (this.caps[team] >= CAPS_TO_WIN) this.endDuel();
          }
          continue;
        }
        for (const pl of this.players) {
          const t = pl.tank;
          if (!t || !hit(t.x + 2, t.y + 2, 12, 12, f.x, f.y, 16, 16)) continue;
          if ((pl.pid & 1) === f.team) {
            if (!f.home) { f.home = true; f.x = BASES[f.team].x; f.y = BASES[f.team].y; this.emit('flagback', { pid: pl.pid, team: f.team }); this.sound('coin'); }
          } else if (!this.flags.some(o => o.carrier === pl.pid)) {
            f.carrier = pl.pid; f.home = false;
            this.emit('flagtaken', { pid: pl.pid, team: f.team });
            this.sound('appear');
          }
          break;
        }
      }
    }

    dropFlag(pid) {
      for (const f of this.flags) if (f.carrier === pid) { f.carrier = -1; this.emit('flagdrop', { pid, team: f.team }); }
    }

    // Who won: the last one with cars, or when time runs out the most cars then the most hits; for the flag, the most captures
    endDuel() {
      if (this.state !== 'play') return;
      let winner = null;
      if (this.duel === 'flag') {
        if (this.caps[0] !== this.caps[1]) winner = { team: this.caps[0] > this.caps[1] ? 0 : 1 };
      } else if (this.duel === 'hill') {
        const ranked = this.players.filter(q => !q.away).slice().sort((a, b) => b.hold - a.hold || b.kills - a.kills);
        if (ranked.length && (ranked.length === 1 || ranked[0].hold !== ranked[1].hold || ranked[0].kills !== ranked[1].kills)) winner = { pid: ranked[0].pid };
      } else {
        const ranked = this.players.filter(q => !q.away).slice().sort((a, b) => b.lives - a.lives || b.kills - a.kills);
        if (ranked.length === 1 || (ranked.length > 1 && (ranked[0].lives !== ranked[1].lives || ranked[0].kills !== ranked[1].kills))) winner = { pid: ranked[0].pid };
      }
      this.winner = winner;
      this.state = 'won';
      this.endTimer = 0;
      this.shells = [];
      this.sound('clear');
      // fireworks in the winner's colour
      if (winner) this.vfx('Z', winner.team != null ? [TEAM_RGB[winner.team], '255,255,255'] : [FIREWORK_RGB[winner.pid], '255,255,255']);
    }

    updateSkins() {
      for (const sk of this.skins) {
        if (sk.taken) continue;
        const thief = this.tanks.some(e => e.team === 'e' && !e.dead && hit(e.x + 2, e.y + 2, e.size - 4, e.size - 4, sk.x + 2, sk.y + 2, 12, 12));
        sk.steal = thief ? (sk.steal || 0) + 1 : 0;
        if (sk.steal === 1) this.toast('العقارب يسرقون قِربة!');
        if (sk.steal >= 50) {
          sk.taken = 'e';
          this.stats.skinsStolen++;
          this.addEffect({ x: sk.x + 8, y: sk.y + 8, kind: 'dust', t: 0 });
          this.toast('سرق العقارب قِربة!');
          if (this.skins.length - this.stats.skinsStolen < this.need) this.lose('skins');
        }
      }
    }

    checkMission() {
      const enemiesLeft = this.tanks.some(t => t.team === 'e') || this.spawns.some(s => s.team === 'e');
      switch (this.mission) {
        case 'defend': if (!this.queue.length && !enemiesLeft) this.win(); break;
        case 'collect': if (this.stats.skinsCollected >= this.need) this.win(); break;
        case 'towers': if (this.towers.length && this.towers.every(t => t.dead)) this.win(); break;
        case 'survive':
          if (--this.timer <= 0) { this.timer = 0; this.toast('طلع الفجر!'); this.win(); }
          else if (this.timer === 1200) this.toast('بقيت عشرون ثانية حتى الفجر');
          break;
        case 'boss': if (this.t > 120 && !this.boss && !this.spawns.some(s => s.big)) this.win(); break;
        case 'tutorial': if (this.waveSent && !this.queue.length && !enemiesLeft) this.win(); break;
        case 'rescue': if (this.stats.prisonersSaved >= this.need) this.win(); break;
      }
    }

    finish(won) {
      this.state = 'ended';
      const st = this.stats;
      if (this.duel) {
        this.result = {
          duel: this.duel, winner: this.winner, caps: this.caps.slice(), stage: this.stage, mission: this.mission, players: this.nPlayers,
          ranking: this.players.map(p => ({ pid: p.pid, kills: p.kills || 0, caps: p.caps || 0, hold: Math.floor((p.hold || 0) / 60), lives: Math.max(0, Math.min(9, p.lives)) })),
          won: true, stars: 0, score: 0, coins: 0, stats: st, difficulty: this.difficulty,
        };
        this.emit('duelend', this.result);
        return;
      }
      let stars = 0;
      if (won) {
        stars = 1;
        if (st.deaths === 0) stars++;
        const perfect = this.mission === 'escort' ? st.camelsLost === 0 : this.mission === 'collect' ? st.skinsStolen === 0 :
          this.mission === 'vip' ? !st.vipHit : this.mission === 'rescue' ? st.prisonersLost === 0 && !st.wellDamaged :
          this.mission === 'intercept' ? st.wagonsEscaped === 0 : !st.wellDamaged;
        if (perfect) stars++;
        this.coins += 50 + stars * 25;
      }
      if (this.arena) this.coins += this.arena.cleared * 10;
      if (this.difficulty === 'nightmare') this.coins = Math.round(this.coins * 1.5);
      this.result = {
        won, stars, score: this.score, coins: won || this.arena ? this.coins : Math.round(this.coins / 2), reason: this.loseReason, waves: this.arena ? this.arena.cleared : undefined,
        stats: st, mission: this.mission, stage: this.stage, players: this.people(), mate: this.people() < this.nPlayers, difficulty: this.difficulty, tutorial: this.mission === 'tutorial', bossType: this.bossType,
        noDamage: st.hpLost === 0,
      };
      this.emit(won ? 'clear' : 'gameover', this.result);
    }

    // ---------- what the HUD shows ----------
    objective() {
      if (this.remote) return this.remoteObjective || { icon: 'foe', value: 0 };
      if (this.duel) return { icon: this.duel, value: Math.ceil(this.timer / 60), time: true, label: this.duel === 'hill' ? 'الوقت (الفوز بدقيقة)' : 'الوقت', caps: this.caps && this.caps.slice() };
      const st = this.stats;
      switch (this.mission) {
        case 'defend': return { icon: 'foe', value: this.queue.length + this.tanks.filter(t => t.team === 'e').length + this.spawns.filter(s => s.team === 'e').length, label: 'الأعداء' };
        case 'collect': return { icon: 'skin', value: st.skinsCollected, max: this.need, label: 'القِرَب' };
        case 'towers': return { icon: 'tower', value: this.towers.filter(t => !t.dead).length, label: 'الأبراج' };
        case 'escort': return { icon: 'camel', value: st.camelsArrived, max: this.need, label: 'الجمال' };
        case 'survive': return { icon: 'moon', value: Math.ceil(this.timer / 60), time: true, label: 'حتى الفجر' };
        case 'tutorial': return { icon: 'foe', value: this.tanks.filter(t => t.team === 'e').length + this.queue.length, label: 'الأهداف' };
        case 'rescue': return { icon: 'cage', value: st.prisonersSaved, max: this.need, label: 'الأسرى' };
        case 'arena': {
          const a = this.arena, left = this.queue.length + this.tanks.filter(t => t.team === 'e').length + this.spawns.filter(s => s.team === 'e').length;
          if (a.phase === 'build') return { icon: 'coin', value: this.coins, label: 'دراهم للبناء', wave: a.wave };
          return { icon: 'foe', value: a.phase === 'fight' ? left : a.wave, label: a.phase === 'cards' ? 'اختاروا بطاقة، الموجة' : a.phase === 'rest' ? 'استعدّوا، الموجة' : 'الموجة ' + arabic(a.wave) + '، الأعداء', wave: a.wave };
        }
        case 'vip': return { icon: 'vip', value: this.vip ? Math.max(0, this.vip.hp) : 0, max: this.vip ? this.vip.max : 6, label: 'عربة سالم' };
        case 'intercept': return { icon: 'loot', value: st.wagonsStopped, max: this.need, label: 'العربات' };
        case 'boss': return { icon: 'boss', boss: this.bossType, value: this.boss ? Math.max(0, this.boss.hp) : this.bossHp, max: this.bossHp, label: BOSSES[this.bossType].short };
      }
      return { icon: 'foe', value: 0 };
    }

    // ---------- online play: the host sends snapshots, the other phones only draw them ----------
    snapshot() {
      const q = v => Math.round(v * 4) / 4;
      return {
        ar: this.arena ? [this.arena.wave, this.arena.cleared, this.arena.phase, this.arena.t, this.arena.offers, this.arena.picks, this.arena.ready] : null,
        cn: this.coins, pq: this.pearls.map(q => [q.x, q.y, q.taken ? 1 : 0]),
        bd: this.builds.map(b => [BUILD_ORDER.indexOf(b.type), b.x, b.y, b.hp, b.max, b.flash, Math.round(b.a * 50) / 50, b.shot, b.tx, b.ty, b.pid]),
        t: this.t, st: this.state, sc: this.score, wf: this.waterFrame, wh: this.whirl, ms: this.mason, ob: this.objective(),
        pl: this.players.map(p => [p.lives, p.level, p.coffee > 0 ? 1 : 0, this.falconsOf(p.pid), p.away ? 1 : 0, p.kills || 0, p.caps || 0, Math.round(p.fury || 0), p.furyT > 0 ? 1 : 0, p.triple > 0 ? 1 : 0,
          p.ammo ? p.ammo.smoke : 0, p.ammo ? p.ammo.mine : 0, p.ammo ? p.ammo.missile : 0, p.hold || 0, p.veh, p.lights ? 1 : 0]),
        hl: this.hill ? [this.hill.holder, this.hill.contested ? 1 : 0] : null,
        rn: [this.rain, this.flashT, this.quake], lb: this.bolts.map(b => [Math.round(b.x), Math.round(b.y), b.t]),
        mg: this.mirages.map(m => [q(m.x), q(m.y), m.dir, m.kind, m.t, Math.round(m.life)]),
        rw: this.train ? [this.train.dir, this.train.wait, this.train.over ? 1 : 0, this.train.cars.map(c => [q(c.x), q(c.y), c.hp, c.max, TRAIN_CARS.indexOf(c.kind), c.flash, c.dead ? 1 : 0, c.aim])] : null,
        mc: this.carpet ? [q(this.carpet.x), q(this.carpet.y), this.carpet.hp, this.carpet.max, this.carpet.dir, this.carpet.flash, this.carpet.t] : null,
        fl: this.flags.map(f => [f.x, f.y, f.carrier, f.home ? 1 : 0]), cp: this.caps, wn: this.winner,
        tk: this.tanks.map(t => [t.id, t.team === 'p' ? 1 : 0, t.kind, t.pid == null ? -1 : t.pid, q(t.x + t.ox), q(t.y + t.oy), t.dir, t.hp, t.max,
          t.anim & 255, t.shield > 0 ? 1 : 0, t.flash, t.bonus ? 1 : 0, t.stun, t.sink, t.moving ? 1 : 0, t.btype || 0, t.windup > 0 || t.rage > 0 ? 1 : 0, t.phase || 0, t.recoil || 0, t.fury ? 1 : 0, t.dig || 0, t.digT || 0, t.nitro > 0 ? 1 : 0, t.elite ? ELITE_ORDER.indexOf(t.elite) + 1 : 0, t.ghostT || 0, Math.round(t.a * 100) / 100, t.aimT || 0, t.link || 0]),
        bu: this.bullets.map(b => [b.id, q(b.x), q(b.y), b.dir, b.team === 'p' ? 1 : 0, b.age, b.fury ? 1 : 0]),
        ba: this.barrels.map(b => [b.x, b.y, b.fuse, b.dead ? 1 : 0]),
        dr: this.drop ? [this.drop.x, this.drop.y, this.drop.phase, this.drop.t, Math.round(this.drop.px), this.drop.pdir, this.drop.plane ? 1 : 0] : null,
        sh: this.shells.map(x => [q(x.sx), q(x.sy), q(x.tx), q(x.ty), x.t, x.dur, x.torp ? 2 : x.rock ? 1 : 0, x.pid == null ? -1 : x.pid]),
        mi: this.mines.map(m => [m.x, m.y, m.t]),
        cl: this.clouds.map(c => [c.x, c.y, Math.round(c.r * 4) / 4, c.t, c.life]),
        tr: this.traps.map(m => [m.x, m.y, m.t, m.pid]),
        mm: this.missiles.map(m => [m.id, q(m.x), q(m.y), Math.round(m.a * 100) / 100]),
        tw: this.towers.map(t => [t.hp, t.max, t.dead ? 1 : 0, t.flash]),
        ca: this.camels.map(c => [q(c.x), q(c.y), c.hp, c.max, c.left ? 1 : 0, c.anim, c.dead ? 1 : 0, c.arrived ? 1 : 0, c.flash]),
        sk: this.skins.map(k => [k.taken === 'p' ? 1 : k.taken ? 2 : 0, k.steal || 0]),
        pu: this.powerup ? [this.powerup.type, this.powerup.x, this.powerup.y, this.powerup.t] : null,
        sp: this.spawns.map(x => [x.x, x.y, x.t, x.big ? 1 : 0]),
        bi: this.birds.map(b => [b.id, q(b.x), q(b.y), Math.round(b.angle * 100) / 100, b.t]),
        fx: this.effects.map(e => [q(e.x), q(e.y), e.kind, e.t, e.scale || 1, e.light ? 1 : 0]),
        po: this.popups.map(x => [q(x.x), q(x.y), x.text, x.t]),
        we: this.well ? [this.well.hp, this.well.max, this.well.dead ? 1 : 0, this.well.flash] : null,
        tm: [this.timer, this.timerMax || 0],
        cg: this.cages.map(c => [c.hp, c.open ? 1 : 0, c.flash]),
        pr: this.prisoners.map(r => [q(r.x), q(r.y), r.dead ? 2 : r.saved ? 3 : r.follow >= 0 ? 1 : 0, r.anim & 255, r.left ? 1 : 0, r.hp, r.flash]),
        vp: this.vip ? [q(this.vip.x), q(this.vip.y), this.vip.hp, this.vip.max, this.vip.dir, this.vip.anim & 255, this.vip.flash, this.vip.dead ? 1 : 0, this.vip.arrived ? 1 : 0, this.vip.wp] : null,
        ss: this.storm > 0 ? [this.storm, this.stormDir, this.stormMax] : null,
        wg: this.wagons.map(w => [q(w.x), q(w.y), w.hp, w.max, w.dir, w.anim & 255, w.flash, w.dead ? 1 : 0, w.escaped ? 1 : 0, w.delay > 0 ? 1 : 0, w.moving ? 1 : 0]),
        fd: this.flood ? [this.flood.phase, this.flood.t, this.flood.dir, Math.round(this.flood.front)] : null,
        ce: this.cellLog.splice(0),
        vx: this.vqNet.splice(0),
      };
    }

    applySnapshot(s, prev) {
      this.remote = true;
      this.t = s.t; this.state = s.st; this.score = s.sc; this.whirl = s.wh; this.mason = s.ms; this.remoteObjective = s.ob;
      this.timer = s.tm[0]; this.timerMax = s.tm[1];
      if (Array.isArray(s.vx)) for (const ev of s.vx) this.vq.push(ev);
      if (Array.isArray(s.fl)) s.fl.forEach((a, i) => { const f = this.flags[i]; if (f) { f.x = a[0]; f.y = a[1]; f.carrier = a[2]; f.home = !!a[3]; } });
      if (s.cp) this.caps = s.cp;
      if (s.ar) this.arena = Object.assign(this.arena || {}, { wave: s.ar[0], cleared: s.ar[1], phase: s.ar[2], t: s.ar[3], offers: s.ar[4] || [], picks: s.ar[5] || [], ready: s.ar[6] || [] });
      if (typeof s.cn === 'number') this.coins = s.cn;
      this.pearls = (s.pq || []).map(a => ({ x: a[0], y: a[1], taken: !!a[2] }));
      this.builds = (s.bd || []).map(a => ({ type: BUILD_ORDER[a[0]] || 'wall', x: a[1], y: a[2], hp: a[3], max: a[4], flash: a[5], a: a[6], shot: a[7], tx: a[8], ty: a[9], pid: a[10] }));
      this.winner = s.wn || null;
      if (s.wf !== this.waterFrame) { this.waterFrame = s.wf; for (const i of this.animCells) this.paintCell(i % NC, Math.floor(i / NC)); }
      for (let i = 0; i + 1 < s.ce.length; i += 2) {
        const idx = s.ce[i];
        if (idx < 0 || idx >= this.map.length) continue;
        this.map[idx] = s.ce[i + 1];
        this.paintAround(idx % NC, Math.floor(idx / NC));
      }
      s.pl.forEach((a, i) => {
        const p = this.players[i];
        if (!p) return;
        p.lives = a[0]; p.level = a[1]; p.coffee = a[2]; p.falcons = a[3]; p.away = !!a[4]; p.kills = a[5] || 0; p.caps = a[6] || 0; p.tank = null;
        p.fury = a[7] || 0; p.furyT = a[8] ? 1 : 0; p.triple = a[9] ? 1 : 0;
        p.ammo = { smoke: a[10] || 0, mine: a[11] || 0, missile: a[12] || 0 };
        p.hold = a[13] || 0;
        if (VEHICLES[a[14]]) p.veh = a[14];
        p.lights = a[15] !== 0;
      });
      if (s.hl) this.hill = { holder: s.hl[0], contested: !!s.hl[1] };
      if (s.rn) { this.rain = s.rn[0]; this.flashT = s.rn[1]; this.quake = s.rn[2]; }
      this.bolts = (s.lb || []).map(a => ({ x: a[0], y: a[1], t: a[2] }));
      this.mirages = (s.mg || []).map(a => ({ x: a[0], y: a[1], dir: a[2], kind: a[3], t: a[4], life: a[5], anim: a[4], gone: false }));
      this.train = s.rw ? { dir: s.rw[0], wait: s.rw[1], over: !!s.rw[2], cars: s.rw[3].map(a => ({ x: a[0], y: a[1], hp: a[2], max: a[3], kind: TRAIN_CARS[a[4]] || 'gun', flash: a[5], dead: !!a[6], aim: a[7] })) } : null;
      this.carpet = s.mc ? { x: s.mc[0], y: s.mc[1], hp: s.mc[2], max: s.mc[3], dir: s.mc[4], flash: s.mc[5], t: s.mc[6] } : null;
      const before = id => prev && prev.get(id);
      const moved = (o, x, y, id) => {
        const b = before(id), known = b && b[0] != null;
        o.nx = x; o.ny = y; o.px = known ? b[0] : x; o.py = known ? b[1] : y; o.x = x; o.y = y;
        return o;
      };
      this.tanks = s.tk.map(a => {
        const t = moved({ id: a[0], team: a[1] ? 'p' : 'e', kind: a[2], pid: a[3] < 0 ? undefined : a[3], dir: a[6], hp: a[7], max: a[8],
          anim: a[9], shield: a[10], flash: a[11], bonus: !!a[12], stun: a[13], sink: a[14], moving: !!a[15], btype: a[16] || undefined, windup: a[17] || 0, phase: a[18] || 0, recoil: a[19] || 0, fury: !!a[20], dig: a[21] || 0, digT: a[22] || 0, nitro: a[23] || 0, elite: a[24] ? ELITE_ORDER[a[24] - 1] : undefined, ghostT: a[25] || 0 }, a[4], a[5], 't' + a[0]);
        // on a guest's phone every car carries its exact heading, turned smoothly from the last one
        const was = before('t' + t.id);
        t.na = typeof a[26] === 'number' ? a[26] : ANG[t.dir]; t.pa = was && was[2] != null ? was[2] : t.na; t.a = t.na;
        t.aimT = a[27] || 0; t.link = a[28] || 0; if (t.team === 'e') this.meet(t.kind); t.free = true; t.diag = -1; t.ox = t.oy = 0;
        if (t.elite === 'ghost') t.faded = t.ghostT >= GHOST_OFF;
        t.size = t.team === 'e' && t.kind < 0 ? 32 : 16;
        if (t.team === 'p' && this.players[t.pid]) this.players[t.pid].tank = t;
        return t;
      });
      this.boss = this.tanks.find(t => t.team === 'e' && t.kind < 0) || null;
      this.bullets = s.bu.map(a => moved({ id: a[0], dir: a[3], team: a[4] ? 'p' : 'e', age: a[5], fury: !!a[6] }, a[1], a[2], 'b' + a[0]));
      if (Array.isArray(s.ba)) this.barrels = s.ba.map(a => ({ x: a[0], y: a[1], fuse: a[2], dead: !!a[3] }));
      this.drop = Array.isArray(s.dr) ? { x: s.dr[0], y: s.dr[1], phase: s.dr[2], t: s.dr[3], px: s.dr[4], pdir: s.dr[5], plane: !!s.dr[6] } : null;
      this.shells = s.sh.map(a => ({ sx: a[0], sy: a[1], tx: a[2], ty: a[3], t: a[4], dur: a[5], rock: a[6] === 1, torp: a[6] === 2, pid: a[7] >= 0 ? a[7] : undefined }));
      this.mines = s.mi.map(a => ({ x: a[0], y: a[1], t: a[2] }));
      this.clouds = Array.isArray(s.cl) ? s.cl.map(a => ({ x: a[0], y: a[1], r: a[2], t: a[3], life: a[4] })) : [];
      this.traps = Array.isArray(s.tr) ? s.tr.map(a => ({ x: a[0], y: a[1], t: a[2], pid: a[3] })) : [];
      this.missiles = Array.isArray(s.mm) ? s.mm.map(a => moved({ id: a[0], a: a[3] }, a[1], a[2], 'm' + a[0])) : [];
      s.tw.forEach((a, i) => { const t = this.towers[i]; if (t) { t.hp = a[0]; t.max = a[1]; t.dead = !!a[2]; t.flash = a[3]; } });
      s.ca.forEach((a, i) => {
        const c = this.camels[i];
        if (!c) return;
        moved(c, a[0], a[1], 'c' + i);
        c.hp = a[2]; c.max = a[3]; c.left = !!a[4]; c.anim = a[5]; c.dead = !!a[6]; c.arrived = !!a[7]; c.flash = a[8];
      });
      s.sk.forEach((a, i) => { const k = this.skins[i]; if (k) { k.taken = a[0] === 1 ? 'p' : a[0] === 2 ? 'e' : false; k.steal = a[1]; } });
      this.powerup = s.pu ? { type: s.pu[0], x: s.pu[1], y: s.pu[2], t: s.pu[3] } : null;
      this.spawns = s.sp.map(a => ({ x: a[0], y: a[1], t: a[2], big: !!a[3] }));
      this.birds = s.bi.map(a => moved({ id: a[0], angle: a[3], t: a[4] }, a[1], a[2], 'f' + a[0]));
      this.effects = s.fx.map(a => ({ x: a[0], y: a[1], kind: a[2], t: a[3], scale: a[4], light: !!a[5] }));
      this.popups = s.po.map(a => ({ x: a[0], y: a[1], text: a[2], t: a[3] }));
      if (s.we && this.well) { this.well.hp = s.we[0]; this.well.max = s.we[1]; this.well.dead = !!s.we[2]; this.well.flash = s.we[3]; }
      if (Array.isArray(s.cg)) s.cg.forEach((a, i) => { const c = this.cages[i]; if (c) { c.hp = a[0]; c.open = !!a[1]; c.flash = a[2]; } });
      if (Array.isArray(s.pr)) {
        this.prisoners = s.pr.map((a, i) => moved({ dead: a[2] === 2, saved: a[2] === 3, follow: a[2] === 1 ? 0 : -1, anim: a[3], left: !!a[4], hp: a[5] || 3, max: 3 + ((this.stage.params || {}).tough || 0), flash: a[6] || 0 }, a[0], a[1], 'r' + i));
      }
      if (Array.isArray(s.vp) && this.vip) {
        const v = moved(this.vip, s.vp[0], s.vp[1], 'v');
        v.hp = s.vp[2]; v.max = s.vp[3]; v.dir = s.vp[4]; v.anim = s.vp[5]; v.flash = s.vp[6]; v.dead = !!s.vp[7]; v.arrived = !!s.vp[8]; v.wp = s.vp[9];
      }
      if (Array.isArray(s.ss)) { this.storm = s.ss[0]; this.stormDir = s.ss[1]; this.stormMax = s.ss[2]; } else this.storm = 0;
      if (Array.isArray(s.wg)) s.wg.forEach((a, i) => {
        const w = this.wagons[i] || (this.wagons[i] = {});
        moved(w, a[0], a[1], 'g' + i);
        w.hp = a[2]; w.max = a[3]; w.dir = a[4]; w.anim = a[5]; w.flash = a[6]; w.dead = !!a[7]; w.escaped = !!a[8]; w.delay = a[9]; w.moving = !!a[10];
      });
      this.flood = Array.isArray(s.fd) ? { phase: s.fd[0], t: s.fd[1], dir: s.fd[2], front: s.fd[3] } : null;
    }

    // Positions of moving things in the last snapshot, so the next one can glide from them
    positions() {
      const m = new Map();
      for (const t of this.tanks) m.set('t' + t.id, [t.nx, t.ny, t.na]);
      for (const b of this.bullets) m.set('b' + b.id, [b.nx, b.ny]);
      for (const b of this.birds) m.set('f' + b.id, [b.nx, b.ny]);
      for (const x of this.missiles) m.set('m' + x.id, [x.nx, x.ny]);
      this.camels.forEach((c, i) => m.set('c' + i, [c.nx, c.ny]));
      this.prisoners.forEach((r, i) => m.set('r' + i, [r.nx, r.ny]));
      if (this.vip) m.set('v', [this.vip.nx, this.vip.ny]);
      this.wagons.forEach((w, i) => m.set('g' + i, [w.nx, w.ny]));
      return m;
    }

    glide(k) {
      const g = o => { if (o.nx == null) return; o.x = o.px + (o.nx - o.px) * k; o.y = o.py + (o.ny - o.py) * k; };
      for (const t of this.tanks) if (t.na != null) t.a = t.pa + wrap(t.na - t.pa) * k;
      this.tanks.forEach(g); this.bullets.forEach(g); this.birds.forEach(g); this.missiles.forEach(g); this.camels.forEach(g); this.prisoners.forEach(g); this.wagons.forEach(g);
      if (this.vip) g(this.vip);
    }

    // ---------- drawing ----------
    render() {
      const g = this.fctx, fx = this.fx;
      if (this.bgDirty) { this.bgctx.putImageData(this.bgImg, 0, 0); this.bgDirty = false; }
      g.globalCompositeOperation = 'source-over';
      g.globalAlpha = 1;
      g.drawImage(this.bg, 0, 0);
      g.drawImage(this.decal, 0, 0);
      if (this.flood && this.floodBand) this.drawFlood(g);
      for (const tw of this.towers) if (tw.dead) g.drawImage(fx.rubble[(tw.x >> 4) & 1], tw.x, tw.y);
      for (const sk of this.skins) {
        if (sk.taken) continue;
        g.drawImage(fx.skin, sk.x + (sk.steal ? ((this.t >> 1) & 1) : 0), sk.y + ((this.t >> 4) & 1));
        if (sk.steal) { g.fillStyle = '#D2412E'; g.fillRect(sk.x + 2, sk.y - 3, Math.round(12 * sk.steal / 50), 2); }
      }
      if (this.chest && !this.chest.found) this.drawChest(g);
      for (const q of this.pearls) if (!q.taken) this.drawPearl(g, q);
      for (const b of this.builds) this.drawBuild(g, b);
      if (this.arena && this.arena.phase === 'build') this.drawBuildSpots(g);
      for (const m of this.mines) g.drawImage(fx.mine[m.t < 40 || (this.t >> 3) & 1 ? 1 : 0], m.x, m.y);
      for (const m of this.traps) {
        // the guardians' own mines: a flat brass disc with a light in their colour, blinking once armed
        g.fillStyle = '#1B140C'; g.fillRect(m.x + 1, m.y + 2, 6, 4); g.fillRect(m.x + 2, m.y + 1, 4, 6);
        g.fillStyle = '#A8823C'; g.fillRect(m.x + 2, m.y + 2, 4, 4);
        g.fillStyle = '#D9B465'; g.fillRect(m.x + 2, m.y + 2, 2, 1);
        g.fillStyle = m.t < 50 ? '#8A8A8A' : (this.t >> 3) & 1 ? '#7DFFB0' : '#1F7A45';
        g.fillRect(m.x + 3, m.y + 3, 2, 2);
      }
      BASES.forEach((b, team) => {
        if (this.duel !== 'flag') return;
        g.fillStyle = team ? 'rgba(74,155,224,0.28)' : 'rgba(63,179,106,0.28)';
        g.fillRect(b.x, b.y, 16, 16);
        g.strokeStyle = team ? '#4A9BE0' : '#3FB36A'; g.lineWidth = 1;
        g.strokeRect(b.x + 0.5, b.y + 0.5, 15, 15);
      });
      for (const s of this.shells) this.drawMarker(g, s);
      for (const d of this.dhows) g.drawImage(fx.dhow, d.x, d.y + Math.round(Math.sin(this.t / 40 + d.y) * 1.2));
      if (this.well) g.drawImage(fx.well[this.well.dead ? 2 : this.well.hp <= this.well.max / 2 ? 1 : 0], this.well.x, this.well.y);
      if (this.well && this.well.flash > 0 && (this.well.flash >> 1) & 1) { g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(this.well.x, this.well.y, 16, 16); }
      for (const tw of this.towers) {
        if (tw.dead) continue;
        g.drawImage(fx.tower[tw.hp <= tw.max / 3 ? 2 : tw.hp <= tw.max * 2 / 3 ? 1 : 0], tw.x, tw.y);
        if (tw.flash > 0 && (tw.flash >> 1) & 1) { g.fillStyle = 'rgba(255,255,255,0.45)'; g.fillRect(tw.x, tw.y, 16, 16); }
      }
      for (const c of this.cages) {
        if (c.open) continue;
        g.drawImage(fx.cage[c.hp <= c.max / 3 ? 2 : c.hp <= c.max * 2 / 3 ? 1 : 0], c.x, c.y);
        if (c.flash > 0 && (c.flash >> 1) & 1) { g.fillStyle = 'rgba(255,255,255,0.45)'; g.fillRect(c.x, c.y, 16, 16); }
      }
      for (const ba of this.barrels) {
        if (ba.dead) continue;
        g.globalAlpha = 0.3; g.fillStyle = '#000'; g.fillRect(ba.x, ba.y + 6, 10, 3); g.globalAlpha = 1;
        g.drawImage(fx.barrel[ba.fuse > 0 && (this.t >> 1) & 1 ? 1 : 0], ba.x - 1 + (ba.fuse > 0 ? (this.t & 1) : 0), ba.y - 3);
      }
      const drop = this.drop;
      if (drop && drop.phase === 1) {
        // where the crate will land
        if ((this.t >> 3) & 1) { g.strokeStyle = '#3FB36A'; g.lineWidth = 1; g.strokeRect(drop.x + 0.5, drop.y + 0.5, 15, 15); }
        const k = drop.t / 150;
        g.globalAlpha = 0.15 + 0.25 * k; g.fillStyle = '#000';
        g.beginPath(); g.ellipse(drop.x + 8, drop.y + 13, 3 + 5 * k, 1.5 + 2 * k, 0, 0, Math.PI * 2); g.fill();
        g.globalAlpha = 1;
      }
      if (drop && drop.phase === 2 && (drop.t < 720 || (drop.t >> 3) & 1)) {
        g.globalAlpha = 0.3; g.fillStyle = '#000'; g.fillRect(drop.x + 2, drop.y + 13, 14, 3); g.globalAlpha = 1;
        g.drawImage(fx.crate[(this.t >> 4) % 6 === 0 ? 1 : 0], drop.x, drop.y + (drop.t < 20 ? -Math.round(Math.sin(drop.t / 20 * Math.PI) * 2) : 0));
      }
      if (this.vip && !this.vip.dead && !this.vip.arrived) this.drawStops(g);
      for (const l of this.lanterns) g.drawImage(fx.lantern, l.x, l.y);
      g.globalAlpha = 0.28;
      for (const t of this.tanks) if (!(t.dig >= 2) && t.btype !== 'sub') { const design = this.designOf(t); this.drawTurned(g, d => S.shadow(design, d), t.a, this.fine(t.x + t.ox) + 1, this.fine(t.y + t.oy) + 2); }
      g.globalAlpha = 1;
      if (this.mission === 'intercept' && this.waypoints && this.state === 'play') {
        // where the loot would leave the field: red arrows at the end of the road
        const [, ey] = this.waypoints[this.waypoints.length - 1];
        if ((this.t >> 3) & 1) {
          g.fillStyle = '#E0442E';
          for (const ox of [194, 200]) for (let i = 0; i < 4; i++) { g.fillRect(ox + i, ey + 4 + i, 2, 1); g.fillRect(ox + i, ey + 11 - i, 2, 1); }
        }
      }
      for (const w of this.wagons) {
        if (w.dead || w.escaped || w.delay > 0 || w.x < -16) continue;
        const x = this.fine(w.x), y = this.fine(w.y), a = this.turned(this.wagons.indexOf(w), w.dir);
        g.globalAlpha = 0.28; this.drawTurned(g, d => S.shadow('wagon', d), a, x + 1, y + 2); g.globalAlpha = 1;
        this.drawTurned(g, d => S.vehicle('wagon', w.flash > 0 && (w.flash >> 1) & 1 ? 'hit' : 'enemy', (w.anim >> 3) & 1, d), a, x, y);
        g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(x + 2, y - 3, 12, 2);
        g.fillStyle = '#FFC94A'; g.fillRect(x + 2, y - 3, Math.max(1, Math.round(12 * w.hp / w.max)), 2);
      }
      for (const c of this.camels) {
        if (c.dead || c.arrived || c.x < -16) continue;
        const img = c.flash > 0 && (c.flash >> 1) & 1 ? fx.camelHurt[c.left ? 1 : 0] : fx.camel[c.left ? 1 : 0][(c.anim >> 3) & 1];
        g.drawImage(img, Math.round(c.x), Math.round(c.y));
      }
      for (const r of this.prisoners) {
        if (r.dead || r.saved) continue;
        const img = r.flash > 0 && (r.flash >> 1) & 1 ? fx.prisoner[2] : fx.prisoner[(r.anim >> 3) & 1];
        if (r.hp < r.max) {
          g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(Math.round(r.x) + 4, Math.round(r.y) + 1, 8, 2);
          g.fillStyle = '#FF6B4A'; g.fillRect(Math.round(r.x) + 4, Math.round(r.y) + 1, Math.max(1, Math.round(8 * r.hp / r.max)), 2);
        }
        if (r.left) { g.save(); g.translate(Math.round(r.x) + 16, Math.round(r.y)); g.scale(-1, 1); g.drawImage(img, 0, 0); g.restore(); }
        else g.drawImage(img, Math.round(r.x), Math.round(r.y));
        // a waiting prisoner waves for help
        if (r.follow < 0 && (this.t >> 4) & 1) { g.fillStyle = '#F2B134'; g.fillRect(Math.round(r.x) + 7, Math.round(r.y) - 4, 2, 2); }
      }
      const v = this.vip;
      if (v && !v.dead && !v.arrived && v.x > -16) {
        const va = this.turned('vip', v.dir), vx = this.fine(v.x), vy = this.fine(v.y);
        g.globalAlpha = 0.28; this.drawTurned(g, d => S.shadow('vip', d), va, vx + 1, vy + 2); g.globalAlpha = 1;
        this.drawTurned(g, d => S.vehicle('vip', v.flash > 0 && (v.flash >> 1) & 1 ? 'hit' : 'vip', (v.anim >> 3) & 1, d), va, vx, vy);
        if (v.hp < v.max) {
          g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(Math.round(v.x) + 2, Math.round(v.y) - 3, 12, 2);
          g.fillStyle = '#5BD17A'; g.fillRect(Math.round(v.x) + 2, Math.round(v.y) - 3, Math.max(1, Math.round(12 * v.hp / v.max)), 2);
        }
      }
      if (this.hill) this.drawHill(g);
      for (const m of this.mirages) this.drawMirage(g, m);
      if (this.train) this.drawTrain(g);
      if (this.region === 'brass' && this.state === 'play') for (const pl of this.players) if (pl.tank && !pl.ai) this.drawBank(g, pl.tank);
      for (const t of this.tanks) this.drawTank(g, t);
      if (this.boss && this.boss.btype === 'titan' && this.boss.aimT > 0 && !this.boss.dead) this.drawBeams(g, this.boss);
      if (this.carpet) this.drawCarpet(g, this.carpet);
      if (this.bolts.length) this.drawBolts(g);
      for (const f of this.flags) {
        const frame = (this.t >> 4) & 1, carried = f.carrier >= 0;
        g.drawImage(fx.flags[f.team][frame], Math.round(f.x) + (carried ? 6 : 0), Math.round(f.y) - (carried ? 9 : 0));
      }
      for (const b of this.bullets) {
        const x = this.fine(b.x), y = this.fine(b.y);
        g.fillStyle = '#1B140C';
        g.fillRect(x - 2, y - 2, 4, 4);
        g.fillStyle = b.team === 'p' ? '#FFE27A' : '#FF6B4A';
        g.fillRect(x - 1, y - 1, 2, 2);
      }
      for (const m of this.missiles) this.drawMissile(g, m);
      for (const b of this.builds) if (b.shot > 0) this.drawTracer(g, b);
      g.drawImage(this.trees, 0, 0);
      if (this.chest && this.chest.found) this.drawChest(g);
      for (const s of this.shells) this.drawShell(g, s);
      for (const s of this.spawns) {
        const img = fx.devil[Math.floor(s.t / 4) % 4], n = s.big ? 32 : 16;
        g.drawImage(img, s.x, s.y, n, n);
      }
      if (this.powerup && (this.powerup.t < 900 || (this.powerup.t >> 3) % 2)) g.drawImage(fx.powerups[this.powerup.type], this.powerup.x, this.powerup.y);
      for (const e of this.effects) {
        let img;
        if (e.kind === 'small') img = fx.boomSmall[Math.min(2, Math.floor(e.t / 4))];
        else if (e.kind === 'dust') img = fx.dust[Math.min(2, Math.floor(e.t / 4))];
        else {
          const seq = [0, 1, 2, 3, 4, 3, 2], f = seq[Math.min(seq.length - 1, Math.floor(e.t / 5))];
          img = f < 3 ? fx.boomSmall[f] : fx.boomBig[f - 3];
        }
        const sc = e.scale || 1;
        g.drawImage(img, Math.round(e.x - img.width * sc / 2), Math.round(e.y - img.height * sc / 2), img.width * sc, img.height * sc);
      }
      for (const b of this.birds) this.drawBird(g, b);
      if (drop && drop.phase === 1) {
        const k = drop.t / 150, h = Math.round(46 * (1 - k)), sway = Math.round(Math.sin(drop.t / 14) * 2 * (1 - k));
        g.drawImage(fx.chute, drop.x - 2 + sway, drop.y - h - 13);
        g.drawImage(fx.crate[0], drop.x + sway, drop.y - h);
      }
      if (drop && drop.plane) {
        const py = drop.y - 8, px = Math.round(drop.px);
        g.save();
        if (drop.pdir < 0) { g.translate(FIELD, 0); g.scale(-1, 1); }
        const x = drop.pdir < 0 ? FIELD - px - 40 : px;
        g.globalAlpha = 0.22; g.drawImage(fx.planeShadow, x + (drop.pdir < 0 ? -10 : 10), py + 18); g.globalAlpha = 1;
        g.drawImage(fx.plane[(this.t >> 1) & 1], x, py);
        g.restore();
      }
      this.drawSky(g);
      this.drawStorm(g);
      return this.frame;
    }

    // A player's colours: the souq's paint when they bought one, otherwise their seat colour
    paletteOf(pid) {
      const paint = this.paints && this.paints[pid];
      return paint && S.SKINS[paint] ? 'sk_' + paint : PALETTES[pid] || 'p1';
    }

    designOf(t) {
      if (t.team === 'p') { const pl = this.players[t.pid], v = (pl && pl.veh) || 'guard', lvl = pl ? pl.level : 0; return v === 'guard' ? PLAYER[lvl].design : VEHICLES[v].icon + lvl; }
      return this.specOf(t).design;
    }

    drawPearl(g, q) {
      const x = q.x, y = q.y;
      g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(x + 1, y + 8, 9, 2);
      g.fillStyle = '#6E4A5A'; g.fillRect(x, y + 3, 10, 5); g.fillRect(x + 1, y + 1, 8, 8);
      g.fillStyle = '#E8B7C4'; g.fillRect(x + 1, y + 2, 8, 3); g.fillRect(x + 2, y + 1, 6, 1);
      g.fillStyle = '#C98CA0'; g.fillRect(x + 1, y + 6, 8, 2); for (let i = 2; i < 9; i += 2) g.fillRect(x + i, y + 1, 1, 3);
      g.fillStyle = '#FFFFFF'; g.fillRect(x + 4, y + 3, 3, 3);
      g.fillStyle = '#DDE8FF'; g.fillRect(x + 6, y + 5, 1, 1);
      if (((this.t + x * 7) >> 3) % 9 === 0) { g.fillStyle = '#FFFFFF'; g.fillRect(x + 5, y, 1, 7); g.fillRect(x + 2, y + 3, 7, 1); }
    }

    // A wall of cut stone, or a gun in a ring of sandbags with a stripe in its builder's colour
    drawBuild(g, b) {
      const { x, y } = b, lit = b.flash > 0 && (b.flash >> 1) & 1;
      g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(x + 2, y + 3, 16, 15);
      if (b.type === 'wall') {
        g.fillStyle = '#4A4136'; g.fillRect(x, y, 16, 16);
        for (let row = 0; row < 4; row++) for (let i = -1; i < 3; i++) {
          const bx = Math.max(0, i * 8 + (row & 1 ? 4 : 0) + 1), w = Math.min(15, i * 8 + (row & 1 ? 4 : 0) + 8) - bx;
          if (w <= 0) continue;
          g.fillStyle = (row + i) & 1 ? '#C9B48E' : '#B8A27A'; g.fillRect(x + bx, y + row * 4 + 1, w, 3);
          g.fillStyle = '#E6D6B4'; g.fillRect(x + bx, y + row * 4 + 1, w, 1);
        }
        const hurt = 1 - b.hp / b.max;
        g.fillStyle = '#2E271E';
        if (hurt > 0.3) { g.fillRect(x + 4, y + 2, 1, 4); g.fillRect(x + 5, y + 6, 1, 3); g.fillRect(x + 6, y + 8, 2, 1); }
        if (hurt > 0.6) { g.fillRect(x + 10, y + 5, 1, 5); g.fillRect(x + 11, y + 9, 3, 1); g.fillRect(x + 12, y + 10, 1, 4); g.fillRect(x, y + 12, 4, 4); }
      } else {
        for (let i = 0; i < 10; i++) {
          const a = i / 10 * Math.PI * 2, sx = Math.round(x + 8 + Math.cos(a) * 6), sy = Math.round(y + 8 + Math.sin(a) * 6);
          g.fillStyle = '#5E4A2E'; g.fillRect(sx - 2, sy - 2, 5, 4);
          g.fillStyle = i & 1 ? '#D8BE8A' : '#C8AC74'; g.fillRect(sx - 1, sy - 1, 3, 2);
        }
        g.fillStyle = '#3A3E46'; g.fillRect(x + 4, y + 4, 8, 8);
        g.save();
        g.translate(x + 8, y + 8); g.rotate(b.a);
        const k = b.shot > 4 ? -2 : 0;
        g.fillStyle = '#1B140C'; g.fillRect(k, -2, 11, 4);
        g.fillStyle = '#9AA0AA'; g.fillRect(k, -1, 10, 2);
        g.fillStyle = '#1B140C'; g.fillRect(-4, -4, 8, 8);
        g.fillStyle = HILL_COLORS[b.pid] || HILL_COLORS[0]; g.fillRect(-3, -3, 6, 6);
        g.fillStyle = 'rgba(255,255,255,0.45)'; g.fillRect(-3, -3, 6, 1);
        g.restore();
      }
      if (lit) { g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(x, y, 16, 16); }
      if (b.hp < b.max) {
        g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(x + 2, y - 3, 12, 2);
        g.fillStyle = '#7CD6FF'; g.fillRect(x + 2, y - 3, Math.max(1, Math.round(12 * b.hp / b.max)), 2);
      }
    }
    drawTracer(g, b) {
      const x0 = b.x + 8 + Math.cos(b.a) * 10, y0 = b.y + 8 + Math.sin(b.a) * 10;
      g.globalAlpha = b.shot / 7;
      g.strokeStyle = '#FFE9A8'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(b.tx, b.ty); g.stroke();
      g.fillStyle = '#FFFFFF'; g.fillRect(Math.round(x0) - 1, Math.round(y0) - 1, 3, 3);
      g.globalAlpha = 1;
    }
    // Between waves: a frame ahead of each car shows where a piece would stand
    drawBuildSpots(g) {
      for (const pl of this.players) {
        if (!pl.tank || (this.arena.ready || [])[pl.pid]) continue;
        const s = this.buildSpot(pl.tank), old = this.builds.find(b => Math.abs(b.x - s.x) < 8 && Math.abs(b.y - s.y) < 8), ok = !!old || this.canBuild(s.x, s.y), d = (this.t >> 3) & 1;
        g.globalAlpha = 0.25; g.fillStyle = ok ? '#7CF29A' : '#FF6B4A'; g.fillRect(s.x, s.y, 16, 16);
        g.globalAlpha = 1; g.fillStyle = ok ? '#BFF7CE' : '#FF9A80';
        for (const [cx, cy, sx, sy] of [[s.x - d, s.y - d, 1, 1], [s.x + 15 + d, s.y - d, -1, 1], [s.x - d, s.y + 15 + d, 1, -1], [s.x + 15 + d, s.y + 15 + d, -1, -1]]) {
          g.fillRect(sx > 0 ? cx : cx - 4, cy, 5, 1); g.fillRect(cx, sy > 0 ? cy : cy - 4, 1, 5);
        }
      }
    }

    // The submarine under water: a dark shape with her periscope up, then rings of bubbles where she will surface
    drawDeep(g, t) {
      const x = Math.round(t.x), y = Math.round(t.y), cx = x + 16, cy = y + 16;
      if (t.dig === 2) {
        g.globalAlpha = 0.34;
        g.drawImage(S.shadow('sub', t.dir), x, y);
        g.globalAlpha = 1;
        const bob = (this.t >> 4) & 1;
        g.fillStyle = '#12303A'; g.fillRect(cx - 1, cy - 5 + bob, 3, 5); g.fillRect(cx - 1, cy - 6 + bob, 4, 2);
        g.fillStyle = '#FF6B4A'; g.fillRect(cx + 2, cy - 6 + bob, 1, 1);
        g.fillStyle = 'rgba(235,255,255,0.75)'; g.fillRect(cx - 4 + bob, cy + bob, 8, 1);
        return;
      }
      const k = Math.max(0, 1 - (t.digT || 0) / (t.digMax || 65));
      g.globalAlpha = 0.35 + 0.45 * k;
      g.drawImage(S.shadow('sub', t.dir), x, y);
      g.globalAlpha = 1;
      g.strokeStyle = (this.t >> 2) & 1 ? '#E0442E' : '#FFFFFF'; g.lineWidth = 1;
      g.beginPath(); g.arc(cx, cy, 9 + ((this.t >> 1) % 8), 0, Math.PI * 2); g.stroke();
      for (let i = 0; i < 12; i++) {
        const a = i * 2.4, q = ((this.t + i * 9) % 30) / 30, d = 3 + ((i * 5) % 11);
        g.fillStyle = i & 1 ? '#FFFFFF' : '#C9F6FA';
        const s = q < 0.7 ? 2 : 1;
        g.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d - q * 5), s, s);
      }
    }
    drawTorpedo(g, s) {
      const k = s.t / s.dur, x = Math.round(s.sx + (s.tx - s.sx) * k), d = s.tx > s.sx ? 1 : -1, y = Math.round(s.sy);
      for (let i = 1; i < 11; i++) {
        const wx = x - d * i * 4;
        if ((wx - s.sx) * d < 0) break;
        g.globalAlpha = 0.8 * (1 - i / 11); g.fillStyle = '#EFFFFF';
        g.fillRect(wx, y - 1 - (i >> 1), 3, 1); g.fillRect(wx, y + 1 + (i >> 1), 3, 1);
      }
      g.globalAlpha = 1;
      g.fillStyle = '#12303A'; g.fillRect(x - 5, y - 2, 10, 4);
      g.fillStyle = '#5E6E78'; g.fillRect(x - 4, y - 1, 8, 2);
      g.fillStyle = '#E0442E'; g.fillRect(d > 0 ? x + 3 : x - 5, y - 1, 2, 2);
      // the bridge it is running for flashes red
      if ((this.t >> 3) & 1) { g.strokeStyle = '#E0442E'; g.lineWidth = 1; g.strokeRect(s.tx - 9.5, s.ty - 17.5, 19, 35); }
    }

    // A vehicle or its shadow, turned to any heading; the four old directions keep their hand-made pixels
    drawTurned(g, pic, a, x, y) {
      for (let d = 0; d < 4; d++) if (Math.abs(wrap(a - ANG[d])) < 0.012) { g.drawImage(pic(d), x, y); return; }
      const img = pic(0), h = img.width / 2;
      g.save();
      g.translate(x + h, y + h);
      g.rotate(a + Math.PI / 2);
      g.drawImage(img, -h, -h);
      g.restore();
    }
    // The heading to draw something that only knows four directions at, swinging round when it turns
    turned(key, dir) {
      const was = this.turns.get(key), a = was == null ? ANG[dir] : toward(was, ANG[dir], 0.16);
      this.turns.set(key, a);
      return a;
    }
    fine(v) { return Math.round(v * this.detail) / this.detail; }

    drawTank(g, t) {
      if (t.btype === 'sub' && t.dig >= 2) return this.drawDeep(g, t);
      if (t.dig >= 2) return this.drawTunnel(g, t);
      const fx = this.fx, design = this.designOf(t);
      let pal = t.team === 'p' ? this.paletteOf(t.pid) : t.kind < 0 ? this.specOf(t).pal : 'enemy';
      if (t.team === 'e' && t.bonus && (this.t >> 3) & 1) pal = 'bonus';
      if (t.flash > 0 && (t.flash >> 1) & 1) pal = 'hit';
      if (t.stun > 0 && (this.t >> 2) & 1) pal = 'stun';
      if (t.link) {
        // the mechanic's welding arc
        const o = this.tanks.find(q => q.id === t.link);
        if (o) {
          const x0 = t.x + 8, y0 = t.y + 8, dx = o.x + 8 - x0, dy = o.y + 8 - y0, n = Math.max(1, Math.round(Math.hypot(dx, dy) / 2));
          for (let k = 0; k <= n; k++) { const w = Math.sin(k * 1.9 + this.t * 0.7) * 1.6; g.fillStyle = (k + (this.t >> 1)) % 3 ? 'rgba(110,235,205,0.85)' : '#F2FFFB'; g.fillRect(this.fine(x0 + dx * k / n - dy / n * w * 0.4), this.fine(y0 + dy * k / n + dx / n * w * 0.4), 1, 1); }
        }
      }
      // a boss winding up for a charge shakes before it goes
      const shake = t.windup > 0 || t.rage > 0 ? ((this.t >> 1) & 1) * 2 - 1 : 0;
      const kick = t.recoil > 3 ? 1 : 0;
      const [hx, hy] = unit(t.a), x = this.fine(t.x + t.ox - hx * kick) + shake, y = this.fine(t.y + t.oy - hy * kick) + (t.sink > 0 ? 1 : 0);
      const el = t.elite && ELITES[t.elite];
      if (el) {
        // an elite's aura: brackets at its corners, pulsing in its colour; the kamikaze blinks faster
        const on = t.elite === 'bomber' ? (this.t >> 2) & 1 : 1;
        g.globalAlpha = (t.faded ? 0.25 : 0.55 + 0.45 * Math.sin(this.t * 0.2)) * (on ? 1 : 0.4);
        g.fillStyle = el.color;
        const a = x - 2, b = y - 2, e2 = t.size + 3;
        for (const [cx, cy, sx, sy] of [[a, b, 1, 1], [a + e2, b, -1, 1], [a, b + e2, 1, -1], [a + e2, b + e2, -1, -1]]) {
          g.fillRect(sx > 0 ? cx : cx - 3, cy, 4, 1); g.fillRect(cx, sy > 0 ? cy : cy - 3, 1, 4);
        }
        g.globalAlpha = 1;
      }
      if (t.elite === 'ghost') {
        const gt = t.ghostT || 0, fade = 16;
        g.globalAlpha = gt < GHOST_OFF - fade ? 1 : gt < GHOST_OFF ? 1 - 0.82 * (gt - GHOST_OFF + fade) / fade : gt < GHOST_CYCLE - fade ? 0.18 + 0.06 * ((this.t >> 2) & 1) : 0.18 + 0.82 * (gt - GHOST_CYCLE + fade) / fade;
      }
      if (t.aimT > 0 && t.btype !== 'titan') {
        // taking aim: a red line grows out of the gun, so there is time to dodge
        const far = t.kind >= 0 && ENEMY[t.kind].sniper;
        g.fillStyle = far && t.aimT <= SNIPE_LOCK ? '#FFF0B0' : (this.t >> 1) & 1 ? (far ? 'rgba(255,60,40,0.95)' : 'rgba(255,70,50,0.75)') : far ? 'rgba(255,120,90,0.8)' : 'rgba(255,150,110,0.5)';
        let reach = 46;
        if (far) for (reach = 10; reach < 210; reach += 4) { const c = this.cellAt(x + 8 + hx * reach, y + 8 + hy * reach); if (c === MUD || c === STONE || glass(c)) break; }
        for (let k = 10; k < reach; k += far ? 3 : 5) g.fillRect(this.fine(x + 8 + hx * k) - 0.5, this.fine(y + 8 + hy * k) - 0.5, far ? 1.35 : 1, far ? 1.35 : 1);
      }
      const paint = el && t.elite === 'gold' && pal === 'enemy' ? 'gold' : pal, step = (t.anim >> 2) & 1;
      this.drawTurned(g, d => S.vehicle(design, paint, step, d), t.a, x, y);
      if (t.btype === 'titan' && t.phase < 3) this.drawPlates(g, t, x, y);
      g.globalAlpha = 1;
      if (t.shield > 0) g.drawImage((t.size === 32 ? fx.shieldBig : fx.shield)[(this.t >> 1) & 1], x, y);
      if (t.team === 'e' && this.whirl > 0) g.drawImage(fx.swirl[(this.t >> 2) & 3], x + (t.size - 16) / 2, y + (t.size - 16) / 2);
      if (t.sink > 0) g.drawImage(fx.dust[(this.t >> 3) % 3], x, y + 4);
      if (t.dig === 1) {
        // boring down: the sand closes over it
        const k = 1 - (t.digT || 0) / 45;
        g.globalAlpha = Math.min(1, k * 1.1);
        g.fillStyle = t.btype === 'sub' ? '#2FB7C4' : '#A57D52';
        g.beginPath(); g.ellipse(x + 16, y + 16, 6 + 12 * k, 6 + 12 * k, 0, 0, Math.PI * 2); g.fill();
        g.globalAlpha = 1;
      }
      // Small health bar once a multi-hit vehicle is damaged
      if (t.max > 1 && t.hp < t.max && t.kind >= 0) {
        g.fillStyle = 'rgba(0,0,0,0.6)';
        g.fillRect(x + 2, y - 3, t.size - 4, 2);
        g.fillStyle = t.team === 'p' ? '#5BD17A' : '#FF6B4A';
        g.fillRect(x + 2, y - 3, Math.max(1, Math.round((t.size - 4) * t.hp / t.max)), 2);
      }
    }

    // The driller under the sand: a moving hump of earth, then cracks and a red ring where it will break out
    drawTunnel(g, t) {
      const x = Math.round(t.x), y = Math.round(t.y), cx = x + 16, cy = y + 16, j = (this.t >> 1) & 1;
      if (t.dig === 2) {
        g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(cx - 13, cy - 2, 28, 10);
        g.fillStyle = '#4A3320'; g.fillRect(cx - 13 + j, cy - 6, 26, 11); g.fillRect(cx - 9 + j, cy - 10, 18, 5);
        g.fillStyle = '#8A6440'; g.fillRect(cx - 12 + j, cy - 5, 24, 9); g.fillRect(cx - 8 + j, cy - 9, 16, 5);
        g.fillStyle = '#B48A5E'; g.fillRect(cx - 7 + j, cy - 8, 11, 2); g.fillRect(cx - 10 + j, cy - 4, 7, 2);
        g.fillStyle = '#5E4128';
        for (let i = 0; i < 4; i++) g.fillRect(cx - 8 + ((i * 7 + (this.t >> 2)) % 17) + j, cy - 2 + (i & 1) * 2, 2, 1);
        return;
      }
      const k = Math.max(0, 1 - (t.digT || 0) / (t.digMax || Math.round(60 / this.diff.eSpeed)));
      g.strokeStyle = (this.t >> 2) & 1 ? '#E0442E' : '#FFB04A'; g.lineWidth = 1;
      g.beginPath(); g.arc(cx, cy, 15 + (1 - k) * 4, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#4A3320';
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4 + 0.3, len = 3 + k * 11;
        for (let r = 2; r < len; r += 1.5) g.fillRect(Math.round(cx + Math.cos(a + r * 0.05) * r), Math.round(cy + Math.sin(a + r * 0.05) * r), 1, 1);
      }
      g.fillStyle = '#8A6440'; g.fillRect(cx - 3 - j, cy - 3, 6, 6);
    }

    // A flash flood: a warning on the banks, then a brown torrent racing down the riverbed, then it drains away
    drawFlood(g) {
      const f = this.flood, b = this.floodBand, y0 = b.y0, h = b.y1 - b.y0, t = this.t;
      if (f.phase === 1) {
        const k = f.t / 150;
        g.fillStyle = 'rgba(50,34,18,' + (0.06 + 0.14 * k).toFixed(3) + ')';
        g.fillRect(0, y0, FIELD, h);
        g.fillStyle = 'rgba(110,84,52,0.85)';
        for (let i = 0; i < 4; i++) {
          const l = Math.round(10 + 40 * k) + ((i * 13 + (t >> 1)) % 9), yy = y0 + 5 + i * 7;
          g.fillRect(f.dir > 0 ? 0 : FIELD - l, yy, l, 2);
        }
        if ((t >> 3) & 1) {
          g.fillStyle = '#E0442E';
          for (let x = 6; x < FIELD; x += 26) { g.fillRect(x, y0 - 2, 7, 2); g.fillRect(x, y0 + h, 7, 2); }
          // arrows pointing the way the water will run
          g.fillStyle = 'rgba(255,240,220,0.8)';
          for (let x = 20; x < FIELD; x += 52) for (let i = 0; i < 4; i++) {
            const ax = f.dir > 0 ? x + i : x + 3 - i;
            g.fillRect(ax, y0 + 12 + i, 1, 1); g.fillRect(ax, y0 + 19 - i, 1, 1);
          }
        }
        return;
      }
      const fade = f.phase === 3 ? Math.max(0, 1 - f.t / 90) : 1;
      const x0 = f.phase === 3 || f.dir > 0 ? 0 : Math.max(0, FIELD - f.front), x1 = f.phase === 3 || f.dir < 0 ? FIELD : Math.min(FIELD, f.front);
      if (x1 <= x0) return;
      g.globalAlpha = 0.9 * fade;
      g.fillStyle = '#7A5A38'; g.fillRect(x0, y0, x1 - x0, h);
      g.fillStyle = '#A1825A';
      for (let row = 1; row < h - 1; row += 4) {
        const off = (((t * 2 * f.dir + row * 17) % 24) + 24) % 24;
        for (let x = x0 - 24 + off; x < x1; x += 24) if (x + 9 > x0) g.fillRect(Math.max(x0, x), y0 + row, Math.min(9, x1 - Math.max(x0, x)), 1);
      }
      g.fillStyle = '#C9B08A';
      for (let row = 3; row < h - 1; row += 8) {
        const off = (((t * 3 * f.dir + row * 29) % 40) + 40) % 40;
        for (let x = x0 - 40 + off; x < x1; x += 40) if (x + 5 > x0) g.fillRect(Math.max(x0, x), y0 + row, Math.min(5, x1 - Math.max(x0, x)), 1);
      }
      // foam where the water meets the banks, and at the racing front
      g.fillStyle = '#EFE4D0';
      for (let x = x0; x < x1; x += 2) {
        const w = Math.sin(x * 0.4 + t * 0.3 * f.dir);
        if (w > -0.2) g.fillRect(x, y0, 2, 1);
        if (w < 0.2) g.fillRect(x, y0 + h - 1, 2, 1);
      }
      if (f.phase === 2 && f.front < FIELD + 24) {
        const fx = f.dir > 0 ? x1 : x0;
        for (let yy = y0; yy < y0 + h; yy += 2) {
          const jag = Math.round(Math.sin(yy * 0.7 + t * 0.5) * 2 + 2);
          g.fillRect(f.dir > 0 ? fx - 3 - jag : fx + jag, yy, 3, 2);
        }
      }
      g.globalAlpha = 1;
    }

    // The checkpoints still ahead on Salem's rounds: small green rings on the road
    // The spring at the heart of the arena: a pool ringed with stones that glow in the holder's colour
    drawHill(g) {
      const h = this.hill, cx = HILL.x, cy = HILL.y, pulse = (this.t >> 3) & 1;
      const col = h.contested ? (pulse ? '#FFFFFF' : '#FF6B4A') : h.holder >= 0 ? HILL_COLORS[h.holder] : '#F2E3BE';
      g.fillStyle = 'rgba(0,0,0,0.12)';
      g.beginPath(); g.arc(cx, cy, HILL.r, 0, Math.PI * 2); g.fill();
      for (let i = 0; i < 24; i++) {
        const a = i / 24 * Math.PI * 2 + this.t * (h.holder >= 0 ? 0.01 : 0.002);
        g.fillStyle = i % 2 ? col : '#3A2A18';
        g.fillRect(Math.round(cx + Math.cos(a) * HILL.r) - 1, Math.round(cy + Math.sin(a) * HILL.r) - 1, 3, 3);
      }
      g.fillStyle = '#5E4A30'; g.beginPath(); g.arc(cx, cy, 8, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#2E86A8'; g.beginPath(); g.arc(cx, cy, 6, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#9FE1F2'; g.fillRect(cx - 3 + ((this.t >> 4) & 3), cy - 2, 2, 1);
    }

    drawStops(g) {
      const pulse = (this.t >> 3) & 3;
      g.strokeStyle = '#1F8A55'; g.lineWidth = 1;
      for (const i of this.stops) {
        if (i < this.vip.wp || !this.waypoints[i]) continue;
        const [x, y] = this.waypoints[i];
        g.strokeRect(x + 3.5 - pulse / 2, y + 3.5 - pulse / 2, 9 + pulse, 9 + pulse);
      }
    }

    // Sand hangs in the air: only a circle around each guardian stays clear, and streaks blow with the wind
    drawStorm(g) {
      if (!(this.storm > 0)) return;
      const k = Math.max(0, Math.min(1, (this.stormMax - this.storm) / 60, this.storm / 60));
      const d = this.darkctx;
      d.globalCompositeOperation = 'source-over';
      d.clearRect(0, 0, FIELD, FIELD);
      d.fillStyle = 'rgba(204,158,92,' + (0.74 * k).toFixed(3) + ')';
      d.fillRect(0, 0, FIELD, FIELD);
      d.globalCompositeOperation = 'destination-out';
      const clear = (x, y, r) => {
        const grad = d.createRadialGradient(x, y, r * 0.35, x, y, r);
        grad.addColorStop(0, 'rgba(0,0,0,1)'); grad.addColorStop(1, 'rgba(0,0,0,0)');
        d.fillStyle = grad; d.fillRect(x - r, y - r, r * 2, r * 2);
      };
      for (const pl of this.players) if (pl.tank) clear(pl.tank.x + 8, pl.tank.y + 8, 46);
      if (this.vip && !this.vip.dead) clear(this.vip.x + 8, this.vip.y + 8, 26);
      if (this.well) clear(this.well.x + 8, this.well.y + 8, 22);
      d.globalCompositeOperation = 'source-over';
      g.drawImage(this.dark, 0, 0);
      g.fillStyle = 'rgba(255,236,200,' + (0.6 * k).toFixed(3) + ')';
      const sign = this.stormDir === 1 ? 1 : -1;
      for (let i = 0; i < 48; i++) {
        const y = (i * 37 + (i * i) % 23) % FIELD, len = 5 + (i % 4) * 2;
        let x = (i * 53 + this.t * (2 + (i % 5))) % (FIELD + 40) - 20;
        if (sign < 0) x = FIELD - x;
        g.fillRect(Math.round(x), y, len, 1);
      }
    }

    drawMarker(g, s) {
      if (s.torp) return this.drawTorpedo(g, s);
      if ((this.t >> 2) & 1) return;
      g.strokeStyle = s.pid != null ? '#F2B134' : '#D2412E';
      g.lineWidth = 1;
      g.beginPath();
      g.arc(Math.round(s.tx) + 0.5, Math.round(s.ty) + 0.5, 5 + (s.t % 20) / 10, 0, Math.PI * 2);
      g.stroke();
    }

    drawShell(g, s) {
      if (s.torp) return;
      const k = s.t / s.dur, x = s.sx + (s.tx - s.sx) * k, y = s.sy + (s.ty - s.sy) * k, h = Math.sin(k * Math.PI) * 34;
      g.fillStyle = 'rgba(0,0,0,0.3)';
      g.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 2);
      if (s.rock) {
        g.fillStyle = '#1B140C';
        g.fillRect(Math.round(x) - 3, Math.round(y - h) - 3, 7, 7);
        g.fillStyle = '#8E8A82';
        g.fillRect(Math.round(x) - 2, Math.round(y - h) - 2, 5, 5);
        g.fillStyle = '#C9C2B4';
        g.fillRect(Math.round(x) - 2, Math.round(y - h) - 2, 2, 2);
        return;
      }
      g.fillStyle = '#1B140C';
      g.fillRect(Math.round(x) - 2, Math.round(y - h) - 2, 4, 4);
      g.fillStyle = s.pid != null ? '#FFE27A' : '#8A8A8A';
      g.fillRect(Math.round(x) - 1, Math.round(y - h) - 1, s.pid != null ? 2 : 1, s.pid != null ? 2 : 1);
    }

    drawMissile(g, m) {
      g.save();
      g.translate(Math.round(m.x), Math.round(m.y));
      g.rotate(m.a);
      g.fillStyle = '#1B140C'; g.fillRect(-5, -2, 9, 4);
      g.fillStyle = '#E8E2D6'; g.fillRect(-4, -1, 6, 2);
      g.fillStyle = '#D2412E'; g.fillRect(2, -1, 2, 2);
      g.fillStyle = '#5E5A52'; g.fillRect(-5, -3, 2, 1); g.fillRect(-5, 2, 2, 1);
      g.fillStyle = (this.t & 2) ? '#FFE27A' : '#FF8A2A'; g.fillRect(-7, -1, 2, 2);
      g.restore();
    }

    drawBird(g, b) {
      const img = this.fx.falcon[(b.t >> 2) & 1];
      g.save();
      g.globalAlpha = 0.25;
      g.translate(Math.round(b.x) + 3, Math.round(b.y) + 9);
      g.rotate(b.angle + Math.PI / 2);
      g.filter = 'brightness(0)';
      g.drawImage(img, -8, -8);
      g.restore();
      g.save();
      g.translate(Math.round(b.x), Math.round(b.y));
      g.rotate(b.angle + Math.PI / 2);
      g.drawImage(img, -8, -8);
      g.restore();
    }

    // Time of day: dawn and dusk tint the scene; at night only lights cut through the dark
    // Shadows of clouds passing slowly over the field by day
    drawClouds(g) {
      const c = cloudShade();
      for (let k = 0; k < 2; k++) {
        const w = 150 + k * 40, span = FIELD + w * 2, x = ((this.t * (0.09 + k * 0.035) + k * 330 + (this.stage && this.stage.n || 0) * 71) % span) - w, y = -30 + k * 105 + Math.sin(this.t / 900 + k) * 14;
        g.globalAlpha = 0.13;
        g.drawImage(c, x, y, w, w * 0.62);
      }
      g.globalAlpha = 1;
    }
    drawSky(g) {
      if (this.time !== 'night' && this.region !== 'harra' && !(this.storm > 0) && !(this.rain > 0)) this.drawClouds(g);
      if (this.rain > 0 && this.time !== 'night') { g.fillStyle = 'rgba(20,30,60,0.22)'; g.fillRect(0, 0, FIELD, FIELD); }
      if (TINT[this.time]) {
        g.globalCompositeOperation = 'multiply';
        g.fillStyle = TINT[this.time][0];
        g.fillRect(0, 0, FIELD, FIELD);
        g.globalCompositeOperation = 'source-over';
        g.fillStyle = TINT[this.time][1];
        g.fillRect(0, 0, FIELD, FIELD);
        return;
      }
      if (this.time !== 'night') return;
      const d = this.darkctx;
      let alpha = 0.86 * (1 - 0.85 * Math.min(1, this.flashT / 8));
      if (this.mission === 'survive' && this.timerMax) {
        const left = this.timer / this.timerMax;
        if (left < 0.25) alpha = 0.2 + 0.66 * (left / 0.25);
      }
      if (this.state === 'won' || this.state === 'ended') alpha = 0.2;
      d.globalCompositeOperation = 'source-over';
      d.clearRect(0, 0, FIELD, FIELD);
      d.fillStyle = 'rgba(6,10,28,' + alpha.toFixed(3) + ')';
      d.fillRect(0, 0, FIELD, FIELD);
      d.globalCompositeOperation = 'destination-out';
      const light = (x, y, r) => {
        const grad = d.createRadialGradient(x, y, r * 0.2, x, y, r);
        grad.addColorStop(0, 'rgba(0,0,0,1)');
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        d.fillStyle = grad;
        d.fillRect(x - r, y - r, r * 2, r * 2);
      };
      const beams = [];
      for (const pl of this.players) {
        const t = pl.tank;
        if (!t) { this.lampA[pl.pid] = null; continue; }
        light(t.x + 8, t.y + 8, pl.lights ? 34 : 24);
        // the beam swings round after the car instead of jumping
        const want = t.a, was = this.lampA[pl.pid];
        this.lampA[pl.pid] = was == null ? want : was + Math.atan2(Math.sin(want - was), Math.cos(want - was)) * 0.22;
        if (pl.lights) beams.push(this.beam(t.x + 8, t.y + 8, this.lampA[pl.pid]));
      }
      for (const b of beams) for (const [wide, k] of [[b.wide, 0.55], [b.core, 0.9]]) {
        const grad = d.createRadialGradient(b.x, b.y, 4, b.x, b.y, 104);
        grad.addColorStop(0, 'rgba(0,0,0,' + k + ')'); grad.addColorStop(0.55, 'rgba(0,0,0,' + k * 0.8 + ')'); grad.addColorStop(1, 'rgba(0,0,0,0)');
        d.fillStyle = grad;
        d.beginPath(); d.moveTo(b.x, b.y); for (const [px, py] of wide) d.lineTo(px, py); d.closePath(); d.fill();
      }
      // the gang's own small lamps
      for (const e of this.tanks) if (e.team === 'e' && !e.faded && !(e.dig >= 2)) light(e.x + e.size / 2 + Math.cos(e.a) * e.size / 2, e.y + e.size / 2 + Math.sin(e.a) * e.size / 2, 9);
      for (const b of this.builds) light(b.x + 8, b.y + 8, 16);
      for (const q of this.pearls) if (!q.taken) light(q.x + 5, q.y + 5, 9);
      if (this.chest && (this.glinting() || this.chest.found || this.chest.dig)) light(this.chest.x + 8, this.chest.y + 8, 11);
      for (const l of this.lanterns) light(l.x + 5, l.y + 5, 30 + Math.sin(this.t / 7 + l.x) * 2);
      if (this.well) light(this.well.x + 8, this.well.y + 8, 22);
      for (const e of this.effects) if (e.light || e.kind === 'big') light(e.x, e.y, 30 * (1 - e.t / 35));
      for (const b of this.bullets) if (b.age < 6) light(b.x, b.y, 14);
      for (const s of this.shells) light(s.tx, s.ty, 9);
      for (const b of this.birds) light(b.x, b.y, 16);
      if (this.powerup) light(this.powerup.x + 8, this.powerup.y + 8, 14);
      d.globalCompositeOperation = 'source-over';
      g.drawImage(this.dark, 0, 0);
      // a little warmth in the beams
      for (const b of beams) {
        const grad = g.createRadialGradient(b.x, b.y, 4, b.x, b.y, 96);
        grad.addColorStop(0, 'rgba(255,226,150,0.2)'); grad.addColorStop(1, 'rgba(255,226,150,0)');
        g.fillStyle = grad;
        g.beginPath(); g.moveTo(b.x, b.y); for (const [px, py] of b.core) g.lineTo(px, py); g.closePath(); g.fill();
      }
    }

    // The headlight beam: rays fanned out ahead, each stopping a little way into the first wall it meets
    beam(x, y, a) {
      const cast = half => {
        const pts = [];
        for (let i = 0; i <= 16; i++) {
          const q = a + (i / 8 - 1) * half, cx = Math.cos(q), cy = Math.sin(q);
          let r = 10;
          for (; r < 104; r += 3) { const c = this.cellAt(x + cx * r, y + cy * r); if (c === MUD || c === STONE) { r += 7; break; } }
          pts.push([x + cx * r, y + cy * r]);
        }
        return pts;
      };
      return { x, y, wide: cast(0.62), core: cast(0.4) };
    }

    // Preview of a stage (thumbnails, briefing and the editor): terrain, pieces and spawn markers
    preview(stage) {
      this.stage = stage;
      this.region = stage.region; this.time = 'day'; this.mission = stage.mission;
      this.clearEntities();
      this.well = stage.well ? { x: WELL.x, y: WELL.y, hp: 1, max: 1, dead: false, flash: 0 } : null;
      this.parse(stage.rows, stage.waypoints, !!stage.well);
      if (stage.waypoints && stage.mission === 'vip') {
        const [sx, sy] = stage.waypoints[0];
        this.vip = { x: sx * 16 + 16, y: sy * 16, dir: 1 };
        this.waypoints = stage.waypoints.map(([x, y]) => [x * 16, y * 16]);
        this.stops = stage.stops || [];
      } else if (stage.waypoints) {
        const [sx, sy] = stage.waypoints[0];
        this.camels = [0, 1].map(i => ({ x: sx * 16 + 16 + i * 18, y: sy * 16, anim: 0, left: false, dead: false, arrived: false, flash: 0 }));
      }
    }

    renderPreview(markers) {
      const g = this.fctx, fx = this.fx;
      if (this.bgDirty) { this.bgctx.putImageData(this.bgImg, 0, 0); this.bgDirty = false; }
      g.globalCompositeOperation = 'source-over';
      g.globalAlpha = 1;
      g.drawImage(this.bg, 0, 0);
      for (const sk of this.skins) g.drawImage(fx.skin, sk.x, sk.y);
      for (const d of this.dhows) g.drawImage(fx.dhow, d.x, d.y);
      if (this.well) g.drawImage(fx.well[0], this.well.x, this.well.y);
      for (const tw of this.towers) g.drawImage(fx.tower[0], tw.x, tw.y);
      for (const l of this.lanterns) g.drawImage(fx.lantern, l.x, l.y);
      for (const c of this.camels) g.drawImage(fx.camel[0][0], c.x, c.y);
      for (const c of this.cages) g.drawImage(fx.cage[0], c.x, c.y);
      if (this.vip) {
        g.strokeStyle = '#1F8A55'; g.lineWidth = 1;
        for (const i of this.stops) { const [x, y] = this.waypoints[i]; g.strokeRect(x + 3.5, y + 3.5, 9, 9); }
        g.drawImage(S.vehicle('vip', 'vip', 0, 1), this.vip.x, this.vip.y);
      }
      g.drawImage(this.trees, 0, 0);
      if (markers !== false) {
        g.globalAlpha = 0.55;
        if (this.mission !== 'towers') for (const s of TOP_SPAWNS) g.drawImage(S.vehicle('jeep', 'enemy', 0, 2), s.x, s.y);
        g.drawImage(S.vehicle('A', 'p1', 0, 0), P_SPAWN[0].x, P_SPAWN[0].y);
        g.globalAlpha = 1;
      }
      return this.frame;
    }
  }

  TB.Game = Game;
  TB.consts = { BOSSES, BASES, CAPS_TO_WIN, FIELD, NC, EMPTY, MUD, STONE, WATER, PALM, DUNE, QUICK, BRIDGE, GLASS_A, GLASS_B, BUILDS, BUILD_ORDER, BUILD_TIME, WELL, P_SPAWN, TOP_SPAWNS, ENEMY, BOSS, PLAYER, DIFF, POWERUPS, FORTRESS, PALETTES, WEAPONS, AMMO, WEAPON_NAME, PERKS, VEHICLES, VEHICLE_ORDER, ELITES, ELITE_ORDER, CARDS, CARD_ORDER };
})();
