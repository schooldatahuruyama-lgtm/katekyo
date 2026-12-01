// 全136配置の法則、図形、入力、表示と課題を検査する。
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const matter = require('../js/matter.js');
const scene = require('../js/scene.js');
const boards = require('../js/boards.js');
const config = require('../js/config.js');
const T = config.matter;
const ids = ['matter-density', 'matter-solution', 'matter-solubility', 'matter-state'];
function variants(id) {
  let all = [boards.get(id).scene];
  for (const h of scene.handles(all[0])) {
    const r = T.ranges[h.handle], values = Array.from({ length: (r.max - r.min) / r.step + 1 }, (_, i) => r.min + i * r.step);
    all = all.flatMap(s => values.map(value => { const next = structuredClone(s); next.elements.find(e => e.id === h.elementId)[h.handle] = value; return next; }));
  }
  if (all[0].options) all = all.flatMap(s => boards.get(id).controls[0].choices.map(c => scene.setOption(s, 'substance', c.value)));
  return all;
}
const bad = ['20', 25.5, NaN, Infinity, -Infinity, null, [], {}, undefined, true];
test('物質の計算は不正な値を数に直さず null を返す', () => {
  for (const v of bad) {
    assert.equal(matter.valid(v, 'volume'), null);
    assert.equal(matter.density('iron', v), null); assert.equal(matter.solution(v, 80), null);
    assert.equal(matter.solution(20, v), null); assert.equal(matter.solubility('kno3', v), null);
    assert.equal(matter.heating(v), null);
  }
  for (const v of [...bad, 'unknown', '__proto__']) {
    assert.equal(matter.density(v, 20), null); assert.equal(matter.solubility(v, 40), null);
  }
  for (const v of ['1', -1, 1.1, NaN, Infinity, null, [], {}, undefined]) {
    assert.equal(matter.tenthsText(v), null); assert.equal(matter.densityText(v), null); assert.equal(matter.percentText(v, true), null);
  }
  assert.equal(matter.percentText(200, 'true'), null);
  assert.equal(matter.percentText(1001, true), null);
  assert.equal(matter.valid(20, null), null); assert.equal(matter.valid(20, []), null);
  assert.equal(matter.tenthsText(0), '0.0'); assert.equal(matter.densityText(50), '0.50');
});

for (const id of ids) {
  test(`${id}: 型・範囲・きざみ・不足・重複・未知の部品を拒む`, () => {
    const s = boards.get(id).scene;
    assert.deepEqual(boards.readout(id, {}), []);
    const invalid = n => {
      assert.ok(scene.validateScene(n).length);
      const r = scene.trace(n); assert.equal(r.matter, null); assert.equal(r.notes[0], 'この図は表示できません');
      assert.ok(r.notes[1]); assert.deepEqual(scene.handles(n), []);
      assert.deepEqual(boards.readout(id, r.measures, n), []);
    };
    const outside = { volume: [0, 5, 60, 25], sugar: [0, 55, 15], water: [40, 200, 85], temperature: [-20, 100, 30], minutes: [-1, 31, 1e12, 2.5] };
    for (const h of scene.handles(s)) for (const v of [...bad, ...outside[h.handle]]) {
      const n = structuredClone(s); n.elements.find(e => e.id === h.elementId)[h.handle] = v; invalid(n);
    }
    for (const elements of [[], [null], [...s.elements, { id: 'nope', type: 'unknown' }], [...s.elements, s.elements[0]], s.elements.map(e => ({ ...e, id: '' }))]) invalid({ ...s, elements });
    invalid({ ...s, elements: s.elements.map(e => ({ ...e, extra: 1 })) });
    if (s.options) {
      for (const options of [undefined, null, [], {}, { substance: 'nope' }, { substance: '__proto__' }, { ...s.options, unknown: 1 }]) invalid({ ...s, options });
    } else invalid({ ...s, options: {} });
    for (const [k, v] of [['unknown', 1], ['__proto__', {}], ['substance', 'nope'], ['substance', null]]) assert.equal(scene.setOption(s, k, v), s);
  });

  test(`${id}: 全配置でドラッグ・キーが1きざみ、端で止まり、入力を破壊しない`, () => {
    for (const s of variants(id)) for (const h of scene.handles(s)) {
      const before = structuredClone(s), r = T.ranges[h.handle], l = T.layout[h.handle];
      for (const key of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter']) {
        const delta = key === (l.vertical ? 'ArrowUp' : 'ArrowRight') ? r.step : key === (l.vertical ? 'ArrowDown' : 'ArrowLeft') ? -r.step : 0;
        const n = scene.stepHandle(s, h.elementId, h.handle, key);
        assert.deepEqual(scene.validateScene(n), []);
        assert.equal(n.elements.find(e => e.id === h.elementId)[h.handle], Math.max(r.min, Math.min(r.max, s.elements.find(e => e.id === h.elementId)[h.handle] + delta)));
      }
      for (const fraction of [-1e300, -.5, 0, .12, .49, .51, 1, 1e300]) {
        const p = { x: l.x + (l.vertical ? 0 : fraction * l.length), y: l.y - (l.vertical ? fraction * l.length : 0) };
        const n = scene.moveElement(s, h.elementId, h.handle, p);
        assert.deepEqual(scene.validateScene(n), []);
        const expected = r.min + Math.round(Math.max(0, Math.min(1, fraction)) * (r.max - r.min) / r.step) * r.step;
        assert.equal(n.elements.find(e => e.id === h.elementId)[h.handle], expected);
      }
      assert.equal(scene.moveElement(s, h.elementId, h.handle, { x: NaN, y: 0 }), s);
      assert.deepEqual(s, before);
    }
  });
}

