// Pixel art drawn in code: terrain for five regions, vehicles, the well, towers, camels,
// the falcon, power-ups, the commander's portrait and the square Kufic logo.
// Grids hold palette indexes (1 dark, 2 mid, 3 light, 4 shine, 5 accent) or CSS hex colors; 0 is transparent.
(function () {
  'use strict';
  const TB = window.TB = window.TB || {};

  const PAL = {
    p1: [null, '#103B22', '#1F7A45', '#3FB36A', '#CBF7DA', '#F2B134'],
    p2: [null, '#0E2A4D', '#1C5DA6', '#4A9BE0', '#D6EDFF', '#F2B134'],
    p3: [null, '#2E1350', '#6A35B0', '#9F6BE0', '#EADCFF', '#F2B134'],
    p4: [null, '#5A2800', '#C25E0A', '#F08A2E', '#FFE3C6', '#FFFFFF'],
    enemy: [null, '#141317', '#38363F', '#625F6B', '#B5B2BE', '#D2412E'],
    bonus: [null, '#083A38', '#13807B', '#35C2B6', '#D8FFF9', '#F2B134'],
    hit: [null, '#6A6A6A', '#E4E4E4', '#FFFFFF', '#FFFFFF', '#FFFFFF'],
    stun: [null, '#3A3A3A', '#7A7A7A', '#A8A8A8', '#E0E0E0', '#A8A8A8'],
    ship: [null, '#3E2412', '#7A4A24', '#A86B3C', '#F1E4C8', '#D2412E'],
    sea: [null, '#16323C', '#2F5C68', '#4F8794', '#B9E2E6', '#E0442E'],
    wood: [null, '#2A1E14', '#6E4322', '#9C6431', '#C9C2B4', '#D2412E'],
    vip: [null, '#4A4038', '#D9D2C2', '#F6F2E8', '#FFFFFF', '#1F8A55'],
    brass: [null, '#3A2508', '#96681A', '#D2A038', '#FFE9A0', '#FF6A2A'],
    gold: [null, '#4A3208', '#A87A14', '#E0B23A', '#FFF2B8', '#D2412E'],
  };

  // Colours and patterns for the guardians' cars, sold in the souq: dark, mid, light, shine, accent
  const SKINS = {
    sand: { name: 'تمويه الصحراء', price: 300, colors: ['#4E3A1E', '#9C7A45', '#D2AE72', '#F6E3BE', '#2F6B3A'], pattern: 'camo' },
    emerald: { name: 'الزمرّد', price: 400, colors: ['#053B2E', '#0E7A5C', '#22B38A', '#C6FFF0', '#F2B134'] },
    rose: { name: 'الورد الطائفي', price: 500, colors: ['#5A1235', '#B0326B', '#E0699C', '#FFE0EE', '#F2B134'] },
    night: { name: 'ليل الصحراء', price: 600, colors: ['#081129', '#1B3570', '#3A62B2', '#E6EEFF', '#F2B134'], pattern: 'stars' },
    sadu: { name: 'نقش السدو', price: 800, colors: ['#1E0A0A', '#9E1B1B', '#D23A2A', '#F6E7D4', '#F2B134'], pattern: 'sadu' },
    ivory: { name: 'العاج والنحاس', price: 900, colors: ['#6B5A48', '#CFC2AC', '#EFE7D8', '#FFFFFF', '#B8732E'] },
    gold: { name: 'الذهبي', price: 1500, colors: ['#5E3F08', '#C2902A', '#F0C850', '#FFF6C9', '#FFFFFF'] },
  };
  for (const id in SKINS) PAL['sk_' + id] = [null].concat(SKINS[id].colors);
  // Patterns paint over the hull's mid tones before the car is turned to face its way
  const PATTERNS = {
    camo: (x, y, v) => {
      if (v !== 2 && v !== 3) return v;
      const n = hash(Math.floor(x / 2) + 11, Math.floor(y / 2) + 5);
      return n < 0.3 ? 1 : n > 0.74 ? 5 : v;
    },
    stars: (x, y, v) => (v === 2 && hash(x + 3, y + 9) > 0.84 ? 4 : v),
    sadu: (x, y, v) => {
      if (v !== 2) return v;
      const k = (x + (y % 4 < 2 ? y % 4 : 3 - y % 4)) % 4;
      return y % 4 === 0 ? 1 : k === 0 ? 4 : k === 2 ? 1 : v;
    },
  };

  const blank = (w, h) => Array.from({ length: h }, () => Array(w).fill(0));
  const hexCache = {};
  function rgb(hex) {
    if (!hexCache[hex]) hexCache[hex] = [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
    return hexCache[hex];
  }

  function toCanvas(grid, colors) {
    const h = grid.length, w = grid[0].length;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(w, h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const v = grid[y][x];
        const col = typeof v === 'string' ? v : (v && colors ? colors[v] : null);
        if (!col) continue;
        const [r, g, b] = rgb(col), i = (y * w + x) * 4;
        img.data[i] = r; img.data[i + 1] = g; img.data[i + 2] = b; img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return c;
  }

  // Strings to a color grid: each character maps to a color in `map`, '.' is transparent
  function fromStrings(rows, map) {
    const w = Math.max(...rows.map(r => r.length));
    return rows.map(r => [...r.padEnd(w, '.')].map(ch => map[ch] || 0));
  }
  const mirror = rows => rows.map(r => r + [...r].reverse().join(''));
  const flipX = grid => grid.map(r => r.slice().reverse());

  // Quarter turn clockwise: a sprite facing up ends up facing right
  function rotate(grid) {
    const n = grid.length, out = blank(n, n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) out[y][x] = grid[n - 1 - x][y];
    return out;
  }

  function outline(grid, color) {
    const h = grid.length, w = grid[0].length, out = grid.map(r => r.slice());
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (grid[y][x]) continue;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx, ny = y + dy;
          if (nx >= 0 && ny >= 0 && nx < w && ny < h && grid[ny][nx]) { out[y][x] = color; break; }
        }
      }
    }
    return out;
  }

  function rng(seed) {
    let s = seed >>> 0 || 1;
    return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  }
  function hash(x, y) {
    let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }

  // ---------- regions: ground and terrain colors ----------
  const C = hex => rgb(hex);
  const REGIONS = {
    desert: {
      g: ['#E0BC7C', '#D9B472', '#E7C88E', '#CDA765'].map(C), speck: C('#B88F55'),
      road: [C('#C9A066'), C('#BF955B')], rut: C('#A88250'),
      mud: C('#B3743F'), mudHi: C('#CF915A'), mudLo: C('#98602F'), mudJoint: C('#6E4321'), mudSpeck: C('#DDB27A'),
      stone: C('#B4AA98'), stoneHi: C('#DCD3C2'), stoneLo: C('#8C8272'), stoneJoint: C('#5D564B'),
      water: C('#1E9AA8'), waterHi: C('#7FE0E6'), waterMid: C('#3CBFCB'), shallow: [C('#D9F6F2'), C('#7FD8DC'), C('#4FC3CC'), C('#30ACB9')],
      dune: C('#ECCF96'), duneLight: C('#F4DEAE'), duneLine: C('#C9A367'),
      quick: C('#C49C5C'), quickDark: C('#9E7B45'),
    },
    oasis: {
      g: ['#D8C088', '#CFB57B', '#E2CC98', '#C4AA70'].map(C), speck: C('#8DAA4F'),
      road: [C('#C2A26A'), C('#B8975F')], rut: C('#A08552'),
      mud: C('#A86E3E'), mudHi: C('#C68B57'), mudLo: C('#8E5A2F'), mudJoint: C('#683F20'), mudSpeck: C('#D7AE78'),
      stone: C('#ADA796'), stoneHi: C('#D6D1C1'), stoneLo: C('#857E6F'), stoneJoint: C('#58534A'),
      water: C('#1A8FA0'), waterHi: C('#8BE6E8'), waterMid: C('#35B5C2'), shallow: [C('#D6F6EE'), C('#7AD6D6'), C('#49BCC4'), C('#2BA2B0')],
      dune: C('#E6CF9E'), duneLight: C('#F0DDB6'), duneLine: C('#BFA06C'),
      quick: C('#B99A62'), quickDark: C('#8F7647'),
    },
    mountains: {
      g: ['#B39A79', '#A98E6C', '#BFA887', '#987C5C'].map(C), speck: C('#7C6550'),
      road: [C('#9C8262'), C('#927858')], rut: C('#7E6750'),
      mud: C('#9C6A43'), mudHi: C('#B8835A'), mudLo: C('#835735'), mudJoint: C('#5C3B22'), mudSpeck: C('#C79E74'),
      stone: C('#8F8C88'), stoneHi: C('#BEBBB5'), stoneLo: C('#6C6965'), stoneJoint: C('#45433F'),
      water: C('#2B86B5'), waterHi: C('#9AD4F0'), waterMid: C('#4FA8D6'), shallow: [C('#EAF7FF'), C('#94CDEB'), C('#5FAFD8'), C('#3C95C4')],
      dune: C('#C9B08E'), duneLight: C('#D8C3A3'), duneLine: C('#9C8366'),
      quick: C('#9F865F'), quickDark: C('#7A6646'),
    },
    coast: {
      g: ['#EAD8AD', '#E2CD9E', '#F2E3BF', '#D6BF8D'].map(C), speck: C('#F8F1E3'),
      road: [C('#D6BE8C'), C('#CCB381')], rut: C('#B79E70'),
      mud: C('#B98450'), mudHi: C('#D6A06A'), mudLo: C('#9C6C3D'), mudJoint: C('#704B27'), mudSpeck: C('#E5C08C'),
      stone: C('#BDB5A5'), stoneHi: C('#E3DCCD'), stoneLo: C('#958C7C'), stoneJoint: C('#625B50'),
      water: C('#1D6EB0'), waterHi: C('#8CCBF2'), waterMid: C('#3E92D2'), shallow: [C('#F4FBFF'), C('#93CBF0'), C('#5AA5DC'), C('#3283C2')],
      dune: C('#F2E0B8'), duneLight: C('#FAEDD0'), duneLine: C('#D3BC8C'),
      quick: C('#D0B47F'), quickDark: C('#A88E5E'),
    },
    oldcity: {
      g: ['#C9B38E', '#C1A982', '#D2BE9B', '#B89F78'].map(C), speck: C('#A68F6C'), joint: C('#A08A68'), paving: true,
      road: [C('#B49B74'), C('#AA916A')], rut: C('#937D5B'),
      mud: C('#D9C6A0'), mudHi: C('#EDE0C4'), mudLo: C('#BFA97F'), mudJoint: C('#8E7A57'), mudSpeck: C('#F6EEDC'),
      stone: C('#A79C8A'), stoneHi: C('#D0C6B3'), stoneLo: C('#81776A'), stoneJoint: C('#554E45'),
      water: C('#1C8C9C'), waterHi: C('#86DDE3'), waterMid: C('#37B1BE'), shallow: [C('#E2F6F2'), C('#84D2D6'), C('#4DB6C0'), C('#2C9DAC')],
      dune: C('#DCC7A0'), duneLight: C('#E8D6B4'), duneLine: C('#B39C76'),
      quick: C('#B8A07A'), quickDark: C('#917D5C'),
    },
    // red sandstone banks, acacias and a pebbled riverbed
    wadi: {
      g: ['#C99B6B', '#C2925F', '#D3A877', '#B98856'].map(C), speck: C('#9C6E45'),
      road: [C('#B88A5C'), C('#AD7F52')], rut: C('#946A42'),
      mud: C('#A0583A'), mudHi: C('#BF7454'), mudLo: C('#86472D'), mudJoint: C('#5E2F1C'), mudSpeck: C('#D59A78'),
      stone: C('#857670'), stoneHi: C('#B3A49C'), stoneLo: C('#5F524D'), stoneJoint: C('#3E3532'),
      water: C('#2E8C8C'), waterHi: C('#9EE0DA'), waterMid: C('#4DAFAA'), shallow: [C('#E6F4EC'), C('#97D2CB'), C('#62B4B0'), C('#419D9C')],
      dune: C('#DDB585'), duneLight: C('#E9C89C'), duneLine: C('#B88A5A'),
      quick: C('#B88B5E'), quickDark: C('#8E6640'),
      bed: [C('#B59A78'), C('#C4AB8A'), C('#7A6656'), C('#E6DACA')],
    },
    // the gang's lair: black basalt, grey ash and pools of glowing lava where other lands have water
    harra: {
      g: ['#5A4E45', '#52473F', '#62564C', '#4B4039'].map(C), speck: C('#3A312B'),
      road: [C('#6A5D52'), C('#625548')], rut: C('#4A3F37'),
      mud: C('#7A3E2C'), mudHi: C('#9A5440'), mudLo: C('#5E2E20'), mudJoint: C('#3A1A12'), mudSpeck: C('#B06A50'),
      stone: C('#34302F'), stoneHi: C('#5E5856'), stoneLo: C('#1F1C1C'), stoneJoint: C('#121010'),
      water: C('#D9461A'), waterHi: C('#FFE07A'), waterMid: C('#FF8A2A'), shallow: [C('#2A1512'), C('#4A1C12'), C('#FFB347'), C('#F0641E')],
      dune: C('#7A6E64'), duneLight: C('#8E8278'), duneLine: C('#5C5149'),
      quick: C('#6A5244'), quickDark: C('#4A372D'),
    },
    // the salt flats: pale grey mud, white crust in polygons, walls of cut salt blocks and pink brine lakes
    salt: {
      g: ['#D9D2C4', '#D1C9BA', '#E0DACD', '#C8BFAE'].map(C), speck: C('#B3A893'),
      road: [C('#C9BFAD'), C('#BFB4A1')], rut: C('#A79B86'),
      mud: C('#ECE6E2'), mudHi: C('#FFFFFF'), mudLo: C('#D2C6C4'), mudJoint: C('#9C8E8E'), mudSpeck: C('#F6CFD8'),
      stone: C('#6E6A70'), stoneHi: C('#98949A'), stoneLo: C('#4E4A50'), stoneJoint: C('#2E2B30'),
      water: C('#E07A9C'), waterHi: C('#FFE0EA'), waterMid: C('#F2A6BE'), shallow: [C('#FFFFFF'), C('#FBD3DF'), C('#F3AFC4'), C('#E98FAC')],
      dune: C('#F3F0EA'), duneLight: C('#FFFFFF'), duneLine: C('#D8D2C8'),
      quick: C('#B3A48F'), quickDark: C('#8C7E6A'),
      crust: [C('#F4F7F8'), C('#E8EEF1'), C('#FFFFFF'), C('#C3CED6'), C('#DDE6EC')],
      rail: [C('#6B4A2E'), C('#8A6440'), C('#5A5E66'), C('#C8CED6')],
    },
    // the pearl islands: pale coral sand, walls of coral stone, a clear turquoise sea and weathered planks
    pearl: {
      g: ['#F0DDB4', '#EAD5A8', '#F6E7C6', '#DFC794'].map(C), speck: C('#E59C8C'),
      road: [C('#DCC495'), C('#D2B987')], rut: C('#BFA272'),
      mud: C('#D9A892'), mudHi: C('#F3CDB9'), mudLo: C('#BF8873'), mudJoint: C('#8A5647'), mudSpeck: C('#FFE6D8'),
      stone: C('#7F97A0'), stoneHi: C('#B4CAD0'), stoneLo: C('#5C727C'), stoneJoint: C('#38484F'),
      water: C('#2FB7C4'), waterHi: C('#C9F6FA'), waterMid: C('#5BD0D8'),
      dune: C('#F9EBC8'), duneLight: C('#FFF6DE'), duneLine: C('#DEC592'),
      quick: C('#CDAF78'), quickDark: C('#A3875A'),
      shallow: [C('#F2FFFF'), C('#8FE6E6'), C('#63D6DA'), C('#46C6D0')],
    },
    // the City of Brass: rosy paving, walls of copper gone green, blocks of polished brass, basins of quicksilver
    brass: {
      g: ['#C9A684', '#C09C7A', '#D3B28F', '#B7926F'].map(C), speck: C('#D9A63A'), joint: C('#A17F60'), paving: true,
      road: [C('#B89470'), C('#AE8A67')], rut: C('#957352'),
      mud: C('#4C9A86'), mudHi: C('#83D0B8'), mudLo: C('#397A6A'), mudJoint: C('#1F4B43'), mudSpeck: C('#C9964A'),
      stone: C('#C8962E'), stoneHi: C('#F5D67A'), stoneLo: C('#94691A'), stoneJoint: C('#553A0C'),
      water: C('#93A7BA'), waterHi: C('#FFFFFF'), waterMid: C('#C6D5E2'), shallow: [C('#FFFFFF'), C('#D7E2EC'), C('#B7C7D6'), C('#A3B5C6')],
      dune: C('#E2C49C'), duneLight: C('#EED6B4'), duneLine: C('#C19F74'),
      quick: C('#B08A64'), quickDark: C('#866645'),
    },
  };

  // 16px palm crown seen from above; dates hang near the trunk
  const PALM = (() => {
    const g = blank(16, 16);
    for (let i = 0; i < 7; i++) {
      const a = i * Math.PI * 2 / 7 + 0.35;
      for (let t = 1.5; t <= 7.6; t += 0.5) {
        const x = Math.round(7.5 + Math.cos(a) * t), y = Math.round(7.5 + Math.sin(a) * t * 0.95);
        if (x < 0 || y < 0 || x > 15 || y > 15) continue;
        g[y][x] = t < 3.5 ? '#2F8A3A' : '#3FA344';
        if (t > 2.5) {
          const lx = Math.round(7.5 + Math.cos(a) * t + Math.sin(a)), ly = Math.round(7.5 + Math.sin(a) * t * 0.95 - Math.cos(a));
          const rx = Math.round(7.5 + Math.cos(a) * t - Math.sin(a)), ry = Math.round(7.5 + Math.sin(a) * t * 0.95 + Math.cos(a));
          if (lx >= 0 && ly >= 0 && lx < 16 && ly < 16 && !g[ly][lx]) g[ly][lx] = '#1F5E2A';
          if (rx >= 0 && ry >= 0 && rx < 16 && ry < 16 && !g[ry][rx] && t > 4) g[ry][rx] = '#6CC04A';
        }
      }
    }
    for (const [x, y] of [[7, 7], [8, 7], [7, 8], [8, 8]]) g[y][x] = '#7A5230';
    for (const [x, y] of [[6, 9], [9, 6], [9, 9], [6, 6]]) g[y][x] = '#C2711F';
    return g.map(r => r.map(c => (c ? rgb(c) : null)));
  })();

  function groundPixel(x, y, R, road) {
    const n = hash(x, y);
    if (road === 3) {
      // the railway: wooden sleepers every 6px and two steel rails along it
      const rl = R.rail || [C('#6B4A2E'), C('#8A6440'), C('#5A5E66'), C('#C8CED6')], ly = y % 32, sx = x % 6;
      if (ly === 8 || ly === 23) return rl[3];
      if (ly === 9 || ly === 24) return rl[2];
      if (sx < 3 && ly >= 4 && ly <= 27) return sx === 0 || ly === 4 ? rl[1] : rl[0];
      return n < 0.6 ? R.road[0] : R.road[1];
    }
    if (road === 2) {
      // a wadi's dry bed: rounded pebbles in silt, with faint ripples where the water last ran
      const bed = R.bed || [R.road[0], R.road[1], R.rut, R.speck];
      const h = hash((x >> 2) * 3 + 1, (y >> 2) * 5 + 2), lx = x & 3, ly = y & 3;
      if (h < 0.3 && lx >= 1 && ly >= 1 && ly <= 2 && lx <= (h < 0.12 ? 3 : 2)) return lx === 1 && ly === 1 ? bed[3] : bed[2];
      if ((y + Math.round(Math.sin(x * 0.18) * 1.5)) % 6 === 0 && n < 0.6) return bed[1];
      return n < 0.6 ? bed[0] : bed[1];
    }
    if (road) {
      if (((x & 7) === 2 || (x & 7) === 5) && n < 0.35) return R.rut;
      return n < 0.6 ? R.road[0] : R.road[1];
    }
    if (R.paving) {
      const off = (y >> 3) & 1 ? 4 : 0;
      if (((x + off) & 7) === 0 || (y & 7) === 0) return R.joint;
    }
    if (n > 0.988) return R.speck;
    return n < 0.55 ? R.g[0] : n < 0.8 ? R.g[1] : n < 0.94 ? R.g[2] : R.g[3];
  }

  // Salt crust: raised white rims around wide polygons, a cool sheen inside and a few glints
  function crustPixel(x, y, R) {
    const K = R.crust || [C('#F4F7F8'), C('#E8EEF1'), C('#FFFFFF'), C('#C3CED6'), C('#DDE6EC')];
    const cx = Math.floor(x / 9), cy = Math.floor(y / 9);
    let d1 = 99, d2 = 99;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const gx = cx + i, gy = cy + j, px = (gx + 0.15 + hash(gx, gy) * 0.7) * 9, py = (gy + 0.15 + hash(gy + 7, gx + 3) * 0.7) * 9;
      const d = Math.hypot(px - x, py - y);
      if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
    }
    const edge = d2 - d1;
    if (edge < 0.9) return K[2];
    if (edge < 1.8) return K[3];
    const n = hash(x * 3 + 1, y * 5 + 2);
    if (n > 0.985) return K[2];
    return n < 0.5 ? K[0] : n < 0.85 ? K[1] : K[4];
  }

  // Planks over the water. 'across' counts along the way you drive, 'side' from one edge of the bridge to the other
  const PLANK = [C('#A97B4A'), C('#BC8D58'), C('#946838'), C('#5E3E20'), C('#D9B27C'), C('#7A5430')];
  function plankPixel(x, y, road) {
    const across = road === 4 ? x : y, side = (road === 4 ? y : x) & 15;
    if (side === 0 || side === 15) return PLANK[3];
    if (side === 1 || side === 14) return across & 7 ? PLANK[4] : PLANK[3];
    if ((across & 3) === 3) return PLANK[3];
    const n = hash(across >> 2, 31), m = hash(across >> 2, side >> 1);
    if ((side === 3 || side === 12) && (across & 3) === 1) return PLANK[5];
    return m > 0.86 ? PLANK[2] : n < 0.4 ? PLANK[0] : n < 0.75 ? PLANK[1] : PLANK[2];
  }
  // The edge of the sea: a line of foam that comes and goes, then paler water. off is how many pixels from the shore
  function shorePixel(off, x, y, frame, region) {
    const K = (REGIONS[region] || {}).shallow;
    if (!K) return null;
    const wave = Math.sin((x + y) * 0.35 + frame * 0.8) > 0.1;
    if (off === 0) return wave ? K[0] : K[1];
    return off === 1 ? (wave ? K[1] : K[2]) : K[off];
  }

  // A copper mirror from above: an eight-sided plinth of green copper, two brass posts, and the polished sheet
  // standing between them on the slant (type 9 leans like \, 10 like /), with a glint running along it
  const GLASS = { rim: C('#1F4B43'), top: C('#5FAE99'), lit: C('#93DCC6'), low: C('#3F8473'), post: C('#F2C24E'), postLo: C('#8A6118'), sheet: C('#FFD98A'), hot: C('#FFFFFF'), back: C('#B8772A'), line: C('#4A2F0A') };
  function glassPixel(type, x, y, frame, R) {
    const lx = x & 15, ly = y & 15, cut = Math.min(lx, 15 - lx) + Math.min(ly, 15 - ly);
    if (cut < 3) return groundPixel(x, y, R, 0);
    const off = type === 9 ? ly - lx : lx + ly - 15, along = lx;
    if ((along <= 3 || along >= 12) && Math.abs(off) <= 3) return Math.abs(off) === 3 || along === 0 || along === 15 ? GLASS.line : off < 0 ? GLASS.post : GLASS.postLo;
    if (Math.abs(off) <= 2) {
      if (off === 2 || off === -2) return off < 0 ? GLASS.line : GLASS.back;
      return (along + frame * 2) % 9 < 2 ? GLASS.hot : off === 1 ? GLASS.back : GLASS.sheet;
    }
    if (cut === 3 || lx === 0 || ly === 0 || lx === 15 || ly === 15) return GLASS.rim;
    if (cut === 4 || lx === 1 || ly === 1) return lx + ly < 15 ? GLASS.lit : GLASS.low;
    return lx === 14 || ly === 14 ? GLASS.low : GLASS.top;
  }

  // type codes match the engine: 1 mud, 2 stone, 3 water, 4 palm, 5 dune, 6 quicksand, 7 salt crust, 8 wooden bridge, 9 and 10 mirrors
  function terrainPixel(type, x, y, frame, region, road) {
    const R = REGIONS[region] || REGIONS.desert;
    if (type === 7) return crustPixel(x, y, R);
    if (type >= 9) return glassPixel(type, x, y, frame, R);
    if (type === 8 || (!type && road >= 4)) return plankPixel(x, y, road);
    if (type === 1) {
      const row = y >> 2, off = row & 1 ? 4 : 0, lx = (x + off) & 7, ly = y & 3;
      if (ly === 3 || lx === 7) return R.mudJoint;
      if (ly === 0) return R.mudHi;
      const n = hash(x, y);
      if (n < 0.1) return R.mudSpeck;
      return lx === 6 || n < 0.25 ? R.mudLo : R.mud;
    }
    if (type === 2) {
      const lx = x & 7, ly = y & 7, v = hash(x >> 3, y >> 3) < 0.5;
      if (lx === 7 || ly === 7) return R.stoneJoint;
      if (v ? ly === 3 || (lx === 3 && ly < 3) : ly === 4 || (lx === 4 && ly > 4)) return R.stoneJoint;
      if (lx === 0 || ly === 0 || (v ? ly === 4 : ly === 5)) return R.stoneHi;
      if (lx === 6 || ly === 6 || hash(x, y) < 0.08) return R.stoneLo;
      return R.stone;
    }
    if (type === 3) {
      const w = (x + (y >> 2) * 5 + frame * 2) % 10, ly = y & 3;
      if (ly === 1 && w < 2) return R.waterHi;
      if (ly === 2 && w === 3) return R.waterMid;
      return R.water;
    }
    if (type === 4) return PALM[y & 15][x & 15];
    if (type === 5) {
      const s = Math.sin(x * 0.5 + (y >> 4) * 1.3) * 1.6, v = (((y + s) % 5) + 5) % 5;
      return v < 1 ? R.duneLine : v < 2 ? R.duneLight : R.dune;
    }
    if (type === 6) {
      const cx = (x & 15) - 7.5, cy = (y & 15) - 7.5, d = Math.hypot(cx, cy), a = Math.atan2(cy, cx);
      const v = (((d * 0.9 + a * 1.6 - frame * 0.8) % 3.2) + 3.2) % 3.2;
      return v < 1.1 || d < 1.5 ? R.quickDark : R.quick;
    }
    return groundPixel(x, y, R, road);
  }

  // ---------- vehicles (16px, or 32px for the boss), all facing up ----------
  function vehicleGrid(design, frame) {
    const n = ['boss', 'king', 'catapult', 'ship', 'chief', 'driller', 'sultan', 'train', 'traincar', 'sub', 'titan'].includes(design) ? 32 : 16, g = blank(n, n);
    const px = (x, y, c) => { if (x >= 0 && y >= 0 && x < n && y < n) g[y][x] = c; };
    const rect = (x, y, w, h, c) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) px(i, j, c); };
    const tread = (x0, w, y0, y1, outerLeft) => {
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x < x0 + w; x++) {
          let c = (y + frame) % 2 === 0 ? 3 : 2;
          if (y === y0 || y === y1) c = 1;
          if (outerLeft ? x === x0 : x === x0 + w - 1) c = c === 3 ? 2 : 1;
          px(x, y, c);
        }
      }
    };
    const hull = (x0, y0, x1, y1) => {
      rect(x0, y0, x1 - x0 + 1, y1 - y0 + 1, 2);
      for (let x = x0; x <= x1; x++) { px(x, y0, 3); px(x, y1, 1); }
      for (let y = y0; y <= y1; y++) { px(x0, y, 3); px(x1, y, 1); }
    };
    const turret = (x0, y0, x1, y1, round) => {
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          if (round && (x === x0 || x === x1) && (y === y0 || y === y1)) continue;
          px(x, y, x === x1 || y === y1 ? 2 : 3);
        }
      }
    };
    const barrel = (x, y0, y1) => {
      for (let y = y0; y <= y1; y++) { px(x, y, 3); px(x + 1, y, 2); }
      px(x, y0, 2); px(x + 1, y0, 1);
    };
    const wheel = (x, y, h) => { for (let j = 0; j < h; j++) { px(x, y + j, (y + j + frame) % 2 ? 1 : 2); px(x + 1, y + j, 1); } };

    switch (design) {
      // The guardians ride armoured cars of their own: an eight-sided hull on three wheels a side,
      // a dome turret, and more guns with every cannon level
      case 'A': case 'B': case 'C': case 'D': {
        const lvl = 'ABCD'.indexOf(design);
        for (const wy of [3, 7, 11]) {
          for (const wx of [0, 14]) {
            for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) {
              const outer = wx === 0 ? i === 0 : i === 1;
              px(wx + i, wy + j, j === 1 ? ((frame + (outer ? 1 : 0)) % 2 ? 3 : 1) : '#1C1712');
            }
          }
        }
        const span = { 2: [4, 11], 3: [3, 12], 13: [3, 12], 14: [4, 11] };
        for (let y = 2; y <= 14; y++) {
          const [x0, x1] = span[y] || [2, 13];
          for (let x = x0; x <= x1; x++) px(x, y, x === x1 || y === 14 || (y === 13 && x === x1 - 1) ? 1 : x === x0 || y === 2 || (y === 3 && x === x0 + 1) ? 3 : 2);
        }
        // a gold band and the engine grille at the back
        for (let x = 4; x <= 11; x++) px(x, 12, 5);
        for (const x of [5, 7, 9]) { px(x, 13, 1); px(x + 1, 13, 2); }
        if (lvl >= 1) for (const y of [6, 10]) { px(1, y, 2); px(14, y, 1); }
        if (lvl === 3) {
          for (const [x, y] of [[2, 3], [3, 2], [13, 3], [12, 2]]) px(x, y, 5);
          for (let x = 3; x <= 12; x++) px(x, 5, x === 3 ? 3 : 1);
        }
        // guns: one, one with a muzzle brake, then two, then two heavy ones; drawn under the dome
        const gun = (x, top, brake) => {
          for (let y = top; y <= 8; y++) { px(x, y, 3); px(x + 1, y, 1); }
          if (brake) for (let i = -1; i <= 2; i++) { px(x + i, top, 1); px(x + i, top + 1, i === -1 ? 3 : i === 2 ? 1 : 2); }
          else { px(x, top, 4); px(x + 1, top, 3); }
        };
        if (lvl <= 1) gun(7, 0, lvl === 1);
        else if (lvl === 2) { gun(5, 1, false); gun(9, 1, false); }
        else { gun(5, 0, true); gun(9, 0, true); }
        // the dome, lit from the top left; the heaviest car wears a gold crown
        const r = lvl >= 2 ? 3.7 : 3.2;
        for (let y = 4; y <= 13; y++) {
          for (let x = 3; x <= 12; x++) {
            const dx = x + 0.5 - 8, dy = y + 0.5 - 9, d = Math.hypot(dx, dy);
            if (d > r) continue;
            let c = d > r - 0.85 ? (dx < 0 || dy < 0 ? 2 : 1) : dx > 0.6 && dy > 0.6 ? 2 : 3;
            if (lvl === 3 && d > r - 0.85 && dy < 0.5) c = 5;
            px(x, y, c);
          }
        }
        px(6, 7, 4); px(7, 7, 4); px(6, 8, 4);
        break;
      }
      // The gazelle: a narrow wedge on four wheels with racing stripes, a long thin gun and a small turret
      case 'G0': case 'G1': case 'G2': case 'G3': {
        const lvl = +design[1];
        for (const wy of [3, 10]) for (const wx of [1, 13]) for (let j = 0; j < 3; j++) {
          px(wx, wy + j, j === 1 ? ((frame + (wx === 1 ? 1 : 0)) % 2 ? 3 : 1) : '#1C1712'); px(wx + 1, wy + j, '#1C1712');
        }
        const span = { 1: [6, 9], 2: [5, 10], 3: [4, 11], 4: [4, 11], 14: [4, 11], 15: [5, 10] };
        for (let y = 1; y <= 15; y++) {
          const [x0, x1] = span[y] || [3, 12];
          for (let x = x0; x <= x1; x++) px(x, y, x === x1 || y === 15 ? 1 : x === x0 || y === 1 ? 3 : 2);
        }
        for (let y = 6; y <= 13; y++) { px(4, y, 5); px(11, y, 5); }
        for (const x of [6, 8]) { px(x, 14, 1); px(x + 1, 14, 3); }
        if (lvl === 3) for (const [x, y] of [[3, 13], [3, 14], [2, 14], [12, 13], [12, 14], [13, 14]]) px(x, y, 5);
        const gun = (x, top, brake) => {
          for (let y = top; y <= 8; y++) px(x, y, y === top ? 4 : 3);
          if (brake) { px(x - 1, top + 1, 1); px(x + 1, top + 1, 1); }
        };
        if (lvl <= 1) { gun(7, 0, lvl === 1); for (let y = 1; y <= 8; y++) px(8, y, 1); }
        else { gun(6, 0, lvl === 3); gun(9, 0, lvl === 3); }
        for (let y = 7; y <= 12; y++) for (let x = 5; x <= 10; x++) {
          const dx = x + 0.5 - 8, dy = y + 0.5 - 9.8, d = Math.hypot(dx, dy);
          if (d > 2.7) continue;
          px(x, y, d > 1.9 ? (dx < 0 || dy < 0 ? 2 : 1) : 3);
        }
        px(7, 8, 4);
        break;
      }
      // The mountain: broad tracks, a boxy armoured hull, a square turret and two guns at every level
      case 'H0': case 'H1': case 'H2': case 'H3': {
        const lvl = +design[1];
        tread(0, 3, 1, 15, true); tread(13, 3, 1, 15, false);
        hull(3, 3, 12, 15);
        for (let x = 4; x <= 11; x++) px(x, 14, 1);
        if (lvl >= 2) for (let y = 5; y <= 13; y += 2) { px(3, y, 5); px(12, y, 5); }
        // two guns, heavier with each level
        for (const gx of [5, 9]) {
          for (let y = lvl >= 1 ? 0 : 1; y <= 6; y++) { px(gx, y, 3); px(gx + 1, y, 1); }
          if (lvl >= 1) { px(gx - (gx === 5 ? 1 : 0), 1, 1); px(gx + (gx === 5 ? 1 : 2), 1, 1); px(gx, 0, 4); }
        }
        turret(4, 5, 11, 12, true);
        for (const [x, y] of [[5, 6], [10, 6], [5, 11], [10, 11]]) px(x, y, lvl === 3 ? 5 : 1);
        if (lvl === 3) for (let x = 6; x <= 9; x++) px(x, 5, 5);
        px(6, 7, 4); px(7, 7, 4); px(6, 8, 4);
        break;
      }
      // The archer: six small wheels, a cab in front and a fat mortar tube (two at the top levels) at the back
      case 'R0': case 'R1': case 'R2': case 'R3': {
        const lvl = +design[1];
        for (const y of [2, 7, 12]) { wheel(1, y, 3); wheel(13, y, 3); }
        rect(3, 1, 10, 14, 2);
        for (let x = 3; x <= 12; x++) { px(x, 1, 3); px(x, 14, 1); }
        for (let y = 1; y <= 14; y++) { px(3, y, 3); px(12, y, 1); }
        for (let x = 5; x <= 10; x++) { px(x, 2, 4); px(x, 3, 1); }
        px(4, 5, 5); px(11, 5, 5); px(4, 14, 5); px(11, 14, 5);
        const tube = (cx, cy, r) => {
          for (let y = Math.floor(cy - r - 1); y <= Math.ceil(cy + r + 1); y++) for (let x = Math.floor(cx - r - 1); x <= Math.ceil(cx + r + 1); x++) {
            const dx = x + 0.5 - cx, dy = y + 0.5 - cy, d = Math.hypot(dx, dy);
            if (d > r) continue;
            px(x, y, d > r - 1 ? (dx < 0 && dy < 0 ? 3 : dx > 0 ? 1 : 2) : d > r - 1.9 ? 1 : '#1C1712');
          }
        };
        if (lvl <= 1) tube(8, 9.5, lvl === 1 ? 4.2 : 3.6);
        else { tube(5.8, 9.5, 3); tube(10.2, 9.5, 3); }
        if (lvl === 3) for (const [x, y] of [[4, 4], [11, 4], [7, 14], [8, 14]]) px(x, y, 5);
        break;
      }
      case 'jeep':
        wheel(3, 3, 4); wheel(11, 3, 4); wheel(3, 10, 4); wheel(11, 10, 4);
        rect(5, 2, 6, 13, 2);
        for (let x = 5; x <= 10; x++) { px(x, 2, 1); px(x, 3, 3); px(x, 4, 3); px(x, 6, 4); px(x, 12, 5); px(x, 14, 1); }
        px(5, 5, 3); px(10, 5, 1); px(7, 9, 1); px(8, 9, 1); px(7, 10, 1); px(8, 10, 1);
        for (let y = 0; y <= 8; y++) { px(7, y, 1); px(8, y, y < 2 ? 1 : 3); }
        break;
      case 'scorpion':
        tread(1, 3, 4, 15, true); tread(12, 3, 4, 15, false);
        hull(4, 4, 11, 14);
        // pincers at the front corners
        for (const [x, y] of [[1, 1], [1, 2], [2, 3], [3, 3], [3, 2], [2, 0]]) { px(x, y, 3); px(15 - x, y, 3); }
        px(1, 0, 5); px(14, 0, 5);
        // segmented stinger running over the hull to the front
        for (let y = 4; y <= 13; y++) { const c = y % 2 ? 1 : 3; px(7, y, c); px(8, y, c === 3 ? 2 : 1); }
        for (const [x, y] of [[7, 3], [8, 3], [7, 2], [8, 2], [8, 1], [9, 1], [9, 0]]) px(x, y, 5);
        break;
      case 'mortar':
        for (const y of [2, 9, 12]) { wheel(2, y, 3); wheel(12, y, 3); }
        rect(4, 1, 8, 5, 2);
        for (let x = 5; x <= 10; x++) { px(x, 1, 1); px(x, 2, 4); px(x, 4, 3); }
        rect(4, 6, 8, 10, 2);
        for (let y = 6; y <= 15; y++) { px(4, y, 3); px(11, y, 1); }
        for (let x = 4; x <= 11; x++) px(x, 15, 1);
        for (let y = 8; y <= 13; y++) for (let x = 6; x <= 9; x++) {
          const edge = x === 6 || x === 9 || y === 8 || y === 13;
          if ((x === 6 || x === 9) && (y === 8 || y === 13)) continue;
          px(x, y, edge ? 3 : 1);
        }
        px(5, 7, 5); px(10, 7, 5); px(5, 14, 5); px(10, 14, 5);
        break;
      case 'miner':
        tread(1, 3, 1, 14, true); tread(12, 3, 1, 14, false);
        hull(4, 2, 11, 13); turret(6, 4, 9, 7, true); barrel(7, 0, 4);
        px(5, 9, 3); px(10, 9, 3); px(5, 10, 1); px(10, 10, 1);
        for (let y = 11; y <= 15; y++) for (let x = 5; x <= 10; x++) px(x, y, (x + y) % 2 ? 1 : 5);
        break;
      case 'heavy':
        tread(0, 4, 1, 15, true); tread(12, 4, 1, 15, false);
        hull(4, 3, 11, 15);
        for (let x = 5; x <= 10; x++) { px(x, 4, 1); px(x, 14, 1); }
        turret(5, 6, 10, 12, false);
        for (const [x, y] of [[5, 6], [10, 6], [5, 12], [10, 12], [7, 13], [8, 13]]) px(x, y, 5);
        px(6, 7, 4); px(7, 7, 4);
        for (let y = 0; y <= 6; y++) { px(6, y, 3); px(9, y, 2); }
        px(6, 0, 1); px(9, 0, 1);
        break;
      // The warden: a wide curved shield on struts in front of a small tracked car
      case 'warden':
        tread(2, 3, 5, 15, true); tread(11, 3, 5, 15, false);
        hull(5, 5, 10, 14); turret(6, 7, 9, 10, true);
        px(5, 12, 5); px(10, 12, 5); px(3, 4, 1); px(12, 4, 1); px(4, 4, 2); px(11, 4, 2);
        for (let x = 0; x <= 15; x++) { const y = x < 2 || x > 13 ? 3 : x < 4 || x > 11 ? 2 : 1; px(x, y - 1, '#D6E8FA'); px(x, y, '#86A9CC'); px(x, y + 1, '#2C3E55'); }
        for (const x of [2, 5, 10, 13]) px(x, x < 4 || x > 11 ? 2 : 1, 5);
        px(7, 0, 1); px(8, 0, 1); px(7, 3, 3); px(8, 3, 1); px(7, 4, 3); px(8, 4, 1); px(7, 5, 3); px(8, 5, 1);
        break;
      // The mechanic: a boxy van with a crane arm and a welding tip, tools in the back
      case 'fixer':
        wheel(2, 3, 4); wheel(12, 3, 4); wheel(2, 10, 4); wheel(12, 10, 4);
        rect(4, 2, 8, 13, 2);
        for (let x = 4; x <= 11; x++) { px(x, 2, 3); px(x, 3, 4); px(x, 14, 1); }
        for (let y = 2; y <= 14; y++) { px(4, y, 3); px(11, y, 1); }
        for (let y = 6; y <= 12; y++) for (let x = 5; x <= 10; x++) px(x, y, 1);
        for (const [x, y] of [[7, 7], [8, 7], [6, 8], [9, 8], [6, 9], [9, 9], [7, 10], [8, 10], [5, 9], [10, 8], [7, 6], [8, 11]]) px(x, y, 3);
        for (let y = 0; y <= 5; y++) px(9, y, y % 2 ? 5 : 3);
        px(8, 0, '#7FE0C8'); px(9, 0, '#F2FFFB'); px(10, 0, '#7FE0C8');
        for (let x = 4; x <= 11; x++) px(x, 13, '#4FB9A2');
        break;
      // The long gun: a low narrow hull with outriggers and a barrel nearly as long as the car
      case 'sniper':
        tread(3, 2, 6, 15, true); tread(11, 2, 6, 15, false);
        hull(5, 6, 10, 15);
        for (const [x, y] of [[2, 14], [1, 15], [13, 14], [14, 15], [2, 7], [1, 6], [13, 7], [14, 6]]) px(x, y, 3);
        turret(6, 9, 9, 13, true); px(6, 10, 4); px(9, 12, 5);
        for (let y = 0; y <= 10; y++) { px(7, y, 3); px(8, y, 1); }
        for (const y of [0, 1]) { px(6, y, 1); px(9, y, 1); }
        px(7, 0, 5); px(8, 0, 5); px(7, 5, 4);
        break;
      // Commander Salem's white car, a green pennant at the back
      case 'vip':
        wheel(2, 3, 4); wheel(12, 3, 4); wheel(2, 10, 4); wheel(12, 10, 4);
        rect(4, 2, 8, 13, 2);
        for (let x = 4; x <= 11; x++) { px(x, 2, 1); px(x, 3, 3); px(x, 14, 1); }
        for (let y = 2; y <= 14; y++) { px(4, y, 3); px(11, y, 1); }
        rect(5, 5, 6, 2, 1); for (let x = 5; x <= 10; x++) px(x, 6, 4);
        rect(6, 9, 4, 4, 3); px(6, 9, 4);
        for (const [x, y] of [[12, 13], [13, 13], [13, 14], [14, 14], [12, 12]]) px(x, y, 5);
        px(11, 11, 1); px(11, 12, 1);
        break;
      // The Scorpion King: eight stepping legs, great pincers in front, its tail curled over the back
      case 'king': {
        for (let i = 0; i < 4; i++) {
          const y0 = 13 + i * 4, lift = (i + frame) % 2;
          for (const right of [false, true]) {
            const X = x => (right ? 31 - x : x);
            for (const [x, y] of [[8, y0], [7, y0], [6, y0 - 1], [5, y0 - 1], [4, y0 - 1], [3, y0], [2, y0 + 1 - lift], [1, y0 + 2 - lift]]) px(X(x), y, 1);
            for (const [x, y] of [[8, y0 + 1], [7, y0 + 1], [6, y0], [5, y0], [4, y0], [3, y0 + 1]]) px(X(x), y, 2);
          }
        }
        for (let y = 8; y <= 30; y++) for (let x = 7; x <= 24; x++) {
          const d = Math.hypot((x + 0.5 - 16) / 8.6, (y + 0.5 - 19) / 11.4);
          if (d <= 1) px(x, y, d > 0.86 ? (x < 16 ? 3 : 1) : y % 4 === 1 ? 1 : x < 12 ? 3 : 2);
        }
        for (const right of [false, true]) {
          const X = x => (right ? 31 - x : x);
          for (const [x, y] of [[10, 10], [9, 10], [9, 9], [8, 9], [8, 8], [7, 8]]) px(X(x), y, 2);
          for (let y = 3; y <= 9; y++) for (let x = 2; x <= 9; x++) {
            const d = Math.hypot((x + 0.5 - 5.6) / 3.6, (y + 0.5 - 6.6) / 3);
            if (d <= 1) px(X(x), y, d > 0.75 ? (x < 6 ? 3 : 1) : x < 5 ? 4 : 3);
          }
          for (const [x, y, c] of [[2, 3, 3], [2, 2, 3], [3, 1, 3], [3, 0, 5], [4, 2, 2], [8, 3, 3], [8, 2, 3], [7, 1, 3], [7, 0, 5], [7, 2, 1], [5, 3, 1], [6, 3, 1]]) px(X(x), y, c);
        }
        for (const [cy, r] of [[27, 2.9], [23, 2.7], [19, 2.5], [15, 2.4]]) {
          for (let y = cy - 3; y <= cy + 3; y++) for (let x = 12; x <= 19; x++) {
            const d = Math.hypot(x + 0.5 - 16, y + 0.5 - cy);
            if (d <= r) px(x, y, d > r - 0.9 ? 1 : x < 16 && y < cy ? 4 : 3);
          }
        }
        for (const [x, y] of [[15, 12], [16, 12], [16, 11], [17, 11], [17, 10], [18, 10], [18, 9]]) px(x, y, 5);
        for (const [x, y] of [[12, 9], [14, 8], [16, 8], [18, 8], [20, 9], [13, 9], [15, 9], [17, 9], [19, 9]]) px(x, y, '#F2B134');
        break;
      }
      // The giant catapult: a wooden frame on wheels, its arm loaded with a boulder
      case 'catapult': {
        for (const y of [4, 13, 22]) { wheel(1, y, 6); wheel(29, y, 6); px(3, y + 2, 1); px(28, y + 2, 1); }
        for (let y = 5; y <= 29; y++) for (let x = 4; x <= 27; x++) {
          const beam = x <= 5 || x >= 26 || y <= 6 || y >= 28 || y === 17;
          if (beam) px(x, y, x === 4 || y === 5 ? 3 : x === 27 || y === 29 ? 1 : 2);
        }
        for (let y = 2; y <= 25; y++) { px(15, y, '#B47640'); px(16, y, '#6E4322'); }
        for (let y = 21; y <= 27; y++) for (let x = 11; x <= 20; x++) px(x, y, y === 21 || x === 11 ? 3 : y === 27 || x === 20 ? 1 : 2);
        for (let y = 0; y <= 6; y++) for (let x = 11; x <= 20; x++) {
          const d = Math.hypot(x + 0.5 - 15.5, y + 0.5 - 3);
          if (d < 4.6) px(x, y, d > 3.6 ? '#3E2412' : d < 1.6 ? '#C9C2B4' : '#8E8A82');
        }
        for (const [x, y] of [[5, 8], [26, 8], [5, 26], [26, 26]]) px(x, y, 5);
        break;
      }
      // The pirate ship, seen from above, sailing up: a pointed bow, two sails, gun ports on both sides
      case 'ship': {
        for (let y = 0; y <= 31; y++) {
          const half = y < 13 ? 1 + y * 0.72 : y > 28 ? 9.5 - (y - 28) * 0.9 : 9.5;
          const x0 = Math.round(16 - half), x1 = Math.round(16 + half) - 1;
          for (let x = x0; x <= x1; x++) px(x, y, x <= x0 + 1 ? (x === x0 ? 1 : 3) : x >= x1 - 1 ? 1 : y === 31 ? 1 : (x - 16) % 4 === 0 ? 1 : 2);
        }
        for (const y of [14, 24, 28]) for (const x of [8, 23]) { px(x, y, '#1A1208'); px(x, y + 1, '#1A1208'); }
        for (const sy of [8, 18]) {
          for (let x = 3; x <= 28; x++) {
            const bulge = Math.round(2.4 * (1 - ((x + 0.5 - 16) / 13) ** 2));
            for (let y = sy - bulge; y <= sy + 2 - bulge; y++) px(x, y, y === sy + 2 - bulge ? '#CDBE9C' : 4);
          }
          for (let x = 3; x <= 28; x++) px(x, sy + 3, 1);
          px(15, sy + 4, 1); px(16, sy + 4, 1);
        }
        for (const [x, y] of [[16, 1], [16, 2], [17, 2], [18, 2], [17, 3], [18, 3], [19, 3]]) px(x, y, 5);
        break;
      }
      // The vizier's armoured locomotive, nose up: a plough at the front, a riveted boiler with its
      // smokestack, driving wheels down both sides and the cab with a gun turret at the back
      case 'train': {
        for (const wy of [5, 12, 19, 25]) for (const wx of [3, 26]) {
          for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) px(wx + i, wy + j, j === 0 || j === 4 ? '#1C1712' : (j + frame + i) % 2 ? 1 : 3);
        }
        for (let y = 0; y <= 4; y++) for (let x = 16 - (y + 3); x <= 15 + (y + 3); x++) px(x, y, y === 0 || (x + y) % 3 === 0 ? 1 : 5);
        rect(7, 4, 18, 27, 2);
        for (let y = 4; y <= 30; y++) { px(7, y, 3); px(24, y, 1); }
        for (let x = 7; x <= 24; x++) { px(x, 4, 3); px(x, 30, 1); }
        for (let y = 6; y <= 19; y++) for (let x = 10; x <= 21; x++) px(x, y, x === 10 ? 4 : x === 21 ? 1 : x <= 13 ? 3 : 2);
        for (const y of [9, 14, 19]) for (let x = 10; x <= 21; x++) px(x, y, 1);
        for (const [x, y] of [[9, 7], [22, 7], [9, 12], [22, 12], [9, 17], [22, 17]]) px(x, y, 4);
        for (let y = 7; y <= 11; y++) for (let x = 14; x <= 17; x++) px(x, y, (x === 14 || x === 17 || y === 7 || y === 11) ? '#1C1712' : '#3A3330');
        rect(8, 21, 16, 9, 1);
        rect(9, 22, 14, 7, 2);
        for (let x = 10; x <= 21; x += 3) { px(x, 22, '#9CC7DB'); px(x + 1, 22, '#9CC7DB'); }
        for (let y = 23; y <= 28; y++) for (let x = 13; x <= 18; x++) if (Math.hypot(x - 15.5, y - 25.5) < 3.2) px(x, y, Math.hypot(x - 14.5, y - 24.5) < 1.6 ? 3 : 2);
        for (let y = 15; y <= 23; y++) { px(15, y, 3); px(16, y, 1); }
        for (let x = 9; x <= 22; x++) px(x, 20, 5);
        break;
      }
      // The giant submarine from above, nose up: a long riveted hull, bow and stern planes, two deck guns,
      // the conning tower with its periscope and a red scorpion stripe, and the screw at the stern
      case 'sub': {
        const half = y => (y < 7 ? 2.2 + Math.sqrt(Math.max(0, y)) * 2.1 : y < 22 ? 7.6 : 7.6 - (y - 21) * 0.62);
        for (const [y0, w] of [[8, 13], [25, 12]]) for (let j = 0; j < 4; j++) for (let i = 0; i < w - j; i++) { px(15 - i, y0 + j, j === 0 ? 3 : j === 3 ? 1 : 2); px(16 + i, y0 + j, j === 0 ? 3 : 1); }
        for (let y = 0; y < 31; y++) for (let x = 0; x < 32; x++) {
          const d = Math.abs(x + 0.5 - 16), h = half(y);
          if (d <= h) px(x, y, d > h - 1.1 ? 1 : x < 13 ? 3 : x > 19 ? 1 : 2);
        }
        for (const y of [5, 10, 21, 26]) for (let x = 0; x < 32; x++) if (Math.abs(x + 0.5 - 16) < half(y) - 1.2) px(x, y, 1);
        for (const [x, y] of [[11, 8], [20, 8], [10, 13], [21, 13], [10, 18], [21, 18], [12, 24], [19, 24]]) px(x, y, 4);
        for (const y0 of [4, 23]) { rect(13, y0 + 2, 6, 4, 1); rect(14, y0 + 3, 4, 2, 3); }
        rect(15, 1, 2, 6, 1); px(15, 1, 4); rect(15, 27, 2, 3, 1);
        for (let y = 11; y <= 21; y++) for (let x = 11; x <= 20; x++) { const d = Math.hypot((x + 0.5 - 16) / 4.6, (y + 0.5 - 16.4) / 5.6); if (d <= 1) px(x, y, d > 0.8 ? 1 : x < 15 ? 4 : 3); }
        rect(12, 18, 8, 2, 5);
        rect(15, 13, 2, 3, '#1C1712'); px(15, 13, '#9CE8FF'); px(16, 13, '#9CE8FF');
        for (let i = 0; i < 4; i++) { px(12 + i + (frame ? 4 : 0), 31, 4); px(19 - i - (frame ? 4 : 0), 30, 1); }
        break;
      }
      // The brass giant from above, facing up: great shoulders and fists, a domed head with one burning eye,
      // green copper seams, and the glowing grate of its furnace at the back
      case 'titan': {
        const ball = (cx, cy, r, core) => { for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy); if (d <= r) px(x, y, d > r - 1.1 ? 1 : x + y < cx + cy - r * 0.7 ? 4 : x + y > cx + cy + r * 0.7 ? 2 : core || 3); } };
        const T = '#4C9A86', step = frame ? 1 : -1;
        for (const [fx, q] of [[9, step], [19, -step]]) { rect(fx, 21 + q, 5, 9, 1); rect(fx + 1, 22 + q, 3, 7, 2); }
        for (const [cx, q] of [[5, step], [27, -step]]) { rect(cx - 2, 7 + q, 4, 9, 1); rect(cx - 1, 7 + q, 2, 9, 2); ball(cx, 6 + q, 4.3); for (const k of [-2, 0, 2]) px(cx + k - (cx > 16 ? 1 : 0), 3 + q, 1); }
        ball(16, 18, 10.6);
        for (let x = 8; x <= 23; x++) px(x, 20, T);
        for (let y = 12; y <= 27; y++) { px(9, y, y & 1 ? T : 1); px(22, y, y & 1 ? T : 1); }
        ball(5.5, 15.5, 4.8); ball(26.5, 15.5, 4.8);
        px(5, 15, T); px(6, 15, T); px(25, 15, T); px(26, 15, T);
        for (let y = 22; y <= 26; y++) for (let x = 12; x <= 19; x++) px(x, y, y === 22 || y === 26 || x === 12 || x === 19 ? 1 : (x + frame) & 1 ? 5 : '#FFC14A');
        ball(16, 12, 6);
        rect(12, 8, 8, 3, 1); rect(13, 8, 6, 2, 5); rect(15, 8, 2, 2, '#FFF3B0');
        for (let y = 11; y <= 17; y++) { px(15, y, T); px(16, y, 1); }
        break;
      }
      // An armoured flatcar on two bogies, couplings at both ends, with a gun turret in the middle
      case 'traincar': {
        for (const wy of [3, 23]) for (const wx of [4, 25]) {
          for (let j = 0; j < 6; j++) for (let i = 0; i < 3; i++) px(wx + i, wy + j, j === 0 || j === 5 ? '#1C1712' : (j + frame + i) % 2 ? 1 : 3);
        }
        for (const y of [0, 1, 30, 31]) { px(15, y, '#1C1712'); px(16, y, '#1C1712'); }
        rect(7, 2, 18, 28, 2);
        for (let y = 2; y <= 29; y++) { px(7, y, 3); px(24, y, 1); }
        for (let x = 7; x <= 24; x++) { px(x, 2, 3); px(x, 29, 1); }
        for (const y of [5, 26]) for (let x = 8; x <= 23; x++) px(x, y, (x & 1) ? 1 : 5);
        for (const [x, y] of [[9, 4], [22, 4], [9, 27], [22, 27], [9, 15], [22, 15]]) px(x, y, 4);
        for (let y = 9; y <= 22; y++) for (let x = 9; x <= 22; x++) {
          const d = Math.hypot(x - 15.5, y - 15.5);
          if (d < 6.6) px(x, y, d > 5.6 ? 1 : d < 2 ? 4 : x + y < 30 ? 3 : 2);
        }
        break;
      }
      // the gang's loot wagon: a cab up front and an open bed heaped with stolen gold
      case 'wagon': {
        wheel(1, 2, 4); wheel(13, 2, 4); wheel(1, 10, 4); wheel(13, 10, 4);
        rect(4, 1, 8, 5, 2);
        for (let x = 4; x <= 11; x++) { px(x, 1, 1); px(x, 5, 1); }
        for (let y = 1; y <= 5; y++) { px(4, y, 1); px(11, y, 1); }
        for (let x = 5; x <= 10; x++) px(x, 2, '#9CC7DB');
        px(5, 3, 3); px(10, 3, 3); px(6, 4, 4);
        rect(3, 6, 10, 9, 1);
        rect(4, 7, 8, 7, 2);
        for (let x = 3; x <= 12; x++) px(x, 6, 5);
        rect(5, 8, 4, 3, '#B8862A');
        for (let x = 5; x <= 8; x++) px(x, 8, '#F2B134');
        px(7, 8, '#FFE27A'); px(6, 9, '#5A3A10'); px(7, 9, '#5A3A10');
        rect(9, 8, 2, 3, '#C9A26B'); px(10, 10, '#8E6A3E'); px(9, 8, '#E2C89A');
        for (const [x, y] of [[5, 12], [7, 11], [8, 12], [10, 12], [6, 13], [9, 13]]) px(x, y, (x + y) & 1 ? '#F2B134' : '#FFE27A');
        break;
      }
      // the giant driller: a spiral drill bit on a tracked hull with hazard stripes and smoking stacks
      case 'driller': {
        tread(0, 6, 9, 31, true); tread(26, 6, 9, 31, false);
        hull(6, 11, 25, 31);
        for (let x = 7; x <= 24; x++) for (const y of [12, 13]) px(x, y, ((x + y) >> 1) % 2 ? '#F2B134' : 1);
        rect(10, 17, 12, 6, 3);
        for (let x = 10; x <= 21; x++) { px(x, 17, 4); px(x, 22, 1); }
        for (let x = 12; x <= 19; x++) { px(x, 19, '#9CC7DB'); px(x, 20, '#6E9CB4'); }
        for (let y = 24; y <= 29; y += 2) for (let x = 11; x <= 20; x++) px(x, y, 1);
        for (const ex of [8, 22]) { rect(ex, 26, 2, 4, 1); px(ex, 26, 5); px(ex + 1, 26, 5); }
        // the bit: a steel cone with a spiral groove that turns as it moves
        for (let y = 0; y <= 11; y++) {
          const hw = 1 + y * 0.8;
          for (let x = 0; x < 32; x++) {
            const dx = x + 0.5 - 16;
            if (Math.abs(dx) > hw) continue;
            const band = ((Math.floor(dx * 0.7 + y * 1.1 + frame * 2) % 4) + 4) % 4;
            const lit = dx < 0 ? 1 : 0;
            px(x, y, Math.abs(dx) > hw - 1 ? 1 : band === 0 ? '#4E535C' : band === 1 ? (lit ? '#F2F4F7' : '#C4C9D1') : (lit ? '#B9BFC8' : '#8A909A'));
          }
        }
        px(15, 0, '#F2F4F7'); px(16, 0, '#C4C9D1');
        for (let x = 6; x <= 25; x++) { px(x, 10, 1); px(x, 11, x & 1 ? 2 : 3); }
        break;
      }
      // The Scorpion Sultan: a heavy war machine with gold trim, pincers in front, a twin cannon,
      // a crowned dome and a scorpion's tail curled over its back
      case 'sultan': {
        const G = '#F2B134';
        tread(0, 6, 7, 31, true); tread(26, 6, 7, 31, false);
        hull(6, 10, 25, 31);
        for (let x = 6; x <= 25; x++) { px(x, 10, x & 1 ? G : 1); px(x, 31, 1); }
        for (let y = 11; y <= 30; y++) { px(6, y, y & 1 ? G : 3); px(25, y, y & 1 ? G : 1); }
        for (const right of [false, true]) {
          const X = x => (right ? 31 - x : x);
          for (const [x, y] of [[9, 11], [8, 11], [8, 10], [7, 10], [7, 9], [6, 9]]) px(X(x), y, 2);
          for (let y = 1; y <= 9; y++) for (let x = 1; x <= 10; x++) {
            const d = Math.hypot((x + 0.5 - 5.5) / 4.3, (y + 0.5 - 5.5) / 3.7);
            if (d <= 1) px(X(x), y, d > 0.78 ? (x < 5 ? 3 : 1) : x < 4 ? 4 : 3);
          }
          for (const [x, y, c] of [[1, 2, 3], [2, 1, 3], [2, 0, 5], [9, 2, 3], [8, 1, 3], [8, 0, 5], [4, 4, 1], [5, 4, 1], [6, 4, 1], [3, 7, G], [7, 7, G]]) px(X(x), y, c);
        }
        for (const bx of [13, 17]) { for (let y = 2; y <= 13; y++) { px(bx, y, 3); px(bx + 1, y, 2); } px(bx, 2, 1); px(bx + 1, 2, 1); px(bx, 5, G); px(bx + 1, 5, G); }
        for (let y = 11; y <= 24; y++) for (let x = 8; x <= 23; x++) {
          const d = Math.hypot(x + 0.5 - 16, y + 0.5 - 17.5);
          if (d <= 6.8) px(x, y, d > 5.9 ? 1 : x < 14 && y < 16 ? 4 : 3);
        }
        for (const [x, y] of [[12, 16], [12, 15], [13, 14], [14, 15], [15, 14], [15, 13], [16, 12], [16, 13], [17, 14], [17, 13], [18, 15], [19, 14], [20, 15], [20, 16], [13, 16], [14, 16], [15, 16], [16, 16], [17, 16], [18, 16], [19, 16], [13, 15], [16, 14], [19, 15]]) px(x, y, G);
        px(16, 15, 5); px(13, 13, '#FFE27A'); px(16, 11, '#FFE27A'); px(19, 13, '#FFE27A');
        for (const [cy, r] of [[29.5, 2.7], [27, 2.5], [24.6, 2.3]]) {
          for (let y = Math.floor(cy - 3); y <= Math.ceil(cy + 3); y++) for (let x = 12; x <= 19; x++) {
            const d = Math.hypot(x + 0.5 - 16, y + 0.5 - cy);
            if (d <= r) px(x, y, d > r - 0.9 ? 1 : x < 16 && y < cy ? 4 : 3);
          }
        }
        for (const [x, y] of [[16, 22], [15, 22], [15, 21], [16, 21], [16, 20], [17, 20], [17, 19]]) px(x, y, 5);
        px(10, 12, 5); px(21, 12, 5);
        break;
      }
      case 'boss': case 'chief': {
        tread(0, 6, 2, 31, true); tread(26, 6, 2, 31, false);
        hull(6, 4, 25, 31);
        // battlements along the edges: a fortress on tracks
        for (let x = 6; x <= 25; x++) px(x, 5, (x >> 1) % 2 ? 1 : 3);
        for (let y = 6; y <= 30; y++) { px(7, y, (y >> 1) % 2 ? 1 : 3); px(24, y, (y >> 1) % 2 ? 1 : 3); }
        for (let y = 9; y <= 26; y++) {
          for (let x = 8; x <= 23; x++) {
            const d = Math.hypot(x + 0.5 - 16, y + 0.5 - 18);
            if (d <= 7.5) px(x, y, d > 6.5 ? 1 : d < 3 ? 5 : d < 3.8 ? 1 : x < 14 && y < 15 ? 4 : 3);
          }
        }
        for (const bx of [10, 15, 20]) { for (let y = 0; y <= 11; y++) { px(bx, y, 3); px(bx + 1, y, 2); } px(bx, 0, 1); px(bx + 1, 0, 1); }
        if (design === 'chief') {
          // the gang's chief: a gold crown on the turret and red banners at the corners
          for (const [x, y] of [[12, 14], [14, 12], [16, 11], [18, 12], [20, 14], [13, 14], [15, 13], [16, 13], [17, 13], [19, 14], [14, 15], [18, 15]]) px(x, y, '#F2B134');
          for (const [x, y] of [[6, 4], [7, 4], [6, 5], [25, 4], [24, 4], [25, 5], [6, 30], [7, 30], [25, 30], [24, 30]]) px(x, y, 5);
        }
        break;
      }
    }
    return g;
  }

  const cache = new Map();
  function vehicle(design, pal, frame, dir) {
    const key = design + pal + frame + dir;
    let c = cache.get(key);
    if (!c) {
      let g = vehicleGrid(design, frame);
      const skin = pal.startsWith('sk_') && SKINS[pal.slice(3)];
      if (skin && skin.pattern) g = g.map((row, y) => row.map((v, x) => PATTERNS[skin.pattern](x, y, v)));
      for (let i = 0; i < dir; i++) g = rotate(g);
      c = toCanvas(g, PAL[pal]);
      cache.set(key, c);
    }
    return c;
  }
  function shadow(design, dir) {
    const key = 'sh' + design + dir;
    let c = cache.get(key);
    if (!c) {
      let g = vehicleGrid(design, 0);
      for (let i = 0; i < dir; i++) g = rotate(g);
      c = toCanvas(g.map(r => r.map(v => (v ? '#000000' : 0))));
      cache.set(key, c);
    }
    return c;
  }

  // ---------- the well, towers and other pieces ----------
  function wellCanvas(state) {
    const g = blank(16, 16);
    const rnd = rng(state * 31 + 7);
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const d = Math.hypot(x + 0.5 - 8, y + 0.5 - 8), a = Math.atan2(y + 0.5 - 8, x + 0.5 - 8);
        if (d > 7.6) continue;
        if (state === 2) {
          if (d > 5.2 && rnd() < 0.55) g[y][x] = rnd() < 0.5 ? '#8C8272' : '#B4AA98';
          else if (d < 4.5) g[y][x] = rnd() < 0.3 ? '#4E3E2A' : '#5E4A32';
          continue;
        }
        if (d > 5.2) {
          const seg = Math.floor((a + Math.PI) / (Math.PI * 2) * 12);
          g[y][x] = d > 7 ? '#5D564B' : seg % 2 ? '#B4AA98' : '#D2C9B6';
          if (state === 1 && rnd() < 0.18) g[y][x] = '#3A342C';
        } else if (d > 4.4) g[y][x] = '#5D564B';
        else g[y][x] = state === 1 ? (d < 2.5 ? '#13606B' : '#0F4E58') : d < 2 || (x < 7 && y < 7 && d < 3.5) ? '#7FE0E6' : '#1E9AA8';
      }
    }
    if (state !== 2) {
      for (let x = 2; x <= 13; x++) { g[6][x] = '#A86B3C'; g[7][x] = '#7A4A24'; }
      for (let y = 4; y <= 9; y++) { g[y][1] = '#5E3A1A'; g[y][14] = '#5E3A1A'; }
      g[8][7] = '#D9C08A'; g[9][7] = '#D9C08A'; g[10][7] = '#5E3A1A'; g[10][8] = '#5E3A1A'; g[11][7] = '#3E2610';
    } else {
      for (const [x, y] of [[1, 6], [2, 6], [3, 7], [11, 8], [12, 8], [13, 9]]) g[y][x] = '#7A4A24';
    }
    return toCanvas(outline(g, '#3A2A1A'));
  }

  const SCORPION = ['..y..y.', '...yy..', '..yy...', '.yyyyy.', 'y.yyy.y', '.yyyyy.', 'y.....y'];
  function towerCanvas(state) {
    const g = blank(16, 16);
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const edge = x < 2 || y < 2 || x > 13 || y > 13;
        if (edge) {
          const merlon = (x < 2 || x > 13) ? (y % 5 !== 2) : (x % 5 !== 2);
          g[y][x] = merlon ? ((x + y) % 2 ? '#625C66' : '#7B7484') : '#2B2430';
          if (x === 0 || y === 0) g[y][x] = merlon ? '#958DA0' : '#2B2430';
        } else g[y][x] = '#2B2430';
      }
    }
    for (let y = 4; y <= 11; y++) for (let x = 4; x <= 11; x++) g[y][x] = y === 4 || x === 4 ? '#E0574A' : '#C0392B';
    SCORPION.forEach((r, j) => [...r].forEach((ch, i) => { if (ch === 'y') g[5 + j][4 + i] = '#F2B134'; }));
    if (state >= 1) for (const [x, y] of [[2, 5], [3, 6], [3, 7], [12, 9], [12, 10], [13, 11], [6, 13], [7, 12]]) g[y][x] = '#141017';
    if (state >= 2) for (const [x, y] of [[10, 2], [10, 3], [11, 3], [2, 11], [3, 11], [4, 12], [9, 13], [13, 4]]) g[y][x] = '#141017';
    return toCanvas(g);
  }
  // A cage of the scorpion gang with a prisoner inside; bars go missing as it is shot
  function cageCanvas(state) {
    const g = blank(16, 16);
    for (let y = 4; y <= 11; y++) for (let x = 5; x <= 10; x++) g[y][x] = y < 7 ? (x + y) % 2 ? '#C0392B' : '#F4EFE6' : '#ECE6DA';
    g[5][7] = '#C68A50'; g[5][8] = '#C68A50';
    for (let y = 1; y <= 14; y++) for (let x = 1; x <= 14; x++) {
      const frame = x === 1 || x === 14 || y === 1 || y === 14, bar = x % 3 === 1;
      const broken = (state >= 1 && (x === 4 || x === 10) && y > 6) || (state >= 2 && x === 7);
      if (frame) g[y][x] = y === 1 || x === 1 ? '#9C6431' : '#5A3418';
      else if (bar && !broken) g[y][x] = x === 1 ? '#9C6431' : '#7A4A24';
    }
    return toCanvas(outline(g, '#1A1208'));
  }
  // A freed prisoner seen from above: a red-checked shemagh with its black agal, white shoulders, swinging arms
  function prisonerCanvas(frame, hurt) {
    const g = blank(16, 16);
    for (let y = 6; y <= 13; y++) for (let x = 2; x <= 13; x++) {
      const d = Math.hypot((x + 0.5 - 8) / 5.6, (y + 0.5 - 10) / 3.2);
      if (d <= 1) g[y][x] = x < 8 ? '#FFFFFF' : '#D8D2C4';
    }
    const swing = frame ? 1 : -1;
    for (const [x, y] of [[1, 9 + swing], [1, 10 + swing], [14, 9 - swing], [14, 10 - swing]]) g[y][x] = '#C68A50';
    for (let y = 2; y <= 12; y++) for (let x = 3; x <= 12; x++) {
      const d = Math.hypot(x + 0.5 - 8, y + 0.5 - 7);
      if (d <= 3.2) g[y][x] = (x + y) % 2 ? '#C0392B' : '#F4EFE6';
    }
    if (hurt) for (const row of g) for (let x = 0; x < 16; x++) if (row[x]) row[x] = '#FFFFFF';
    return toCanvas(outline(g, '#1A1208'));
  }

  function rubbleCanvas(seed) {
    const g = blank(16, 16), rnd = rng(seed);
    for (let i = 0; i < 26; i++) {
      const x = 1 + Math.floor(rnd() * 14), y = 1 + Math.floor(rnd() * 14);
      g[y][x] = rnd() < 0.5 ? '#4A4450' : '#6E6676';
      if (rnd() < 0.5 && x < 15) g[y][x + 1] = '#2E2933';
    }
    return toCanvas(g);
  }

  const CAMEL_COLORS = { b: '#B98552', l: '#D9A86C', d: '#6B4423', k: '#1A1A1A', r: '#C0392B', t: '#1FA3A3', y: '#F2B134' };
  const CAMEL_TOP = [
    '................',
    '............lb..',
    '............bbkb',
    '....yyy......bbl',
    '...yrrry....b...',
    '...rtttr...bb...',
    '..rtytytr.bb....',
    '..bbbbbbbbbb....',
    'dbbbbbbbbbbb....',
    'dlbbbbbbbbbl....',
    '..bbbbbbbbb.....',
  ];
  const CAMEL_LEGS = [
    ['..b.b...b.b.....', '..b.b...b.b.....', '..b.b...b.b.....', '..d.d...d.d.....'],
    ['..b..b.b..b.....', '.b...b.b...b....', '.b...b.b...b....', '.d...d.d...d....'],
  ];
  function camelCanvas(frame, left, hurt) {
    let g = fromStrings(CAMEL_TOP.concat(CAMEL_LEGS[frame], ['................']), hurt ? { b: '#FFFFFF', l: '#FFFFFF', d: '#DDDDDD', k: '#888888', r: '#FFFFFF', t: '#FFFFFF', y: '#FFFFFF' } : CAMEL_COLORS);
    if (left) g = flipX(g);
    return toCanvas(outline(g, '#3A2414'));
  }

  const SKIN = [
    '................',
    '..........w.....',
    '......kk..ww....',
    '.....kyyk.......',
    '......bb........',
    '.....bbbb.......',
    '....bbllbb......',
    '...bbllbbbb.....',
    '...bllbbbbbb....',
    '..bbllbbbbbbb...',
    '..bbbbbbbbbbd...',
    '..bbbbbbbbbdd...',
    '...dbbbbbbdd....',
    '....ddddddd.....',
  ];
  const skinCanvas = () => toCanvas(outline(fromStrings(SKIN, { b: '#8B5A2B', l: '#B07A45', d: '#5E3A1A', y: '#E0B040', k: '#3A2A1A', w: '#4FC3F7' }), '#2A1A0A'));

  const mineCanvas = on => toCanvas(fromStrings(['..kkkk..', '.kgggGk.', 'kggrrgGk', 'kggrrggk', 'kgggggGk', '.kgggGk.', '..kkkk..'],
    { k: '#1C1C1C', g: '#4A4A4A', G: '#6E6E6E', r: on ? '#FF3B2F' : '#7A1810' }));

  const LANTERN = ['....yy....', '...kyyk...', '..kkkkkk..', '.kOoOoOok.', '.kOoOoOok.', '.koOoOoOk.', '.kOoOoOok.', '..kkkkkk..', '...kyyk...', '....kk....'];
  const lanternCanvas = () => toCanvas(fromStrings(LANTERN, { O: '#FFE08A', o: '#F2A62B', k: '#5A3A12', y: '#C9A23A' }));

  const DHOW = [
    '..............m.................',
    '.............wm.................',
    '............wwm.................',
    '...........wwWm.................',
    '..........wwwWm.................',
    '.........wwwwWmw................',
    '........wwwwwWmww...............',
    '.......wwwwwwWmwww..............',
    '......wwwwwwwWmwwww.............',
    '.....wwwwwwwwWmwwwww............',
    '..hhhhhhhhhhhhmhhhhhhhhhhhhhh...',
    '...HHHHyHHHHHHHHHHHHHyHHHHHHh...',
    '....HHHHHHHHHHHHHHHHHHHHHHHH....',
    '.....hhhhhhhhhhhhhhhhhhhhhh.....',
    '......ff.ff.ff.ff.ff.ff.ff......',
  ];
  const dhowCanvas = () => toCanvas(fromStrings(DHOW, { w: '#F5EFE0', W: '#D8CDB6', m: '#5A3A1A', h: '#A86B3C', H: '#7A4A24', y: '#F2B134', f: '#E8F7FF' }));

  const FALCON = [
    mirror(['........', '.......k', '......ky', '......bb', '.....bBl', 'bb..bbBl', '.bbbbbBl', '..bbbbBl', '...bbbBl', '....bbBl', '......bl', '......bB', '.....bb.', '.....b..', '........', '........']),
    mirror(['........', '.......k', '......ky', '......bb', '.....bBl', '....bbBl', '...bbbBl', '...bbbBl', '....bbBl', '.....bBl', '......bl', '......bB', '.....bb.', '.....b..', '........', '........']),
  ];
  const falconCanvas = f => toCanvas(outline(fromStrings(FALCON[f], { b: '#6B4A2E', B: '#8E6640', l: '#E8D9BC', k: '#2A1E14', y: '#F2B134' }), '#20160C'));

  // ---------- power-ups ----------
  function powerupCanvas(type) {
    let g = blank(16, 16);
    const px = (x, y, c) => { if (x >= 0 && y >= 0 && x < 16 && y < 16) g[y][x] = c; };
    if (type === 'shield') {
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const d = Math.hypot(x + 0.5 - 8, y + 0.5 - 8);
          if (d > 6.9) continue;
          px(x, y, d > 5.6 ? (x + y < 15 ? '#E8C25A' : '#B48A28') : d < 1.6 ? '#F2B134' : d > 2.6 && d < 3.5 ? '#5E6E7E' : x + y < 13 ? '#C2CDD8' : '#8E9CAB');
        }
      }
      px(4, 5, '#FFFFFF'); px(5, 4, '#FFFFFF');
      for (const [x, y] of [[8, 3], [8, 12], [3, 8], [12, 8]]) px(x, y, '#5E6E7E');
    } else if (type === 'whirl') {
      for (let t = 0; t < 24; t += 0.25) {
        const r = 0.6 + t * 0.27, a = t * 0.8;
        const x = Math.round(7.5 + Math.cos(a) * r), y = Math.round(9 + Math.sin(a) * r * 0.7 - t * 0.12);
        px(x, y, t < 8 ? '#8E6A3A' : t < 16 ? '#C9A266' : '#EED7A6');
      }
    } else if (type === 'mason') {
      for (let y = 8; y <= 14; y++) {
        for (let x = 1; x <= 14; x++) {
          const off = y > 11 ? 3 : 0, joint = y === 11 || y === 14 || (x + off) % 6 === 0;
          px(x, y, joint ? '#5D564B' : y === 8 || y === 12 ? '#DCD3C2' : '#B4AA98');
        }
      }
      for (const [x, y] of [[10, 1], [11, 2], [12, 3], [11, 4], [10, 5], [9, 4], [8, 3], [9, 2], [10, 2], [10, 3], [10, 4], [11, 3], [9, 3]]) px(x, y, y < 3 || x > 10 ? '#E6EAF0' : '#AEB6C2');
      px(9, 6, '#7A4A24'); px(8, 7, '#7A4A24'); px(7, 7, '#A86B3C');
    } else if (type === 'hammer') {
      for (let y = 2; y <= 6; y++) for (let x = 2; x <= 11; x++) px(x, y, y === 2 ? '#C6CDD6' : y === 6 ? '#3F454E' : x < 5 ? '#6B737E' : '#8C949F');
      for (let y = 7; y <= 14; y++) { px(7, y, '#A86B3C'); px(8, y, '#7A4A24'); }
      for (const [x, y] of [[13, 1], [14, 3], [12, 0], [1, 9], [3, 10], [13, 8]]) px(x, y, '#F2B134');
    } else if (type === 'falcon') {
      g = fromStrings(FALCON[0], { b: '#6B4A2E', B: '#8E6640', l: '#E8D9BC', k: '#2A1E14', y: '#F2B134' });
    } else if (type === 'dates') {
      for (let x = 4; x <= 11; x++) px(x, 2, '#E0A030');
      for (const [x, y] of [[3, 3], [12, 3], [7, 3], [8, 3]]) px(x, y, '#E0A030');
      for (const [cx, cy] of [[4, 6], [8, 6], [12, 6], [6, 10], [10, 10], [8, 13]]) {
        for (let y = cy - 2; y <= cy + 2; y++) for (let x = cx - 1; x <= cx + 1; x++) {
          if ((y === cy - 2 || y === cy + 2) && x !== cx) continue;
          px(x, y, x === cx - 1 && y < cy ? '#C0702E' : '#7A3B12');
        }
      }
    } else if (type === 'coffee') {
      for (let y = 9; y <= 15; y++) {
        const half = y < 11 ? 2 : y < 13 ? 3 : y < 15 ? 4 : 3;
        for (let x = 8 - half; x <= 7 + half; x++) px(x, y, x < 7 ? '#F2CF5A' : x < 9 ? '#D4A938' : '#9C7A20');
      }
      for (let y = 6; y <= 8; y++) for (let x = 6; x <= 9; x++) px(x, y, x < 8 ? '#D4A938' : '#9C7A20');
      for (let x = 5; x <= 10; x++) px(x, 5, '#9C7A20');
      for (let y = 2; y <= 4; y++) for (let x = 7; x <= 8; x++) px(x, y, '#D4A938');
      px(7, 1, '#F2CF5A');
      for (const [x, y] of [[3, 10], [2, 9], [1, 8], [1, 7], [0, 6], [4, 11]]) px(x, y, '#D4A938');
      for (const [x, y] of [[12, 7], [13, 8], [13, 9], [13, 10], [12, 11]]) px(x, y, '#9C7A20');
    } else if (type === 'najda') {
      // the rescue banner: a green flag with a white star on a gold pole
      for (let y = 1; y <= 15; y++) { px(3, y, '#E2B848'); px(4, y, '#9C7A20'); }
      px(3, 0, '#FFF2B8'); px(4, 0, '#E2B848');
      for (let y = 2; y <= 9; y++) {
        const end = 13 - (y === 2 || y === 9 ? 1 : 0) + (y > 3 && y < 8 ? (y % 2) : 0);
        for (let x = 5; x <= end; x++) px(x, y, y <= 3 ? '#3FB36A' : y >= 8 ? '#14603A' : '#1F8A55');
      }
      for (const [x, y] of [[9, 3], [9, 4], [9, 6], [9, 7], [7, 5], [8, 5], [10, 5], [11, 5], [8, 4], [10, 4], [8, 6], [10, 6], [9, 5]]) px(x, y, '#FFFFFF');
    } else if (type === 'triple') {
      // three brass shells side by side, the middle one tallest
      for (const [cx, top] of [[3, 5], [7, 2], [11, 5]]) {
        px(cx, top, '#FFF2B8'); px(cx + 1, top, '#F2CF5A');
        for (let y = top + 1; y <= 13; y++) {
          const band = y === 12 || y === 13;
          px(cx - 1, y, band ? '#7A5A14' : y === top + 1 ? '#F2CF5A' : '#E2B848');
          px(cx, y, band ? '#9C7A20' : '#F6DA7A');
          px(cx + 1, y, band ? '#7A5A14' : '#B88A22');
          px(cx + 2, y, band ? '#5E4410' : '#9C7A20');
        }
      }
      for (const [x, y] of [[1, 2], [14, 2], [1, 9], [14, 10]]) px(x, y, '#FF9A3C');
    } else if (type === 'qirba') {
      g = fromStrings(SKIN, { b: '#8B5A2B', l: '#B07A45', d: '#5E3A1A', y: '#E0B040', k: '#3A2A1A', w: '#4FC3F7' });
    }
    return toCanvas(outline(g, '#1A1208'));
  }

  // ---------- oil barrels, supply crates and the cargo plane ----------
  const BARREL = [
    '..kkkkkk..',
    '.kLLLLLLk.',
    'kLLdLLLLLk',
    'kRLLLLLLRk',
    'kRRRRRRRRk',
    'krllrrrrRk',
    'kyybyybyyk',
    'kybyybyybk',
    'krllrrrrRk',
    'kRRRRRRRRk',
    'krlrrrrrRk',
    '.kkkkkkkk.',
  ];
  function barrelCanvas(hot) {
    const map = hot ? { k: '#3A1408', L: '#FFE0B0', d: '#8E3A1A', R: '#E0502E', r: '#FF8A3C', l: '#FFD0A0', y: '#FFF2B8', b: '#8E3A1A' }
      : { k: '#1A1208', L: '#E8705A', d: '#4A2A1A', R: '#8E1E12', r: '#C8281A', l: '#E85A3A', y: '#F2B134', b: '#2A1E14' };
    return toCanvas(fromStrings(BARREL, map));
  }
  function crateCanvas(blink) {
    const c = document.createElement('canvas');
    c.width = c.height = 16;
    const g = c.getContext('2d');
    g.fillStyle = '#1A1208'; g.fillRect(1, 2, 14, 13);
    g.fillStyle = blink ? '#E2C9A0' : '#A86B3C'; g.fillRect(2, 3, 12, 11);
    g.fillStyle = blink ? '#F6E7C4' : '#C68B57';
    for (const y of [3, 7, 11]) g.fillRect(2, y, 12, 2);
    g.fillStyle = '#6E4322';
    for (const y of [6, 10]) g.fillRect(2, y, 12, 1);
    g.fillStyle = '#8C949F';
    for (const [x, y] of [[2, 3], [12, 3], [2, 12], [12, 12]]) g.fillRect(x, y, 2, 2);
    g.fillStyle = '#1A1208'; g.fillRect(5, 5, 6, 6);
    g.fillStyle = '#1F8A55'; g.fillRect(6, 6, 4, 4);
    g.fillStyle = '#FFFFFF'; g.fillRect(7, 6, 2, 4); g.fillRect(6, 7, 4, 2);
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(2, 3, 12, 1);
    return c;
  }
  function chuteCanvas() {
    const c = document.createElement('canvas');
    c.width = 20; c.height = 14;
    const g = c.getContext('2d');
    for (let x = 0; x < 20; x++) {
      const d = Math.abs(x - 9.5) / 10, top = Math.round(1 + d * d * 6);
      g.fillStyle = '#1A1208'; g.fillRect(x, top, 1, 1);
      g.fillStyle = Math.floor(x / 4) % 2 ? '#E8763A' : '#F6F2E8';
      g.fillRect(x, top + 1, 1, 6 - Math.round(d * 2));
    }
    g.fillStyle = '#1A1208';
    for (let x = 0; x < 20; x += 4) g.fillRect(x, 7, 1, 1);
    g.fillStyle = 'rgba(40,30,20,0.8)';
    for (let i = 0; i < 6; i++) { g.fillRect(Math.round(1 + i * 0.9), 8 + i, 1, 1); g.fillRect(Math.round(18 - i * 0.9), 8 + i, 1, 1); g.fillRect(10, 8 + i, 1, 1); }
    return c;
  }
  // a twin-propeller cargo plane seen from above, flying right
  function planeCanvas(frame, shadow) {
    const c = document.createElement('canvas');
    c.width = 40; c.height = 32;
    const g = c.getContext('2d');
    const col = shadow ? ['#000', '#000', '#000', '#000', '#000'] : ['#1A1208', '#5B5F43', '#8A8F6A', '#B5BA90', '#2A3A4A'];
    const R = (x, y, w, h, i) => { g.fillStyle = col[i]; g.fillRect(x, y, w, h); };
    R(17, 1, 8, 30, 0); R(18, 2, 6, 28, 2); R(18, 2, 2, 28, 3); R(22, 2, 2, 28, 1);
    R(2, 10, 8, 12, 0); R(3, 11, 6, 10, 2); R(3, 11, 6, 2, 3);
    R(1, 13, 36, 6, 0); R(2, 14, 34, 4, 2); R(2, 14, 34, 1, 3); R(2, 17, 34, 1, 1);
    R(35, 14, 4, 4, 0); R(36, 15, 2, 2, 4);
    R(31, 14, 3, 4, 4);
    for (const y of [7, 22]) {
      R(23, y, 6, 4, 0); R(24, y + 1, 4, 2, 1);
      if (!shadow) {
        g.fillStyle = 'rgba(230,230,230,0.75)';
        if (frame) { g.fillRect(29, y - 2, 1, 8); } else { g.fillRect(29, y + 1, 1, 2); g.fillRect(28, y - 1, 3, 1); g.fillRect(28, y + 4, 3, 1); }
      }
    }
    if (!shadow) { g.fillStyle = '#F2B134'; g.fillRect(19, 3, 2, 2); g.fillRect(19, 27, 2, 2); }
    return c;
  }

  // ---------- effects ----------
  function boom(size, radius, seed, dust) {
    const rand = rng(seed), g = blank(size, size), c = size / 2;
    const cols = dust ? ['#F6E7C4', '#DCC08C', '#B8935C', '#8C6A3E'] : ['#FFFFFF', '#FFE680', '#FF8A1E', '#C8281A'];
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const d = Math.hypot(x + 0.5 - c, y + 0.5 - c) / radius + (rand() - 0.5) * 0.35;
        if (d > 1 || (d > 0.6 && rand() < 0.2)) continue;
        g[y][x] = d < 0.3 ? cols[0] : d < 0.55 ? cols[1] : d < 0.8 ? cols[2] : cols[3];
      }
    }
    return toCanvas(g);
  }

  // A small dust devil swirls where an enemy is about to arrive
  function devilFrame(k) {
    const g = blank(16, 16);
    for (let t = 0; t < 14; t += 0.2) {
      for (let arm = 0; arm < 3; arm++) {
        const r = 0.6 + t * (0.25 + k * 0.08), a = t * 0.9 + arm * 2.1 + k * 0.9;
        const x = Math.round(7.5 + Math.cos(a) * r), y = Math.round(7.5 + Math.sin(a) * r * 0.8);
        if (x >= 0 && y >= 0 && x < 16 && y < 16) g[y][x] = t < 4 ? '#8E6A3A' : t < 9 ? '#C9A266' : '#F3DDAA';
      }
    }
    return toCanvas(g);
  }

  function shieldFrame(f, size) {
    const n = size || 16, g = blank(n, n);
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const outer = x === 0 || y === 0 || x === n - 1 || y === n - 1;
        const inner = !outer && (x === 1 || y === 1 || x === n - 2 || y === n - 2);
        if (outer && (x + y + f * 2) % 4 < 2) g[y][x] = '#FFF3C4';
        else if (inner && (x + y + f * 2 + 2) % 4 < 1) g[y][x] = '#F2B134';
      }
    }
    return toCanvas(g);
  }

  function swirlFrame(f) {
    const g = blank(16, 16);
    for (let t = 0; t < 10; t += 0.3) {
      const a = t + f * 1.6, r = 7 - t * 0.35;
      const x = Math.round(7.5 + Math.cos(a) * r), y = Math.round(7.5 + Math.sin(a) * r);
      if (x >= 0 && y >= 0 && x < 16 && y < 16) g[y][x] = t < 5 ? '#F3DDAA' : '#C9A266';
    }
    return toCanvas(g);
  }

  // ---------- the commander: Qa'id Salem in a red shemagh ----------
  function portraitCanvas() {
    const n = 32, g = blank(n, n);
    const px = (x, y, c) => { if (x >= 0 && y >= 0 && x < n && y < n) g[y][x] = c; };
    for (let y = 26; y < 32; y++) {
      for (let x = 2; x < 30; x++) {
        const spread = (y - 26) * 2 + 14;
        if (Math.abs(x + 0.5 - 16) > spread) continue;
        const center = Math.abs(x + 0.5 - 16);
        px(x, y, center < 3 ? '#F2EFE6' : center < 4 ? '#D4A938' : '#5A3A22');
      }
    }
    for (let y = 1; y < 30; y++) {
      for (let x = 2; x < 30; x++) {
        const top = ((x + 0.5 - 16) / 11) ** 2 + ((y + 0.5 - 12) / 11) ** 2 <= 1 && y < 14;
        const drape = y >= 12 && y < 29 && Math.abs(x + 0.5 - 16) <= 11 + (y - 12) * 0.12 && Math.abs(x + 0.5 - 16) > 3 + (y - 12) * 0.2;
        if (!top && !drape) continue;
        px(x, y, (x + y) % 4 < 1 || (x - y + 64) % 4 < 1 ? '#C8332A' : '#F4EEE6');
      }
    }
    for (let x = 6; x <= 25; x++) {
      for (const yy of [4, 6]) {
        const y = yy + Math.round(((x + 0.5 - 16) / 10) ** 2 * 2.5);
        px(x, y, '#151515');
      }
    }
    for (let y = 10; y < 27; y++) {
      for (let x = 9; x < 23; x++) {
        if (((x + 0.5 - 16) / 6.5) ** 2 + ((y + 0.5 - 18) / 8) ** 2 > 1) continue;
        px(x, y, y >= 21 ? ((x + y) % 3 ? '#4A4A4A' : '#6E6E6E') : x > 18 ? '#A8703F' : '#C68B59');
      }
    }
    for (let x = 12; x <= 14; x++) px(x, 14, '#3A2A20');
    for (let x = 18; x <= 20; x++) px(x, 14, '#3A2A20');
    px(13, 16, '#1A1A1A'); px(19, 16, '#1A1A1A'); px(12, 16, '#FFFFFF'); px(18, 16, '#FFFFFF');
    px(16, 18, '#8E5A30'); px(16, 19, '#8E5A30'); px(17, 19, '#8E5A30');
    for (let x = 12; x <= 20; x++) px(x, 21, '#2E2E2E');
    for (let x = 15; x <= 17; x++) px(x, 22, '#7A3B2A');
    return toCanvas(g);
  }

  // ---------- square Kufic: «حراس الواحة» ----------
  const KUFIC = [
    '........#.....#.#.............#........',
    '#.#.....#.....#.#.............#........',
    '...####.#.....#.#.............#....####',
    '####..#.#.....#.#.............#....#..#',
    '#.#...#.#.###.#.#.......#.#.#.#.......#',
    '#.#...#.#.#.#.#.#.......#.#.#.#.......#',
    '#######.#.#####.#...#...#####.#.#######',
    '..........#.........#...#.......#......',
    '..........#.........#####.......#......',
  ];

  // Eight-point star (khatam) tile used for the frame around the field
  function frameTile() {
    const g = blank(8, 8);
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        const dx = Math.abs(x + 0.5 - 4), dy = Math.abs(y + 0.5 - 4);
        const sq = Math.max(dx, dy) <= 2.6, dia = dx + dy <= 3.6;
        g[y][x] = sq && dia ? (dx + dy < 1.5 ? '#1FA3A3' : '#F2B134') : sq || dia ? '#B8862A' : (x + y) % 2 ? '#1D3557' : '#16294A';
      }
    }
    return toCanvas(g);
  }

  let fx = null;
  // A team's flag for capture the flag: a pennant on a pole, swaying between two frames
  function flagCanvas(light, dark, frame) {
    const g = blank(16, 16);
    for (let y = 1; y <= 15; y++) { g[y][3] = '#D9C7A2'; g[y][4] = '#8C7A5A'; }
    g[0][3] = '#F2B134'; g[0][4] = '#C98512';
    for (let y = 1; y <= 8; y++) {
      const len = 10 - Math.abs(y - 4.5) * 1.6 + (frame && y % 2 ? 1 : 0);
      for (let x = 5; x < 5 + len; x++) g[y][x] = y <= 2 ? light : y >= 7 ? dark : (x + y + frame) % 5 === 0 ? dark : light;
    }
    for (const [x, y] of [[8, 4], [9, 4], [8, 5], [9, 5]]) g[y][x] = '#FFFFFF';
    return toCanvas(outline(g, '#1A1208'));
  }

  function effects() {
    if (!fx) {
      fx = {
        boomSmall: [boom(16, 3.2, 11), boom(16, 5.5, 23), boom(16, 7.5, 37)],
        boomBig: [boom(32, 11, 51), boom(32, 15, 67)],
        dust: [boom(16, 3, 5, true), boom(16, 5, 9, true), boom(16, 6.5, 13, true)],
        devil: [0, 1, 2, 3].map(devilFrame),
        shield: [shieldFrame(0), shieldFrame(1)],
        shieldBig: [shieldFrame(0, 32), shieldFrame(1, 32)],
        swirl: [0, 1, 2, 3].map(swirlFrame),
        well: [wellCanvas(0), wellCanvas(1), wellCanvas(2)],
        tower: [towerCanvas(0), towerCanvas(1), towerCanvas(2)],
        rubble: [rubbleCanvas(3), rubbleCanvas(8)],
        camel: [[camelCanvas(0, false), camelCanvas(1, false)], [camelCanvas(0, true), camelCanvas(1, true)]],
        camelHurt: [camelCanvas(0, false, true), camelCanvas(0, true, true)],
        skin: skinCanvas(),
        mine: [mineCanvas(true), mineCanvas(false)],
        lantern: lanternCanvas(),
        dhow: dhowCanvas(),
        falcon: [falconCanvas(0), falconCanvas(1)],
        cage: [cageCanvas(0), cageCanvas(1), cageCanvas(2)],
        prisoner: [prisonerCanvas(0), prisonerCanvas(1), prisonerCanvas(0, true)],
        flags: [[flagCanvas('#57C072', '#1F7A45', 0), flagCanvas('#57C072', '#1F7A45', 1)], [flagCanvas('#5AA8EA', '#1C5DA6', 0), flagCanvas('#5AA8EA', '#1C5DA6', 1)]],
        portrait: portraitCanvas(),
        frame: frameTile(),
        powerups: {},
        barrel: [barrelCanvas(false), barrelCanvas(true)],
        crate: [crateCanvas(false), crateCanvas(true)],
        chute: chuteCanvas(),
        plane: [planeCanvas(0), planeCanvas(1)],
        planeShadow: planeCanvas(0, true),
      };
      for (const p of ['shield', 'whirl', 'mason', 'hammer', 'falcon', 'dates', 'coffee', 'qirba', 'najda', 'triple']) fx.powerups[p] = powerupCanvas(p);
    }
    return fx;
  }

  // Scale a small sprite into a crisp data URL for DOM images
  function iconURL(canvas, scale) {
    const s = scale || 4, c = document.createElement('canvas');
    c.width = canvas.width * s; c.height = canvas.height * s;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(canvas, 0, 0, c.width, c.height);
    return c.toDataURL();
  }

  function terrainSwatch(type, region, size) {
    const n = size || 16, c = document.createElement('canvas');
    c.width = c.height = n;
    const ctx = c.getContext('2d'), im = ctx.createImageData(n, n);
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const col = terrainPixel(type, x, y, 0, region) || terrainPixel(0, x, y, 0, region), i = (y * n + x) * 4;
        im.data[i] = col[0]; im.data[i + 1] = col[1]; im.data[i + 2] = col[2]; im.data[i + 3] = 255;
      }
    }
    ctx.putImageData(im, 0, 0);
    return c;
  }

  // Draw the Kufic title with a gold gradient and a deep shadow
  function kuficCanvas(cell) {
    const s = cell || 6, w = KUFIC[0].length, h = KUFIC.length, pad = s;
    const c = document.createElement('canvas');
    c.width = w * s + pad * 2; c.height = h * s + pad * 2;
    const ctx = c.getContext('2d');
    const grad = ctx.createLinearGradient(0, pad, 0, pad + h * s);
    grad.addColorStop(0, '#FFE08A'); grad.addColorStop(0.55, '#F2B134'); grad.addColorStop(1, '#C27A12');
    for (const [color, off] of [['#7A2E12', Math.max(2, s / 2)], [grad, 0]]) {
      ctx.fillStyle = color;
      KUFIC.forEach((r, y) => [...r].forEach((ch, x) => { if (ch === '#') ctx.fillRect(pad + x * s + off, pad + y * s + off, s, s); }));
    }
    return c;
  }

  TB.sprites = {
    PAL, SKINS, REGIONS, vehicle, shadow, terrainPixel, shorePixel, terrainSwatch, effects, iconURL, kuficCanvas, rng, hash,
  };
})();
