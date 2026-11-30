// 自然と人間の全13通りを、指示書の期待値と照合する。
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const boards = require('../js/boards.js');
const scene = require('../js/scene.js');
const explain = require('../js/explain.js');
const choices = {
  'eco-pyramid': { event: ['herb', 'carn'], stage: ['s1', 's2', 's3', 's4'] },
  'eco-carbon': { mode: ['photosynthesis', 'respiration', 'eat', 'decompose', 'all'] },
};
function variants(id) {
  return Object.entries(choices[id]).reduce((all, [key, values]) => all.flatMap(o => values.map(value => ({ ...o, [key]: value }))), [{}])
    .map(options => ({ ...boards.get(id).scene, options }));
}
function inside(x, y) {
  assert.ok(Number.isFinite(x) && x >= 0 && x <= 600, String(x));
  assert.ok(Number.isFinite(y) && y >= 0 && y <= 420, String(y));
}
function check(current, expected, prompts) {
  const r = scene.trace(current), board = boards.get(current.kind);
  assert.deepEqual(boards.readout(current.kind, r.measures, current).map(row => row.text), expected);
  assert.deepEqual(board.prompts.map(p => boards.checkPrompt(p, r.measures, current)), prompts);
  return r;
}
for (const [id, count] of [['eco-pyramid', 8], ['eco-carbon', 5]]) {
  test(`${id}: 全${count}通り・指定6幅の図は有限で盤内、シーンを変更しない`, () => {
    const cases = variants(id); assert.equal(cases.length, count);
    for (const current of cases) for (const widthPx of [279, 335, 419, 420, 700, 1100]) {
      const before = structuredClone(current), r = scene.trace(current, { compact: widthPx < 420, widthPx }), p = r.picture;
      assert.deepEqual(scene.validateScene(current), []); assert.equal(p.kind, id);
      assert.equal(r.sound, null); assert.equal(r.force, null); assert.ok(p.description);
      for (const mark of r.marks) inside(mark.x, mark.y);
      for (const img of p.images) { inside(img.x, img.y); inside(img.x + img.width, img.y + img.height); }
      assert.equal(new Set(r.marks.map(m => m.key)).size, r.marks.length);
      assert.deepEqual(scene.handles(current), []); assert.deepEqual(current, before);
      assert.doesNotMatch(JSON.stringify(r), /NaN|Infinity|undefined/);
    }
  });
  test(`${id}: 不正値・型・欠落・部品不足・重複idを補正せず理由を返す`, () => {
    const bad = [];
    for (const key of Object.keys(choices[id])) for (const value of ['unknown', 1, null, [], {}, true, undefined]) {
      const s = boards.get(id).scene; s.options[key] = value; bad.push(s);
    }
    for (const options of [undefined, null, [], 1, {}, 'invalid']) bad.push({ ...boards.get(id).scene, options });
    for (const elements of [[], null, {}, [null], [{ id: 'picture', type: 'picture' }, { id: 'picture', type: 'picture' }],
      [{ id: 'picture', type: 'source', x: 20, y: 20 }]]) bad.push({ ...boards.get(id).scene, elements });
    const missing = boards.get(id).scene; delete missing.options; bad.push(missing);
    const extra = boards.get(id).scene; extra.options.extra = true; bad.push(extra);
    for (const s of bad) {
      const before = structuredClone(s); let r;
      assert.doesNotThrow(() => { r = scene.trace(s); });
      assert.ok(scene.validateScene(s).length); assert.equal(r.picture, null);
      assert.match(r.notes.join(' '), /この図は表示できません/); assert.ok(r.notes.length > 1);
      assert.deepEqual(s, before);
      const b = boards.get(id); b.scene = s; assert.deepEqual(b.controls, []);
      assert.deepEqual(boards.readout(id, r.measures, s), []);
      assert.ok(b.prompts.every(p => !boards.checkPrompt(p, r.measures, s)));
      for (const key of Object.keys(choices[id])) assert.equal(scene.setOption(s, key, choices[id][key][0]), s);
    }
  });
}

