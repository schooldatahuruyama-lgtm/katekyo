// 化学の全配置と入力の境界を、計算・図・読み出し・課題で照合する。
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const chem = require('../js/chem.js');
const boards = require('../js/boards.js');
const scene = require('../js/scene.js');
const C = require('../js/config.js').chem;
const explain = require('../js/explain.js');
const scripts = require('../content/scripts-chem2.js');
const ids = Object.keys(scripts.BOARDS);
function variants(id) {
  const all = [];
  if (id === 'chem-equation') {
    for (const reaction of ['water', 'copper', 'electrolysis']) for (let a = 1; a <= 4; a++) for (let b = 1; b <= 4; b++) for (let c = 1; c <= 4; c++) {
      const s = boards.get(id).scene; s.options = { reaction, a, b, c }; all.push(s);
    }
  } else if (id === 'chem-mass') {
    for (const metal of ['copper', 'magnesium']) for (let i = 1; i <= 5; i++) {
      const s = scene.setOption(boards.get(id).scene, 'metal', metal), mass = i * (metal === 'copper' ? 4 : 3);
      s.elements[0].massTenths = mass; s.elements[0].tried = [mass]; all.push(s);
    }
  } else {
    for (const option of id === 'chem-decompose' ? ['show', 'hide'] : ['exo', 'endo']) for (let minutes = 0; minutes <= (id === 'chem-decompose' ? 8 : 10); minutes++) {
      const s = boards.get(id).scene; s.options[id === 'chem-decompose' ? 'model' : 'reaction'] = option; s.elements[0].minutes = minutes; all.push(s);
    }
  }
  return all;
}

test('化学: 3反応×64係数の原子数・最小係数・モデル・結果文が一致する', () => {
  const balanced = { water: [], copper: [], electrolysis: [] };
  for (const s of variants('chem-equation')) {
    const { reaction, a, b, c } = s.options, r = scene.trace(s), m = r.measures;
    const left = reaction === 'copper' ? { H: 0, O: 2 * b, Cu: a } : reaction === 'water' ? { H: 2 * a, O: 2 * b, Cu: 0 } : { H: 2 * a, O: a, Cu: 0 };
    const right = reaction === 'copper' ? { H: 0, O: c, Cu: c } : reaction === 'water' ? { H: 2 * c, O: c, Cu: 0 } : { H: 2 * b, O: 2 * c, Cu: 0 };
    assert.deepEqual(m.left, left); assert.deepEqual(m.right, right);
    assert.equal(m.balanced, Object.keys(left).every(a => left[a] === right[a]));
    assert.equal(m.simplest, reaction === 'electrolysis' ? a === 2 && b === 2 && c === 1 : a === 2 && b === 1 && c === 2);
    if (m.balanced) balanced[reaction].push([a, b, c]);
    for (const atom of ['H', 'O', 'Cu']) assert.equal(r.matter.points.filter(p => p.atom === atom).length, left[atom] + right[atom]);
    assert.equal(r.matter.labels.result.text, !m.balanced ? '数が合っていない' : m.simplest ? '数が合っている' : '数は合っている。もっと小さい数でも合わせられるよ');
    assert.deepEqual(boards.readout(s.kind, m, s).map(r => r.text), Object.keys(left).filter(a => left[a] || right[a]).map(a => C.atoms[a].name + ' 左 ' + left[a] + ' 個・右 ' + right[a] + ' 個').concat(chem.resultText(m)));
  }
  assert.deepEqual(balanced, { water: [[2, 1, 2], [4, 2, 4]], copper: [[2, 1, 2], [4, 2, 4]], electrolysis: [[2, 2, 1], [4, 4, 2]] });
});

