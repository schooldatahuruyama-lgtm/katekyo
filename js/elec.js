// 電流とその利用の値を整数で求める。DOM には依存しない。
(function (root) {
  'use strict';
  const config = typeof module === 'object' && module.exports ? require('./config.js') : root.Hikari.config;
  const C = config.elec;
  const owns = (object, key) => typeof key === 'string' && Object.hasOwn(object, key);
  const valid = (n, range) => Number.isInteger(n) && n >= range.min && n <= range.max;
  function ohm(resistor, volts, tried = [volts]) {
    if (!owns(C.resistors, resistor) || !valid(volts, C.volts) || !Array.isArray(tried) || !tried.includes(volts) ||
        Array.from(tried).some((n, i) => !valid(n, C.volts) || i > 0 && n <= tried[i - 1])) return null;
    return { volts, resistor, milliAmps: volts * 1000 / C.resistors[resistor], tried: tried.slice() };
  }
  function circuit(connection, order) {
    if (!['series', 'parallel'].includes(connection) || !['a10', 'a20'].includes(order)) return null;
    const sum = C.circuit.small + C.circuit.large, rA = order === 'a10' ? C.circuit.small : C.circuit.large, rB = sum - rA, series = connection === 'series';
    const seriesMilli = C.supply * 1000 / sum, parallelMilli = C.supply * 1000 / rA + C.supply * 1000 / rB;
    return { connection, order, rA, rB, vA: series ? seriesMilli * rA / 1000 : C.supply, vB: series ? seriesMilli * rB / 1000 : C.supply,
      iAmilli: series ? seriesMilli : C.supply * 1000 / rA, iBmilli: series ? seriesMilli : C.supply * 1000 / rB,
      totalMilli: series ? seriesMilli : parallelMilli, totalOhmsText: series ? sum + ' Ω' : '約 ' + (C.supply * 1000 / parallelMilli).toFixed(1) + ' Ω' };
  }
  function power(heater, minutes) {
    if (!owns(C.heaters, heater) || !valid(minutes, C.minutes)) return null;
    const h = C.heaters[heater], riseTenths = h.riseTenths * minutes;
    return { heater, minutes, amps10: h.watts * 10 / C.supply, joules: h.watts * minutes * 60,
      riseTenths, tempTenths: C.initialTempTenths + riseTenths };
  }
  function magnet(current, magnet, amps) {
    if (!['in', 'out'].includes(current) || !['n-up', 's-up'].includes(magnet) || !['1', '2'].includes(amps)) return null;
    return { current, magnet, amps, field: magnet === 'n-up' ? 'down' : 'up',
      force: (current === 'in') === (magnet === 'n-up') ? 'left' : 'right', arrowScale: Number(amps) };
  }
  function ampsText(milli) { return Number.isSafeInteger(milli) && milli >= 0 ? String(milli / 1000) : null; }
  function tenthsText(n) { return Number.isSafeInteger(n) && n >= 0 ? Math.floor(n / 10) + '.' + n % 10 : null; }
  const api = { ohm, circuit, power, magnet, ampsText, tenthsText };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Hikari = Object.assign(root.Hikari || {}, { elec: api });
})(typeof globalThis !== 'undefined' ? globalThis : this);