test('数量8通り: 数量・段階の文・画像・増減・値・課題が表と一致', () => {
  const expected = {
    herb: [[8, 6, 2, '草食動物がふえた'], [7, 6, 3, '植物がへり、肉食動物がふえた'],
      [7, 4, 3, '草食動物がへった'], [8, 5, 2, 'もとの数量にもどった']],
    carn: [[8, 5, 1, '肉食動物がへった'], [8, 6, 1, '草食動物がふえた'],
      [7, 6, 2, '植物がへり、肉食動物がふえた'], [8, 5, 2, 'もとの数量にもどった']],
  };
  for (const current of variants('eco-pyramid')) {
    const { event, stage } = current.options, i = Number(stage[1]) - 1;
    const values = expected[event][i].slice(0, 3), keys = ['plant', 'herb', 'carn'], names = ['植物', '草食動物', '肉食動物'];
    const changed = values.map((v, j) => v === [8, 5, 2][j] ? 'same' : v > [8, 5, 2][j] ? 'up' : 'down');
    const words = changed.map(c => ({ same: 'もと', up: 'ふえた', down: 'へった' }[c]));
    const r = check(current, values.map((v, j) => names[j] + ' ' + v + (changed[j] === 'same' ? '' : '（' + words[j] + '）')),
      [event === 'herb' && stage === 's2', stage === 's4', event === 'carn']);
    assert.deepEqual(r.measures, { event, stage, plant: values[0], herb: values[1], carn: values[2],
      changed: Object.fromEntries(keys.map((key, j) => [key, changed[j]])) });
    const mark = key => r.marks.find(m => m.key === key);
    assert.equal(mark('title').text, '段階 ' + (i + 1) + ': ' + expected[event][i][3]);
    keys.forEach((key, j) => {
      assert.equal(mark('bars-' + key + '-name').text, names[j]);
      assert.equal(mark('bars-' + key + '-value').text, values[j] + '（' + words[j] + '）');
      assert.equal(mark('bars-' + key + '-value').tone, { same: 'ink', up: 'red', down: 'blue' }[changed[j]]);
    });
    assert.deepEqual(r.picture.images, [
      { key: 'panel:1', src: `assets/images/eco3/pyramid-${event}-${i + 1}.svg`, x: 20, y: 0, width: 560, height: 420, crop: null, reveal: 'bars' },
      { key: 'panel:2', src: 'assets/images/eco3/nature-1-c1.jpg', x: 0, y: 8, width: 600, height: 150,
        crop: { x: 0, y: 150, width: 640, height: 160 } },
    ]);
    assert.deepEqual(r.picture.tags.map(m => [m.text, m.x, m.y]), [['イネ', 79, 180], ['バッタ', 229, 180], ['カエル', 379, 180], ['ヘビ', 525, 180]]);
    assert.deepEqual(r.marks.filter(m => m.key.startsWith('chain-arrow')).map(m => [m.text, m.x, m.y]), [['→', 150, 180], ['→', 304, 180], ['→', 452, 180]]);
    if (stage === 's4') assert.deepEqual(values, [8, 5, 2]);
  }
});

for (const widthPx of [279, 335, 419]) test(`数量8通り: ${widthPx}pxでは名前・数量・増減を盤の下の3行にまとめる`, () => {
  for (const current of variants('eco-pyramid')) {
    const r = scene.trace(current, { compact: true, widthPx });
    const rows = r.picture.below.filter(row => row.key.startsWith('bars-'));
    assert.equal(rows.length, 3);
    [['carn', '肉食動物'], ['herb', '草食動物'], ['plant', '植物']].forEach(([key, name], i) => {
      const change = r.measures.changed[key], valueKey = 'bars-' + key + '-value';
      const value = r.measures[key] + '（' + { same: 'もと', up: 'ふえた', down: 'へった' }[change] + '）';
      assert.equal(rows[i].key, valueKey);
      assert.equal(rows[i].text, name + ' ' + value);
      assert.equal(rows[i].tone, { same: 'ink', up: 'red', down: 'blue' }[change]);
      assert.equal(r.picture.texts.some(mark => mark.key === valueKey), false);
      assert.equal(r.marks.find(mark => mark.key === valueKey).text, value);
    });
  }
});