test('化学: 銅5通り・マグネシウム5通りの比と帯・直線・点', () => {
  for (const s of variants('chem-mass')) {
    const e = s.elements[0], metal = s.options.metal, oxygen = e.massTenths * (metal === 'copper' ? 1 / 4 : 2 / 3);
    e.tried = Array.from({ length: 5 }, (_, i) => (i + 1) * (metal === 'copper' ? 4 : 3));
    const r = scene.trace(s), m = r.measures, p = r.matter, g = C.layout.mass;
    assert.deepEqual(m, { metal, massTenths: e.massTenths, oxygenTenths: oxygen, oxideTenths: e.massTenths + oxygen, tried: e.tried });
    for (const [key, n] of [['metal', m.massTenths], ['oxygen', oxygen], ['oxide', m.oxideTenths]]) assert.equal(p.rectangles.find(r => r.key === key).height, n * 9.6);
    for (const point of p.points) assert.ok(Math.abs((point.x - g.x) / g.width + (point.y - g.y) / g.height) < .5 / g.width);
    assert.deepEqual(boards.readout(s.kind, m, s).map(r => r.text), [C.metals[metal].name + ' ' + (e.massTenths / 10).toFixed(1) + ' g', '結びついた酸素 ' + (oxygen / 10).toFixed(1) + ' g', C.metals[metal].oxide + ' ' + (m.oxideTenths / 10).toFixed(1) + ' g']);
  }
});

test('化学: 電気分解の9時間×2表示で体積・柱・モデルが一致する', () => {
  for (const s of variants('chem-decompose')) {
    const n = s.elements[0].minutes, r = scene.trace(s), m = r.measures;
    assert.deepEqual(m, { minutes: n, hydrogenTenths: n * 10, oxygenTenths: n * 5, model: s.options.model });
    for (const [gas, amount] of [['hydrogen', n * 10], ['oxygen', n * 5]]) {
      const bar = r.matter.rectangles.find(p => p.key === gas);
      if (!n) assert.equal(bar, undefined);
      else { assert.equal(bar.height, amount * 2.25); assert.ok(bar.y >= 80 && bar.y + bar.height <= 270); }
    }
    const model = [...r.marks, ...r.matter.points, ...r.matter.rectangles].filter(p => p.group === 'model');
    assert.equal(model.length > 0, m.model === 'show');
    assert.deepEqual(boards.readout(s.kind, m, s).map(r => r.text), ['時間 ' + n + ' 分', '水素 ' + n.toFixed(1) + ' cm³', '酸素 ' + (n / 2).toFixed(1) + ' cm³']);
  }
});

test('化学: 熱2反応×11時間の温度・差・温度計・グラフを照合する', () => {
  const values = { exo: [20, 32, 42, 50, 58, 63, 67, 69, 71, 72, 72], endo: [20, 13, 9, 7, 5, 4, 4, 3, 3, 3, 3] };
  for (const s of variants('chem-heat')) {
    const reaction = s.options.reaction, minutes = s.elements[0].minutes, temp = values[reaction][minutes], r = scene.trace(s), delta = temp - 20;
    assert.deepEqual(r.measures, { reaction, minutes, temp, delta });
    assert.equal(r.matter.rectangles.find(p => p.key === 'thermometer-liquid').height / 2.5, temp);
    assert.equal((C.layout.heat.y - r.matter.current.y) / C.layout.heat.height * 80, temp);
    assert.deepEqual(r.matter.polylines.find(p => p.key === 'temperatures').points.map(p => Math.round((C.layout.heat.y - p.y) / C.layout.heat.height * 80)), values[reaction]);
    assert.deepEqual(boards.readout(s.kind, r.measures, s).map(r => r.text), ['時間 ' + minutes + ' 分', '温度 ' + temp + ' ℃', delta === 0 ? 'はじめの温度と同じ' : 'はじめより ' + Math.abs(delta) + ' ℃ ' + (delta > 0 ? '上がった' : '下がった')]);
  }
});

