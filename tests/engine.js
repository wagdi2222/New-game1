// Loads the game engine in Node with a stand-in for the page: no browser and no packages needed.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');

function fakeCanvas() {
  const c = { width: 300, height: 150 };
  const ctx = new Proxy({}, {
    get(o, k) {
      if (k in o) return o[k];
      if (k === 'canvas') return c;
      if (k === 'createImageData' || k === 'getImageData') return (a, b, w, h) => { const W = w || a, H = h || b; return { width: W, height: H, data: new Uint8ClampedArray(W * H * 4) }; };
      if (k === 'measureText') return t => ({ width: String(t).length * 6 });
      if (/^create.*(Gradient|Pattern)$/.test(k)) return () => ({ addColorStop() {} });
      return () => {};
    },
    set(o, k, v) { o[k] = v; return true; },
  });
  c.getContext = () => ctx;
  c.toDataURL = () => '';
  return c;
}

function load() {
  const win = { document: { createElement: fakeCanvas }, console, atob, btoa, Math: Object.create(Math) };
  win.window = win;
  // the engine rolls dice with Math.random: give it a seed so that every run can be repeated
  let s = 1;
  win.Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  vm.createContext(win);
  for (const f of ['levels', 'sprites', 'mate', 'quests', 'game', 'resume']) vm.runInContext(fs.readFileSync(path.join(ROOT, 'js', f + '.js'), 'utf8'), win, { filename: f + '.js' });
  win.TB.seed = n => { s = n | 0; };
  win.TB.random = win.Math.random;
  win.TB.parse = text => vm.runInContext('JSON.parse', win)(text);
  return win.TB;
}
module.exports = { load };
