// 大地の全配置、入力の境界、表示値と課題を確かめる。
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const boards = require('../js/boards.js');
const scene = require('../js/scene.js');
const matter = require('../js/matter.js');
const config = require('../js/config.js');
const explain = require('../js/explain.js');
const scripts = require('../content/scripts-earth1.js');
const fs = require('node:fs');
const path = require('node:path');

function variants(id) {
  if (id === 'earth-quake') return Array.from({ length: 8 }, (_, i) => {
    const s = boards.get(id).scene; s.elements[0].distance = (i + 1) * 30; return s;
  });
  return boards.get(id).controls.reduce((all, c) => all.flatMap(s => c.choices.map(v => scene.setOption(s, c.key, v.value))), [boards.get(id).scene]);
}

test('地震: 不正値は補正せず、例外なしで理由を示す', () => {
  for (const distance of ['120', 30.5, NaN, Infinity, -Infinity, null, undefined, 0, 270, -30, 100, [], {}, true]) {
    assert.equal(matter.quake(distance), null);
    const s = boards.get('earth-quake').scene; s.elements[0].distance = distance;
    assert.ok(scene.validateScene(s).length);
    const r = scene.trace(s); assert.equal(r.notes[0], 'この図は表示できません');
    assert.ok(r.notes.length > 1); assert.equal(r.matter, null); assert.deepEqual(scene.handles(s), []);
  }
});

test('地震: 全8距離の時間・交点・線・文字と課題が一致する', () => {
  const g = config.earth.graph;
  for (const s of variants('earth-quake')) {
    const d = s.elements[0].distance, r = scene.trace(s), m = r.measures;
    assert.deepEqual(m, { distance: d, pSec: d / 6, sSec: d / 3, durationSec: d / 6 });
    for (const [key, speed] of [['p', 6], ['s', 3]]) {
      const point = r.matter.points.find(p => p.key === key + '-arrival');
      assert.ok(Math.abs(point.x - (g.x + d / speed / 80 * g.width)) <= .5);
      assert.ok(Math.abs(point.y - (g.y - d / 240 * g.height)) <= .5);
      const line = r.matter.lines.find(l => l.key === key);
      assert.ok(Math.abs((point.x - line.from.x) * (line.to.y - line.from.y) - (point.y - line.from.y) * (line.to.x - line.from.x)) < .5);
    }
    for (const p of [...r.marks, ...r.matter.points, ...r.matter.lines.flatMap(l => [l.from, l.to])])
      assert.ok(p.x >= 0 && p.x <= 600 && p.y >= 0 && p.y <= 420);
    assert.deepEqual(boards.readout(s.kind, m, s).map(r => r.text), ['震源からの距離 ' + d + ' km',
      'P 波 ' + d / 6 + ' 秒後・S 波 ' + d / 3 + ' 秒後', '初期微動継続時間 ' + d / 6 + ' 秒']);
    assert.deepEqual(boards.get(s.kind).prompts.map(p => boards.checkPrompt(p, m, s)), [d === 240, d === 30, d === 180]);
  }
});

test('地震: 近い刻みへ丸める、巨大座標は端、NaNと左右キーは無視する', () => {
  for (const s of variants('earth-quake')) {
    const d = s.elements[0].distance;
    for (const [key, expected] of [['ArrowUp', Math.min(240, d + 30)], ['ArrowDown', Math.max(30, d - 30)], ['ArrowLeft', d], ['ArrowRight', d]])
      assert.equal(scene.stepHandle(s, 'station', 'distance', key).elements[0].distance, expected);
    for (const [y, expected] of [[-Number.MAX_VALUE, 240], [Number.MAX_VALUE, 30], [320 - 104, 90], [320 - 106, 120]])
      assert.equal(scene.moveElement(s, 'station', 'distance', { x: Number.MAX_VALUE, y }).elements[0].distance, expected);
    assert.equal(scene.moveElement(s, 'station', 'distance', { x: 10, y: NaN }), s);
    assert.equal(scene.moveElement(s, 'station', 'distance', { x: NaN, y: 10 }), s);
  }
});