for (const id of ids) test(id + ': 不正な値・構造・切り替えを補正せず理由を出す', () => {
  function invalid(s) {
    assert.ok(scene.validateScene(s).length, JSON.stringify(s));
    const r = scene.trace(s); assert.equal(r.notes[0], 'この図は表示できません'); assert.ok(r.notes.length > 1);
    assert.equal(r.matter, null); assert.deepEqual(scene.handles(s), []);
    assert.deepEqual(boards.readout(id, {}, s), []);
  }
  for (const value of ['1', 1.5, NaN, Infinity, -Infinity, null, undefined, {}, [], true, -1, 1e12, ...(id === 'chem-equation' ? [0, 5] : id === 'chem-mass' ? [0, 10, 21] : id === 'chem-decompose' ? [9, 12] : [12])]) {
    for (const field of id === 'chem-equation' ? ['a', 'b', 'c'] : [id === 'chem-mass' ? 'massTenths' : 'minutes']) {
      const s = boards.get(id).scene; (id === 'chem-equation' ? s.options : s.elements[0])[field] = value; invalid(s);
      assert.equal(id === 'chem-equation' ? chem.equation('water', ...['a', 'b', 'c'].map(k => s.options[k])) : id === 'chem-mass' ? chem.mass('copper', value) : id === 'chem-decompose' ? chem.decompose(value, 'show') : chem.heat('exo', value), null);
    }
  }
  for (const options of [undefined, null, [], {}, { unknown: 1 }]) invalid({ ...boards.get(id).scene, options });
  for (const elements of [undefined, null, [], [null], [{ id: 'a', type: 'unknown' }], [boards.get(id).scene.elements[0], boards.get(id).scene.elements[0]]]) invalid({ ...boards.get(id).scene, elements });
  const s = boards.get(id).scene;
  for (const key of Object.keys(s.options)) {
    invalid({ ...s, options: { ...s.options, [key]: 'unknown' } });
    assert.equal(scene.setOption(s, key, 'unknown'), s);
  }
  assert.equal(scene.setOption(s, 'unknown', 1), s);
});

test('化学: 質量履歴の不正値・重複・順序・現在点の欠落を拒む', () => {
  for (const tried of [null, undefined, [], [12, 12], [8, 4, 12], [4, 8], [12, 24], [12, '16'], [12, NaN], [, 12]]) {
    const s = boards.get('chem-mass').scene; s.elements[0].tried = tried;
    assert.ok(scene.validateScene(s).length); assert.equal(scene.trace(s).matter, null);
  }
  const s = scene.setOption(boards.get('chem-mass').scene, 'metal', 'magnesium'); s.elements[0].massTenths = 4;
  assert.equal(chem.mass('magnesium', 4), null); assert.ok(scene.validateScene(s).length);
});

test('化学: 純粋関数の不正な選択・表示値はnull、入力の配列を書き換えない', () => {
  for (const value of [null, undefined, [], {}, 1, true, 'unknown']) {
    assert.equal(chem.equation(value, 1, 1, 1), null);
    assert.equal(chem.mass(value, 12), null);
    assert.equal(chem.decompose(4, value), null);
    assert.equal(chem.heat(value, 4), null);
    assert.equal(chem.resultText(value), null);
  }
  for (const value of [null, undefined, [], {}, true, '1', NaN, Infinity, 1.5]) {
    assert.equal(chem.tenthsText(value), null); assert.equal(chem.deltaText(value), null); assert.equal(chem.valid(value, C.coefficient), null);
  }
  const tried = Object.freeze([4, 12, 20]), result = chem.mass('copper', 12, tried);
  result.tried.push(16); assert.deepEqual(tried, [4, 12, 20]);
});

test('化学: つまみは全配置で1刻み・端で停止・巨大座標・NaN・無効キー', () => {
  for (const id of ids.slice(1)) for (const s of variants(id)) {
    const e = s.elements[0], h = scene.handles(s)[0], field = id === 'chem-mass' ? 'massTenths' : 'minutes';
    const r = id === 'chem-mass' ? C.metals[s.options.metal] : id === 'chem-decompose' ? C.decompose : C.heat;
    for (const [key, expected] of [['ArrowLeft', Math.max(r.min, e[field] - r.step)], ['ArrowRight', Math.min(r.max, e[field] + r.step)], ['ArrowUp', e[field]], ['ArrowDown', e[field]]]) {
      const next = scene.stepHandle(s, e.id, h.handle, key); assert.equal(next.elements[0][field], expected); assert.deepEqual(scene.validateScene(next), []);
    }
    for (const [x, expected] of [[-Number.MAX_VALUE, r.min], [Number.MAX_VALUE, r.max]]) assert.equal(scene.moveElement(s, e.id, h.handle, { x, y: 0 }).elements[0][field], expected);
    for (const p of [{ x: NaN, y: 0 }, { x: 0, y: NaN }]) assert.equal(scene.moveElement(s, e.id, h.handle, p), s);
    const layout = C.layout[id === 'chem-mass' ? 'mass' : id === 'chem-decompose' ? 'timer' : 'heat'];
    for (const fraction of [.49, .51]) {
      const n = r.min + r.step * (1 + fraction), next = scene.moveElement(s, e.id, h.handle, { x: layout.x + n / r.max * layout.width, y: 0 });
      assert.equal(next.elements[0][field], r.min + r.step * (fraction < .5 ? 1 : 2));
    }
  }
});

