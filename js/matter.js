// 物質の量と状態を整数で求める。DOM には依存しない。
(function (root) {
  'use strict';
  const config = typeof module === 'object' && module.exports ? require('./config.js') : root.Hikari.config;
  const C = config.matter;
  function valid(value, field) {
    if (typeof field !== 'string' || !Object.hasOwn(C.ranges, field)) return null;
    const r = C.ranges[field];
    return Number.isInteger(value) && value >= r.min && value <= r.max && (value - r.min) % r.step === 0 ? true : null;
  }
  function density(substance, volume) {
    if (typeof substance !== 'string' || !Object.hasOwn(C.densities, substance) || !valid(volume, 'volume')) return null;
    const density100 = C.densities[substance];
    return { substance, volume, density100, massTenths: density100 * volume / 10, floats: density100 < 100 };
  }
  function solution(sugar, water) {
    if (!valid(sugar, 'sugar') || !valid(water, 'water')) return null;
    const total = sugar + water;
    return { sugar, water, total, percentTenths: Math.round(sugar * 1000 / total), exact: sugar * 1000 % total === 0 };
  }
  function solubility(substance, temperature) {
    if (typeof substance !== 'string' || !Object.hasOwn(C.solubilities, substance) || !valid(temperature, 'temperature')) return null;
    const solubility = C.solubilities[substance][temperature / 20], added = C.added[substance];
    const dissolved = Math.min(added, solubility);
    return { substance, temperature, solubility, added, dissolved, crystals: added - dissolved };
  }
  function heating(minutes) {
    if (!valid(minutes, 'minutes')) return null;
    return { minutes, temperature: minutes === 0 ? -20 : minutes <= 9 ? 0 : minutes < 19 ? (minutes - 9) * 10 : 100,
      state: minutes < 1 ? 'solid' : minutes < 9 ? 'melting' : minutes < 19 ? 'liquid' : 'boiling' };
  }
  function tenthsText(n) { return Number.isSafeInteger(n) && n >= 0 ? Math.floor(n / 10) + '.' + n % 10 : null; }
  function densityText(n) { return Number.isSafeInteger(n) && n >= 0 ? Math.floor(n / 100) + '.' + String(n % 100).padStart(2, '0') : null; }
  function percentText(n, exact) {
    if (!Number.isSafeInteger(n) || n < 0 || n > 1000 || typeof exact !== 'boolean') return null;
    return (exact ? '' : '約 ') + (n % 10 ? tenthsText(n) : String(n / 10));
  }
  function quake(distance) {
    const c = config.earth, r = c.distance;
    if (!Number.isInteger(distance) || distance < r.min || distance > r.max || (distance - r.min) % r.step) return null;
    const pSec = distance / c.pSpeed, sSec = distance / c.sSpeed;
    return { distance, pSec, sSec, durationSec: sSec - pSec };
  }
  const api = { valid, density, solution, solubility, heating, quake, tenthsText, densityText, percentText };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Hikari = Object.assign(root.Hikari || {}, { matter: api });
})(typeof globalThis !== 'undefined' ? globalThis : this);