for (const id of ['earth-volcano', 'earth-strata']) {
  test(id + ': 不正な選択・欠けた部品・重複idは表示しない', () => {
    const initial = boards.get(id).scene;
    const invalid = [undefined, null, [], {}, true];
    for (const key of Object.keys(initial.options)) for (const value of ['unknown', 1, null, [], {}, true]) invalid.push({ ...initial.options, [key]: value });
    for (const options of invalid) {
      const s = { ...initial, options };
      assert.ok(scene.validateScene(s).length);
      const result = scene.trace(s);
      assert.equal(result.notes[0], 'この図は表示できません');
      assert.equal(result.picture, null);
      assert.ok(!result.marks.some(mark => mark.key === 'cooling'));
    }
    for (const elements of [[], [initial.elements[0], initial.elements[0]], [{ id: 'picture', type: 'tank' }]])
      assert.ok(scene.validateScene({ ...initial, elements }).length);
  });
}

test('火山: 全6通りの画像・crop・名前・文・読み出し・課題', () => {
  const expected = {
    weak: ['傾斜がゆるやかな形', 'おだやかに溶岩が流れ出る', '黒っぽい', '玄武岩', '斑れい岩', 'マウナロア・キラウエア', [380, 180, 260, 130], 427, 213],
    medium: ['円すいの形', '爆発と溶岩の流出をくり返す', '灰色', '安山岩', 'せん緑岩', '富士山・桜島', [160, 150, 230, 160], 213, 214],
    strong: ['おわんをふせたような形', '激しく爆発する', '白っぽい', '流紋岩', '花こう岩', '雲仙普賢岳・昭和新山', [0, 170, 180, 140], 0, 213],
  };
  for (const s of variants('earth-volcano')) {
    const r = scene.trace(s), { viscosity, rock } = s.options, row = expected[viscosity], rockName = row[rock === 'volcanic' ? 3 : 4];
    assert.deepEqual(r.measures, { viscosity, rock, shape: row[0], eruption: row[1], color: row[2], rockName });
    assert.deepEqual(Object.values(r.picture.images[0].crop), row[6]);
    assert.deepEqual(r.picture.images[1].crop, { x: row[7], y: rock === 'volcanic' ? 10 : 250, width: row[8], height: 190 });
    assert.equal(r.marks.find(m => m.key === 'examples').text, '火山の例: ' + row[5]);
    assert.equal(r.marks.find(m => m.key === 'rock').text, rockName + (rock === 'volcanic' ? '（火山岩）' : '（深成岩）'));
    assert.equal(r.marks.find(m => m.key === 'cooling').text, rock === 'volcanic' ? '火山岩: 地表や地表近くで急に冷えた' : '深成岩: 地下深くでゆっくり冷えた');
    assert.equal(r.marks.find(m => m.key === 'examples').tone, r.marks.find(m => m.key === 'color').tone);
    assert.deepEqual(boards.readout(s.kind, r.measures, s).map(r => r.text), ['火山の形 ' + row[0], '噴火 ' + row[1], '岩石 ' + rockName + '（' + row[2] + '）']);
    assert.deepEqual(boards.get(s.kind).prompts.map(p => boards.checkPrompt(p, r.measures, s)), [viscosity === 'weak', viscosity === 'strong' && rock === 'plutonic', viscosity === 'weak' && rock === 'plutonic']);
  }
});

for (const width of [279, 335, 419, 420, 700, 1100]) test(`火山: ${width}px 全6通りで岩石の名前と冷え方を台本から参照できる`, () => {
  for (const current of variants('earth-volcano')) {
    const result = scene.trace(current, { widthPx: width, compact: width < 420 });
    for (const token of ['label:rock', 'point:rock']) {
      const resolved = explain.resolve(token, current, result, []);
      assert.deepEqual(resolved.items.map(item => item.ref.key).sort(), ['cooling', 'rock']);
    }
    for (const step of scripts.BOARDS[current.kind]) for (const token of step.draw)
      assert.ok(explain.resolve(token, current, result, []).items.length, token);
  }
});