test('化学: 切り替えの保持・質量履歴の初期化・係数の見出し', () => {
  const b = boards.get('chem-equation'); b.scene.options = { reaction: 'water', a: 4, b: 2, c: 4 };
  b.scene = scene.setOption(b.scene, 'reaction', 'electrolysis');
  assert.deepEqual(b.scene.options, { reaction: 'electrolysis', a: 4, b: 2, c: 4 });
  assert.deepEqual(b.controls.slice(0, 3).map(c => c.label), ['H₂O の数', 'H₂ の数', 'O₂ の数']);
  let s = boards.get('chem-mass').scene;
  s = scene.stepHandle(s, 'metal', 'mass', 'ArrowRight'); s = scene.stepHandle(s, 'metal', 'mass', 'ArrowLeft');
  assert.deepEqual(s.elements[0].tried, [12, 16]);
  for (const metal of ['magnesium', 'copper']) {
    s = scene.setOption(s, 'metal', metal);
    assert.equal(s.elements[0].massTenths, C.metals[metal].initial); assert.deepEqual(s.elements[0].tried, [C.metals[metal].initial]);
  }
  s = boards.get('chem-heat').scene; s.elements[0].minutes = 8;
  assert.equal(scene.setOption(s, 'reaction', 'endo').elements[0].minutes, 8);
});

for (const id of ids) test(id + ': 全配置が盤内、全課題に達成配置、初期未達成、全drawを解決', () => {
  const b = boards.get(id), initial = scene.trace(b.scene);
  assert.ok(b.prompts.every(p => !boards.checkPrompt(p, initial.measures, b.scene)));
  for (const p of b.prompts) assert.ok(variants(id).some(s => boards.checkPrompt(p, scene.trace(s).measures, s)));
  for (const step of scripts.BOARDS[id]) for (const token of step.draw) assert.ok(explain.resolve(token, b.scene, initial, scene.handles(b.scene)).items.length, token);
  for (const s of variants(id)) {
    const r = scene.trace(s), m = r.measures;
    const expected = id === 'chem-equation' ? ['water', 'copper', 'electrolysis'].map(reaction => m.reaction === reaction && m.simplest) :
      id === 'chem-mass' ? [m.metal === 'copper' && m.massTenths === 20, m.metal === 'copper' && m.massTenths === 8, m.metal === 'magnesium' && m.massTenths === 12] :
        id === 'chem-decompose' ? [m.minutes === 8, m.minutes === 6, m.minutes === 5] : [m.reaction === 'exo' && m.minutes === 10, m.reaction === 'endo' && m.minutes === 5, m.reaction === 'endo' && m.minutes === 3];
    assert.deepEqual(b.prompts.map(p => boards.checkPrompt(p, m, s)), expected);
    for (const p of [...r.marks, ...r.matter.points, ...r.matter.lines.flatMap(l => [l.from, l.to]), ...r.matter.polylines.flatMap(l => l.points)]) assert.ok(p.x >= 0 && p.x <= 600 && p.y >= 0 && p.y <= 420);
    for (const p of r.matter.points) assert.ok(p.x - p.radius >= 0 && p.x + p.radius <= 600 && p.y - p.radius >= 0 && p.y + p.radius <= 420);
    for (const box of r.matter.rectangles) assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width <= 600 && box.y + box.height <= 420);
  }
});
