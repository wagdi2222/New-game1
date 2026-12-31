// Three small tasks a day: picked from the date, so they are the same for everyone at the same point of the
// journey, counted at the end of every battle, and paid at once when they are done.
(function () {
  'use strict';
  const TB = window.TB = window.TB || {};
  const REWARD = 60, BONUS = 150, MAX_FALCONS = 3;
  const num = n => n, sum = a => (a || []).reduce((x, y) => x + (y || 0), 0);

  // have(c): what one battle adds; best: only the best single battle counts. from: the stage it needs to be open
  const POOL = [
    { id: 'kills', icon: 'foe', n: 25, text: n => 'دمّر ' + n + ' مركبة', have: c => sum(c.s.kills) },
    { id: 'wins', icon: 'star', n: 3, text: n => 'افز بـ' + n + ' معارك', have: c => (c.won ? 1 : 0) },
    { id: 'clean', icon: 'shield', n: 1, text: () => 'افز بمعركة دون أن تخسر عربة', have: c => (c.won && !c.duel && !c.s.deaths ? 1 : 0) },
    { id: 'combo', icon: 'fury', n: 3, best: true, text: n => 'اصنع سلسلة من ' + n + ' ضربات متتالية', have: c => c.s.maxCombo || 0 },
    { id: 'fury', icon: 'fury', n: 3, text: n => 'أشعل الحميّة ' + n + ' مرات', have: c => c.s.furies || 0 },
    { id: 'crates', icon: 'crate', n: 2, from: 3, text: () => 'افتح صندوقين من الإمداد الجوي', have: c => c.s.crates || 0 },
    { id: 'barrels', icon: 'barrel', n: 4, text: n => 'فجّر ' + n + ' من براميل الزيت', have: c => c.s.barrels || 0 },
    { id: 'weapons', icon: 'missile', n: 3, text: n => 'دمّر ' + n + ' مركبات بالألغام والصواريخ', have: c => c.s.weaponKills || 0 },
    { id: 'elites', icon: 'hammer', n: 3, from: 6, text: n => 'دمّر ' + n + ' من عقارب النخبة', have: c => c.s.eliteKills || 0 },
    { id: 'wardens', icon: 'warden', n: 3, from: 9, text: n => 'دمّر ' + n + ' من حاملي الترس', have: c => (c.s.kills || [])[5] || 0 },
    { id: 'banks', icon: 'mirror', n: 3, from: 39, text: n => 'أصب ' + n + ' أهداف بقذائف ترتدّ عن المرايا', have: c => c.s.banks || 0 },
    { id: 'waves', icon: 'shield', n: 4, best: true, from: 3, text: n => 'اصمد ' + n + ' موجات في ساحة الصمود', have: c => c.waves || 0 },
    { id: 'daily', icon: 'dates', n: 1, from: 4, text: () => 'افز بتحدي اليوم', have: c => (c.won && c.mode === 'daily' ? 1 : 0) },
    { id: 'duel', icon: 'duel', n: 1, from: 3, text: () => 'افز بمبارزة ضد الآلة أو صديق', have: c => (c.duel && c.won ? 1 : 0) },
    { id: 'mate', icon: 'p2', n: 1, from: 2, text: () => 'افز بمعركة مع الرفيق سند أو صديق', have: c => (c.won && !c.duel && c.together ? 1 : 0) },
    { id: 'gazelle', icon: 'gazelle', n: 1, text: () => 'افز بعربة الغزال', have: c => (c.won && c.veh === 'gazelle' ? 1 : 0) },
    { id: 'mountain', icon: 'mountain', n: 1, text: () => 'افز بعربة الجبل', have: c => (c.won && c.veh === 'mountain' ? 1 : 0) },
    { id: 'archer', icon: 'archer', n: 1, text: () => 'افز بعربة الرامي', have: c => (c.won && c.veh === 'archer' ? 1 : 0) },
  ];
  // tasks that ask for nearly the same thing never come together
  const KIN = [['fury', 'combo'], ['gazelle', 'mountain', 'archer'], ['elites', 'wardens', 'kills'], ['daily', 'clean']];
  const byId = id => POOL.find(q => q.id === id);

  function pick(day, unlocked) {
    let s = 7;
    for (const ch of 'quest' + day) s = (Math.imul(s, 31) + ch.charCodeAt(0)) >>> 0;
    const rand = () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const left = POOL.filter(q => (q.from || 1) <= unlocked), out = [];
    while (out.length < 3 && left.length) {
      const q = left.splice(Math.floor(rand() * left.length), 1)[0], kin = KIN.find(k => k.includes(q.id)) || [];
      if (!out.some(o => kin.includes(o))) out.push(q.id);
    }
    return out;
  }
  // Today's tasks; yesterday's are put away with whatever was left undone
  function today(save, day) {
    let q = save.quests;
    if (!q || q.day !== day || !Array.isArray(q.list) || q.list.some(x => !x || !byId(x.id))) q = save.quests = { day, list: pick(day, save.unlocked).map(id => ({ id, have: 0, done: false })), all: false };
    return q.list.map(x => { const t = byId(x.id); return { id: x.id, icon: t.icon, n: t.n, have: Math.min(t.n, x.have || 0), done: !!x.done, text: t.text }; });
  }
  // Count one finished battle; returns the tasks it completed and what they paid
  function count(save, day, c) {
    today(save, day);
    const q = save.quests, done = [];
    c.s = c.s || {};
    for (const x of q.list) {
      if (x.done) continue;
      const t = byId(x.id), add = Math.max(0, num(t.have(c)) || 0);
      x.have = t.best ? Math.max(x.have || 0, add) : (x.have || 0) + add;
      if (x.have < t.n) continue;
      x.done = true;
      save.dirhams += REWARD;
      done.push({ text: t.text, icon: t.icon, reward: REWARD });
    }
    let all = false;
    if (done.length && !q.all && q.list.every(x => x.done)) {
      q.all = all = true;
      save.dirhams += BONUS;
      if (save.falcons < MAX_FALCONS) save.falcons++;
      save.stats.questDays = (save.stats.questDays || 0) + 1;
    }
    return { done, all };
  }

  TB.quests = { POOL, REWARD, BONUS, pick, today, count };
})();
