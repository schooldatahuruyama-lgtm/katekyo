// 運動とエネルギーの説明用モデル。力とテープの小数は十分の一の整数で扱う。
(function (root) {
  'use strict';
  const config = typeof module === 'object' && module.exports ? require('./config.js') : root.Hikari.config;
  const C = config.motion;
  const owns = (object, key) => typeof key === 'string' && Object.hasOwn(object, key);
  const integer = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
  function vector(v, maxX = C.forceF.dx, maxY = C.forceF.dy) {
    return !!v && integer(v.dx, maxX) && integer(v.dy, maxY) && v.dx + v.dy > 0;
  }
  function newtons(v) {
    if (!vector(v, 10, 10)) return null;
    if (!v.dx || !v.dy) return v.dx + v.dy;
    return C.newtonPairs.find(([x, y]) => x === v.dx && y === v.dy)?.[2] ?? null;
  }
  function direction(v) {
    if (!vector(v, 10, 10)) return null;
    return v.dx && v.dy ? '右へ ' + v.dx + '・上へ ' + v.dy + ' 目もり' : v.dx ? '右へ ' + v.dx + ' 目もり' : '上へ ' + v.dy + ' 目もり';
  }
  function magnitude(v) { if (!vector(v, 10, 10)) return null; const n = newtons(v); return n === null ? direction(v) : n + ' N'; }
  function compose(a, b, f, view) {
    if (!vector(a, C.forceA.dx, C.forceA.dy) || !vector(b, C.forceA.dx, C.forceA.dy) || !vector(f) || !['compose', 'decompose'].includes(view)) return null;
    const values = { a: { dx: a.dx, dy: a.dy }, b: { dx: b.dx, dy: b.dy }, f: { dx: f.dx, dy: f.dy },
      resultant: { dx: a.dx + b.dx, dy: a.dy + b.dy }, fx: { dx: f.dx, dy: 0 }, fy: { dx: 0, dy: f.dy } };
    const texts = {}, numbers = {};
    for (const [key, v] of Object.entries(values)) {
      numbers[key] = v.dx + v.dy === 0 ? 0 : newtons(v); texts[key] = numbers[key] === 0 ? '0 N' : magnitude(v);
    }
    return { view, a: values.a, b: values.b, f: values.f, resultant: values.resultant, texts, newtons: numbers };
  }
  function slope(angle) {
    if (!owns(C.slopes, angle)) return null;
    const [parallelTenths, normalTenths, first] = C.slopes[angle];
    return { angle, parallelTenths, normalTenths, tapesTenths: Array.from({ length: 5 }, (_, i) => first + i * parallelTenths), stepTenths: parallelTenths };
  }
  function work(method, seconds) {
    if (!owns(C.methods, method) || !C.seconds.includes(seconds)) return null;
    const [force, distance] = C.methods[method], work = force * distance;
    return { method, seconds, force, distance, work, power: work / Number(seconds) };
  }
  function energy(start, side, height) {
    if (!C.starts.includes(start) || !integer(height, Number(start)) || height % C.heightStep ||
        !(height === 0 ? side === 'bottom' : ['left', 'right'].includes(side))) return null;
    const pe = height / C.heightStep, total = Number(start) / C.heightStep, ke = total - pe;
    return { start, side, height, pe, ke, total, speedText: !ke ? '止まっている' : !pe ? 'いちばん速い' : ke * 2 >= total ? '速い' : 'おそい' };
  }
  function positions(start) {
    if (!C.starts.includes(start)) return null;
    const heights = Array.from({ length: Number(start) / C.heightStep }, (_, i) => (i + 1) * C.heightStep);
    return [...heights.slice().reverse().map(height => ({ side: 'left', height })), { side: 'bottom', height: 0 }, ...heights.map(height => ({ side: 'right', height }))];
  }
  const tenthsText = n => Number.isSafeInteger(n) && n >= 0 ? (n / 10).toFixed(1) : null;
  const api = { vector, newtons, direction, magnitude, compose, slope, work, energy, positions, tenthsText };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Hikari = Object.assign(root.Hikari || {}, { motion: api });
})(typeof globalThis !== 'undefined' ? globalThis : this);
