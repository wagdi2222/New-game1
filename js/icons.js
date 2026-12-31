// Vector icons for the menus and HUD, so they stay sharp on any screen. The battlefield keeps its
// pixel art; everything around it (journey, souq, medals, help, HUD chips, toasts) uses these.
// Each icon is a small SVG on a 64x64 grid, turned into a data URL once.
(function () {
  'use strict';
  const TB = window.TB = window.TB || {};
  const INK = '#1A1208';
  const O = `stroke="${INK}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"`;
  const svg = (body, defs, box) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box || '0 0 64 64'}">${defs ? '<defs>' + defs + '</defs>' : ''}${body}</svg>`;
  const lin = (id, stops, x2, y2) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2 == null ? 1 : x2}" y2="${y2 == null ? 0 : y2}">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
  const rad = (id, stops, cx, cy, r) => `<radialGradient id="${id}" cx="${cx || 0.5}" cy="${cy || 0.5}" r="${r || 0.6}">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</radialGradient>`;

  // ---------- vehicles, seen from above and facing up ----------
  const PALS = {
    p1: ['#103B22', '#1F7A45', '#3FB36A', '#CBF7DA', '#F2B134'],
    p2: ['#0E2A4D', '#1C5DA6', '#4A9BE0', '#D6EDFF', '#F2B134'],
    p3: ['#2E1350', '#6A35B0', '#9F6BE0', '#EADCFF', '#F2B134'],
    p4: ['#5A2800', '#C25E0A', '#F08A2E', '#FFE3C6', '#FFFFFF'],
    enemy: ['#141317', '#38363F', '#6A6773', '#C9C6D2', '#D2412E'],
    wood: ['#2A1E14', '#6E4322', '#A86B3C', '#E2C9A0', '#D2412E'],
    ship: ['#3E2412', '#7A4A24', '#A86B3C', '#F1E4C8', '#D2412E'],
    brass: ['#3A2508', '#96681A', '#D2A038', '#FFE9A0', '#FF6A2A'],
    sea: ['#16323C', '#2F5C68', '#4F8794', '#B9E2E6', '#E0442E'],
    vip: ['#4A4038', '#C9C2B2', '#F6F2E8', '#FFFFFF', '#1F8A55'],
  };
  function treads(x, y, w, h, p) {
    let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${p[0]}" ${O}/>`;
    for (let ty = y + 5; ty < y + h - 2; ty += 6) s += `<path d="M${x + 2.5} ${ty}H${x + w - 2.5}" stroke="${p[2]}" stroke-width="2.2" stroke-linecap="round"/>`;
    return s;
  }
  const wheel = (x, y, w, h, p) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${p[0]}" ${O}/><path d="M${x + 2.5} ${y + h / 2}H${x + w - 2.5}" stroke="${p[1]}" stroke-width="2"/>`;
  const barrel = (x, y, w, h, p) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2.2" fill="${p[2]}" ${O}/><rect x="${x - 1.5}" y="${y - 0.5}" width="${w + 3}" height="6" rx="2" fill="${p[1]}" ${O}/>`;
  const HULL = 'M20 7H44L54 17V51L44 61H20L10 51V17Z';
  const clipHull = body => `<clipPath id="hc"><path d="${HULL}"/></clipPath><g clip-path="url(#hc)">${body}</g>`;
  // The patterns of the souq's colours, painted over the hull
  const DECO = {
    camo: p => clipHull([[18, 21, 9, 6, 0], [46, 29, 8, 5, 4], [19, 45, 7, 5, 4], [45, 53, 10, 5, 0], [33, 13, 6, 4, 0], [30, 56, 6, 3, 4]]
      .map(([x, y, rx, ry, k]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${p[k]}" transform="rotate(-20 ${x} ${y})"/>`).join('')),
    stars: p => clipHull([[17, 22], [47, 20], [15, 41], [49, 44], [22, 55], [42, 57], [31, 12]]
      .map(([x, y]) => `<path d="M${x} ${y - 2.6}L${x + 0.9} ${y - 0.9}L${x + 2.6} ${y}L${x + 0.9} ${y + 0.9}L${x} ${y + 2.6}L${x - 0.9} ${y + 0.9}L${x - 2.6} ${y}L${x - 0.9} ${y - 0.9}Z" fill="${p[3]}"/>`).join('')),
    sadu: p => clipHull([12, 40].map(y => `<rect x="8" y="${y}" width="48" height="8" fill="${p[0]}"/>` +
      Array.from({ length: 7 }, (_, i) => `<path d="M${10 + i * 7} ${y + 7}L${13.5 + i * 7} ${y + 1}L${17 + i * 7} ${y + 7}Z" fill="${p[3]}"/>`).join('')).join('')),
  };
  const skinOf = pal => pal && pal.startsWith('sk_') && TB.sprites && TB.sprites.SKINS ? TB.sprites.SKINS[pal.slice(3)] : null;
  const hullDefs = p => lin('hull', [[0, p[2]], [1, p[1]]]) + rad('tur', [[0, p[3]], [0.35, p[2]], [1, p[1]]], 0.35, 0.3, 0.8);
  const VEHICLE = {
    // the guardians' armoured car: an eight-sided hull on three wheels a side, with a dome turret
    A: (p, deco) => [12, 28, 44].map(y => `<rect x="2.5" y="${y}" width="9" height="12" rx="3" fill="#1C1712" ${O}/><path d="M4.5 ${y + 4}H9.5M4.5 ${y + 8}H9.5" stroke="${p[1]}" stroke-width="1.8"/>` +
      `<rect x="52.5" y="${y}" width="9" height="12" rx="3" fill="#1C1712" ${O}/><path d="M54.5 ${y + 4}H59.5M54.5 ${y + 8}H59.5" stroke="${p[1]}" stroke-width="1.8"/>`).join('') +
      `<path d="${HULL}" fill="url(#hull)" ${O}/>` + (deco ? deco + `<path d="${HULL}" fill="none" ${O}/>` : '') +
      `<path d="M13 18L21 10H43" stroke="${p[3]}" stroke-width="2" fill="none" stroke-linecap="round" opacity=".7"/>` +
      `<rect x="16" y="49" width="32" height="3.6" rx="1.8" fill="${p[4]}"/><path d="M24 55.5V58M30 55.5V58M36 55.5V58M42 55.5V58" stroke="${p[0]}" stroke-width="2.2" stroke-linecap="round"/>` +
      `<rect x="29" y="2" width="6" height="30" rx="2" fill="${p[2]}" ${O}/><rect x="27.5" y="1.5" width="9" height="5.5" rx="2" fill="${p[1]}" ${O}/>` +
      `<circle cx="32" cy="36" r="12.5" fill="url(#tur)" ${O}/><circle cx="27.5" cy="31.5" r="3" fill="${p[3]}" opacity=".85"/>`,
    // the gazelle: a narrow wedge on four wheels with racing stripes and a long thin gun
    G: p => [12, 40].map(y => `<rect x="6" y="${y}" width="10" height="14" rx="3" fill="#1C1712" ${O}/><rect x="48" y="${y}" width="10" height="14" rx="3" fill="#1C1712" ${O}/>` +
      `<path d="M8 ${y + 5}H14M8 ${y + 9}H14M50 ${y + 5}H56M50 ${y + 9}H56" stroke="${p[1]}" stroke-width="1.8"/>`).join('') +
      `<path d="M32 4L44 15L47 52L41 61H23L17 52L20 15Z" fill="url(#hull)" ${O}/>` +
      `<path d="M22 22L20.5 50M42 22L43.5 50" stroke="${p[4]}" stroke-width="3" stroke-linecap="round"/>` +
      `<path d="M27 56.5H37" stroke="${p[0]}" stroke-width="2.2" stroke-linecap="round"/>` +
      `<rect x="29.8" y="1" width="4.4" height="34" rx="1.6" fill="${p[2]}" ${O}/>` +
      `<circle cx="32" cy="39" r="8.5" fill="url(#tur)" ${O}/><circle cx="29.3" cy="36.3" r="2.2" fill="${p[3]}" opacity=".85"/>`,
    // the mountain: broad tracks, a boxy armoured hull, two guns and a square turret
    H: (p, deco) => treads(1, 5, 14, 56, p) + treads(49, 5, 14, 56, p) +
      `<rect x="13" y="10" width="38" height="51" rx="4" fill="url(#hull)" ${O}/>` + (deco || '') +
      `<path d="M17 56H47" stroke="${p[0]}" stroke-width="2.4" stroke-linecap="round"/>` +
      barrel(21.5, 1, 6, 27, p) + barrel(36.5, 1, 6, 27, p) +
      `<rect x="17" y="21" width="30" height="28" rx="6" fill="url(#tur)" ${O}/>` +
      [[21.5, 25.5], [42.5, 25.5], [21.5, 44.5], [42.5, 44.5]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2" fill="${p[4]}"/>`).join('') +
      `<rect x="21" y="29" width="8" height="3" rx="1.5" fill="${p[3]}" opacity=".8"/>`,
    // the archer: six small wheels, a cab in front and a fat mortar tube at the back
    R: (p, deco) => [7, 26, 45].map(y => wheel(3, y, 9, 12, p) + wheel(52, y, 9, 12, p)).join('') +
      `<rect x="11" y="4" width="42" height="57" rx="5" fill="url(#hull)" ${O}/>` + (deco || '') +
      `<rect x="16" y="8" width="32" height="13" rx="3" fill="${p[2]}" ${O}/><rect x="19.5" y="11" width="25" height="5" rx="2" fill="#9CC7DB"/>` +
      `<path d="M16 26L11 21M48 26L53 21M16 56L11 61M48 56L53 61" stroke="${p[4]}" stroke-width="3" stroke-linecap="round"/>` +
      `<circle cx="32" cy="41" r="14" fill="url(#tur)" ${O}/><circle cx="32" cy="41" r="9" fill="${p[0]}" ${O}/><circle cx="32" cy="41" r="5" fill="${INK}"/>` +
      `<circle cx="28" cy="36.5" r="2.4" fill="${p[3]}" opacity=".85"/>`,
    jeep: p => wheel(11, 11, 9, 14, p) + wheel(44, 11, 9, 14, p) + wheel(11, 40, 9, 14, p) + wheel(44, 40, 9, 14, p) +
      `<rect x="18" y="8" width="28" height="50" rx="9" fill="url(#hull)" ${O}/><rect x="21" y="11" width="22" height="11" rx="5" fill="${p[2]}"/>` +
      `<rect x="20.5" y="24" width="23" height="5" rx="2" fill="#9CC7DB" ${O}/><rect x="18" y="38" width="28" height="4" fill="${p[4]}"/>` +
      `<rect x="22" y="44" width="20" height="11" rx="3" fill="${p[0]}"/>` + barrel(30, 2, 4, 30, p) + `<circle cx="32" cy="34" r="5" fill="url(#tur)" ${O}/>`,
    scorpion: p => treads(8, 20, 11, 38, p) + treads(45, 20, 11, 38, p) +
      `<rect x="17" y="18" width="30" height="38" rx="6" fill="url(#hull)" ${O}/>` +
      `<path d="M17 21C9 19 6 11 10 4C12 9 15 10 18 9C16 13 18 16 21 18Z" fill="${p[2]}" ${O}/><path d="M47 21C55 19 58 11 54 4C52 9 49 10 46 9C48 13 46 16 43 18Z" fill="${p[2]}" ${O}/>` +
      `<circle cx="10" cy="4.5" r="2" fill="${p[4]}"/><circle cx="54" cy="4.5" r="2" fill="${p[4]}"/>` +
      [50, 43, 36, 29].map((y, i) => `<ellipse cx="32" cy="${y}" rx="${6 - i * 0.5}" ry="4" fill="${i % 2 ? p[2] : p[1]}" ${O}/>`).join('') +
      `<path d="M28.5 25C29 15 33 8 41 6C37 11 36 17 35.5 25Z" fill="${p[4]}" ${O}/>`,
    mortar: p => [8, 29, 46].map(y => wheel(8, y, 9, 11, p) + wheel(47, y, 9, 11, p)).join('') +
      `<rect x="16" y="6" width="32" height="52" rx="5" fill="url(#hull)" ${O}/><rect x="19" y="9" width="26" height="9" rx="3" fill="${p[2]}" ${O}/>` +
      `<circle cx="32" cy="38" r="12" fill="url(#tur)" ${O}/><circle cx="32" cy="38" r="7" fill="${p[0]}" ${O}/><circle cx="30" cy="36" r="2" fill="${p[2]}"/>` +
      [[21, 23], [43, 23], [21, 53], [43, 53]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2" fill="${p[4]}"/>`).join(''),
    miner: p => treads(8, 6, 11, 50, p) + treads(45, 6, 11, 50, p) +
      `<rect x="17" y="8" width="30" height="47" rx="6" fill="url(#hull)" ${O}/>` +
      `<clipPath id="hz"><rect x="21" y="37" width="22" height="15" rx="3"/></clipPath><g clip-path="url(#hz)"><rect x="21" y="37" width="22" height="15" fill="${p[0]}"/>` +
      [0, 1, 2, 3, 4].map(i => `<path d="M${15 + i * 8} 54L${27 + i * 8} 35" stroke="${p[4]}" stroke-width="3.2"/>`).join('') + `</g><rect x="21" y="37" width="22" height="15" rx="3" fill="none" ${O}/>` +
      barrel(29.5, 3, 5, 18, p) + `<circle cx="32" cy="22" r="7.5" fill="url(#tur)" ${O}/>`,
    heavy: p => treads(4, 6, 14, 54, p) + treads(46, 6, 14, 54, p) +
      `<rect x="15" y="11" width="34" height="49" rx="4" fill="url(#hull)" ${O}/><path d="M19 16H45M19 55H45" stroke="${p[0]}" stroke-width="2.4" stroke-linecap="round"/>` +
      barrel(24, 2, 5.5, 28, p) + barrel(34.5, 2, 5.5, 28, p) +
      `<rect x="20" y="25" width="24" height="25" rx="4" fill="url(#tur)" ${O}/>` +
      [[24, 29], [40, 29], [24, 46], [40, 46]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.9" fill="${p[4]}"/>`).join(''),
    warden: p => treads(10, 20, 11, 40, p) + treads(43, 20, 11, 40, p) +
      `<rect x="19" y="20" width="26" height="37" rx="5" fill="url(#hull)" ${O}/><path d="M16 20L22 26M48 20L42 26" stroke="${p[2]}" stroke-width="4" stroke-linecap="round"/>` +
      barrel(29.5, 10, 5, 22, p) + `<circle cx="32" cy="37" r="8" fill="url(#tur)" ${O}/><rect x="22" y="49" width="20" height="3.4" rx="1.7" fill="${p[4]}"/>` +
      `<path d="M3 18Q32 -6 61 18L57 23Q32 4 7 23Z" fill="#9FC0E2" ${O}/>` + [[11, 15.5], [23, 8.5], [41, 8.5], [53, 15.5]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.1" fill="${p[4]}"/>`).join(''),
    fixer: p => wheel(9, 11, 9, 14, p) + wheel(46, 11, 9, 14, p) + wheel(9, 40, 9, 14, p) + wheel(46, 40, 9, 14, p) +
      `<rect x="16" y="8" width="32" height="51" rx="6" fill="url(#hull)" ${O}/><rect x="20" y="12" width="24" height="7" rx="3" fill="#9CC7DB" ${O}/>` +
      `<rect x="16" y="54" width="32" height="4" fill="#4FB9A2"/><rect x="20" y="25" width="24" height="29" rx="4" fill="${p[0]}" ${O}/>` + [0, 60, 120].map(a => `<rect x="28.5" y="28" width="7" height="23" rx="2" fill="${p[2]}" transform="rotate(${a} 32 39.5)"/>`).join('') +
      `<circle cx="32" cy="39.5" r="8" fill="${p[2]}"/><circle cx="32" cy="39.5" r="3.6" fill="${p[0]}"/>` +
      `<path d="M41 24L40 5" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M41 24L40 5" stroke="${p[4]}" stroke-width="3.6" stroke-linecap="round" stroke-dasharray="5 4"/><circle cx="40" cy="4.5" r="3.6" fill="#7FE0C8" ${O}/>`,
    sniper: p => `<path d="M15 26L6 21M49 26L58 21M15 54L6 60M49 54L58 60" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><path d="M15 26L6 21M49 26L58 21M15 54L6 60M49 54L58 60" stroke="${p[2]}" stroke-width="2.8" stroke-linecap="round"/>` +
      treads(13, 22, 9, 38, p) + treads(42, 22, 9, 38, p) + `<rect x="20" y="22" width="24" height="38" rx="5" fill="url(#hull)" ${O}/>` +
      barrel(29.6, 1, 4.8, 42, p) + `<rect x="24" y="34" width="16" height="20" rx="6" fill="url(#tur)" ${O}/><circle cx="37" cy="40" r="2.4" fill="${p[4]}"/><circle cx="28" cy="39" r="1.8" fill="${p[3]}"/>`,
    boss: p => treads(2, 8, 12, 54, p) + treads(50, 8, 12, 54, p) +
      `<rect x="12" y="12" width="40" height="50" rx="3" fill="url(#hull)" ${O}/>` +
      [16, 24, 32, 40].map(x => `<rect x="${x}" y="13.5" width="5" height="4" fill="${p[2]}"/>`).join('') +
      [22, 30, 38, 46, 54].map(y => `<rect x="13.5" y="${y}" width="4" height="4" fill="${p[2]}"/><rect x="46.5" y="${y}" width="4" height="4" fill="${p[2]}"/>`).join('') +
      barrel(19, 4, 5, 26, p) + barrel(29.5, 1, 5, 28, p) + barrel(40, 4, 5, 26, p) +
      `<circle cx="32" cy="40" r="14" fill="url(#tur)" ${O}/><circle cx="32" cy="40" r="7.5" fill="${p[0]}" ${O}/>` +
      `<circle cx="32" cy="40" r="4.2" fill="${p[4]}"/><circle cx="30.8" cy="38.8" r="1.4" fill="#FFB7A6"/>`,
  };
  // The region bosses
  const leg = (d, p) => `<path d="${d}" stroke="${INK}" stroke-width="4.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" stroke="${p[2]}" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  const crown = (x, y, w) => `<path d="M${x} ${y}L${x + w * 0.08} ${y - w * 0.55}L${x + w * 0.3} ${y - w * 0.28}L${x + w / 2} ${y - w * 0.75}L${x + w * 0.7} ${y - w * 0.28}L${x + w * 0.92} ${y - w * 0.55}L${x + w} ${y}Z" fill="#F2B134" ${O}/>` +
    `<circle cx="${x + w / 2}" cy="${y - w * 0.18}" r="${w * 0.09}" fill="#D2412E"/>`;
  Object.assign(VEHICLE, {
    king: p => [27, 34, 41, 48].map(y => leg(`M21 ${y}L11 ${y - 4}L5 ${y + 3}`, p) + leg(`M43 ${y}L53 ${y - 4}L59 ${y + 3}`, p)).join('') +
      leg('M25 24L18 15', p) + leg('M39 24L46 15', p) +
      `<path d="M18 17C8 17 6 6 12 2C12 8 15 10 19 10C17 6 19 3 22 2C26 8 24 16 18 17Z" fill="${p[2]}" ${O}/>` +
      `<path d="M46 17C56 17 58 6 52 2C52 8 49 10 45 10C47 6 45 3 42 2C38 8 40 16 46 17Z" fill="${p[2]}" ${O}/>` +
      `<ellipse cx="32" cy="40" rx="13" ry="19" fill="url(#hull)" ${O}/>` +
      `<path d="M21 34H43M20 41H44M21 48H43" stroke="${p[0]}" stroke-width="2" stroke-linecap="round"/>` +
      `<ellipse cx="32" cy="24" rx="9" ry="6.5" fill="${p[1]}" ${O}/><circle cx="28.5" cy="24" r="1.6" fill="${p[4]}"/><circle cx="35.5" cy="24" r="1.6" fill="${p[4]}"/>` +
      [[32, 55, 4.6], [32, 48, 4.3], [32, 41.5, 4], [33, 35.5, 3.6]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${p[2]}" ${O}/><circle cx="${x - r * 0.35}" cy="${y - r * 0.35}" r="${r * 0.3}" fill="${p[3]}" opacity=".7"/>`).join('') +
      `<path d="M31 33Q32 26 41 24Q37 28.5 36.5 33Z" fill="${p[4]}" ${O}/>` + crown(25, 19.5, 14),
    catapult: p => [9, 27, 45].map(y => wheel(2, y, 9, 12, p) + wheel(53, y, 9, 12, p)).join('') +
      `<rect x="10" y="7" width="8" height="53" rx="2" fill="url(#hull)" ${O}/><rect x="46" y="7" width="8" height="53" rx="2" fill="url(#hull)" ${O}/>` +
      `<rect x="10" y="12" width="44" height="6" rx="1.5" fill="${p[1]}" ${O}/><rect x="10" y="52" width="44" height="6" rx="1.5" fill="${p[1]}" ${O}/><rect x="10" y="33" width="44" height="5" rx="1.5" fill="${p[1]}" ${O}/>` +
      `<rect x="29" y="12" width="6" height="36" rx="2" fill="#C68A50" ${O}/>` +
      `<rect x="21" y="41" width="22" height="15" rx="2" fill="${p[1]}" ${O}/><path d="M23 46H41M23 51H41" stroke="${p[0]}" stroke-width="1.6"/>` +
      `<circle cx="32" cy="11" r="9" fill="url(#rock)" ${O}/><circle cx="29" cy="8" r="2.4" fill="#E4DED2"/>` +
      [[14, 10], [50, 10], [14, 57], [50, 57]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2" fill="${p[4]}"/>`).join(''),
    ship: p => `<path d="M32 2Q48 13 49 30V54Q49 61 42 62H22Q15 61 15 54V30Q16 13 32 2Z" fill="url(#hull)" ${O}/>` +
      `<path d="M24 16V60M32 9V60M40 16V60" stroke="${p[0]}" stroke-width="1.3" opacity=".55"/>` +
      [[13.5, 29], [13.5, 49], [48.5, 29], [48.5, 49]].map(([x, y]) => `<rect x="${x}" y="${y}" width="2.4" height="5" rx=".8" fill="${INK}"/>`).join('') +
      [18, 38].map(y => `<path d="M5 ${y + 7}Q32 ${y - 7} 59 ${y + 7}L59 ${y + 12}Q32 ${y - 1} 5 ${y + 12}Z" fill="url(#sail)" ${O}/><circle cx="32" cy="${y + 6.5}" r="2.6" fill="${p[0]}" ${O}/>`).join('') +
      `<path d="M32 4V12" stroke="${INK}" stroke-width="2"/><path d="M33 4L42 7L33 10Z" fill="${p[4]}" ${O}/>`,
    chief: p => VEHICLE.boss(p) + `<path d="M8 12V2M56 12V2" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>` +
      `<path d="M8.5 2.5L16 5L8.5 8Z" fill="${p[4]}" ${O}/><path d="M55.5 2.5L48 5L55.5 8Z" fill="${p[4]}" ${O}/>` + crown(23, 31, 18),
    driller: p => treads(2, 18, 12, 44, p) + treads(50, 18, 12, 44, p) +
      `<rect x="12" y="22" width="40" height="40" rx="3" fill="url(#hull)" ${O}/>` +
      `<clipPath id="hz2"><rect x="13" y="25" width="38" height="6"/></clipPath><g clip-path="url(#hz2)"><rect x="13" y="25" width="38" height="6" fill="${INK}"/>` +
      [0, 1, 2, 3, 4, 5].map(i => `<path d="M${10 + i * 8} 33L${16 + i * 8} 23" stroke="#F2B134" stroke-width="3.4"/>`).join('') + `</g>` +
      `<rect x="20" y="35" width="24" height="12" rx="3" fill="${p[2]}" ${O}/><rect x="23" y="38" width="18" height="4" rx="1.5" fill="#9CC7DB"/>` +
      `<path d="M20 52H44M20 56H44" stroke="${p[0]}" stroke-width="2" stroke-linecap="round"/>` +
      [17, 47].map(x => `<circle cx="${x}" cy="56" r="3.2" fill="${p[0]}" stroke="${p[4]}" stroke-width="1.6"/>`).join('') +
      `<rect x="15" y="19" width="34" height="6" rx="2" fill="${p[1]}" ${O}/>` +
      `<path d="M32 1L47 20H17Z" fill="url(#drill)" ${O}/>` +
      `<path d="M27 8L39 12M23 13L43 17M30 4.5L36 6.5" stroke="${p[0]}" stroke-width="1.8" stroke-linecap="round"/>`,
    sultan: p => treads(1, 18, 12, 46, p) + treads(51, 18, 12, 46, p) +
      leg('M20 24L13 17', p) + leg('M44 24L51 17', p) +
      `<path d="M14 19C4 19 2 7 9 2C9 8 12 11 16 11C14 7 16 3 19 2C24 9 21 18 14 19Z" fill="${p[2]}" ${O}/>` +
      `<path d="M50 19C60 19 62 7 55 2C55 8 52 11 48 11C50 7 48 3 45 2C40 9 43 18 50 19Z" fill="${p[2]}" ${O}/>` +
      `<rect x="11" y="21" width="42" height="42" rx="6" fill="url(#hull)" ${O}/>` +
      `<path d="M14 24H50M14 60H50" stroke="#F2B134" stroke-width="2.2" stroke-dasharray="3 3"/>` +
      barrel(24.5, 4, 5, 26, p) + barrel(34.5, 4, 5, 26, p) +
      `<circle cx="32" cy="38" r="13" fill="url(#tur)" ${O}/>` +
      [[32, 58, 4.2], [32, 52, 3.9], [32, 46.5, 3.5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${p[2]}" ${O}/>`).join('') +
      `<path d="M31 45Q31 40 37 38Q35 42 35 45Z" fill="${p[4]}" ${O}/>` + crown(22.5, 36.5, 19) +
      `<circle cx="18" cy="27" r="1.8" fill="${p[4]}"/><circle cx="46" cy="27" r="1.8" fill="${p[4]}"/>`,
    // the giant submarine, nose up: riveted hull, planes at bow and stern, two deck guns and the conning tower
    sub: p => `<path d="M17 17L3 21V27L18 26ZM47 17L61 21V27L46 26ZM19 48L7 53V58L21 55ZM45 48L57 53V58L43 55Z" fill="${p[1]}" ${O}/>` +
      `<path d="M32 2C42 8 47 17 47 30C47 45 42 56 36 61H28C22 56 17 45 17 30C17 17 22 8 32 2Z" fill="url(#hull)" ${O}/>` +
      `<path d="M21 17H43M18.5 26H45.5M19.5 45H44.5M23.5 54H40.5" stroke="${p[0]}" stroke-width="1.6" opacity=".6"/>` +
      [[22, 21], [42, 21], [21, 40], [43, 40]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.5" fill="${p[3]}"/>`).join('') +
      barrel(29.7, 3, 4.6, 13, p) + `<ellipse cx="32" cy="33" rx="9" ry="12" fill="url(#tur)" ${O}/><path d="M23.5 38H40.5" stroke="${p[4]}" stroke-width="3.4"/>` +
      `<circle cx="32" cy="29" r="4" fill="${INK}"/><circle cx="32" cy="29" r="2.2" fill="#9CE8FF"/>` +
      `<path d="M25 62Q28.5 58 32 62Q35.5 58 39 62" stroke="${p[3]}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
    // the brass giant: fists and shoulders, a dome with one burning eye, the furnace at its back
    titan: p => `<rect x="19" y="44" width="10" height="17" rx="3" fill="${p[1]}" ${O}/><rect x="35" y="44" width="10" height="17" rx="3" fill="${p[1]}" ${O}/>` +
      [10, 54].map(x => `<rect x="${x - 4}" y="14" width="8" height="18" rx="3" fill="${p[1]}" ${O}/><circle cx="${x}" cy="12" r="8.5" fill="url(#tur)" ${O}/><path d="M${x - 4} 6V10M${x} 5V9M${x + 4} 6V10" stroke="${p[0]}" stroke-width="1.8" stroke-linecap="round"/>`).join('') +
      `<circle cx="32" cy="36" r="20" fill="url(#hull)" ${O}/><path d="M15 40H49" stroke="#4C9A86" stroke-width="3"/>` + [11, 53].map(x => `<circle cx="${x}" cy="31" r="9" fill="url(#tur)" ${O}/><circle cx="${x}" cy="31" r="2.6" fill="#4C9A86"/>`).join('') +
      `<rect x="24" y="44" width="16" height="9" rx="2" fill="${p[4]}" ${O}/><path d="M28 45V52M32 45V52M36 45V52" stroke="${p[0]}" stroke-width="2"/>` +
      `<circle cx="32" cy="25" r="12" fill="url(#tur)" ${O}/><path d="M32 27V36" stroke="#4C9A86" stroke-width="2.6"/><rect x="23" y="16" width="18" height="7" rx="3.5" fill="${INK}"/><rect x="25" y="17.5" width="14" height="4" rx="2" fill="${p[4]}"/><circle cx="32" cy="19.5" r="2" fill="#FFF3B0"/>`,
    // the vizier's armoured locomotive, nose up: plough, riveted boiler and smokestack, driving wheels and a gun cab
    train: p => [8, 22, 36, 50].map(y => wheel(3, y, 8, 11, p) + wheel(53, y, 8, 11, p)).join('') +
      `<path d="M14 12L32 1L50 12Z" fill="${p[4]}" ${O}/><path d="M20 10L32 3.5L44 10" stroke="${p[0]}" stroke-width="1.6" fill="none"/>` +
      `<rect x="13" y="10" width="38" height="52" rx="4" fill="url(#hull)" ${O}/>` +
      `<rect x="19" y="13" width="26" height="28" rx="5" fill="${p[2]}" ${O}/><path d="M19 22H45M19 31H45" stroke="${p[0]}" stroke-width="2"/>` +
      [[16.5, 15], [47.5, 15], [16.5, 27], [47.5, 27], [16.5, 39], [47.5, 39]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.5" fill="${p[3]}"/>`).join('') +
      `<circle cx="32" cy="18" r="5" fill="${INK}"/><circle cx="32" cy="18" r="3" fill="#4A4448"/>` +
      `<rect x="15" y="43" width="34" height="17" rx="2.5" fill="${p[1]}" ${O}/><path d="M18 46.5H46" stroke="#9CC7DB" stroke-width="2.4" stroke-dasharray="4 2.5"/>` +
      `<path d="M14 42H50" stroke="${p[4]}" stroke-width="2.2"/>` + barrel(29.5, 26, 5, 20, p) +
      `<circle cx="32" cy="53" r="7" fill="url(#tur)" ${O}/><circle cx="30.4" cy="51.4" r="2" fill="${p[3]}" opacity=".8"/>`,
    wagon: p => wheel(4, 10, 9, 14, p) + wheel(51, 10, 9, 14, p) + wheel(4, 40, 9, 14, p) + wheel(51, 40, 9, 14, p) +
      `<rect x="16" y="4" width="32" height="20" rx="5" fill="url(#hull)" ${O}/><rect x="20" y="8" width="24" height="6" rx="2" fill="#9CC7DB" ${O}/>` +
      `<rect x="11" y="25" width="42" height="35" rx="3" fill="${p[0]}" ${O}/><rect x="11" y="25" width="42" height="4" fill="${p[4]}"/>` +
      `<rect x="16" y="33" width="18" height="13" rx="2" fill="url(#gold)" ${O}/><path d="M16 38H34" stroke="#5A3A10" stroke-width="2"/><rect x="23" y="37" width="4" height="4" fill="#5A3A10"/>` +
      `<path d="M38 33Q44 30 47 36Q48 45 41 46Q36 45 37 38Z" fill="#C9A26B" ${O}/><path d="M40 33L44 31" stroke="${INK}" stroke-width="1.6"/>` +
      [[19, 52], [26, 54], [33, 51], [40, 54], [46, 51]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.2" fill="#F2B134" stroke="${INK}" stroke-width="1.4"/>`).join(''),
    // Commander Salem's white car with a green pennant
    vip: p => wheel(10, 10, 9, 14, p) + wheel(45, 10, 9, 14, p) + wheel(10, 40, 9, 14, p) + wheel(45, 40, 9, 14, p) +
      `<rect x="17" y="6" width="30" height="54" rx="9" fill="url(#hull)" ${O}/><rect x="20.5" y="17" width="23" height="8" rx="3" fill="#7FB4CC" ${O}/>` +
      `<rect x="21" y="30" width="22" height="15" rx="4" fill="${p[3]}" ${O}/><rect x="20.5" y="48" width="23" height="5" rx="2" fill="#7FB4CC" ${O}/>` +
      `<path d="M47 56V40" stroke="${INK}" stroke-width="2"/><path d="M47.5 41L58 44.5L47.5 48Z" fill="#1F8A55" ${O}/>`,
  });
  const vehicle = (design, pal) => {
    const skin = skinOf(pal), p = skin ? skin.colors : PALS[pal] || PALS.p1;
    return svg(VEHICLE[design](p, skin && skin.pattern && DECO[skin.pattern] ? DECO[skin.pattern](p) : ''), hullDefs(p) +
      rad('rock', [[0, '#D8D2C6'], [0.6, '#9A958C'], [1, '#5E5A54']], 0.38, 0.35, 0.75) + lin('sail', [[0, '#FFF6E0'], [1, '#D9C8A0']], 0, 1) +
      lin('drill', [[0, '#E6E8EC'], [0.5, '#9EA3AC'], [1, '#5A5F68']]) + lin('gold', [[0, '#FFE08A'], [0.5, '#E2AE3C'], [1, '#A8761A']], 0.3, 1));
  };

  // ---------- the oasis ----------
  const ICONS = {
    well: () => svg(
      `<g ${O}><rect x="13" y="17" width="5.5" height="30" fill="url(#wd)"/><rect x="45.5" y="17" width="5.5" height="30" fill="url(#wd)"/>` +
      `<path d="M15 21H49" stroke-width="3"/><path d="M7 21L32 6L57 21Z" fill="url(#rf)"/><path d="M32 21V31" fill="none"/>` +
      `<path d="M27 31H37L35.5 38H28.5Z" fill="#9AA7B5"/><path d="M10 40V54Q32 62 54 54V40Z" fill="url(#st)"/>` +
      `<ellipse cx="32" cy="40" rx="22" ry="6" fill="#E2D2AE"/><ellipse cx="32" cy="40.6" rx="16" ry="3.6" fill="#29A8C3"/></g>` +
      `<g stroke="#8A7350" stroke-width="1.5" fill="none" stroke-linecap="round"><path d="M11 47Q32 54 53 47"/>` +
      `<path d="M21 44.8V50.6M33 46.3V52.3M45 44.8V50.6M16 50V55.5M27 52V58M39 52V58M49 50V55"/></g>` +
      `<path d="M12 20L32 9" stroke="#FFC4A8" stroke-width="1.8" stroke-linecap="round"/><path d="M24 39.5Q30 38 36 38.6" stroke="#9BE7F2" stroke-width="1.5" stroke-linecap="round" fill="none"/>`,
      lin('st', [[0, '#EFE3C8'], [0.55, '#CDB78F'], [1, '#9C8460']]) + lin('wd', [[0, '#B47640'], [1, '#6E4322']]) + lin('rf', [[0, '#EC7A50'], [1, '#B6432A']], 0, 1)),

    skin: () => svg(
      `<path d="M38 13Q50 14 52 28" fill="none" stroke="${INK}" stroke-width="5.5" stroke-linecap="round"/><path d="M38 13Q50 14 52 28" fill="none" stroke="#6E4322" stroke-width="2.5" stroke-linecap="round"/>` +
      `<path d="M25 18C10 24 9 50 22 56Q32 61 42 56C55 50 54 24 39 18Z" fill="url(#lt)" ${O}/>` +
      `<rect x="26.5" y="8" width="11" height="11" rx="3" fill="#8B5A2B" ${O}/><path d="M25.5 15.5H38.5" stroke="#E0B040" stroke-width="3" stroke-linecap="round"/>` +
      `<path d="M32 23V54" stroke="#5E3A1A" stroke-width="1.6" stroke-dasharray="3 3" stroke-linecap="round"/>` +
      `<path d="M19 30Q17 42 22 50" stroke="#D9A46A" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".8"/>` +
      `<path d="M47 33C47 33 42 39 42 42A5 5 0 0 0 52 42C52 39 47 33 47 33Z" fill="#5BC8F5" ${O}/><circle cx="45.5" cy="42" r="1.3" fill="#E6F8FF"/>`,
      rad('lt', [[0, '#C68A50'], [0.6, '#9C6431'], [1, '#6E4322']], 0.38, 0.4, 0.7)),

    tower: () => svg(
      `<path d="M44 16V3" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/><path d="M44.5 4L57 7.5L44.5 11.5Z" fill="#D2412E" ${O}/>` +
      `<path d="M18 59L21.5 22H42.5L46 59Z" fill="url(#ts)" ${O}/><path d="M17 23V12H23.5V16H29V12H35V16H40.5V12H47V23Z" fill="#B8A487" ${O}/>` +
      `<g stroke="#7D6A50" stroke-width="1.5" stroke-linecap="round"><path d="M21 33H43M20 44H44M27 23V33M37 33V44M29 44V52"/></g>` +
      `<path d="M27 59V49Q32 43 37 49V59Z" fill="${INK}"/><rect x="30.3" y="27" width="3.4" height="9" rx="1.7" fill="${INK}"/>` +
      `<path d="M23 26L22 40" stroke="#E7D8BC" stroke-width="2" stroke-linecap="round" opacity=".8"/>`,
      lin('ts', [[0, '#D6C3A2'], [1, '#8E7B5E']])),

    camel: () => svg(
      `<g ${O}><path d="M15 38V57M21 39V57M41 39V57M47 37V57" stroke-width="7"/></g>` +
      `<g stroke="#B0823F" stroke-width="3.4" stroke-linecap="round"><path d="M15 38V57M21 39V57M41 39V57M47 37V57"/></g>` +
      `<path d="M11 32C9 37 7 39 6 43" stroke="${INK}" stroke-width="2.6" fill="none" stroke-linecap="round"/>` +
      `<path d="M10 33Q9 26 15 24Q20 13 29 13Q38 13 41 24L45 27Q46 18 48.5 12.5Q51 8.5 56 9.5L60 11.5Q62 14 60.5 17L56.5 18Q54.5 19.5 53.5 22L51 34Q49.5 40 44 41H17Q11 40 10 33Z" fill="url(#cm)" ${O}/>` +
      `<path d="M20 23Q29 11 38 23L36.5 31H21.5Z" fill="#C8281A" ${O}/><path d="M21.5 27H36.8" stroke="#F2B134" stroke-width="2.4"/>` +
      `<path d="M22 31L21 35M27 31V35.5M32 31V35.5M36.5 31L37.5 35" stroke="#F2B134" stroke-width="2" stroke-linecap="round"/>` +
      `<circle cx="55.3" cy="13.6" r="1.6" fill="${INK}"/><path d="M14 28Q16 22 19 20" stroke="#F3D7A2" stroke-width="2" fill="none" stroke-linecap="round"/>`,
      lin('cm', [[0, '#E2B776'], [1, '#B0823F']], 0, 1)),

    lantern: () => svg(
      `<g ${O}><circle cx="32" cy="6.5" r="3.4" fill="none"/><path d="M22 19Q32 7 42 19Z" fill="url(#br)"/><rect x="19.5" y="18.5" width="25" height="4.5" rx="1.5" fill="url(#br)"/>` +
      `<path d="M20.5 23H43.5L47 44H17Z" fill="url(#gl)"/><rect x="15.5" y="43.5" width="33" height="4.5" rx="1.5" fill="url(#br)"/>` +
      `<path d="M20 48H44L36.5 56H27.5Z" fill="url(#br)"/><path d="M32 56V60" /></g>` +
      `<g stroke="#7A5310" stroke-width="2" stroke-linecap="round"><path d="M26.5 23.5L25 43.5M32 23.5V43.5M37.5 23.5L39 43.5"/></g>` +
      `<path d="M29 30L32 27L35 30L32 33Z" fill="#FFF7D6" opacity=".9"/><path d="M21 27L19.5 40" stroke="#FFF7D6" stroke-width="1.8" stroke-linecap="round" opacity=".7"/>`,
      rad('gl', [[0, '#FFF6C2'], [0.5, '#FFD15C'], [1, '#E08A1A']], 0.5, 0.45, 0.7) +
      lin('br', [[0, '#F7D774'], [0.5, '#D4A33A'], [1, '#8E6516']])),

    falcon: () => svg(
      `<g ${O}><path d="M30 30Q18 17 3 19Q7 23 5 26Q11 27 9.5 30.5Q15.5 30.5 14.5 34Q22 34 29.5 41Z" fill="url(#wg)"/>` +
      `<path d="M34 30Q46 17 61 19Q57 23 59 26Q53 27 54.5 30.5Q48.5 30.5 49.5 34Q42 34 34.5 41Z" fill="url(#wg2)"/>` +
      `<path d="M27.5 50L25.5 60Q32 63 38.5 60L36.5 50Z" fill="#7A5634"/>` +
      `<path d="M32 18Q41 22 38.5 41Q36.5 50 32 54Q27.5 50 25.5 41Q23 22 32 18Z" fill="#8E6640"/>` +
      `<path d="M32 25Q37 29 35.6 41Q34.4 47 32 50Q29.6 47 28.4 41Q27 29 32 25Z" fill="#EADBBF"/>` +
      `<path d="M26.5 18Q25.5 9.5 31.5 8.2Q37.5 7.8 39.5 12.5L41 14.5Q39 17 37.6 17.2Q36.5 22 32 22.8Q27.5 22.5 26.5 18Z" fill="#3E2A1A"/></g>` +
      `<path d="M28 59.5L36 59.5M27 55.5H37" stroke="#4F3520" stroke-width="1.6"/>` +
      `<path d="M30 35.5h.1M34 35.5h.1M32 40h.1M30.5 44h.1M33.5 44h.1" stroke="#8E6640" stroke-width="2.4" stroke-linecap="round"/>` +
      `<path d="M28.2 15.5Q29 20.5 33.5 21.6Q29.5 22.6 27.6 19.5Z" fill="#EADBBF"/>` +
      `<path d="M34.6 15.6Q34 18.6 35.4 21" stroke="#1A1208" stroke-width="2.3" fill="none" stroke-linecap="round"/>` +
      `<circle cx="34.6" cy="12.8" r="2" fill="${INK}" stroke="#F2B134" stroke-width="1.2"/><circle cx="34.1" cy="12.3" r=".6" fill="#FFFFFF"/>` +
      `<path d="M38.6 11.8Q42.6 12.6 44 15.4Q43.6 17.6 41.8 18.4Q42.2 16.4 40.6 15.6L38.4 15.8Z" fill="#F2B134" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/>` +
      `<path d="M8 22Q18 21 27 29M56 22Q46 21 37 29" stroke="#C49A6C" stroke-width="1.8" fill="none" stroke-linecap="round"/>`,
      lin('wg', [[0, '#5A3D24'], [1, '#9C7248']]) + lin('wg2', [[0, '#9C7248'], [1, '#5A3D24']])),

    dhow: () => svg(
      `<path d="M2 50Q10 46 18 50T34 50T50 50T66 50V64H2Z" fill="url(#sea)" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>` +
      `<g ${O}><path d="M32 45V9" stroke-width="3"/><path d="M32 9.5L41 12.5L32 15Z" fill="#D2412E"/>` +
      `<path d="M12 11Q38 16 54 33L31 41Q24 26 12 11Z" fill="url(#sail)"/><path d="M11 10L55 34" stroke-width="2.8" fill="none"/>` +
      `<path d="M7 41H57L51 51Q32 56 13 51Z" fill="url(#wood)"/></g>` +
      `<path d="M11 45.5H53" stroke="#5A3418" stroke-width="1.5"/><path d="M19 19Q26 26 29 36" stroke="#FFFFFF" stroke-width="1.8" fill="none" stroke-linecap="round" opacity=".7"/>` +
      `<path d="M8 57Q14 55 20 57M38 58Q44 56 50 58" stroke="#9BDDF0" stroke-width="1.6" fill="none" stroke-linecap="round"/>`,
      lin('sea', [[0, '#2EA2C9'], [1, '#14607E']], 0, 1) + lin('sail', [[0, '#FFF6E0'], [1, '#E2CFA6']]) + lin('wood', [[0, '#B47640'], [1, '#6E4322']], 0, 1)),

    star: () => {
      let d = '';
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 11.5 : 27; d += (i ? 'L' : 'M') + (32 + Math.cos(a) * r).toFixed(1) + ' ' + (34 + Math.sin(a) * r).toFixed(1); }
      return svg(`<path d="${d}Z" fill="url(#gs)" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/><path d="M32 13L28 25" stroke="#FFF3C4" stroke-width="2.4" stroke-linecap="round"/>`,
        lin('gs', [[0, '#FFE08A'], [0.5, '#F2B134'], [1, '#C98512']], 0.4, 1));
    },

    // the scorpion gang's mark
    foe: () => svg(
      `<g stroke="${INK}" stroke-width="2.2" stroke-linecap="round" fill="none"><path d="M25 30L16 27L12 31M25 35L15 35L12 40M26 40L17 44L15 49M39 30L48 27L52 31M39 35L49 35L52 40M38 40L47 44L49 49"/>` +
      `<path d="M27 25L19 17M37 25L45 17" stroke-width="4.5"/></g>` +
      `<g ${O}><path d="M19 19C9 19 7 7 13 3C13 9 16 11 20 11C18 7 20 4 23 3C27 9 25 18 19 19Z" fill="url(#sc)"/>` +
      `<path d="M45 19C55 19 57 7 51 3C51 9 48 11 44 11C46 7 44 4 41 3C37 9 39 18 45 19Z" fill="url(#sc)"/>` +
      `<circle cx="38" cy="54" r="3.6" fill="#38363F"/><circle cx="44.5" cy="55" r="3.4" fill="#38363F"/><circle cx="50" cy="51.5" r="3.2" fill="#38363F"/><circle cx="52.5" cy="45.5" r="3" fill="#38363F"/>` +
      `<path d="M52 42.5Q53 34 47 33Q50 37 49.5 42Z" fill="#D2412E"/>` +
      `<ellipse cx="32" cy="35" rx="8.5" ry="13" fill="url(#sc)"/><ellipse cx="32" cy="24" rx="7" ry="5" fill="#4A4752"/><circle cx="34" cy="50" r="3.8" fill="#38363F"/></g>` +
      `<path d="M26 32H38M25.5 37H38.5M26.5 42H37.5" stroke="#1C1B20" stroke-width="1.6" stroke-linecap="round"/><circle cx="29.5" cy="23" r="1.3" fill="#D2412E"/><circle cx="34.5" cy="23" r="1.3" fill="#D2412E"/>`,
      lin('sc', [[0, '#5C5966'], [1, '#26242B']])),

    boss: () => vehicle('boss', 'enemy'),
    king: () => vehicle('king', 'enemy'),
    catapult: () => vehicle('catapult', 'wood'),
    ship: () => vehicle('ship', 'ship'),
    chief: () => vehicle('chief', 'enemy'),
    driller: () => vehicle('driller', 'enemy'),
    sultan: () => vehicle('sultan', 'enemy'),
    train: () => vehicle('train', 'enemy'),
    sub: () => vehicle('sub', 'sea'),
    titan: () => vehicle('titan', 'brass'),
    // a copper mirror on its plinth, with a shell glancing off it
    mirror: () => svg(`<path d="M20 6H44L58 20V44L44 58H20L6 44V20Z" fill="#4C9A86" ${O}/><path d="M22 10H42L54 22" stroke="#93DCC6" stroke-width="2.4" fill="none" stroke-linecap="round"/>` +
      `<path d="M16 48L48 16" stroke="${INK}" stroke-width="11" stroke-linecap="round"/><path d="M16 48L48 16" stroke="#C98A2E" stroke-width="7.5" stroke-linecap="round"/><path d="M15 46L46 15" stroke="#FFE9A0" stroke-width="3.2" stroke-linecap="round"/>` +
      `<path d="M4 32H27V8" stroke="#FF6A2A" stroke-width="3.4" fill="none" stroke-dasharray="5 3.4"/><path d="M21 13L27 4L33 13Z" fill="#FF6A2A" ${O}/>`),
    // what the guardians build between waves
    bwall: () => svg(`<rect x="8" y="12" width="48" height="42" rx="3" fill="#5A4B36" ${O}/>` + [[10, 14, 20], [32, 14, 22], [10, 24.5, 10], [22, 24.5, 20], [44, 24.5, 10], [10, 35, 20], [32, 35, 22], [10, 45.5, 10], [22, 45.5, 20], [44, 45.5, 10]].map(([x, y, w], k) =>
      `<rect x="${x}" y="${y}" width="${w}" height="8" rx="1.6" fill="${k % 3 ? '#C9B48E' : '#B39C72'}"/><path d="M${x + 1.5} ${y + 1.4}H${x + w - 1.5}" stroke="#EFE2C4" stroke-width="1.6" stroke-linecap="round"/>`).join('')),
    bgun: () => svg(Array.from({ length: 10 }, (_, k) => { const q = k / 10 * Math.PI * 2; return `<ellipse cx="${(32 + Math.cos(q) * 21).toFixed(1)}" cy="${(38 + Math.sin(q) * 17).toFixed(1)}" rx="8" ry="6" fill="${k & 1 ? '#D8BE8A' : '#C2A56C'}" ${O}/>`; }).join('') +
      `<rect x="28.5" y="4" width="7" height="30" rx="2.4" fill="#9AA0AA" ${O}/><rect x="26.5" y="4" width="11" height="6" rx="2" fill="#6A707A" ${O}/><circle cx="32" cy="38" r="11" fill="#3FB36A" ${O}/><circle cx="29" cy="35" r="3" fill="#CBF7DA" opacity=".8"/>`),
    // headlights
    lights: () => svg(`<path d="M26 20L60 8V56L26 44Z" fill="#FFE27A" opacity=".55"/><path d="M26 24L56 17V47L26 40Z" fill="#FFF3C0" opacity=".8"/>` +
      `<path d="M27 16Q6 16 5 32Q6 48 27 48Z" fill="#3E5C8A" ${O}/><ellipse cx="27" cy="32" rx="5" ry="16" fill="#FFF6D0" ${O}/><path d="M12 27Q14 22 19 21" stroke="#BFD6FF" stroke-width="2.4" fill="none" stroke-linecap="round"/>`),
    // a piece of an old map with its cross, a sound-wave order, two crossed crowns, and the oasis itself
    treasure: () => svg(`<path d="M9 14L23 9L41 15L55 10V50L41 55L23 49L9 54Z" fill="#E9CF97" ${O}/><path d="M23 9V49M41 15V55" stroke="#B98A4A" stroke-width="2"/>` +
      `<path d="M14 44Q20 34 28 37T38 26" stroke="#8A4E22" stroke-width="3" stroke-dasharray="4 4" fill="none" stroke-linecap="round"/><path d="M41 18L51 28M51 18L41 28" stroke="#D2412E" stroke-width="4.4" stroke-linecap="round"/>`),
    order: () => svg(`<path d="M10 26L36 13V47L10 36Z" fill="#4A9BE0" ${O}/><path d="M16 38L20 53H28L25 41" fill="#1C5DA6" ${O}/><path d="M43 22Q49 30 43 39M50 16Q60 30 50 45" stroke="#F2B134" stroke-width="4" fill="none" stroke-linecap="round"/>`),
    rush: () => svg(`<path d="M8 46L5 18L20 30L32 10L44 30L59 18L56 46Z" fill="#F2B134" ${O}/><path d="M8 46H56V55H8Z" fill="#C8553D" ${O}/><circle cx="32" cy="38" r="5" fill="#D2412E" ${O}/><circle cx="17" cy="40" r="3" fill="#FFF3C0"/><circle cx="47" cy="40" r="3" fill="#FFF3C0"/>`),
    oasis: () => svg(`<ellipse cx="32" cy="51" rx="27" ry="8" fill="#E9C98B" ${O}/><ellipse cx="38" cy="51" rx="15" ry="4.4" fill="#2F9AA6"/><path d="M22 51Q26 35 22 22" stroke="#7A4A24" stroke-width="5" fill="none" stroke-linecap="round"/>` +
      `<path d="M22 22Q8 14 5 28Q14 21 22 22Q12 28 14 38Q19 26 22 22Q34 26 35 37Q38 22 22 22Q36 12 41 24Q36 6 22 22Q18 6 8 12Q18 13 22 22Z" fill="#3E9A46" ${O}/>`),
    // an oyster open on its pearl
    pearl: () => svg(`<path d="M6 34Q8 10 32 8Q56 10 58 34Q46 40 32 40T6 34Z" fill="#C98CA0" ${O}/><path d="M32 11V32M20 13.5L25 33M44 13.5L39 33M11 21L18 34M53 21L46 34" stroke="#F1CBD6" stroke-width="2.2" stroke-linecap="round"/>` +
      `<path d="M5 38Q18 33 32 33T59 38Q54 56 32 57Q10 56 5 38Z" fill="#8E5A6E" ${O}/><path d="M11 40Q32 34 53 40Q48 50 32 51T11 40Z" fill="#F7DCE4"/><circle cx="32" cy="38" r="9" fill="#FFFFFF" ${O}/><circle cx="34.5" cy="41" r="4" fill="#DDE6FF"/><circle cx="29" cy="35" r="2.4" fill="#FFFFFF"/>`),
    // the nightmare: a scorpion's red moon
    nightmare: () => svg(`<circle cx="32" cy="32" r="25" fill="#7A1420" ${O}/><circle cx="32" cy="32" r="19" fill="#C22A2A"/><path d="M18 24L28 29M46 24L36 29" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><circle cx="24.5" cy="33" r="3.6" fill="#FFE27A"/><circle cx="39.5" cy="33" r="3.6" fill="#FFE27A"/>` +
      `<path d="M20 44L25 40L29 44L32 40L35 44L39 40L44 44" stroke="${INK}" stroke-width="3" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`),
    // a raider that is not there: a pale wavering silhouette over heat haze
    mirage: () => svg(`<g opacity=".5" transform="translate(8 0) scale(.75)">${VEHICLE.jeep(PALS.enemy, '')}</g>` +
      [44, 51, 58].map((y, i) => `<path d="M${4 + i * 3} ${y}q6 -3.5 12 0t12 0t12 0t12 0" stroke="${i === 1 ? '#7EC8F0' : '#FFB3C8'}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`).join(''), hullDefs(PALS.enemy)),
    loot: () => vehicle('wagon', 'enemy'),
    vip: () => vehicle('vip', 'vip'),

    // a prisoner of the gang behind wooden bars
    cage: () => svg(
      `<rect x="6" y="6" width="52" height="52" rx="4" fill="#3A2A1C" ${O}/>` +
      `<path d="M18 46Q32 36 46 46V58H18Z" fill="url(#robe)" ${O}/><circle cx="32" cy="30" r="10" fill="url(#ghutra)" ${O}/>` +
      `<path d="M22.5 27Q32 22 41.5 27" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="28.5" cy="32" r="1.3" fill="${INK}"/><circle cx="35.5" cy="32" r="1.3" fill="${INK}"/>` +
      [14, 24, 40, 50].map(x => `<rect x="${x - 2.2}" y="6" width="4.4" height="52" fill="url(#bar)" ${O}/>`).join('') +
      `<rect x="4" y="4" width="56" height="7" rx="2" fill="url(#bar2)" ${O}/><rect x="4" y="53" width="56" height="7" rx="2" fill="url(#bar2)" ${O}/>` +
      `<rect x="44" y="26" width="9" height="11" rx="2" fill="#F2B134" ${O}/><path d="M46 26V22.5Q48.5 19 51 22.5V26" stroke="${INK}" stroke-width="2" fill="none"/>`,
      lin('bar', [[0, '#C68A50'], [1, '#6E4322']]) + lin('bar2', [[0, '#B47640'], [1, '#6E4322']], 0, 1) + lin('robe', [[0, '#FFFFFF'], [1, '#CFC8BA']], 0, 1) +
      `<pattern id="ghutra" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="4" fill="#F4EFE6"/><rect width="2" height="2" fill="#C0392B"/><rect x="2" y="2" width="2" height="2" fill="#C0392B"/></pattern>`),

    // ---------- power-ups ----------
    shield: () => svg(
      `<circle cx="32" cy="32" r="26" fill="url(#gold)" ${O}/><circle cx="32" cy="32" r="20.5" fill="url(#steel)" stroke="#7A5A14" stroke-width="1.6"/>` +
      Array.from({ length: 8 }, (_, i) => `<ellipse cx="32" cy="19" rx="2.6" ry="5" fill="#5E6E7E" transform="rotate(${i * 45} 32 32)"/>`).join('') +
      `<circle cx="32" cy="32" r="6.5" fill="url(#gold)" ${O}/><circle cx="30" cy="30" r="1.8" fill="#FFF6D0"/>` +
      [0, 90, 180, 270].map(a => `<circle cx="32" cy="8.6" r="1.8" fill="#FFF0B8" transform="rotate(${a + 45} 32 32)"/>`).join('') +
      `<path d="M17 24Q20 16 28 13" stroke="#FFFFFF" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".85"/>`,
      rad('steel', [[0, '#F2F5F8'], [0.6, '#BAC6D2'], [1, '#7E8D9C']], 0.38, 0.35, 0.75) + lin('gold', [[0, '#FFE08A'], [0.5, '#E2AE3C'], [1, '#A8761A']], 0.3, 1)),

    whirl: () => svg(
      `<path d="M9 12Q32 1 55 12Q47 22 43 31Q39 41 36.5 49Q34 57 29.5 61Q31 53 30 47Q23.5 39 21.5 31Q16 21 9 12Z" fill="url(#sand)" ${O}/>` +
      `<g stroke="#FFF1CF" stroke-width="2.2" fill="none" stroke-linecap="round"><path d="M14 14Q32 20 50 13"/><path d="M19 23Q33 28 45 22"/><path d="M23 32Q33 36 41 31"/><path d="M27 41Q33 44 38 40"/><path d="M29.5 50Q33 52 35.5 49"/></g>` +
      `<g fill="#C9A266"><circle cx="8" cy="30" r="2"/><circle cx="56" cy="26" r="2.2"/><circle cx="52" cy="40" r="1.6"/><circle cx="13" cy="42" r="1.6"/></g>`,
      lin('sand', [[0, '#F2DBA8'], [0.5, '#D6AE6A'], [1, '#9C7442']])),

    mason: () => svg(
      `<g ${O}>${[[6, 38, 16], [24, 38, 16], [42, 38, 16], [6, 48.5, 7], [15, 48.5, 16], [33, 48.5, 16], [51, 48.5, 7]].map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="9" rx="1.5" fill="url(#brick)"/>`).join('')}</g>` +
      `<g ${O}><path d="M29 31L40 20" stroke-width="7"/></g><path d="M29 31L40 20" stroke="#A86B3C" stroke-width="3.4" stroke-linecap="round"/>` +
      `<path d="M38 22L44 6L58 16Z" fill="url(#steel)" ${O}/><path d="M44 10L54 16" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>`,
      lin('brick', [[0, '#E9DFCC'], [1, '#B4AA98']], 0, 1) + lin('steel', [[0, '#F2F5F8'], [1, '#8E9CAB']], 0, 1)),

    hammer: () => svg(
      `<g transform="rotate(-35 32 32)"><rect x="29" y="22" width="6" height="38" rx="2.5" fill="url(#hw)" ${O}/>` +
      `<path d="M15 10H46Q50 10 50 14V21Q50 25 46 25H15Q12 25 12 22V13Q12 10 15 10Z" fill="url(#head)" ${O}/><path d="M15 14H45" stroke="#F4F7FA" stroke-width="2" stroke-linecap="round"/></g>` +
      `<g fill="#F2B134" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"><path d="M53 6L55 11L60 12L55 14L53 19L51 14L46 12L51 11Z"/><path d="M9 42L10.4 45L13.5 45.6L10.4 46.8L9 50L7.6 46.8L4.5 45.6L7.6 45Z"/></g>` +
      `<g stroke="#F2B134" stroke-width="2" stroke-linecap="round"><path d="M58 26L62 28M56 31L59 35"/></g>`,
      lin('head', [[0, '#C6CDD6'], [1, '#4A525C']], 0, 1) + lin('hw', [[0, '#C0844E'], [1, '#7A4A24']])),

    dates: () => svg(
      `<g stroke="${INK}" stroke-width="5" stroke-linecap="round" fill="none"><path d="M32 4Q31 10 28 14M32 4Q36 10 40 13M30 9Q22 12 16 18M34 9Q42 12 48 17"/></g>` +
      `<g stroke="#E0A030" stroke-width="2.6" stroke-linecap="round" fill="none"><path d="M32 4Q31 10 28 14M32 4Q36 10 40 13M30 9Q22 12 16 18M34 9Q42 12 48 17"/></g>` +
      `<g ${O}>${[[16, 25], [28, 22], [40, 21], [50, 26], [22, 37], [34, 35], [46, 38], [28, 49], [40, 50]].map(([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="6" ry="8.5" fill="url(#date)" transform="rotate(${(i % 3 - 1) * 12} ${x} ${y})"/>`).join('')}</g>` +
      [[16, 25], [28, 22], [40, 21], [50, 26], [22, 37], [34, 35], [46, 38], [28, 49], [40, 50]].map(([x, y]) => `<path d="M${x - 2.5} ${y - 4}Q${x - 3} ${y} ${x - 2} ${y + 2}" stroke="#E39A57" stroke-width="1.8" fill="none" stroke-linecap="round"/>`).join(''),
      rad('date', [[0, '#B5642A'], [1, '#5E2A0C']], 0.4, 0.35, 0.8)),

    coffee: () => svg(
      `<path d="M38 24Q51 23 49 36Q48 44 44 47" stroke="${INK}" stroke-width="6.4" fill="none" stroke-linecap="round"/><path d="M38 24Q51 23 49 36Q48 44 44 47" stroke="#C99A2E" stroke-width="2.6" fill="none" stroke-linecap="round"/>` +
      `<g ${O}><path d="M25.5 33Q16 30 11 20Q8 15 4 13Q10 12 14 16Q19 22 27 28Z" fill="url(#bz)"/>` +
      `<path d="M26 31Q23 25 27 20H37Q41 25 38 31Q47 41 47 52Q47 58 41 58H23Q17 58 17 52Q17 41 26 31Z" fill="url(#bz)"/>` +
      `<rect x="24.5" y="28.5" width="15" height="4" rx="1.5" fill="#B88A22"/><path d="M27 20Q27 11 32 9Q37 11 37 20Z" fill="url(#bz)"/>` +
      `<rect x="19" y="54.5" width="26" height="5" rx="2" fill="#B88A22"/></g><path d="M32 9V4" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/><circle cx="32" cy="4" r="2.4" fill="#F2CF5A" stroke="${INK}" stroke-width="1.6"/>` +
      `<path d="M22 46Q32 41 42 46" stroke="#8E6A12" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M23 50Q32 45.5 41 50" stroke="#8E6A12" stroke-width="1.2" fill="none" stroke-dasharray="1.5 2.5" stroke-linecap="round"/>` +
      `<path d="M23 38Q20 44 21 51" stroke="#FFF2B8" stroke-width="2.2" fill="none" stroke-linecap="round"/>`,
      lin('bz', [[0, '#FBE59A'], [0.45, '#E2B848'], [1, '#9C7A20']])),

    najda: () => {
      let star = '';
      for (let i = 0; i < 16; i++) { const a = -Math.PI / 2 + i * Math.PI / 8, r = i % 2 ? 4.2 : 8; star += (i ? 'L' : 'M') + (35 + Math.cos(a) * r).toFixed(1) + ' ' + (23 + Math.sin(a) * r).toFixed(1); }
      return svg(`<rect x="11" y="6" width="5" height="54" rx="2.5" fill="url(#pole)" ${O}/><circle cx="13.5" cy="6" r="4" fill="#FFE08A" ${O}/>` +
        `<path d="M16 10Q30 6 40 10T58 10V36Q48 32 40 36T16 36Z" fill="url(#flag)" ${O}/><path d="${star}Z" fill="#FFFFFF" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>` +
        `<path d="M19 14Q30 10 39 13" stroke="#8EE0A8" stroke-width="2" fill="none" stroke-linecap="round"/>`,
      lin('pole', [[0, '#F7D774'], [1, '#9C7A20']]) + lin('flag', [[0, '#3FB36A'], [1, '#14603A']], 0, 1));
    },
  };
  const shell = (x, top) => `<path d="M${x - 6} 54V${top + 14}Q${x - 6} ${top + 4} ${x} ${top}Q${x + 6} ${top + 4} ${x + 6} ${top + 14}V54Z" fill="url(#brass)" ${O}/>` +
    `<rect x="${x - 7.5}" y="48" width="15" height="9" rx="2" fill="url(#case)" ${O}/><path d="M${x - 3} ${top + 10}V44" stroke="#FFF2B8" stroke-width="2" stroke-linecap="round"/>`;
  Object.assign(ICONS, {
    triple: () => svg(shell(15, 16) + shell(49, 16) + shell(32, 6) +
      `<g stroke="#FF9A3C" stroke-width="2.4" stroke-linecap="round"><path d="M4 10L8 14M60 10L56 14M32 0V2"/></g>`,
    lin('brass', [[0, '#FBE59A'], [0.5, '#E2B848'], [1, '#9C7A20']]) + lin('case', [[0, '#B88A22'], [1, '#6E520E']], 0, 1)),
    barrel: () => svg(
      `<rect x="15" y="12" width="34" height="46" rx="6" fill="url(#bar)" ${O}/><ellipse cx="32" cy="13" rx="17" ry="5.5" fill="#E8705A" ${O}/><circle cx="38" cy="12.5" r="2.2" fill="#5A3A2A"/>` +
      `<rect x="15" y="30" width="34" height="12" fill="#F2B134" ${O}/><path d="M15 25H49M15 47H49" stroke="${INK}" stroke-width="2.4"/>` +
      `<path d="M32 31.5Q36 35 34.5 38Q37 37 36.5 34.5Q39 37.5 37 40Q35 42 32 42Q28.5 42 27.5 39Q26.8 36 29 34Q29 37 31 38Q29.5 34.5 32 31.5Z" fill="${INK}"/>` +
      `<path d="M21 19V56" stroke="rgba(255,255,255,.35)" stroke-width="3" stroke-linecap="round"/>`,
    lin('bar', [[0, '#E24A30'], [0.6, '#B8261A'], [1, '#7E140C']])),
    crate: () => svg(
      `<path d="M8 22Q8 4 32 4Q56 4 56 22Q50 18 44 22Q38 18 32 22Q26 18 20 22Q14 18 8 22Z" fill="url(#chute)" ${O}/>` +
      `<path d="M20 21Q22 9 32 4.5M44 21Q42 9 32 4.5" stroke="${INK}" stroke-width="1.6" fill="none"/><path d="M9 22L21 34M55 22L43 34M32 22V34" stroke="${INK}" stroke-width="1.4"/>` +
      `<rect x="17" y="33" width="30" height="26" rx="2" fill="url(#wood)" ${O}/><path d="M17 42H47M17 51H47" stroke="#6E4322" stroke-width="1.6"/>` +
      `<circle cx="32" cy="46" r="7" fill="#1F8A55" stroke="${INK}" stroke-width="1.8"/><path d="M30 41.5H34V44H36.5V48H34V50.5H30V48H27.5V44H30Z" fill="#fff"/>`,
    lin('chute', [[0, '#F6F2E8'], [0.5, '#E8763A'], [1, '#F6F2E8']]) + lin('wood', [[0, '#C68B57'], [1, '#8A5A2E']], 0, 1)),
    fury: () => svg(
      `<path d="M32 4Q40 16 44 22Q48 14 46 8Q58 20 56 38Q54 56 32 60Q10 56 8 38Q7 26 16 16Q16 26 22 30Q20 16 32 4Z" fill="url(#fl)" ${O}/>` +
      `<path d="M32 26Q38 34 40 40Q42 50 32 54Q22 50 24 40Q26 34 30 30Q30 38 34 40Q34 32 32 26Z" fill="#FFE27A"/>`,
    lin('fl', [[0, '#FFD25A'], [0.5, '#FF8A2C'], [1, '#C8281A']], 0, 1)),
  });
  ICONS.flood = () => svg(
    `<path d="M4 30Q14 20 24 30T44 30T64 30V60H4Z" fill="#8A6440" ${O}/><path d="M4 42Q14 34 24 42T44 42T64 42" stroke="#C9B08A" stroke-width="2.6" fill="none" stroke-linecap="round"/>` +
    `<path d="M4 30Q14 20 24 30T44 30T64 30" stroke="#EFE4D0" stroke-width="3" fill="none" stroke-linecap="round"/>` +
    `<path d="M10 14H30M22 8L30 14L22 20" stroke="#D2412E" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<circle cx="47" cy="49" r="3" fill="#EFE4D0"/><circle cx="18" cy="52" r="2.2" fill="#EFE4D0"/>`);
  // secondary weapons: the smoke pot, the guardians' brass mine and the guided rocket
  ICONS.smoke = () => svg(
    [[22, 24, 13], [40, 20, 12], [48, 34, 11], [16, 38, 10]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#sm)" ${O}/>`).join('') +
    `<rect x="22" y="36" width="20" height="22" rx="4" fill="#5E6B52" ${O}/><rect x="22" y="40" width="20" height="4" fill="#F2B134"/>` +
    `<rect x="27" y="31" width="10" height="6" rx="2" fill="#3A4232" ${O}/><path d="M37 33Q44 30 46 26" stroke="${INK}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
    rad('sm', [[0, '#FFFFFF'], [0.6, '#DAD6CE'], [1, '#A8A39A']], 0.4, 0.35, 0.8));
  ICONS.trap = () => svg(
    `<ellipse cx="32" cy="40" rx="25" ry="14" fill="#5A4018" ${O}/><ellipse cx="32" cy="35" rx="25" ry="14" fill="url(#gold)" ${O}/>` +
    `<ellipse cx="32" cy="33" rx="14" ry="7" fill="#8A6420" ${O}/>` + [[14, 34], [50, 34], [24, 44], [40, 44]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2" fill="${INK}"/>`).join('') +
    `<rect x="28" y="22" width="8" height="10" rx="2" fill="#3A3A3A" ${O}/><circle cx="32" cy="21" r="4.5" fill="#5BD17A" ${O}/><circle cx="30.8" cy="19.8" r="1.4" fill="#D9FFE6"/>`,
    lin('gold', [[0, '#FFE08A'], [0.5, '#E2AE3C'], [1, '#A8761A']], 0.3, 1));
  ICONS.missile = () => svg(
    `<path d="M8 56Q14 48 22 44" stroke="#C9C2B4" stroke-width="7" fill="none" stroke-linecap="round" opacity=".8"/><circle cx="10" cy="56" r="5" fill="#DAD6CE"/>` +
    `<g transform="rotate(-45 34 30)"><path d="M14 26H44Q54 26 58 30Q54 34 44 34H14Z" fill="url(#ms)" ${O}/>` +
    `<path d="M44 26Q54 26 58 30Q54 34 44 34Z" fill="#D2412E" ${O}/><path d="M16 26L10 18H20L24 26ZM16 34L10 42H20L24 34Z" fill="#5E5A52" ${O}/>` +
    `<path d="M14 28L6 30L14 32Z" fill="#FFB04A" stroke="#FF6A1A" stroke-width="1.4"/><rect x="30" y="26" width="3.4" height="8" fill="#F2B134"/></g>`,
    lin('ms', [[0, '#FFFFFF'], [0.5, '#D8D2C6'], [1, '#8E887C']], 0, 1));
  // skills from the souq
  const SHIELD = 'M32 4L54 12V30Q54 48 32 60Q10 48 10 30V12Z';
  const pdefs = lin('pk', [[0, '#8FD0FF'], [1, '#1C5DA6']], 0, 1) + lin('pg', [[0, '#FFE08A'], [0.5, '#E2AE3C'], [1, '#A8761A']], 0.3, 1);
  ICONS.reflect = () => svg(`<path d="${SHIELD}" fill="url(#pk)" ${O}/><path d="M18 14Q32 9 46 14" stroke="#D6EDFF" stroke-width="2.4" fill="none" stroke-linecap="round"/>` +
    `<path d="M20 44L34 26" stroke="#FF6B4A" stroke-width="4" stroke-linecap="round"/><path d="M34 26L46 40" stroke="#FFE27A" stroke-width="4" stroke-linecap="round" stroke-dasharray="4 3"/>` +
    `<path d="M40 40H47V33" stroke="#FFE27A" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="34" cy="26" r="4" fill="#FFF4C8" stroke="${INK}" stroke-width="1.6"/>`, pdefs);
  ICONS.mend = () => svg(`<path d="${SHIELD}" fill="url(#pk)" ${O}/><path d="M18 14Q32 9 46 14" stroke="#D6EDFF" stroke-width="2.4" fill="none" stroke-linecap="round"/>` +
    `<rect x="27" y="18" width="10" height="30" rx="2.5" fill="#5BD17A" ${O}/><rect x="17" y="28" width="30" height="10" rx="2.5" fill="#5BD17A" ${O}/><rect x="28.5" y="29.5" width="7" height="7" fill="#5BD17A"/>`, pdefs);
  ICONS.bounce = () => svg(`<rect x="46" y="4" width="14" height="56" rx="2" fill="#B4AA98" ${O}/><path d="M46 18H60M46 32H60M46 46H60M53 4V18M53 32V46" stroke="#5D564B" stroke-width="2"/>` +
    `<path d="M6 50L40 22L10 10" stroke="#FFE27A" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="5 4"/>` +
    `<path d="M10 4L4 11L13 15" fill="none" stroke="#FFE27A" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="40" cy="22" r="5" fill="#FFF4C8" stroke="${INK}" stroke-width="1.8"/>`);
  ICONS.shrapnel = () => svg([0, 45, 90, 135, 180, 225, 270, 315].map(a => `<path d="M32 32L${32 + Math.cos(a * Math.PI / 180) * 27} ${32 + Math.sin(a * Math.PI / 180) * 27}" stroke="#FF8A2A" stroke-width="3" stroke-linecap="round"/>` +
    `<rect x="${30 + Math.cos(a * Math.PI / 180) * 24}" y="${30 + Math.sin(a * Math.PI / 180) * 24}" width="5" height="5" rx="1" fill="#5E5A52" stroke="${INK}" stroke-width="1.4" transform="rotate(${a} ${32 + Math.cos(a * Math.PI / 180) * 24} ${32 + Math.sin(a * Math.PI / 180) * 24})"/>`).join('') +
    `<circle cx="32" cy="32" r="12" fill="url(#pg)" ${O}/><circle cx="29" cy="29" r="3.4" fill="#FFF4C8"/>`, pdefs);
  ICONS.tracks = () => svg(`<path d="M2 50Q18 34 34 46T64 40V64H2Z" fill="#ECCF96" ${O}/><path d="M10 52Q22 44 30 50" stroke="#C9A367" stroke-width="2" fill="none"/>` +
    `<g transform="rotate(-14 32 30)"><rect x="10" y="20" width="44" height="18" rx="9" fill="#2A2420" ${O}/>` + [16, 26, 36, 46].map(x => `<circle cx="${x + 1}" cy="29" r="4" fill="#8E887C" stroke="${INK}" stroke-width="1.6"/>`).join('') +
    `<path d="M14 21V18M22 21V18M30 21V18M38 21V18M46 21V18" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/></g>`);
  ICONS.nitro = () => svg(`<path d="M6 34Q18 26 22 18Q24 30 34 30Q28 36 30 46Q20 40 6 34Z" fill="#8FD0FF" ${O}/>` +
    `<rect x="26" y="16" width="32" height="20" rx="6" fill="url(#pk)" ${O}/><rect x="30" y="20" width="10" height="12" rx="2" fill="#D6EDFF"/><path d="M44 21H54M44 26H54M44 31H54" stroke="#0E2A4D" stroke-width="2" stroke-linecap="round"/>` +
    `<path d="M2 50H22M8 58H30M14 42H20" stroke="#4A9BE0" stroke-width="3" stroke-linecap="round"/><path d="M36 40L30 52H38L33 62L48 46H40L45 40Z" fill="#FFE27A" ${O}/>`, pdefs);
  ICONS.kit = () => svg(`<rect x="6" y="20" width="52" height="38" rx="6" fill="#6E4322" ${O}/><path d="M22 20V12Q22 8 26 8H38Q42 8 42 12V20" stroke="${INK}" stroke-width="3.4" fill="none"/>` +
    `<rect x="6" y="30" width="52" height="6" fill="#4A2C14"/><rect x="27" y="27" width="10" height="12" rx="2" fill="url(#pg)" ${O}/>` +
    `<circle cx="18" cy="48" r="5" fill="#DAD6CE" ${O}/><path d="M42 52L52 42" stroke="#E8E2D6" stroke-width="4.4" stroke-linecap="round"/><path d="M50 42L52 42L52 44" stroke="#D2412E" stroke-width="3" stroke-linecap="round"/>`, pdefs);
  ICONS.qirba = ICONS.skin;

  // ---------- regions: small round windows onto each landscape ----------
  const vignette = (sky, body) => svg(
    `<clipPath id="c"><circle cx="32" cy="32" r="27"/></clipPath><g clip-path="url(#c)"><rect width="64" height="64" fill="url(#sky)"/>${body}</g><circle cx="32" cy="32" r="27" fill="none" stroke="${INK}" stroke-width="2.6"/>`,
    lin('sky', sky, 0, 1));
  const palm = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0Q2 -12 -1 -24" stroke="${INK}" stroke-width="5.4" fill="none" stroke-linecap="round"/><path d="M0 0Q2 -12 -1 -24" stroke="#8E6A3A" stroke-width="2.8" fill="none" stroke-linecap="round"/>` +
    `<g stroke="${INK}" stroke-width="1.6" stroke-linejoin="round" fill="#3FA65A"><path d="M-1 -24Q-12 -30 -20 -20Q-10 -25 -1 -22Z"/><path d="M-1 -24Q10 -31 19 -21Q9 -25 -1 -22Z"/><path d="M-1 -24Q-8 -34 -16 -33Q-6 -30 -1 -23Z" fill="#57C072"/><path d="M-1 -24Q7 -35 15 -33Q5 -30 -1 -23Z" fill="#57C072"/><path d="M-1 -24Q-2 -34 2 -38Q2 -30 0 -23Z" fill="#57C072"/></g></g>`;
  const REGIONS = {
    desert: () => vignette([[0, '#7EC3E6'], [1, '#FCE3B0']],
      `<circle cx="45" cy="19" r="7" fill="#FFD25A" stroke="${INK}" stroke-width="2"/><path d="M0 42Q16 28 34 38T70 36V70H0Z" fill="#E7BC6E" stroke="${INK}" stroke-width="2.2"/>` +
      `<path d="M-4 52Q18 40 40 50T72 48V70H-4Z" fill="#C9944A" stroke="${INK}" stroke-width="2.2"/><path d="M14 35Q22 31 30 36" stroke="#F6DDA4" stroke-width="2" fill="none" stroke-linecap="round"/>`),
    oasis: () => vignette([[0, '#86CDE9'], [1, '#E8F4D8']],
      `<path d="M0 46Q32 38 64 46V70H0Z" fill="#E2BC78" stroke="${INK}" stroke-width="2.2"/><ellipse cx="34" cy="51" rx="18" ry="5.5" fill="#2DB0C8" stroke="${INK}" stroke-width="2.2"/>` +
      `<path d="M24 50Q32 48 40 49.5" stroke="#B7F0F7" stroke-width="1.6" fill="none" stroke-linecap="round"/>` + palm(22, 46, 0.95) + palm(43, 45, 0.75)),
    mountains: () => vignette([[0, '#8FB7E0'], [1, '#F1E2C8']],
      `<path d="M-4 52L18 22L30 38L42 18L70 52V70H-4Z" fill="#9C7B5E" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>` +
      `<path d="M18 22L23 29L20 31L16 28ZM42 18L48 26L44 28L40 24Z" fill="#E8D7C0"/><path d="M-4 56Q32 46 70 56V70H-4Z" fill="#7A5C43" stroke="${INK}" stroke-width="2.2"/>` +
      `<path d="M30 38L34 44M42 18L38 30" stroke="#6E5038" stroke-width="1.8" stroke-linecap="round"/>`),
    coast: () => vignette([[0, '#7FC6EA'], [1, '#FCE7C0']],
      `<circle cx="20" cy="22" r="6" fill="#FFD25A" stroke="${INK}" stroke-width="2"/><path d="M-4 44Q8 40 20 44T44 44T68 44V70H-4Z" fill="#2E9CC4" stroke="${INK}" stroke-width="2.2"/>` +
      `<g stroke="${INK}" stroke-width="2" stroke-linejoin="round"><path d="M41 40V18" stroke-width="2.4"/><path d="M30 17Q45 20 53 33L41 37Q37 27 30 17Z" fill="#FFF6E0"/><path d="M29 39H55L52 45Q42 48 32 45Z" fill="#9C6431"/></g>` +
      `<path d="M8 53Q14 51 20 53M36 56Q42 54 48 56" stroke="#B7E9F7" stroke-width="1.6" fill="none" stroke-linecap="round"/>`),
    wadi: () => vignette([[0, '#7DB6E0'], [1, '#F4D9B0']],
      `<g stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"><path d="M-4 16L14 21L19 38L11 56L-4 58Z" fill="#B0663F"/><path d="M68 12L50 19L45 37L53 56L68 58Z" fill="#9C5535"/></g>` +
      `<path d="M14 21L16 30M50 19L48 28" stroke="#D9895E" stroke-width="2" stroke-linecap="round"/>` +
      `<path d="M32 46V33M32 37L26 32M32 36L38 31" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/><ellipse cx="32" cy="30" rx="12" ry="4.2" fill="#5E9E48" stroke="${INK}" stroke-width="2"/>` +
      `<path d="M-4 48Q14 42 32 48T68 46V70H-4Z" fill="#8A6440" stroke="${INK}" stroke-width="2.2"/>` +
      `<path d="M4 52Q10 50 16 52M26 56Q32 54 38 56M44 51Q50 49 56 51" stroke="#EFE4D0" stroke-width="1.8" fill="none" stroke-linecap="round"/>`),
    harra: () => vignette([[0, '#2A1630'], [1, '#C2502A']],
      `<path d="M-4 40L10 24L18 32L30 14L42 30L50 22L68 40V70H-4Z" fill="#2A2422" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>` +
      `<path d="M30 14L27 22L33 20Z" fill="#FF8A2A"/><path d="M26 40Q32 34 38 40Q44 46 50 42" stroke="#FF8A2A" stroke-width="3" fill="none" stroke-linecap="round"/>` +
      `<path d="M-4 52Q14 46 32 52T68 50V70H-4Z" fill="#3A322E" stroke="${INK}" stroke-width="2.2"/>` +
      `<path d="M8 56Q16 52 24 56M36 58Q44 54 52 58" stroke="#FFB04A" stroke-width="2.2" fill="none" stroke-linecap="round"/>` + crown(25, 12, 14)),
    // the pearl islands: palms on two sandy islands joined by a wooden bridge over a turquoise sea
    pearl: () => vignette([[0, '#6FD0EE'], [1, '#E9FAF6']],
      `<circle cx="47" cy="14" r="6" fill="#FFF1B0" stroke="${INK}" stroke-width="2"/><path d="M-4 34H68V70H-4Z" fill="#2FB7C4" stroke="${INK}" stroke-width="2.2"/>` +
      `<ellipse cx="13" cy="42" rx="17" ry="7" fill="#F6E7C6" stroke="${INK}" stroke-width="2"/><ellipse cx="54" cy="46" rx="15" ry="7" fill="#F6E7C6" stroke="${INK}" stroke-width="2"/>` +
      `<path d="M24 41Q34 34 44 44" stroke="${INK}" stroke-width="7" fill="none"/><path d="M24 41Q34 34 44 44" stroke="#BC8D58" stroke-width="4" fill="none" stroke-dasharray="3 1.4"/>` +
      `<path d="M12 41Q13 30 10 24" stroke="#7A4E2A" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M10 24Q2 20 -1 27M10 24Q18 18 22 25M10 24Q6 15 0 16M10 24Q14 14 20 15" stroke="#3E9A4A" stroke-width="3.2" fill="none" stroke-linecap="round"/>` +
      `<circle cx="54" cy="44" r="4" fill="#FFFFFF" stroke="${INK}" stroke-width="1.8"/><path d="M8 57Q14 54 20 57M34 59Q40 56 46 59" stroke="#C9F6FA" stroke-width="2" fill="none" stroke-linecap="round"/>`),
    // the City of Brass: green copper domes and a golden gate under a dusky sky
    brass: () => vignette([[0, '#5B3F7A'], [1, '#FFB66A']],
      `<circle cx="49" cy="13" r="5" fill="#FFF1B0" stroke="${INK}" stroke-width="2"/><g stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"><path d="M4 60V38H18V60ZM46 60V38H60V60Z" fill="#C8962E"/>` +
      `<path d="M2 38Q3 27 11 22Q19 27 20 38ZM44 38Q45 27 53 22Q61 27 62 38Z" fill="#4C9A86"/><path d="M18 60V32H46V60Z" fill="#E2B24A"/><path d="M15 32Q16 16 32 8Q48 16 49 32Z" fill="#5FAE99"/><path d="M25 60V48Q32 38 39 48V60Z" fill="#3A2508"/></g>` +
      `<path d="M22 28Q24 19 31 15" stroke="#B6F0DD" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M32 8V3" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/><circle cx="32" cy="3" r="2" fill="#F2C24E"/><path d="M-4 58H68V70H-4Z" fill="#B7926F" stroke="${INK}" stroke-width="2.2"/>`),
    // the salt flats: a white crust in polygons, a pink brine lake and the railway on the horizon
    salt: () => vignette([[0, '#8CC9EE'], [1, '#FBE9F0']],
      `<circle cx="46" cy="16" r="6" fill="#FFF1B0" stroke="${INK}" stroke-width="2"/><path d="M-4 34H68V70H-4Z" fill="#F2F4F5" stroke="${INK}" stroke-width="2.2"/>` +
      `<path d="M-4 31H68" stroke="${INK}" stroke-width="2"/><path d="M0 28H64" stroke="#6B4A2E" stroke-width="1.6" stroke-dasharray="2 2.5"/>` +
      `<path d="M2 40L14 37L22 43L12 48ZM26 38L40 40L37 47L24 45ZM44 39L60 38L58 46L46 47Z" fill="none" stroke="#B9C7D1" stroke-width="1.6" stroke-linejoin="round"/>` +
      `<ellipse cx="28" cy="55" rx="20" ry="5.5" fill="#E98AAA" stroke="${INK}" stroke-width="2"/><path d="M18 54Q26 52 34 53.5" stroke="#FFE0EA" stroke-width="1.6" fill="none" stroke-linecap="round"/>` +
      `<rect x="40" y="22" width="12" height="7" rx="1.5" fill="#5A5E66" stroke="${INK}" stroke-width="1.6"/><rect x="47" y="17" width="3" height="5" fill="#5A5E66" stroke="${INK}" stroke-width="1.4"/>` +
      `<path d="M50 14Q54 10 58 12Q62 8 66 10" stroke="#E8E8E8" stroke-width="2.4" fill="none" stroke-linecap="round"/>`),
    oldcity: () => vignette([[0, '#3E3A78'], [1, '#E8996A']],
      `<circle cx="47" cy="17" r="4.5" fill="#FFF0C0"/><g stroke="${INK}" stroke-width="2.2" stroke-linejoin="round">` +
      `<path d="M6 60V34H14V30H20V34H24V60Z" fill="#C99A62"/><path d="M38 60V24H44V20H48V24H50V60Z" fill="#B3854F"/>` +
      `<path d="M20 60V40H46V60Z" fill="#D9AE74"/><path d="M28 60V51Q33 45 38 51V60Z" fill="#3A2412"/></g>` +
      `<path d="M41 28H47M41 33H47" stroke="${INK}" stroke-width="1.8"/><rect x="11" y="40" width="5" height="6" rx="2.5" fill="#FFC85A" stroke="${INK}" stroke-width="1.6"/>` +
      `<rect x="24" y="44" width="4" height="5" rx="2" fill="#FFC85A" stroke="${INK}" stroke-width="1.6"/><path d="M33 40V37" stroke="${INK}" stroke-width="1.6"/><circle cx="33" cy="35.5" r="2.2" fill="#FFD25A" stroke="${INK}" stroke-width="1.4"/>`),
  };

  // ---------- terrain tiles for the help page and the map editor ----------
  const tile = (body, defs) => svg(`<clipPath id="t"><rect x="3" y="3" width="58" height="58" rx="9"/></clipPath><g clip-path="url(#t)">${body}</g><rect x="3" y="3" width="58" height="58" rx="9" fill="none" stroke="${INK}" stroke-width="2.6"/>`, defs);
  const TERRAIN = {
    1: () => tile(`<rect width="64" height="64" fill="#6B4426"/>` + [0, 1, 2, 3, 4].map(r => [0, 1, 2, 3].map(c => `<rect x="${c * 20 - (r % 2 ? 10 : 0) + 1.5}" y="${r * 13 + 1.5}" width="17" height="10" rx="2" fill="${(r + c) % 3 ? '#B9794A' : '#A86A3C'}"/><path d="M${c * 20 - (r % 2 ? 10 : 0) + 3.5} ${r * 13 + 4}H${c * 20 - (r % 2 ? 10 : 0) + 15}" stroke="#D69A68" stroke-width="1.6" stroke-linecap="round"/>`).join('')).join('')),
    2: () => tile(`<rect width="64" height="64" fill="#5D564B"/>` + [[2, 2, 28, 28], [32, 2, 30, 18], [32, 22, 30, 18], [2, 32, 18, 30], [22, 32, 22, 30], [46, 42, 16, 20]].map(([x, y, w, h]) =>
      `<rect x="${x + 1}" y="${y + 1}" width="${w - 2}" height="${h - 2}" rx="3" fill="url(#stn)"/><path d="M${x + 3.5} ${y + h - 4}V${y + 3.5}H${x + w - 4}" stroke="#F0EADD" stroke-width="1.8" fill="none" stroke-linecap="round" opacity=".8"/>`).join(''),
    lin('stn', [[0, '#D8D0C0'], [1, '#9E9584']], 0.3, 1)),
    3: () => tile(`<rect width="64" height="64" fill="url(#wt)"/>` + [12, 26, 40, 54].map((y, i) => `<path d="M${i % 2 ? -4 : 4} ${y}q6 -4 12 0t12 0t12 0t12 0" stroke="#9BE7F2" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".85"/>`).join(''),
      lin('wt', [[0, '#3BC0D8'], [1, '#14708A']], 0, 1)),
    4: () => tile(`<rect width="64" height="64" fill="#E2C48C"/>` + `<g transform="translate(32 33)">` + Array.from({ length: 7 }, (_, i) =>
      `<path d="M0 0Q6 -10 0 -24Q-6 -10 0 0Z" fill="${i % 2 ? '#3FA65A' : '#2E8A48'}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round" transform="rotate(${i * 51.4})"/>`).join('') +
      `<circle r="4" fill="#8E6A3A" stroke="${INK}" stroke-width="1.6"/></g>`),
    5: () => tile(`<rect width="64" height="64" fill="#E8C98E"/>` + [8, 20, 32, 44, 56].map(y => `<path d="M-2 ${y}Q8 ${y - 6} 16 ${y}T32 ${y}T48 ${y}T64 ${y}" stroke="#C99A55" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M-2 ${y - 2.5}Q8 ${y - 8.5} 16 ${y - 2.5}T32 ${y - 2.5}T48 ${y - 2.5}T64 ${y - 2.5}" stroke="#F6E2B4" stroke-width="1.4" fill="none" stroke-linecap="round"/>`).join('')),
    // a wooden bridge over the water
    8: () => tile(`<rect width="64" height="64" fill="#2FB7C4"/><path d="M2 8q6 -4 12 0t12 0t12 0t12 0t12 0M2 58q6 -4 12 0t12 0t12 0t12 0t12 0" stroke="#C9F6FA" stroke-width="2.2" fill="none" stroke-linecap="round"/><rect x="-2" y="15" width="68" height="34" fill="#5E3E20"/>` +
      [0, 1, 2, 3, 4, 5].map(k => `<rect x="${k * 11 - 0.5}" y="18" width="9" height="28" rx="1.5" fill="${k % 2 ? '#BC8D58' : '#A97B4A'}"/><path d="M${k * 11 + 1.5} 20V44" stroke="#D9B27C" stroke-width="1.4"/>`).join('') + `<path d="M-2 16H66M-2 48H66" stroke="#7A5430" stroke-width="4"/>`),
    // salt crust: white polygons with raised rims
    7: () => tile(`<rect width="64" height="64" fill="#C3CED6"/>` + [[2, 2, 30, 4, 26, 24, 4, 20], [34, 3, 62, 2, 60, 26, 30, 22], [3, 26, 24, 28, 28, 62, 2, 62], [30, 26, 60, 30, 62, 62, 32, 60]].map(([a, b, c, d, e, f, g, h]) =>
      `<path d="M${a} ${b}L${c} ${d}L${e} ${f}L${g} ${h}Z" fill="#F2F6F8" stroke="#FFFFFF" stroke-width="1.6" stroke-linejoin="round"/>`).join('') +
      `<path d="M10 10L16 9M40 10L48 9M10 36L16 38M40 40L50 42" stroke="#DDE6EC" stroke-width="2" stroke-linecap="round"/><circle cx="22" cy="14" r="1.4" fill="#FFFFFF"/><circle cx="50" cy="48" r="1.4" fill="#FFFFFF"/>`),
    6: () => {
      let d = 'M32 33';
      for (let t = 0.3; t < 19; t += 0.3) { const r = 1 + t * 1.45, a = t * 0.95; d += 'L' + (32 + Math.cos(a) * r).toFixed(1) + ' ' + (33 + Math.sin(a) * r * 0.85).toFixed(1); }
      return tile(`<rect width="64" height="64" fill="#D8B06E"/><circle cx="32" cy="33" r="24" fill="#C49452"/><path d="${d}" stroke="#8E6A3A" stroke-width="2.8" fill="none" stroke-linecap="round"/><circle cx="32" cy="33" r="3" fill="#6E4F28"/>`);
    },
  };

  // ---------- the commander ----------
  const commander = () => svg(
    `<rect width="64" height="64" fill="url(#bg)"/>` +
    `<g ${O}><path d="M4 66Q7 49 22 45H42Q57 49 60 66Z" fill="url(#thobe)"/><path d="M26 41H38V48Q32 52 26 48Z" fill="#B97B4E"/>` +
    `<path d="M17 25Q17 9 32 9Q47 9 47 25L50 49Q44 52 41 44L41.5 30Q32 23 22.5 30L23 44Q20 52 14 49Z" fill="url(#chk)"/>` +
    `<ellipse cx="32" cy="31" rx="10" ry="11.5" fill="url(#skin)"/></g>` +
    `<path d="M22.5 30Q32 23 41.5 30" stroke="${INK}" stroke-width="2.4" fill="none"/>` +
    `<path d="M23.5 33Q24 45 32 46Q40 45 40.5 33Q37.5 39 32 39Q26.5 39 23.5 33Z" fill="#2A1E14"/><path d="M27 36Q32 33 37 36Q32 37.6 27 36Z" fill="#2A1E14"/>` +
    `<path d="M26.5 27.5Q28.5 26.3 30.5 27.5M33.5 27.5Q35.5 26.3 37.5 27.5" stroke="#2A1E14" stroke-width="1.8" fill="none" stroke-linecap="round"/>` +
    `<circle cx="28.6" cy="30" r="1.4" fill="${INK}"/><circle cx="35.4" cy="30" r="1.4" fill="${INK}"/><path d="M32 30.5V34L30.6 34.6" stroke="#8C5530" stroke-width="1.5" fill="none" stroke-linecap="round"/>` +
    `<path d="M17.5 17Q32 9 46.5 17" stroke="${INK}" stroke-width="3.6" fill="none" stroke-linecap="round"/><path d="M18 21.5Q32 14 46 21.5" stroke="${INK}" stroke-width="3.6" fill="none" stroke-linecap="round"/>` +
    `<path d="M29 46V60M35 46V60" stroke="#D8D2C4" stroke-width="1.4"/><circle cx="32" cy="50" r="1.2" fill="#C9A24A"/>`,
    lin('bg', [[0, '#1E7E86'], [1, '#0F4C55']], 0, 1) + lin('thobe', [[0, '#FFFFFF'], [1, '#D9D3C6']]) + rad('skin', [[0, '#D9A070'], [1, '#B07448']], 0.45, 0.4, 0.7) +
    `<pattern id="chk" width="5" height="5" patternUnits="userSpaceOnUse"><rect width="5" height="5" fill="#FBF8F2"/><rect width="2.5" height="2.5" fill="#C8281A"/><rect x="2.5" y="2.5" width="2.5" height="2.5" fill="#E04A3A" opacity=".5"/></pattern>`);

  // ---------- zellige border strip for cards ----------
  const zellige = () => svg(
    `<rect width="20" height="10" fill="#0F5E63"/><path d="M0 .6H20M0 9.4H20" stroke="#F2B134" stroke-width="1.2"/>` +
    `<g transform="translate(10 5)"><rect x="-3" y="-3" width="6" height="6" fill="#F2B134"/><rect x="-3" y="-3" width="6" height="6" fill="#F2B134" transform="rotate(45)"/><circle r="1.5" fill="#0F5E63"/></g>` +
    `<path d="M0 5L1.6 3.4L3.2 5L1.6 6.6ZM16.8 5L18.4 3.4L20 5L18.4 6.6Z" fill="#35C2B6"/>`, '', '0 0 20 10');

  // ---------- military ranks: chevrons, then stars, then crossed swords, then the falcon ----------
  const GOLD = lin('gold', [[0, '#FFE08A'], [0.5, '#E2AE3C'], [1, '#A8761A']], 0.3, 1);
  const chevron = y => `<path d="M12 ${y + 11}L32 ${y}L52 ${y + 11}" stroke="${INK}" stroke-width="10" fill="none" stroke-linejoin="round" stroke-linecap="round"/>` +
    `<path d="M12 ${y + 11}L32 ${y}L52 ${y + 11}" stroke="url(#gold)" stroke-width="6" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`;
  const bar = y => `<rect x="13" y="${y}" width="38" height="7" rx="3.5" fill="url(#gold)" ${O}/>`;
  const star5 = (cx, cy, r) => {
    let d = '';
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? r * 0.45 : r; d += (i ? 'L' : 'M') + (cx + Math.cos(a) * k).toFixed(1) + ' ' + (cy + Math.sin(a) * k).toFixed(1); }
    return `<path d="${d}Z" fill="url(#gold)" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`;
  };
  const swords = `<g stroke="${INK}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">` +
    `<path d="M14 56L44 22L48 18L50 20L46 24L16 58Z" fill="#DDE3EA"/><path d="M50 56L20 22L16 18L14 20L18 24L48 58Z" fill="#DDE3EA"/>` +
    `<path d="M20 44L28 52M44 44L36 52" stroke-width="5"/><path d="M20 44L28 52M44 44L36 52" stroke="url(#gold)" stroke-width="2.4"/></g>`;
  const RANK_ART = [
    () => chevron(26), () => chevron(18) + chevron(32), () => chevron(12) + chevron(25) + chevron(38),
    () => chevron(8) + chevron(20) + chevron(32) + bar(48), () => chevron(4) + chevron(15) + chevron(26) + bar(41) + bar(51),
    () => star5(32, 33, 18), () => star5(19, 34, 13) + star5(45, 34, 13), () => star5(32, 20, 12) + star5(18, 44, 12) + star5(46, 44, 12),
    () => swords, () => swords + star5(32, 13, 10), () => swords + star5(21, 13, 9) + star5(43, 13, 9),
    () => swords + star5(32, 9, 8) + star5(17, 15, 7) + star5(47, 15, 7),
    () => swords + `<path d="M18 22L22 6L28 15L32 4L36 15L42 6L46 22Z" fill="url(#gold)" ${O}/>`,
    () => `<circle cx="32" cy="32" r="28" fill="none" stroke="url(#gold)" stroke-width="5"/><circle cx="32" cy="32" r="28" fill="none" stroke="${INK}" stroke-width="1.6"/>` +
      `<g transform="translate(9 8) scale(.72)">${ICONS.falcon().replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '')}</g>`,
  ];
  const rankIcon = i => svg(RANK_ART[Math.max(0, Math.min(RANK_ART.length - 1, i))](), GOLD + lin('wg', [[0, '#5A3D24'], [1, '#9C7248']]) + lin('wg2', [[0, '#9C7248'], [1, '#5A3D24']]));

  // a silver-gold dirham for the daily gift
  const coin = () => svg(`<circle cx="32" cy="32" r="25" fill="url(#gold)" ${O}/><circle cx="32" cy="32" r="18.5" fill="none" stroke="#A8761A" stroke-width="2"/>` +
    `<path d="M26 24Q38 22 38 32Q38 41 26 40" stroke="#7A5310" stroke-width="4.2" fill="none" stroke-linecap="round"/><path d="M22 20Q26 14 34 15" stroke="#FFF3C4" stroke-width="2.6" fill="none" stroke-linecap="round"/>`, GOLD);

  // ---------- engine upgrade: a tank speeding up ----------
  const engine = () => svg(`<g transform="translate(66 6) rotate(90) scale(.82)">${VEHICLE.A(PALS.p1)}</g>` +
    `<g stroke="#F2B134" stroke-width="3.2" stroke-linecap="round"><path d="M3 24H13M1 32H11M3 40H13"/></g>`, hullDefs(PALS.p1));

  const urls = new Map();
  const toURL = s => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
  function url(name) {
    if (!urls.has(name)) {
      let s;
      if (ICONS[name]) s = ICONS[name]();
      else if (name.startsWith('region:')) s = REGIONS[name.slice(7)]();
      else if (name.startsWith('terrain:')) s = TERRAIN[name.slice(8)]();
      else if (name.startsWith('vehicle:')) { const [, design, pal] = name.split(':'); s = vehicle(design, pal); }
      else if (name === 'commander') s = commander();
      else if (name === 'zellige') s = zellige();
      else if (name === 'engine') s = engine();
      else if (name === 'coin') s = coin();
      else if (name === 'duel') s = svg(swords + star5(32, 13, 9), GOLD);
      else if (name === 'flag') s = svg([[14, '#57C072', '#1F7A45', 1], [38, '#5AA8EA', '#1C5DA6', -1]].map(([x, a, b]) =>
        `<rect x="${x}" y="8" width="4.5" height="48" rx="2" fill="#D9C7A2" ${O}/><path d="M${x + 4.5} 10L${x + 4.5 + 20} 18L${x + 4.5} 27Z" fill="${a}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>` +
        `<path d="M${x + 4.5} 21L${x + 4.5 + 13} 18" stroke="${b}" stroke-width="2.4" stroke-linecap="round"/>`).join(''));
      else if (name.startsWith('rank:')) s = rankIcon(+name.slice(5));
      else throw new Error('no icon ' + name);
      urls.set(name, toURL(s));
    }
    return urls.get(name);
  }
  // Raw SVG markup, for building the app icon
  const markup = { vehicle, falcon: ICONS.falcon, star: ICONS.star };

  TB.icons = { url, markup, PALS };
})();
