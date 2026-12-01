// 気象の説明用の値を整数で求める。DOM には依存しない。
(function (root) {
  'use strict';
  const config = typeof module === 'object' && module.exports ? require('./config.js') : root.Hikari.config;
  const C = config.weather;
  const owns = (object, key) => typeof key === 'string' && Object.hasOwn(object, key);
  const valid = (n, range) => Number.isInteger(n) && n >= range.min && n <= range.max && (n - range.min) % range.step === 0;
  function pressure(newtons, area) {
    if (!valid(newtons, C.newtons) || !owns(C.areas, area)) return null;
    return { newtons, area, pascals: newtons * C.areas[area] };
  }
  function humidity(temp, vapor) {
    if (!valid(temp, C.temp) || !owns(C.vapors, vapor)) return null;
    const v = C.vapors[vapor], saturationTenths = C.saturationTenths[temp / C.temp.step];
    return { temp, vapor, saturationTenths, humidity: Math.min(100, Math.floor((v * 200 + saturationTenths) / (saturationTenths * 2))),
      dewPoint: C.saturationTenths.indexOf(v) * C.temp.step,
      dropletTenths: Math.max(0, v - saturationTenths), roomTenths: Math.max(0, saturationTenths - v) };
  }
  function cloud(height, ground, dew) {
    if (!valid(height, C.height) || !C.ground.includes(ground) || !C.dew.includes(dew)) return null;
    const baseHeight = (Number(ground) - Number(dew)) * C.metresPerDegree;
    const tempTenths = Number(ground) * 10 - Math.min(height, baseHeight) / C.height.step * C.dryCoolingTenths -
      Math.max(0, height - baseHeight) / C.height.step * C.wetCoolingTenths;
    return { height, ground, dew, baseHeight, tempTenths, cloud: height >= baseHeight };
  }
  function front(front, position) {
    if (!owns(C.fronts, front) || !owns(C.fronts[front], position)) return null;
    return { front, position, ...C.fronts[front][position] };
  }
  function tenthsText(n) { return Number.isSafeInteger(n) ? String(n / 10) : null; }
  const api = { pressure, humidity, cloud, front, tenthsText };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Hikari = Object.assign(root.Hikari || {}, { weather: api });
})(typeof globalThis !== 'undefined' ? globalThis : this);