test('密度20通り: 質量、浮沈、水中の割合と底の位置', () => {
  for (const s of variants(ids[0])) {
    const r = scene.trace(s), m = r.measures, f = r.matter;
    assert.deepEqual(m, matter.density(s.options.substance, s.elements[0].volume));
    assert.equal(m.massTenths, T.densities[m.substance] * m.volume / 10);
    assert.equal(m.floats, ['ice', 'wood'].includes(m.substance));
    if (m.floats) assert.ok(Math.abs((f.immersed.y + f.immersed.height - f.tank.surfaceY) / f.immersed.height - m.density100 / 100) < .01);
    else assert.equal(f.immersed.y + f.immersed.height, f.tank.y + f.tank.height);
    const surface = f.lines.find(l => l.key === 'immersed-surface');
    assert.equal(!!surface, m.floats);
    if (m.floats) {
      assert.equal(f.labels['above-water'].text, '水の上 ' + (m.substance === 'ice' ? 8 : 50) + ' %');
      assert.equal(f.labels['under-water'].text, '水の中 ' + (m.substance === 'ice' ? 92 : 50) + ' %');
      assert.equal(surface.from.x, f.immersed.x); assert.equal(surface.to.x, f.immersed.x + f.immersed.width);
      assert.equal(surface.from.y, surface.to.y);
      assert.equal(surface.width, 1);
      assert.equal(f.lines.find(l => l.key === 'tank-surface').to.x, surface.from.x);
      assert.equal(f.lines.find(l => l.key === 'tank-surface-right').from.x, surface.to.x);
      assert.ok(Math.abs((surface.from.y - f.immersed.y) / f.immersed.height * 100 - (100 - m.density100)) <= 1);
    } else {
      assert.equal(f.labels['above-water'], undefined); assert.equal(f.labels['under-water'], undefined);
    }
    assert.deepEqual(boards.readout(s.kind, m, s).map(l => l.text), ['密度 ' + (T.densities[m.substance] / 100).toFixed(2) + ' g/cm³', '質量 ' + (T.densities[m.substance] * m.volume / 100).toFixed(1) + ' g', m.floats ? '水に浮く' : '水に沈む']);
  }
});
test('濃さ75通り: 四捨五入と約、均一な粒の数と水面の高さ', () => {
  const heights = new Map();
  for (const s of variants(ids[1])) {
    const r = scene.trace(s), m = r.measures, f = r.matter;
    assert.equal(m.total, m.sugar + m.water); assert.equal(m.percentTenths, Math.round(m.sugar * 1000 / m.total));
    assert.equal(m.exact, m.sugar * 1000 % m.total === 0);
    const text = matter.percentText(m.percentTenths, m.exact);
    assert.equal(text.includes('約'), !m.exact); assert.equal(text.endsWith('.0'), false);
    assert.equal(f.labels.formula.text.includes('≒'), !m.exact);
    assert.equal(f.labels.formula.text.includes('約'), !m.exact);
    const particles = f.points.filter(p => p.group === 'particles'); assert.equal(particles.length, m.sugar / 5);
    particles.forEach(p => assert.ok(p.x - p.radius > f.liquid.x && p.x + p.radius < f.liquid.x + f.liquid.width && p.y - p.radius > f.liquid.y && p.y + p.radius < f.liquid.y + f.liquid.height));
    if (heights.has(m.total)) assert.equal(heights.get(m.total), f.liquid.y);
    heights.set(m.total, f.liquid.y);
    assert.deepEqual(boards.readout(s.kind, m, s).map(l => l.text), ['砂糖 ' + m.sugar + ' g', '砂糖水 ' + m.total + ' g', '濃度 ' + text + ' %']);
  }
  const ordered = [...heights].sort((a, b) => a[0] - b[0]);
  ordered.slice(1).forEach((p, i) => assert.ok(p[1] < ordered[i][1]));
});
test('溶解度10通り: 表と結晶、現在点は溶解度曲線の上', () => {
  for (const s of variants(ids[2])) {
    const r = scene.trace(s), m = r.measures, f = r.matter;
    const expected = (m.substance === 'kno3' ? [13,32,64,109,169] : [36,36,36,37,38])[m.temperature / 20];
    assert.equal(m.solubility, expected); assert.equal(m.dissolved, Math.min(m.added, expected)); assert.equal(m.crystals, m.added - m.dissolved);
    const p = f.polylines.find(l => l.key === m.substance).points[m.temperature / 20];
    assert.ok(Math.hypot(p.x - f.current.x, p.y - f.current.y) <= .5);
    assert.equal(f.lines.some(l => l.key === 'crystal-amount'), m.crystals > 0);
    assert.equal(f.rectangles.some(l => l.key.startsWith('crystal-')), m.crystals > 0);
    if (!m.crystals) {
      assert.equal(f.labels.crystals.text, '結晶 なし');
      assert.equal(f.labels['graph-crystals'], undefined);
    }
    assert.deepEqual(boards.readout(s.kind, m, s).map(l => l.text), ['温度 ' + m.temperature + ' ℃', 'とけている量 ' + m.dissolved + ' g', '出てきた結晶 ' + m.crystals + ' g']);
  }
});
test('状態変化31通り: 境界の温度と状態、線上の点、18個の粒', () => {
  for (const s of variants(ids[3])) {
    const r = scene.trace(s), m = r.measures, f = r.matter, t = m.minutes;
    assert.equal(m.temperature, t === 0 ? -20 : t < 9 ? 0 : t < 19 ? (t - 9) * 10 : 100);
    assert.equal(m.state, t === 0 ? 'solid' : t < 9 ? 'melting' : t < 19 ? 'liquid' : 'boiling');
    const p = f.current;
    assert.ok(f.polylines.filter(l => l.group.startsWith('graph-line:')).some(l => {
      const [a,b] = l.points; return p.x >= a.x - .5 && p.x <= b.x + .5 && Math.abs(p.y - a.y - (b.y - a.y) * (p.x - a.x) / (b.x - a.x)) < .5;
    }));
    const particles = f.points.filter(p => p.group === 'particles'); assert.equal(particles.length, 18);
    particles.forEach(p => assert.ok(p.x - p.radius > f.model.x && p.x + p.radius < f.model.x + f.model.width && p.y - p.radius > f.model.y && p.y + p.radius < f.model.y + f.model.height));
    assert.deepEqual(boards.readout(s.kind, m, s).map(l => l.text), ['加熱した時間 ' + t + ' 分', '温度 ' + m.temperature + ' ℃', '状態 ' + T.states[m.state]]);
  }
});

