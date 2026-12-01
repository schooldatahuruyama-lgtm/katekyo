// 電流4盤の全配置・境界値・課題を照合する。
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const elec = require('../js/elec.js');
const boards = require('../js/boards.js');
const scene = require('../js/scene.js');
const explain = require('../js/explain.js');
const scripts = require('../content/scripts-elec2.js');
const C = require('../js/config.js').elec;
const ids = Object.keys(scripts.BOARDS);
function variants(id) {
  const b = boards.get(id), options = b.controls.reduce((all, c) => all.flatMap(o => c.choices.map(v => ({ ...o, [c.key]: v.value }))), [{}]);
  return options.flatMap(options => Array.from({ length: ['elec-ohm', 'elec-power'].includes(id) ? 6 : 1 }, (_, i) => {
    const s = boards.get(id).scene; s.options = options;
    if (id === 'elec-ohm') { s.elements[0].volts = i + 1; s.elements[0].tried = [1, 2, 3, 4, 5, 6]; }
    if (id === 'elec-power') s.elements[0].minutes = i;
    return s;
  }));
}
test('電流: 全18組のオームの法則、A表示と履歴の写し', () => {
  for (const s of variants('elec-ohm')) {
    const e = s.elements[0], r = Number(s.options.resistor), m = scene.trace(s).measures;
    assert.deepEqual(m, { volts: e.volts, resistor: String(r), milliAmps: e.volts * 1000 / r, tried: e.tried });
    const text = elec.ampsText(m.milliAmps);
    assert.equal(Number(text), e.volts / r);
    assert.deepEqual(boards.readout(s.kind, m, s).map(r => r.text), ['電圧 ' + e.volts + ' V', '電流 ' + text + ' A（' + m.milliAmps + ' mA）', '抵抗 ' + r + ' Ω']);
    const p = scene.trace(s).matter;
    assert.equal(p.labels.ammeter.text, '電流 ' + text + ' A'); assert.equal(p.labels.voltmeter.text, '電圧 ' + e.volts + ' V');
    for (const widthPx of [279, 335, 419, 420, 700, 1100]) {
      const p = scene.trace(s, { widthPx }).matter, g = p.graph;
      for (const point of p.points.filter(p => p.group === 'graph-point')) assert.ok(Math.abs((g.y - point.y) / g.height * 600 - (point.x - g.x) / g.width * 6 * 1000 / r) < .5);
    }
  }
  assert.equal(elec.ampsText(25), '0.025'); assert.equal(elec.ampsText(150), '0.15'); assert.equal(elec.ampsText(300), '0.3');
  const tried = Object.freeze([1, 3, 6]); elec.ohm('10', 3, tried).tried.push(4); assert.deepEqual(tried, [1, 3, 6]);
});
test('電流: 直列・並列4組の電流・電圧・合成抵抗', () => {
  for (const s of variants('elec-circuit')) {
    const m = scene.trace(s).measures, series = m.connection === 'series', a10 = m.order === 'a10';
    assert.deepEqual([m.rA, m.rB], a10 ? [10, 20] : [20, 10]);
    assert.deepEqual([m.vA, m.vB], series ? a10 ? [2, 4] : [4, 2] : [6, 6]);
    assert.deepEqual([m.iAmilli, m.iBmilli], series ? [200, 200] : a10 ? [600, 300] : [300, 600]);
    assert.equal(series ? m.vA + m.vB : m.iAmilli + m.iBmilli, series ? 6 : 900);
    assert.equal(m.totalMilli, series ? 200 : 900); assert.equal(m.totalOhmsText, series ? '30 Ω' : '約 6.7 Ω');
    assert.deepEqual(boards.readout(s.kind, m, s).map(r => r.text), ['全体の電圧 6 V', '全体の電流 ' + (series ? '0.2' : '0.9') + ' A', '全体の抵抗 ' + m.totalOhmsText]);
  }
});
test('電流: 電力18組の熱量・温度・温度計・グラフが一致', () => {
  for (const s of variants('elec-power')) {
    const m = scene.trace(s).measures, watts = Number(s.options.heater), minutes = s.elements[0].minutes;
    assert.deepEqual(m, { heater: String(watts), minutes, amps10: watts * 10 / 6, joules: watts * minutes * 60, riseTenths: watts * minutes * 4 / 3, tempTenths: 200 + watts * minutes * 4 / 3 });
    const p = scene.trace(s).matter;
    assert.equal(p.labels.temperature.text, elec.tenthsText(m.tempTenths) + ' ℃');
    assert.equal(p.rectangles.find(r => r.key === 'thermometer-liquid').height, m.tempTenths / 4);
    assert.deepEqual(boards.readout(s.kind, m, s).map(r => r.text), ['電力 ' + watts + ' W', '熱量 ' + m.joules + ' J', '水の上昇温度 ' + elec.tenthsText(m.riseTenths) + ' ℃（暫定）']);
    for (const widthPx of [279, 335, 419, 420, 700, 1100]) {
      const p = scene.trace(s, { widthPx }).matter;
      assert.ok(Math.abs((p.graph.y - p.current.y) / p.graph.height * 120 - m.riseTenths) < 1e-8);
    }
  }
});
test('電流: 磁界8組の向き・極・断面・力の長さ', () => {
  for (const s of variants('elec-magnet')) {
    const { current, magnet, amps } = s.options, m = scene.trace(s).measures;
    assert.equal(m.force, current === 'in' && magnet === 'n-up' || current === 'out' && magnet === 's-up' ? 'left' : 'right');
    assert.equal(m.field, magnet === 'n-up' ? 'down' : 'up'); assert.equal(m.arrowScale, Number(amps));
    for (const widthPx of [279, 335, 419, 420, 700, 1100]) {
      const p = scene.trace(s, { widthPx }).matter, force = p.lines.find(l => l.key === 'force');
      assert.equal(Math.abs(force.to.x - force.from.x), C.forceLength * Number(amps));
      assert.equal(force.to.x < force.from.x, m.force === 'left');
      for (const field of p.lines.filter(l => l.key.startsWith('field-'))) assert.equal(field.to.y > field.from.y, m.field === 'down');
      assert.equal(p.labels['pole-top'].text, magnet === 'n-up' ? 'N 極' : 'S 極');
      assert.equal(p.labels['pole-bottom'].text, magnet === 'n-up' ? 'S 極' : 'N 極');
      assert.equal(p.lines.some(l => l.key === 'wire-cross-1'), current === 'in'); assert.equal(p.points.some(p => p.key === 'wire-dot'), current === 'out');
      const wire = p.points.find(p => p.key === 'wire'), crosses = p.lines.filter(l => l.key.startsWith('wire-cross-'));
      assert.equal(crosses.length, current === 'in' ? 2 : 0);
      for (const cross of crosses) {
        assert.equal(cross.group, 'el:wire'); assert.equal(cross.color, 'text'); assert.ok(cross.width >= 2);
        assert.ok(Math.abs((cross.from.x + cross.to.x) / 2 - wire.x) < 1e-8);
        assert.ok(Math.abs((cross.from.y + cross.to.y) / 2 - wire.y) < 1e-8);
        assert.ok(Math.abs(Math.hypot(cross.to.x - cross.from.x, cross.to.y - cross.from.y) / (wire.radius * 2) - .6) < 1e-8);
        for (const end of [cross.from, cross.to]) assert.ok(Math.hypot(end.x - wire.x, end.y - wire.y) + cross.width / 2 < wire.radius);
      }
    }
    assert.deepEqual(boards.readout(s.kind, m, s).map(r => r.text), ['電流の向き ' + (current === 'in' ? '手前→奥' : '奥→手前'), '磁界の向き ' + (magnet === 'n-up' ? '上→下' : '下→上'), '力の向き ' + (m.force === 'left' ? '左' : '右'), '電流の大きさ ' + amps + ' A']);
  }
});
for (const id of ids) test(id + ': 不正な型・値・構造を補正せず理由を返す', () => {
  function invalid(s) {
    assert.ok(scene.validateScene(s).length); const r = scene.trace(s);
    assert.equal(r.notes[0], 'この図は表示できません'); assert.ok(r.notes.length > 1); assert.equal(r.matter, null);
    assert.deepEqual(scene.handles(s), []); assert.deepEqual(boards.readout(id, {}, s), []);
  }
  const b = boards.get(id), bad = [null, undefined, {}, [], true, NaN, Infinity, -Infinity, .5, 'unknown', 10, 30, 12];
  for (const key of Object.keys(b.scene.options)) for (const value of bad) {
    invalid({ ...b.scene, options: { ...b.scene.options, [key]: value } }); assert.equal(scene.setOption(b.scene, key, value), b.scene);
  }
  for (const options of [null, undefined, [], {}, { unknown: 1 }]) invalid({ ...b.scene, options });
  for (const elements of [null, undefined, [], [null], [b.scene.elements[0], b.scene.elements[0]], [{ id: 'wrong', type: 'unknown' }]]) invalid({ ...b.scene, elements });
  for (const value of ['', 1, null]) invalid({ ...b.scene, elements: [{ ...b.scene.elements[0], id: value }] });
  if (['elec-ohm', 'elec-power'].includes(id)) {
    const field = id === 'elec-ohm' ? 'volts' : 'minutes';
    for (const value of [...bad, '3', -1, C[field].min - 1, C[field].max + 1]) {
      const s = boards.get(id).scene; s.elements[0][field] = value; invalid(s);
      assert.equal(id === 'elec-ohm' ? elec.ohm('10', value) : elec.power('6', value), null);
    }
  }
});
test('電流: 履歴の不正・切替・リセット・時間保持', () => {
  for (const tried of [null, undefined, [], [3, 3], [6, 3], [1, 2], [0, 3], [3, 7], ['3'], [NaN, 3], [, 3]]) {
    const s = boards.get('elec-ohm').scene; s.elements[0].tried = tried; assert.ok(scene.validateScene(s).length);
  }
  let s = scene.stepHandle(boards.get('elec-ohm').scene, 'source', 'volts', 'ArrowRight');
  s = scene.stepHandle(s, 'source', 'volts', 'ArrowLeft'); assert.deepEqual(s.elements[0].tried, [3, 4]);
  s = scene.setOption(s, 'resistor', '40'); assert.equal(s.elements[0].volts, 3); assert.deepEqual(s.elements[0].tried, [3]);
  assert.deepEqual(boards.get('elec-ohm').scene.elements[0], { id: 'source', type: 'source', volts: 3, tried: [3] });
  s = scene.stepHandle(boards.get('elec-power').scene, 'timer', 'minutes', 'ArrowRight'); assert.equal(scene.setOption(s, 'heater', '18').elements[0].minutes, 4);
  for (const value of [null, undefined, {}, [], true, '10', NaN, Infinity, 1.5, -1]) {
    assert.equal(elec.ampsText(value), null); assert.equal(elec.tenthsText(value), null);
  }
});
for (const id of ['elec-ohm', 'elec-power']) test(id + ': 全配置でキー1刻み・巨大座標・NaN・端の停止', () => {
  for (const s of variants(id)) {
    const h = scene.handles(s)[0], range = C[h.handle], value = s.elements[0][h.handle];
    for (const [key, expected] of [['ArrowRight', Math.min(range.max, value + 1)], ['ArrowLeft', Math.max(range.min, value - 1)], ['ArrowUp', value], ['ArrowDown', value]]) assert.equal(scene.stepHandle(s, h.elementId, h.handle, key).elements[0][h.handle], expected);
    for (const [x, expected] of [[-Number.MAX_VALUE, range.min], [Number.MAX_VALUE, range.max]]) assert.equal(scene.moveElement(s, h.elementId, h.handle, { x, y: 0 }).elements[0][h.handle], expected);
    for (const p of [{ x: NaN, y: 0 }, { x: 0, y: NaN }]) assert.equal(scene.moveElement(s, h.elementId, h.handle, p), s);
    for (const f of [.49, .51]) assert.equal(scene.moveElement(s, h.elementId, h.handle, { x: C.control.x + (1 + f) / (range.max - range.min) * C.control.width, y: 0 }).elements[0][h.handle], range.min + (f < .5 ? 1 : 2));
  }
});
for (const id of ids) test(id + ': 全課題に達成配置、初期未達成、全draw解決、図形が盤内', () => {
  const b = boards.get(id), initial = scene.trace(b.scene);
  assert.ok(b.prompts.every(p => !boards.checkPrompt(p, initial.measures, b.scene)));
  for (const prompt of b.prompts) assert.ok(variants(id).some(s => boards.checkPrompt(prompt, scene.trace(s).measures, s)));
  for (const widthPx of [279, 335, 419, 420, 700, 1100]) {
    for (const step of scripts.BOARDS[id]) for (const token of step.draw) assert.ok(explain.resolve(token, b.scene, scene.trace(b.scene, { widthPx }), scene.handles(b.scene)).items.length, token);
    for (const s of variants(id)) {
      const r = scene.trace(s, { widthPx }), p = r.matter, m = r.measures;
      const expected = id === 'elec-ohm' ? [m.resistor === '10' && m.volts === 6, m.resistor === '20' && m.volts === 6, m.resistor === '40' && m.volts === 4] :
        id === 'elec-circuit' ? [m.connection === 'parallel', m.connection === 'series' && m.order === 'a20', m.connection === 'parallel' && m.order === 'a20'] :
          id === 'elec-power' ? [m.heater === '6' && m.minutes === 5, m.heater === '18' && m.minutes === 1, m.heater === '9' && m.minutes === 5] :
            [m.current === 'out' && m.magnet === 'n-up', m.current === 'out' && m.magnet === 's-up', m.amps === '2'];
      assert.deepEqual(b.prompts.map(prompt => boards.checkPrompt(prompt, m, s)), expected);
      for (const point of [...p.lines.flatMap(l => [l.from, l.to]), ...p.polylines.flatMap(l => l.points)]) assert.ok(point.x >= 0 && point.x <= 600 && point.y >= 0 && point.y <= 420);
      for (const point of p.points) assert.ok(point.x >= point.radius && point.x + point.radius <= 600 && point.y >= point.radius && point.y + point.radius <= 420);
      for (const box of p.rectangles) assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width <= 600 && box.y + box.height <= 420);
    }
  }
});
