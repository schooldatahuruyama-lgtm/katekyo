// 化学変化の数と量を整数で求める。DOM には依存しない。
(function (root) {
  'use strict';
  const config = typeof module === 'object' && module.exports ? require('./config.js') : root.Hikari.config;
  const C = config.chem;
  const owns = (object, key) => typeof key === 'string' && Object.hasOwn(object, key);
  function valid(value, range) {
    return range && Number.isInteger(value) && value >= range.min && value <= range.max && (value - range.min) % range.step === 0 ? true : null;
  }
  function equation(reaction, a, b, c) {
    if (!owns(C.reactions, reaction) || ![a, b, c].every(n => valid(n, C.coefficient))) return null;
    const r = C.reactions[reaction], left = { H: 0, O: 0, Cu: 0 }, right = { H: 0, O: 0, Cu: 0 };
    r.atoms.forEach((atoms, i) => Object.entries(atoms).forEach(([atom, n]) => { (i < r.split ? left : right)[atom] += n * [a, b, c][i]; }));
    const balanced = Object.keys(left).every(atom => left[atom] === right[atom]);
    return { reaction, a, b, c, left, right, balanced, simplest: [a, b, c].every((n, i) => n === r.simplest[i]) };
  }
  function mass(metal, massTenths, tried = [massTenths]) {
    if (!owns(C.metals, metal) || !valid(massTenths, C.metals[metal]) || !Array.isArray(tried) || !tried.includes(massTenths) ||
        Array.from(tried).some((n, i) => !valid(n, C.metals[metal]) || i > 0 && n <= tried[i - 1])) return null;
    const r = C.metals[metal], oxygenTenths = massTenths / r.metalRatio * r.oxygenRatio;
    return { metal, massTenths, oxygenTenths, oxideTenths: massTenths + oxygenTenths, tried: tried.slice() };
  }
  function decompose(minutes, model) {
    if (!valid(minutes, C.decompose) || !['show', 'hide'].includes(model)) return null;
    return { minutes, hydrogenTenths: minutes * C.decompose.hydrogenPerMinute, oxygenTenths: minutes * C.decompose.oxygenPerMinute, model };
  }
  function heat(reaction, minutes) {
    if (!['exo', 'endo'].includes(reaction) || !valid(minutes, C.heat)) return null;
    const temp = C.heat[reaction][minutes];
    return { reaction, minutes, temp, delta: temp - C.heat[reaction][0] };
  }
  function resultText(m) {
    if (!m || typeof m.balanced !== 'boolean' || typeof m.simplest !== 'boolean' || m.simplest && !m.balanced) return null;
    return m.balanced ? m.simplest ? '数が合っている' : '数は合っている。もっと小さい数でも合わせられるよ' : '数が合っていない';
  }
  function deltaText(delta) {
    if (!Number.isSafeInteger(delta)) return null;
    return delta === 0 ? 'はじめの温度と同じ' : 'はじめより ' + Math.abs(delta) + ' ℃ ' + (delta > 0 ? '上がった' : '下がった');
  }
  function tenthsText(n) { return Number.isSafeInteger(n) && n >= 0 ? Math.floor(n / 10) + '.' + n % 10 : null; }
  const api = { valid, equation, mass, decompose, heat, resultText, deltaText, tenthsText };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Hikari = Object.assign(root.Hikari || {}, { chem: api });
})(typeof globalThis !== 'undefined' ? globalThis : this);