test('12課題の全配置の判定と、つまみ・切り替えによる達成', () => {
  const checks = [m => [m.substance === 'iron' && m.volume === 10, m.substance === 'ice', m.substance === 'wood' && m.volume === 50],
    m => [m.sugar === 10 && m.water === 90, m.percentTenths === 250 && m.exact, m.sugar === 30 && m.percentTenths === 150 && m.exact],
    m => [m.substance === 'kno3' && m.temperature === 0, m.substance === 'kno3' && m.crystals === 0, m.substance === 'nacl' && m.temperature === 0],
    m => [m.minutes === 14, m.state === 'boiling', m.minutes === 0]];
  ids.forEach((id, index) => {
    const b = boards.get(id), initial = scene.trace(b.scene);
    b.prompts.forEach(p => assert.equal(boards.checkPrompt(p, initial.measures, b.scene), false));
    const achieved = new Set();
    for (const target of variants(id)) {
      let s = b.scene;
      if (target.options) s = scene.setOption(s, 'substance', target.options.substance);
      for (const h of scene.handles(target)) s = scene.moveElement(s, h.elementId, h.handle, h);
      assert.deepEqual(s, target);
      const m = scene.trace(s).measures;
      b.prompts.forEach((p, i) => { const done = boards.checkPrompt(p, m, s); assert.equal(done, checks[index](m)[i]); if (done) achieved.add(i); });
    }
    assert.equal(achieved.size, 3);
  });
});

test('全配置の図形は600×420内、文字はmarksにもあり、他単元の項目はnull', () => {
  for (const id of ids) for (const s of variants(id)) {
    const r = scene.trace(s), f = r.matter; assert.deepEqual(scene.validateScene(s), []);
    assert.equal(r.sound, null); assert.equal(r.force, null); assert.equal(r.picture, null);
    const inside = p => assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y) && p.x >= 0 && p.x <= 600 && p.y >= 0 && p.y <= 420, JSON.stringify(p));
    f.rectangles.forEach(p => { inside(p); inside({ x: p.x + p.width, y: p.y + p.height }); });
    f.lines.forEach(l => { inside(l.from); inside(l.to); }); f.polylines.forEach(l => l.points.forEach(inside)); f.points.forEach(inside);
    assert.deepEqual(Object.values(f.labels), r.marks); r.marks.forEach(inside);
  }
  for (const b of boards.list().filter(b => b.unit !== 'matter1' && b.unit !== 'chem2' && b.unit !== 'elec2' && b.unit !== 'weather2' && b.unit !== 'space3' && b.unit !== 'motion3' && b.unit !== 'ion3' && b.id !== 'earth-quake')) assert.equal(scene.trace(boards.get(b.id).scene).matter, null);
});