test('地層: 全6通りの粒・堆積岩・読み出し・課題と引き出し線の位置', () => {
  const rows = { gravel: ['れき', '岸の近く', '2 mm 以上', 'れき岩'], sand: ['砂', '岸から少しはなれた所', '約 0.06〜2 mm', '砂岩'], mud: ['泥', '沖の遠く', '約 0.06 mm 以下', '泥岩'] };
  for (const s of variants('earth-strata')) {
    const r = scene.trace(s), { grain, view } = s.options, [name, place, size, rockName] = rows[grain];
    assert.deepEqual(r.measures, { grain, view, place, size, rockName });
    assert.deepEqual(boards.readout(s.kind, r.measures, s).map(r => r.text), view === 'deposit' ? ['粒 ' + name, '積もる所 ' + place, '粒の大きさ ' + size] : ['粒 ' + name, '粒の大きさ ' + size, '堆積岩 ' + rockName]);
    assert.deepEqual(boards.get(s.kind).prompts.map(p => boards.checkPrompt(p, r.measures, s)), [grain === 'mud' && view === 'deposit', grain === 'gravel' && view === 'rock', grain === 'mud' && view === 'rock']);
    if (view === 'deposit') {
      assert.ok(r.picture.images[0].src.endsWith('deposit-' + grain + '.svg'));
      for (const [key, x, y] of [['river', 60, 128], ['sea', 560, 200], ['gravel', 238, 186], ['sand', 380, 262], ['mud', 525, 340]]) {
        const pin = r.picture.pins.find(p => p.key === key), tag = r.marks.find(m => m.key === key);
        assert.deepEqual(pin.to, { x: 20 + x * .875, y: y * .875 });
        assert.ok(tag.y < pin.to.y); assert.equal(tag.tone, key === grain ? 'green' : 'ink');
      }
    } else {
      assert.equal(r.marks.find(m => m.key === 'grain-name').text, name);
      assert.equal(r.marks.find(m => m.key === 'rock-name').text, rockName);
      assert.deepEqual(Object.values(r.picture.images[0].crop), { gravel: [0, 90, 213, 180], sand: [213, 90, 214, 180], mud: [427, 90, 213, 180] }[grain]);
      assert.deepEqual(Object.values(r.picture.images[1].crop), { gravel: [10, 70, 200, 260], sand: [210, 70, 210, 260], mud: [420, 70, 220, 260] }[grain]);
    }
  }
});

for (const id of Object.keys(scripts.BOARDS)) test(id + ': 全配置で画像・文字は盤内、全課題に達成配置、初期は未達成、全drawが解決', () => {
  const b = boards.get(id), initial = scene.trace(b.scene);
  assert.ok(b.prompts.every(p => !boards.checkPrompt(p, initial.measures, b.scene)));
  for (const p of b.prompts) assert.ok(variants(id).some(s => boards.checkPrompt(p, scene.trace(s).measures, s)));
  for (const step of scripts.BOARDS[id]) for (const token of step.draw) assert.ok(explain.resolve(token, b.scene, initial, scene.handles(b.scene)).items.length, token);
  for (const s of variants(id)) {
    const r = scene.trace(s);
    for (const mark of r.marks) assert.ok(mark.x >= 0 && mark.x <= 600 && mark.y >= 0 && mark.y <= 420);
    for (const img of r.picture?.images || []) {
      assert.ok(img.x >= 0 && img.y >= 0 && img.x + img.width <= 600 && img.y + img.height <= 420);
      if (img.crop) assert.ok(img.crop.x >= 0 && img.crop.y >= 0 && img.crop.x + img.crop.width <= 640 && img.crop.y + img.crop.height <= 480);
      assert.ok(fs.statSync(path.join(__dirname, '..', img.src)).size > 0);
    }
  }
});
