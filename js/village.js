// The player's own oasis: five things to build with dirhams, three steps each. Every step helps a little in
// battle or in the souq, and the whole village is drawn here, pixel by pixel, for the menu and its own screen.
(function () {
  'use strict';
  const TB = window.TB = window.TB || {};
  const W = 208, H = 72, GROUND = 50;

  const PLACES = [
    { id: 'palms', name: 'بستان النخيل', price: [250, 600, 1300], does: l => 'تمر تبيعه كل يوم بـ' + ['30 درهماً', '60 درهماً', '100 درهم'][l - 1] },
    { id: 'tower', name: 'برج الحراسة', price: [350, 800, 1700], does: l => ['درع البداية أطول بثانية', 'درع البداية أطول بثانيتين', 'درع البداية أطول بثلاث ثوانٍ'][l - 1] },
    { id: 'well', name: 'ساحة البئر', price: [400, 900, 1800], does: l => 'البئر يُرمَّم وحده ' + ['أسرع بالسدس', 'أسرع بالثلث', 'في نصف الوقت'][l - 1] },
    { id: 'market', name: 'السوق', price: [500, 1100, 2200], does: l => 'كل ما في السوق أرخص بـ' + [5, 10, 15][l - 1] + '٪' },
    { id: 'falcons', name: 'بيت الصقور', price: [450, 1000, 2000], does: l => ['صقر هدية كل ثلاثة أيام', 'صقر هدية كل يومين', 'صقر هدية كل يوم'][l - 1] },
  ];
  const MAX = 3, DATES = [0, 30, 60, 100], REST = [0, 3, 2, 1], OFF = [1, 0.95, 0.9, 0.85], FALCONS = 3;

  function fill(v) {
    v = Object.assign({ last: '', falcon: '' }, v && typeof v === 'object' ? v : {});
    for (const p of PLACES) v[p.id] = Math.max(0, Math.min(MAX, v[p.id] | 0));
    return v;
  }
  const total = v => PLACES.reduce((n, p) => n + v[p.id], 0);
  const gear = v => ({ shield: v.tower, mend: v.well });
  const price = (v, n) => Math.round(n * OFF[v.market] / 5) * 5;
  const days = (from, to) => (from ? Math.round((Date.parse(to) - Date.parse(from)) / 864e5) : 1e9);
  // What is waiting to be picked up today; a phone whose clock went backwards simply waits
  function due(save, today) {
    const v = save.village;
    return {
      dirhams: v.palms && days(v.last, today) >= 1 ? DATES[v.palms] : 0,
      falcon: !!v.falcons && save.falcons < FALCONS && days(v.falcon, today) >= REST[v.falcons],
    };
  }
  function take(save, today) {
    const d = due(save, today);
    if (d.dirhams) { save.dirhams += d.dirhams; save.village.last = today; }
    if (d.falcon) { save.falcons++; save.village.falcon = today; }
    return d;
  }
  function buy(save, id, today) {
    const p = PLACES.find(q => q.id === id), l = save.village[id];
    if (!p || l >= MAX || save.dirhams < p.price[l]) return false;
    save.dirhams -= p.price[l];
    save.village[id]++;
    // the first harvest comes the day after planting
    if (!l && id === 'palms') save.village.last = today;
    if (!l && id === 'falcons') save.village.falcon = today;
    return true;
  }

  // ---------- drawing ----------
  function draw(canvas, v, t) {
    canvas.width = W; canvas.height = H;
    const g = canvas.getContext('2d'), box = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
    const hour = new Date().getHours(), night = hour < 5 || hour >= 19, edge = !night && (hour < 7 || hour >= 17), n = total(v);
    const sky = night ? ['#0C1638', '#152350', '#21336A', '#33457C'] : edge ? ['#5B4A86', '#A8618A', '#E08A6C', '#F6BE7C'] : ['#5FB4DC', '#86C9E4', '#B4DDE6', '#E6EDD2'];
    sky.forEach((c, i) => box(c, 0, i * 10, W, i === 3 ? 20 : 10));
    if (night) { for (let i = 0; i < 26; i++) box(i % 5 ? '#8FA3D8' : '#FFFFFF', (i * 47 + 13) % W, (i * 17) % 30, 1, 1); box('#F7EFC8', 172, 6, 8, 8); box(sky[0], 169, 5, 8, 7); }
    else { const y = edge ? 26 : 7; box('#FFE9A0', 170, y, 10, 10); box('#FFF6D0', 172, y + 2, 6, 6); }
    // far dunes, then the ground
    const far = night ? '#3A3658' : edge ? '#B5774E' : '#DDB06A', near = night ? '#54486A' : edge ? '#CB8F58' : '#EAC47E', floor = night ? '#6B5A70' : edge ? '#D9A366' : '#F0CF8C', dark = night ? '#564862' : edge ? '#BD8650' : '#D8B26C';
    for (let x = 0; x < W; x++) {
      const a = 40 - Math.round(Math.sin(x / 26) * 4 + Math.sin(x / 11 + 2) * 1.5), b = 46 - Math.round(Math.sin(x / 34 + 3) * 3);
      box(far, x, a, 1, H - a); box(near, x, b, 1, H - b);
    }
    box(floor, 0, GROUND, W, H - GROUND);
    for (let i = 0; i < 60; i++) box(dark, (i * 53) % W, GROUND + 2 + (i * 29) % (H - GROUND - 3), 2, 1);
    // green spreads round the water as the village grows
    for (let i = 0; i < n * 9; i++) { const x = 104 + Math.round(Math.sin(i * 2.4) * (12 + i * 0.62)), y = GROUND + 3 + (i * 7) % 17; box(night ? '#2F5A48' : i % 3 ? '#6FA04A' : '#558A3C', x, y, 2, 1); }
    const shadow = (x, y, w) => box('rgba(30,15,30,.25)', x, y, w, 2);
    const plot = (x, w) => { for (let i = 0; i < w; i += 4) { box(dark, x + i, GROUND + 6, 2, 1); box(dark, x + i, GROUND + 14, 2, 1); } box(dark, x, GROUND + 6, 1, 9); box(dark, x + w, GROUND + 6, 1, 9); box('#8A5A2C', x + w / 2, GROUND - 1, 1, 10); box('#E8D6A8', x + w / 2 - 4, GROUND - 3, 9, 5); box('#8A5A2C', x + w / 2 - 2, GROUND - 1, 5, 1); };
    const lamp = (x, y) => { if (night || edge) { g.fillStyle = 'rgba(255,200,90,.22)'; g.beginPath(); g.arc(x + 1, y + 1, 7, 0, 7); g.fill(); box('#FFDD80', x, y, 2, 2); } };
    const palm = (x, y, h, k) => {
      const s = Math.round(Math.sin(t / 900 + k) * 1);
      shadow(x - 5, y, 12);
      for (let i = 0; i < h; i++) box(i % 3 ? '#8A5E34' : '#6E4826', x + Math.round(i * i / h / 6), y - i, 2, 1);
      const cx = x + Math.round(h / 6) + 1 + s, cy = y - h, a = night ? '#2C6A48' : '#4E9A3E', b = night ? '#1F4E38' : '#36782E';
      for (const [dx, dy] of [[-1, 0], [1, 0], [-1, -1], [1, -1]]) for (let i = 0; i < 8; i++) { const yy = dy ? -4 + Math.round(i * i / 9) : Math.round(i * i / 7); box(i < 5 ? a : b, cx + dx * i, cy + yy - 1, 2, 2); }
      box(b, cx - 1, cy - 4, 3, 4); box('#D9822E', cx - 2, cy + 1, 2, 2); box('#C46A22', cx + 2, cy + 1, 2, 2);
    };
    const wall = (x, y, w, h) => { shadow(x - 1, y + h, w + 4); box('#7A5230', x, y, w, h); box('#D8A868', x + 1, y + 1, w - 2, h - 2); box('#B98548', x + w - 3, y + 1, 2, h - 2); };

    // the falcon house
    if (!v.falcons) plot(6, 26); else {
      const h = 14 + v.falcons * 3, y = GROUND + 12 - h;
      wall(8, y, 22, h);
      for (let i = 0; i < 3; i++) { box('#7A5230', 9 + i * 8, y - 3, 5, 3); box('#D8A868', 10 + i * 8, y - 2, 3, 2); }
      box('#4A2C16', 16, y + h - 9, 6, 9);
      for (let i = 0; i < v.falcons; i++) { box('#4A2C16', 11 + i * 6, y + 3, 4, 4); box('#E9DCC0', 12 + i * 6, y + 4, 2, 2); }
      const a = t / 1400, fx = 20 + Math.cos(a) * 14, fy = y - 9 + Math.sin(a * 2) * 3, up = Math.floor(t / 260) & 1;
      if (!night) { box('#4A321E', fx, fy, 4, 1); box('#4A321E', fx - 2, fy + (up ? -1 : 1), 3, 1); box('#4A321E', fx + 3, fy + (up ? -1 : 1), 3, 1); }
      lamp(25, y + h - 7);
    }
    // the grove
    if (!v.palms) plot(42, 26); else {
      const at = [[50, 60, 18], [62, 64, 15], [43, 66, 14], [70, 58, 20], [55, 69, 13], [38, 58, 17]];
      at.slice(0, v.palms * 2).sort((a, b) => a[1] - b[1]).forEach(([x, y, h], i) => palm(x, y, h, i));
    }
    // the well, always there, and its square
    if (v.well) { box(night ? '#6E6A80' : '#CFC4AA', 84, GROUND + 6, 40, 13); for (let y = 0; y < 3; y++) for (let x = 0; x < 7; x++) box(night ? '#5C5870' : '#B4A88C', 85 + x * 6 + (y & 1) * 2, GROUND + 9 + y * 4, 4, 1); }
    shadow(95, GROUND + 13, 20);
    box('#4A4038', 95, GROUND + 4, 18, 9); box('#A79C88', 96, GROUND + 5, 16, 7); box('#7E7462', 96, GROUND + 9, 16, 1); box('#2F8F9A', 98, GROUND + 5, 12, 2); box((t >> 9) & 1 ? '#8FE0E4' : '#5CC0C8', 100 + ((t >> 10) & 3), GROUND + 5, 3, 1);
    box('#6E4826', 96, GROUND - 8, 2, 13); box('#6E4826', 110, GROUND - 8, 2, 13);
    for (let i = 0; i < 5; i++) box(v.well > 1 ? '#1E7E86' : '#A04A2C', 94 + i * 2, GROUND - 9 - i, 20 - i * 4, 1);
    if (v.well > 2) { box('#F2B134', 103, GROUND - 16, 2, 3); for (const x of [82, 122]) { box('#7A5230', x, GROUND + 4, 5, 6); box('#6FA04A', x, GROUND + 1, 5, 3); box('#E0607A', x + 1, GROUND + 1, 1, 1); box('#F2B134', x + 3, GROUND + 2, 1, 1); } }
    if (v.well > 1) lamp(103, GROUND - 5);
    // the souq
    if (!v.market) plot(134, 28); else for (let i = 0; i < v.market; i++) {
      const x = 130 + i * 13, y = GROUND + (i & 1 ? 4 : 0), c = [['#C8402E', '#F6E9D0'], ['#1E7E86', '#F6E9D0'], ['#D9942E', '#8A2F4A']][i];
      shadow(x, y + 12, 14); box('#6E4826', x, y, 1, 12); box('#6E4826', x + 12, y, 1, 12);
      for (let k = 0; k < 7; k++) box(c[k & 1], x - 1 + k * 2, y - 4, 2, 5 - (k & 1));
      box('#8A5A2C', x, y + 7, 13, 5); for (let k = 0; k < 4; k++) box(['#D9822E', '#6FA04A', '#C8402E', '#F2D25A'][(k + i) % 4], x + 1 + k * 3, y + 5, 2, 2);
      if (i === 0) lamp(x + 6, y + 2);
    }
    // the watchtower
    if (!v.tower) plot(176, 24); else {
      const h = 18 + v.tower * 7, x = 181, y = GROUND + 12 - h;
      wall(x, y, 16, h);
      for (let i = 0; i < 4; i++) box('#7A5230', x - 1 + i * 5, y - 3, 3, 4);
      box('#4A2C16', x + 6, y + h - 8, 5, 8); box('#4A2C16', x + 6, y + 5, 4, 5);
      if (v.tower > 1) { box('#6E4826', x + 8, y - 14, 1, 12); const s = (t >> 8) & 1; box('#2FA05A', x + 9, y - 14 + s, 8, 3); box('#F6F2E8', x + 9, y - 11 + s, 8, 2); }
      if (v.tower > 2) { box('#7A5230', x - 6, y + h - 9, 6, 9); box('#D8A868', x - 5, y + h - 8, 5, 8); box('#7A5230', x + 16, y + h - 9, 6, 9); box('#D8A868', x + 16, y + h - 8, 5, 8); }
      lamp(x + 7, y + 7);
    }
    // people come as it grows
    for (let i = 0; i < Math.min(6, Math.floor(n / 2)); i++) {
      const x = 14 + (i * 37 + (t / (190 + i * 40)) * (i & 1 ? 1 : -1) % 180 + 360) % 180, y = GROUND + 9 + i * 2 % 9, step = Math.floor(t / 240 + i) & 1;
      box('rgba(30,15,30,.25)', x - 1, y + 7, 5, 1); box(['#F6F2E8', '#2B2B3A', '#E9DCC0', '#7A3048'][i & 3], x, y + 2, 3, 5 - step); box('#C68B57', x, y, 3, 2); box(i & 1 ? '#C8402E' : '#F6F2E8', x, y - 1, 3, 1);
    }
  }

  TB.village = { PLACES, MAX, fill, total, gear, price, due, take, buy, draw, W, H };
})();
