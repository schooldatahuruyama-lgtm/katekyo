// 北極がわから見た天体の位置と、地球から見える形。角度は数学の向き。
(function (root) {
  'use strict';
  const config = typeof module === 'object' && module.exports ? require('./config.js') : root.Hikari.config;
  const C = config.space, rad = Math.PI / 180;
  const integer = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
  const owns = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
  const normalize = a => ((a % 360) + 360) % 360;
  function sunPosition(hour, delta) {
    const f = C.latitude * rad, d = delta * rad, h = (hour - 12) * C.hourAngle * rad;
    return { s: -Math.cos(f) * Math.sin(d) + Math.sin(f) * Math.cos(d) * Math.cos(h),
      e: -Math.cos(d) * Math.sin(h), u: Math.sin(f) * Math.sin(d) + Math.cos(f) * Math.cos(d) * Math.cos(h) };
  }
  function sun(hour, season) {
    if (!owns(C.seasons, season)) return null;
    const [, delta, lo, hi] = C.seasons[season];
    if (!integer(hour, lo, hi)) return null;
    return { season, hour, altitudeNoon: 90 - C.latitude + delta,
      position: sunPosition(hour, delta),
      isNoon: hour === 12, riseSet: season === 'summer' ? '日の出 真東より北寄り・日の入り 真西より北寄り（昼が長い）' :
        season === 'winter' ? '日の出 真東より南寄り・日の入り 真西より南寄り（昼が短い）' : '日の出 真東・日の入り 真西（昼と夜の長さはほぼ同じ）' };
  }
  function sunPath(season) {
    if (!owns(C.seasons, season)) return null;
    const delta = C.seasons[season][1];
    const halfDay = Math.acos(-Math.tan(C.latitude * rad) * Math.tan(delta * rad)) / (C.hourAngle * rad);
    const rise = 12 - halfDay, set = 12 + halfDay, hours = [rise];
    // 整数時刻を含む細かい標本と、高度が0になる両端を描画に使う。
    for (let n = Math.floor(rise * 8) + 1; n / 8 < set; n++) hours.push(n / 8);
    hours.push(set);
    return { rise, set, points: hours.map(hour => sunPosition(hour, delta)) };
  }
  function domeOutline(origin, radius) {
    const { eastX: a, eastY: b } = C.projection, horizontal = Math.hypot(1, a);
    const length = Math.sqrt((1 + a*a) * (1 + a*a + b*b));
    // 投影方向(a,1,b)に垂直な大円の上半分。両端は地平面のだ円の左右端。
    return Array.from({ length: 97 }, (_, i) => {
      const t = i * Math.PI / 96, c = Math.cos(t), s = Math.sin(t);
      return project({ s: -c / horizontal - a*b*s / length, e: a*c / horizontal - b*s / length,
        u: (1 + a*a)*s / length }, origin, radius);
    });
  }
  function project(p, origin, radius) {
    if (!p || !origin || ![p.s, p.e, p.u, origin.x, origin.y, radius].every(Number.isFinite) || radius <= 0) return null;
    const result = { x: origin.x - radius * p.s + C.projection.eastX * radius * p.e, y: origin.y - radius * p.u + C.projection.eastY * radius * p.e };
    return Object.values(result).every(Number.isFinite) ? result : null;
  }
  function constellation(angle) {
    if (!Number.isFinite(angle)) return null;
    const a = normalize(angle), i = Math.floor(a / 90);
    return a % 90 === 0 ? C.constellations[i] : C.constellations[i] + 'と' + C.constellations[(i + 1) % 4] + 'のあいだ';
  }
  function stars(month, time) {
    if (!integer(month, 1, 12) || !owns(C.times, time)) return null;
    const theta = 270 + (month - 6) * 30, southDirection = theta + C.times[time][1];
    return { month, time, theta, southDirection, southText: constellation(southDirection), hiddenText: constellation(theta + 180) };
  }
  function moon(position) {
    if (!integer(position, 0, C.moonPositions - 1)) return null;
    const [phase, sideText, when] = C.moonPhases[position];
    return { position, theta: 180 + 45 * position, litFraction: (1 - Math.cos(45 * position * rad)) / 2,
      litSide: position === 0 ? 'none' : position === 4 ? 'all' : position < 4 ? 'right' : 'left', phase, sideText, when };
  }
  function venus(position) {
    if (!integer(position, 0, C.venusPositions - 1)) return null;
    const theta = 270 - 30 * position, x = C.venusRadius * Math.cos(theta * rad), y = C.venusRadius * Math.sin(theta * rad);
    const distance = Math.hypot(x, y + C.earthRadius), cosine = (x * x + y * (y + C.earthRadius)) / (C.venusRadius * distance);
    const visible = position !== 0 && position !== 6, evening = position < 6, n = Math.min(position, 12 - position);
    return { position, theta, placeText: position === 0 ? '地球と太陽のあいだ' : position === 6 ? '太陽の向こうがわ' : evening ? '太陽の左がわ' : '太陽の右がわ',
      when: !visible ? '見えない' : evening ? '夕方、西の空' : '明け方、東の空', visible,
      litFraction: Math.max(0, Math.min(1, (1 + cosine) / 2)), litSide: !visible ? 'none' : evening ? 'right' : 'left',
      shapeText: !visible ? '見えない' : n === 1 ? '大きく欠けた形' : n === 2 ? '半月に近い形' : n === 3 ? '少し欠けた形' : '丸に近い形',
      sizeText: !visible ? '—' : n === 1 ? '大きい' : n === 2 ? '中くらい' : n === 3 ? '小さい' : 'とても小さい', distance };
  }
  // 円の外周とだ円の欠けぎわ。多角形の面積は円の面積×光る割合になる。
  function phaseOutline(fraction, side, radius) {
    if (!Number.isFinite(fraction) || fraction < 0 || fraction > 1 || !['none', 'left', 'right', 'all'].includes(side) || !Number.isFinite(radius) || radius <= 0) return null;
    if (!fraction || side === 'none') return [];
    const sign = side === 'left' ? -1 : 1, points = [];
    for (let i = 0; i <= 64; i++) { const a = -Math.PI / 2 + i * Math.PI / 64; points.push({ x: sign * radius * Math.cos(a), y: radius * Math.sin(a) }); }
    for (let i = 64; i >= 0; i--) { const a = -Math.PI / 2 + i * Math.PI / 64; points.push({ x: sign * (1 - 2 * fraction) * radius * Math.cos(a), y: radius * Math.sin(a) }); }
    return points;
  }
  const api = { sun, sunPath, domeOutline, project, constellation, stars, moon, venus, phaseOutline };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Hikari = Object.assign(root.Hikari || {}, { space: api });
})(typeof globalThis !== 'undefined' ? globalThis : this);
