// 説明用モデルの全61配置、図形、操作、不正入力を検査する。
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const ion = require('../js/ion.js');
const config = require('../js/config.js');
const boards = require('../js/boards.js');
const scene = require('../js/scene.js');
const explain = require('../js/explain.js');
const view = require('../js/view-math.js');
const boardView = require('../js/board-view.js');
const scripts = require('../content/scripts-ion3.js');
const ids = Object.keys(scripts.BOARDS);
function variants(id) {
  const b = boards.get(id), options = b.controls.reduce((all, c) => all.flatMap(o => c.choices.map(v => ({ ...o, [c.key]: v.value }))), [{}]);
  return options.flatMap(options => Array.from({ length: id === 'ion-atom' ? 1 : id === 'ion-neutral' ? 9 : id === 'ion-battery' ? 5 : 6 }, (_, value) => {
    const s = boards.get(id).scene; s.options = options;
    if (id !== 'ion-atom') s.elements[0][id === 'ion-neutral' ? 'added' : 'minutes'] = value;
    return s;
  }));
}
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, a + ' / ' + b);
test('中和: 全9段階のBTBの色と文字、合成後の背景とのコントラストと色相差', () => {
  const rgb = hex => hex.slice(1).match(/../g).map(v => parseInt(v, 16));
  const luminance = values => values.map(v => v / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)
    .reduce((sum, v, i) => sum + v * [.2126, .7152, .0722][i], 0);
  const contrast = (a, b) => (Math.max(luminance(a), luminance(b)) + .05) / (Math.min(luminance(a), luminance(b)) + .05);
  const hue = values => {
    const [r, g, b] = values, max = Math.max(...values), min = Math.min(...values), d = max - min;
    return ((max === r ? (g - b) / d : max === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 + 360) % 360;
  };
  const keys = ['btbYellow', 'btbGreen', 'btbBlue'], paper = rgb(config.colors.paper);
  assert.equal(new Set(keys.map(key => config.colors[key])).size, 3);
  const colors = keys.map(key => rgb(config.colors[key]).map((v, i) => v * config.ion.btbOpacity + paper[i] * (1 - config.ion.btbOpacity)));
  for (const [i, color] of colors.entries()) {
    assert.ok(contrast(color, paper) >= 1.3, keys[i]);
    for (const other of colors.slice(i + 1)) {
      const difference = Math.abs(hue(color) - hue(other));
      assert.ok(Math.min(difference, 360 - difference) >= 45);
    }
  }
  assert.ok(contrast(rgb(config.colors.text), rgb(config.colors.white)) >= 4.5);
  for (const s of variants('ion-neutral')) {
    const added = s.elements[0].added, nature = added < 4 ? 'acid' : added === 4 ? 'neutral' : 'alkaline';
    const result = scene.trace(s), water = result.matter.rectangles.find(r => r.key === 'beaker-water');
    assert.equal(ion.neutral(added, s.options.graph).nature, nature);
    assert.equal(water.fill, keys[added < 4 ? 0 : added === 4 ? 1 : 2]);
    assert.equal(water.opacity, config.ion.btbOpacity); assert.ok(water.opacity >= .55 && water.opacity <= 1);
    assert.equal(result.matter.labels.btb.text, 'BTB 溶液の色: ' + config.ion.btb[nature] + '（' + config.ion.natures[nature] + '）');
  }
});
test('電池: 銅と銅の全5時間・全幅で左右4個の銅イオンと同色の板、反応の表示なし', () => {
  for (const s of variants('ion-battery').filter(s => s.options.metals === 'cu-cu')) for (const widthPx of [279, 335, 419, 420, 700, 1100]) {
    const { matter: p, measures: m } = scene.trace(s, { widthPx });
    for (const left of [true, false]) {
      const ions = p.points.filter(point => (point.x < 300) === left);
      assert.equal(ions.length, 4); assert.ok(ions.every(point => point.symbol === 'Cu²⁺'));
    }
    const plates = p.rectangles.filter(r => r.key.endsWith('-plate'));
    assert.equal(plates.length, 2); assert.ok(plates.every(r => r.fill === 'copper'));
    assert.equal(p.lines.some(l => ['electron', 'current'].includes(l.key)), false);
    assert.equal(p.polylines.some(l => ['electron-head', 'current-head'].includes(l.key)), false);
    assert.equal(p.labels.negative, undefined); assert.equal(p.labels.positive, undefined);
    assert.equal(p.points.some(point => point.key.startsWith('deposited-')), false);
    assert.deepEqual(m, { minutes: s.elements[0].minutes, metals: 'cu-cu', movedElectrons: 0, dissolved: 0, deposited: 0, cuIons: 4, negative: null, flows: false });
  }
});
for (const id of ids) test('イオン計算・図形・読み出し・課題: ' + id + ' 全配置', () => {
  const b = boards.get(id), goals = new Set();
  assert.ok(b.prompts.every(p => !boards.checkPrompt(p, scene.trace(b.scene).measures, b.scene)));
  for (const s of variants(id)) {
    assert.deepEqual(scene.validateScene(s), []);
    const r = scene.trace(s), m = r.measures, p = r.matter;
    assert.equal(boards.readout(id, m, s).length, 3);
    assert.deepEqual(boards.readout(id, { ...m, [Object.keys(m)[0]]: null }, s), []);
    b.prompts.forEach((goal, i) => { if (boards.checkPrompt(goal, m, s)) goals.add(i); });
    const count = prefix => p.points.filter(point => point.key.startsWith(prefix)).length;
    if (id === 'ion-atom') {
      const protons = { na: 11, cl: 17, mg: 12, cu: 29 }[m.atom], charge = { lose2: 2, lose1: 1, keep: 0, gain1: -1 }[m.electrons];
      assert.equal(m.protons, protons); assert.equal(m.electronCount, protons - charge); assert.equal(m.charge, charge);
      assert.equal(count('electron-'), m.electronCount);
      const nucleus = p.points.find(p => p.key === 'nucleus'), electrons = p.points.filter(p => p.key.startsWith('electron-'));
      for (const [i, e] of electrons.entries()) {
        close(Math.hypot(e.x - nucleus.x, e.y - nucleus.y), 90);
        for (const other of electrons.slice(i + 1)) assert.ok(Math.hypot(e.x - other.x, e.y - other.y) > e.radius + other.radius);
      }
      const a = config.ion.atoms[m.atom];
      assert.equal(m.usual, charge === 0 || charge === a.charge);
      if (m.usual) { assert.equal(m.name, charge ? a.ion : a.name + '原子'); assert.equal(m.formula, charge ? a.formula : a.symbol); }
      else { assert.equal(m.formula, null); assert.match(p.labels.formula.text, /！.*このイオンは、ふつうはできません/); }
      assert.equal(p.lines.some(l => l.key === 'lost'), charge !== 0);
    } else if (id === 'ion-electrolysis') {
      assert.deepEqual([m.copperAtoms, m.chlorineMolecules, m.cuIons, m.clIons], [m.minutes, m.minutes, 5 - m.minutes, 10 - 2 * m.minutes]);
      assert.equal(count('cu-'), m.cuIons); assert.equal(count('cl-'), m.clIons); assert.equal(count('copper-'), m.copperAtoms); assert.equal(count('chlorine-'), 2 * m.chlorineMolecules);
      const left = s.options.source === 'left-cathode'; assert.equal(m.cathodeSide, left ? 'left' : 'right');
      for (const point of p.points) {
        if (point.key.startsWith('copper-')) assert.equal(point.x < 300, left);
        if (point.key.startsWith('chlorine-')) assert.equal(point.x < 300, !left);
      }
      for (const arrow of p.lines.filter(l => l.key.startsWith('electron-'))) assert.equal(arrow.to.y > arrow.from.y, (arrow.from.x < 300) === left);
    } else if (id === 'ion-neutral') {
      assert.deepEqual([m.h, m.oh, m.na, m.cl, m.water], [Math.max(0, 4 - m.added), Math.max(0, m.added - 4), m.added, 4, Math.min(4, m.added)]);
      for (const key of ['h', 'oh', 'na', 'cl', 'water']) assert.equal(count(key + '-'), m[key]);
      assert.equal(m.btb, m.added < 4 ? '黄色' : m.added === 4 ? '緑色' : '青色'); assert.match(p.labels.btb.text, new RegExp(m.btb));
      assert.equal(p.rectangles.find(p => p.key === 'beaker-water').fill, m.added < 4 ? 'btbYellow' : m.added === 4 ? 'btbGreen' : 'btbBlue');
      const lines = p.polylines.filter(p => p.group === 'graph-line'); assert.equal(lines.length, m.graph === 'all' ? 4 : 2);
      assert.equal(new Set(lines.map(l => l.dash)).size, lines.length);
      for (const line of lines) {
        const key = line.key.slice(6), point = p.points.find(p => p.key === 'current-' + key);
        line.points.forEach((v, i) => { const expected = key === 'h' ? Math.max(0, 4 - i) : key === 'oh' ? Math.max(0, i - 4) : key === 'na' ? i : 4;
          close(v.x, p.graph.x + i / 8 * p.graph.width); close(v.y, p.graph.y - expected / 8 * p.graph.height); });
        close(point.x, line.points[m.added].x); close(point.y, line.points[m.added].y);
      }
    } else {
      const n = m.metals === 'cu-cu' ? 0 : m.minutes;
      assert.deepEqual([m.movedElectrons, m.dissolved, m.deposited, m.cuIons], [2 * n, n, n, 4 - n]);
      assert.equal(count('dissolved-'), n); assert.equal(count('deposited-'), n); assert.equal(count('cu-'), 4 - n);
      if (m.metals === 'cu-cu') {
        assert.equal(m.negative, null); assert.equal(m.flows, false); assert.equal(p.lines.some(l => ['electron', 'current'].includes(l.key)), false);
        assert.equal(p.labels['no-current'].text, '電流は流れない'); assert.equal(p.labels.negative, undefined);
        assert.equal(boards.checkPrompt(b.prompts[0], m, s), false);
      } else {
        assert.equal(count('left-cu-'), 0);
        assert.equal(p.rectangles.find(r => r.key === 'left-plate').fill, 'normal');
        assert.equal(m.negative, m.metals === 'zn-cu' ? '亜鉛板' : 'マグネシウム板');
        assert.ok(p.lines.find(l => l.key === 'electron').to.x > p.lines.find(l => l.key === 'electron').from.x);
        assert.ok(p.lines.find(l => l.key === 'current').to.x < p.lines.find(l => l.key === 'current').from.x);
      }
    }
  }
  assert.equal(goals.size, 3);
});
test('イオン: 型・整数・範囲・切り替え・部品・idの不正を補正せず拒否する', () => {
  for (const value of ['3', 1.5, NaN, Infinity, -Infinity, null, undefined, {}, [], true, -1, 9]) {
    assert.equal(ion.electrolysis(value, 'left-cathode'), null); assert.equal(ion.neutral(value, 'all'), null); assert.equal(ion.battery(value, 'zn-cu'), null);
  }
  assert.equal(ion.electrolysis(6, 'left-cathode'), null); assert.equal(ion.battery(5, 'zn-cu'), null);
  for (const value of ['fe', 'lose3', 'up', 'zn-zn', 1, null, [], {}, undefined]) {
    assert.equal(ion.atom(value, 'keep'), null); assert.equal(ion.atom('na', value), null);
    assert.equal(ion.electrolysis(3, value), null); assert.equal(ion.neutral(2, value), null); assert.equal(ion.battery(2, value), null);
  }
  for (const id of ids) {
    const mutations = [s => { delete s.options; }, s => { s.options = null; }, s => { s.elements = []; }, s => { s.elements = [null]; }, s => { s.elements.push({ ...s.elements[0] }); }, s => { s.elements[0].id = ''; }, s => { s.elements[0].type = 'unknown'; }, s => { s.elements[0].extra = 0; }];
    for (const key of Object.keys(boards.get(id).scene.options)) for (const value of [null, 3, [], {}, 'unknown', undefined]) mutations.push(s => { s.options[key] = value; });
    if (id !== 'ion-atom') for (const value of ['3', .5, NaN, Infinity, null, -1, id === 'ion-neutral' ? 9 : id === 'ion-battery' ? 5 : 6, undefined]) mutations.push(s => { s.elements[0][id === 'ion-neutral' ? 'added' : 'minutes'] = value; });
    for (const mutate of mutations) {
      const s = boards.get(id).scene; mutate(s); const r = scene.trace(s);
      assert.ok(scene.validateScene(s).length); assert.equal(r.notes[0], 'この図は表示できません'); assert.ok(r.notes.length > 1); assert.equal(r.matter, null);
      assert.deepEqual(scene.handles(s), []); assert.deepEqual(boards.readout(id, r.measures, s), []);
    }
  }
});
test('イオン: 時間のリセットと保持、つまみの端・きざみ・無効キー', () => {
  let s = boards.get('ion-electrolysis').scene;
  s = scene.setOption(s, 'source', 'right-cathode'); assert.equal(s.elements[0].minutes, 0);
  assert.deepEqual(boards.get('ion-electrolysis').scene.options, { source: 'left-cathode' }); assert.equal(boards.get('ion-electrolysis').scene.elements[0].minutes, 3);
  s = boards.get('ion-battery').scene; assert.equal(scene.setOption(s, 'metals', 'mg-cu').elements[0].minutes, 2);
  for (const id of ids.slice(1)) {
    const original = boards.get(id).scene, h = scene.handles(original)[0], max = id === 'ion-neutral' ? 8 : id === 'ion-battery' ? 4 : 5;
    for (const x of [-1e100, 1e100]) assert.equal(scene.moveElement(original, h.elementId, h.handle, { x, y: 0 }).elements[0][h.handle], x < 0 ? 0 : max);
    assert.equal(scene.moveElement(original, h.elementId, h.handle, { x: NaN, y: 0 }), original);
    for (const key of ['ArrowUp', 'ArrowDown', 'Escape']) assert.equal(scene.stepHandle(original, h.elementId, h.handle, key), original);
    for (let value = 0; value <= max; value++) {
      const s = structuredClone(original); s.elements[0][h.handle] = value;
      assert.equal(scene.stepHandle(s, h.elementId, h.handle, 'ArrowRight').elements[0][h.handle], Math.min(max, value + 1));
      assert.equal(scene.stepHandle(s, h.elementId, h.handle, 'ArrowLeft').elements[0][h.handle], Math.max(0, value - 1));
      const c = scene.trace(s).matter.control;
      assert.equal(scene.moveElement(s, h.elementId, h.handle, { x: c.x + (value + .49) / max * c.width, y: 0 }).elements[0][h.handle], value);
    }
  }
});
for (const id of ids) for (const width of [279, 335, 419, 420, 424, 599, 700, 1100]) test(`イオン配置: ${id} ${width}px 全配置で予定外の盤下移動なし`, () => {
  for (const s of variants(id)) {
    const result = scene.trace(s, { widthPx: width }), size = view.sizes(width); size.boardHeight = result.matter.boardHeight;
    const data = boardView.labelData({ ...boards.get(id), scene: s }, result, size);
    const places = view.placeLabels(data.labels, data.obstacles, size, boardView.lineData(s, result));
    for (const [i, place] of places.entries()) assert.equal(place.hidden, !!result.marks[i].below, id + '/' + width + '/' + result.marks[i].key + '/' + JSON.stringify(s));
  }
});
for (const id of ids) test('イオン台本: ' + id + ' 全drawが広い幅・狭い幅の初期配置で解ける', () => {
  const s = boards.get(id).scene;
  for (const widthPx of [279, 335, 419, 420, 700]) for (const step of scripts.BOARDS[id]) for (const token of step.draw)
    assert.ok(explain.resolve(token, s, scene.trace(s, { widthPx }), scene.handles(s)).items.length, widthPx + '/' + token);
});