test('炭素5通り: 文・値・計測値・色・太字・画像と課題が表と一致', () => {
  const expected = {
    photosynthesis: ['光合成', '二酸化炭素をとり入れて、有機物をつくる', '大気', '生産者', 'to-organic', '無機物を、有機物に変える'],
    respiration: ['呼吸', '有機物を分解して、二酸化炭素を出す', '生産者・消費者・分解者', '大気', 'to-inorganic', '有機物を、無機物に変える'],
    eat: ['食べる', '有機物が、食べた生物へ移る', '生産者', '消費者', 'organic', '有機物のまま移る'],
    decompose: ['分解', '死がいやふんの有機物を、分解者がとり入れる', '生産者・消費者', '分解者', 'organic', '有機物のまま移る'],
    all: ['すべて', '炭素は、生物と大気の間をめぐる', '大気', '生物 → 大気', 'cycle', '有機物と無機物に形を変えてめぐる'],
  };
  for (const current of variants('eco-carbon')) {
    const { mode } = current.options, [name, title, from, to, form, change] = expected[mode];
    const r = check(current, ['はたらき ' + name, '炭素の動き ' + from + ' → ' + to, change],
      [mode === 'respiration', mode === 'decompose', mode === 'all']);
    assert.deepEqual(r.measures, { mode, from, to, form });
    assert.equal(r.marks.find(m => m.key === 'title').text, (mode === 'all' ? '炭素の循環' : name) + ': ' + title);
    assert.deepEqual(r.picture.images.map(img => img.src), [`assets/images/eco3/carbon-${mode}.svg`,
      'assets/images/eco3/nature-1-c1.jpg', 'assets/images/eco3/nature-1-c1.jpg', 'assets/images/eco3/nature-2-c1.jpg']);
    assert.deepEqual(r.picture.images.map(({ x, y, width, height }) => [x, y, width, height]),
      [[20, 0, 560, 420], [30, 130, 130, 110], [440, 130, 130, 110], [235, 290, 130, 96]]);
    assert.deepEqual(r.picture.images.map(img => img.crop), [null, { x: 10, y: 140, width: 150, height: 190 },
      { x: 330, y: 170, width: 150, height: 130 }, { x: 330, y: 6, width: 300, height: 190 }]);
    assert.deepEqual(r.picture.tags.map(m => [m.text, m.tone, m.x, m.y]), [
      ['生産者（植物）', 'green', 95, 262], ['消費者（動物）', 'red', 505, 262], ['分解者（菌類・細菌類）', 'orange', 300, 408],
    ]);
    const labels = r.marks.filter(m => ['photosynthesis', 'respiration', 'eat', 'decompose'].includes(m.key.split('-')[0]));
    assert.deepEqual(labels.map(m => [m.text, m.x, m.y]), [['光合成', 96, 100], ['呼吸', 236, 108], ['呼吸', 412, 108], ['呼吸', 520, 372],
      ['食べる', 300, 176], ['死がい・ふん', 140, 318], ['死がい・ふん', 420, 318]]);
    labels.forEach(m => {
      const key = m.key.split('-')[0], active = mode === 'all' || mode === key;
      assert.equal(m.tone, active ? ['photosynthesis', 'respiration'].includes(key) ? 'blue' : 'orange' : 'gray');
      assert.equal(m.bold, active);
    });
    assert.equal(r.marks.find(m => m.key === 'legend').text, '実線 ＝ 無機物（二酸化炭素）／破線 ＝ 有機物');
  }
});

test('自然6課題は初期配置で未達成、全課題が操作で達成でき、出来事の変更では段階1に戻す', () => {
  let count = 0;
  for (const id of Object.keys(choices)) {
    const board = boards.get(id);
    for (const prompt of board.prompts) {
      count++; assert.equal(boards.checkPrompt(prompt, scene.trace(board.scene).measures, board.scene), false);
      assert.ok(variants(id).some(target => {
        let s = board.scene;
        for (const [key, value] of Object.entries(target.options)) s = scene.setOption(s, key, value);
        return boards.checkPrompt(prompt, scene.trace(s).measures, s);
      }), prompt.id);
    }
  }
  assert.equal(count, 6);
  for (const s of variants('eco-pyramid')) {
    const next = scene.setOption(s, 'event', s.options.event === 'herb' ? 'carn' : 'herb');
    assert.equal(next.options.stage, 's1');
    assert.equal(scene.setOption(s, 'event', s.options.event), s);
  }
});

test('説明の参照: chainは7文字群・barsは6文字群、画像は指定の手でだけ現れる', () => {
  for (const id of Object.keys(choices)) for (const widthPx of [279, 700]) {
    const s = boards.get(id).scene, r = scene.trace(s, { compact: widthPx < 420, widthPx });
    const resolve = token => explain.resolve(token, s, r, []).items;
    const imageRefs = token => resolve(token).filter(item => item.ref.source === 'picture' && item.ref.key === 'images').map(item => item.ref.index);
    assert.deepEqual(imageRefs('image'), id === 'eco-pyramid' ? [1] : [1, 2, 3]);
    assert.deepEqual(imageRefs(id === 'eco-pyramid' ? 'label:bars' : 'label:air'), [0]);
    if (id === 'eco-pyramid') for (const [key, count] of [['chain', 7], ['bars', 6]]) {
      assert.equal(resolve('label:' + key).filter(i => i.type === 'text').length, count);
      assert.equal(resolve('point:' + key).length, count);
    }
    else assert.deepEqual(resolve('image').filter(i => i.type === 'text').map(i => i.ref.key), ['producer', 'consumer', 'decomposer']);
  }
});
