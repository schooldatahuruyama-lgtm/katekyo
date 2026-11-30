// 中3生命の全50通りを、指示書から独立した期待値で確かめる。
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const boards = require('../js/boards.js');
const scene = require('../js/scene.js');
const choices = {
  'life-division': { stage: ['s1', 's2', 's3', 's4', 's5'] },
  'life-reproduction': { way: ['sexual', 'asexual'], stage: ['egg', 'two', 'four', 'many', 'tadpole'], example: ['division', 'budding', 'vegetative'] },
  'life-heredity': { p1: ['AA', 'Aa', 'aa'], p2: ['AA', 'Aa', 'aa'] },
  'life-generations': { generation: ['parent', 'child', 'grand'], show: ['traits', 'genes'] },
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
for (const [id, count] of [['life-division', 5], ['life-reproduction', 30], ['life-heredity', 9], ['life-generations', 6]]) {
  test(`${id}: 全${count}通り・指定6幅の図は有限で盤内、シーンを変更しない`, () => {
    const cases = variants(id); assert.equal(cases.length, count);
    for (const current of cases) for (const widthPx of [279, 335, 419, 420, 700, 1100]) {
      const before = structuredClone(current), r = scene.trace(current, { compact: widthPx < 420, widthPx }), p = r.picture;
      assert.deepEqual(scene.validateScene(current), []); assert.equal(p.kind, id);
      assert.equal(r.sound, null); assert.equal(r.force, null); assert.ok(p.description);
      for (const mark of r.marks) inside(mark.x, mark.y);
      for (const img of p.images) { inside(img.x, img.y); inside(img.x + img.width, img.y + img.height); }
      for (const ring of p.rings) { inside(ring.cx - ring.rx, ring.cy - ring.ry); inside(ring.cx + ring.rx, ring.cy + ring.ry); }
      for (const pin of p.pins) { inside(pin.from.x, pin.from.y); inside(pin.to.x, pin.to.y); }
      assert.equal(new Set(r.marks.map(m => m.key)).size, r.marks.length);
      assert.deepEqual(scene.handles(current), []); assert.deepEqual(current, before);
      assert.doesNotMatch(JSON.stringify(r), /NaN|Infinity|undefined/);
    }
  });
  test(`${id}: 不正値・型・欠落・部品不足・重複idを補正せず理由を返す`, () => {
    const bad = [];
    for (const key of Object.keys(choices[id])) for (const value of ['unknown', 'aA', 1, null, [], {}, true, undefined]) {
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
    }
  });
}

test('分裂5段階: 名前・細胞・指す点・輪・値・3課題が一致', () => {
  const names = ['① 分裂の前', '② 染色体が現れる', '③ 中央にならぶ', '④ 両はしに分かれる', '⑤ 2 つの細胞になる'];
  const states = ['染色体が複製される（まだ見えない）', 'ひものような染色体が見えてくる', '染色体が細胞の中央にならぶ',
    '染色体が分かれて、両はしへ動く', 'しきりができて、2 つの細胞になる'];
  const points = [[300, 72], [346, 364], [294, 216], [374, 132], [374, 284]];
  variants('life-division').forEach((s, i) => {
    const cells = i === 4 ? 2 : 1;
    const r = check(s, ['段階 ' + names[i], 'ようす ' + states[i], '細胞の数 ' + cells + ' 個'], [i === 2, i === 3, i === 4]);
    assert.deepEqual(r.measures, { stage: 's' + (i + 1), order: i + 1, cells });
    assert.deepEqual(r.picture.tags.map(t => t.text), names);
    assert.deepEqual(r.picture.tags.filter(t => t.tone === 'green').map(t => t.key), [s.options.stage]);
    assert.deepEqual(r.picture.pins.map(p => p.to), points.map(([x, y]) => ({ x: 20 + x * .875, y: y * .875 })));
    assert.deepEqual(r.picture.rings, [{ key: s.options.stage, cx: 20 + points[i][0] * .875, cy: points[i][1] * .875, rx: 43.75, ry: 43.75, tone: 'green' }]);
  });
});

test('分裂5段階・指定6幅: 題と凡例は常に盤の下で、題が先頭になる', () => {
  const expected = [
    { key: 'title', text: '体細胞分裂: ① → ② → ③ → ④ → ⑤ の順に進む', tone: 'ink' },
    { key: 'legend', text: '緑の輪 ＝ えらんだ段階の細胞', tone: 'gray' },
  ];
  for (const widthPx of [279, 335, 419, 420, 700, 1100]) for (const current of variants('life-division')) {
    const r = scene.trace(current, { compact: widthPx < 420, widthPx });
    assert.deepEqual(r.picture.below.slice(0, 2), expected);
    for (const row of expected) {
      assert.equal(r.picture.below.filter(m => m.key === row.key).length, 1);
      assert.ok(![...r.picture.tags, ...r.picture.texts].some(m => m.key === row.key));
      assert.equal(r.marks.find(m => m.key === row.key).text, row.text);
    }
  }
});

test('生殖30通り: 保存中の無効値は図・値に影響せず、課題と選んだ例が一致', () => {
  const names = { egg: '受精卵', two: '2 細胞', four: '4 細胞', many: '多くの細胞', tadpole: 'おたまじゃくし',
    division: 'ゾウリムシ（分裂）', budding: 'ヒドラ（出芽）', vegetative: 'ジャガイモ（栄養生殖）' };
  const points = { egg: [104, 110], two: [316, 110], four: [534, 110], many: [168, 350], tadpole: [462, 350],
    division: [110, 165], budding: [315, 160], vegetative: [530, 190] };
  for (const s of variants('life-reproduction')) {
    const o = s.options, sexual = o.way === 'sexual', spot = sexual ? o.stage : o.example;
    const r = check(s, ['ふえ方 ' + (sexual ? '有性生殖' : '無性生殖'), (sexual ? '見ている所 ' : '見ている例 ') + names[spot],
      '子の遺伝子 ' + (sexual ? '両親から半分ずつ受けつぐ（親と同じとはかぎらない）' : '親とまったく同じ')],
    [sexual && spot === 'tadpole', !sexual, !sexual && spot === 'budding']);
    assert.deepEqual(r.measures, { way: o.way, spot, genes: sexual ? 'half-from-each' : 'same-as-parent' });
    assert.deepEqual(r.picture.rings, [{ key: spot, cx: 20 + points[spot][0] * .875, cy: points[spot][1] * .875, rx: 78.75, ry: 78.75, tone: 'green' }]);
    assert.deepEqual(r.picture.tags.filter(t => t.tone === 'green').map(t => t.key), [spot]);
    const other = structuredClone(s); other.options[sexual ? 'example' : 'stage'] = sexual ? 'vegetative' : 'tadpole';
    assert.deepEqual(scene.trace(other), r);
    const board = boards.get(s.kind); board.scene = s;
    const disabled = board.controls.find(c => !c.enabled);
    assert.equal(disabled.key, sexual ? 'example' : 'stage');
    assert.equal(disabled.reason, sexual ? '有性生殖を見ています' : '無性生殖を見ています');
    for (const c of disabled.choices) assert.equal(scene.setOption(s, disabled.key, c.value), s);
  }
});

test('遺伝9通り: 各ますの遺伝子・形質・数・比、親の入れ替えと課題が一致', () => {
  const expected = { 'AA:AA': [4, 0, 0], 'AA:Aa': [2, 2, 0], 'AA:aa': [0, 4, 0],
    'Aa:AA': [2, 2, 0], 'Aa:Aa': [1, 2, 1], 'Aa:aa': [0, 2, 2],
    'aa:AA': [0, 4, 0], 'aa:Aa': [0, 2, 2], 'aa:aa': [0, 0, 4] };
  for (const s of variants('life-heredity')) {
    const { p1, p2 } = s.options, [AA, Aa, aa] = expected[p1 + ':' + p2], round = AA + Aa;
    const ratio = round === 4 ? 'すべて丸' : round === 0 ? 'すべてしわ' : round === 3 ? '丸：しわ ＝ 3：1' : '丸：しわ ＝ 1：1';
    const r = check(s, [`子の遺伝子の組 AA ${AA}・Aa ${Aa}・aa ${aa}`, ratio],
      [p1 === 'Aa' && p2 === 'Aa', p1 === 'AA' && p2 === 'aa' || p1 === 'aa' && p2 === 'AA', aa === 4]);
    assert.deepEqual(r.measures, { p1, p2, counts: { AA, Aa, aa }, round, wrinkled: aa });
    const mark = key => r.marks.find(m => m.key === key);
    assert.equal(mark('parents').text, `親 1: ${p1}（${p1 === 'aa' ? 'しわ' : '丸'}）／親 2: ${p2}（${p2 === 'aa' ? 'しわ' : '丸'}）`);
    assert.deepEqual(r.marks.filter(m => m.key.startsWith('gametes-')).map(m => m.text), [...p2, ...p1]);
    for (let row = 0; row < 2; row++) for (let col = 0; col < 2; col++) {
      const genes = p1[row] === p2[col] ? p1[row].repeat(2) : 'Aa';
      assert.equal(mark(`cells-${row}${col}-genes`).text, genes);
      assert.equal(mark(`cells-${row}${col}-trait`).text, genes === 'aa' ? 'しわ' : '丸');
      assert.equal(mark(`cells-${row}${col}-trait`).tone, genes === 'aa' ? 'orange' : 'green');
    }
    assert.equal(mark('summary').text, round === 0 || round === 4 ? '子: ' + ratio : `子: 丸 ${round}・しわ ${aa} → ${ratio}`);
    assert.deepEqual(scene.trace({ ...s, options: { p1: p2, p2: p1 } }).measures.counts, r.measures.counts);
    assert.deepEqual(r.picture.images.slice(1).map(i => i.crop), [{ x: 20, y: 50, width: 280, height: 235 }, { x: 340, y: 50, width: 280, height: 235 }]);
  }
});

test('世代6通り: traitsは図と値にAA・Aa・aaを出さず、全世代を残し選んだ世代を強調', () => {
  const values = { parent: ['親', 'AA と aa', '丸としわ', 1, 1], child: ['子', 'すべて Aa', 'すべて丸', 1, 0], grand: ['孫', 'AA：Aa：aa ＝ 1：2：1', '丸：しわ ＝ 3：1', 3, 1] };
  for (const s of variants('life-generations')) {
    const { generation, show } = s.options, v = values[generation];
    const expected = ['世代 ' + v[0], '遺伝子の組 ' + (show === 'genes' ? v[1] : '（表示を『遺伝子の組も』にすると出ます）'), '形質 ' + v[2]];
    const r = check(s, expected, [generation === 'grand', generation === 'parent' && show === 'genes', generation === 'grand' && show === 'traits']);
    assert.deepEqual(r.measures, { generation, show, round: v[3], wrinkled: v[4], genes: v[1] });
    assert.deepEqual(r.picture.tags.map(m => m.key), ['parents-round', 'parents-wrinkled', 'child', 'grand']);
    assert.deepEqual(r.picture.tags.filter(m => m.emphasis).map(m => m.key), generation === 'parent' ? ['parents-round', 'parents-wrinkled'] : [generation]);
    if (show === 'traits') assert.doesNotMatch(r.marks.map(m => m.text).join('') + expected.join(''), /AA|Aa|aa/);
    assert.deepEqual(r.picture.images[0].crop, { x: 0, y: 30, width: 640, height: 280 });
  }
});

test('生命12課題は初期配置で未達成、全課題がクリック可能な操作で達成できる', () => {
  let count = 0;
  for (const id of Object.keys(choices)) {
    const board = boards.get(id);
    for (const prompt of board.prompts) {
      count++; assert.equal(boards.checkPrompt(prompt, scene.trace(board.scene).measures, board.scene), false);
      assert.ok(variants(id).some(target => {
        let s = board.scene;
        if (id === 'life-reproduction') {
          s = scene.setOption(s, 'stage', target.options.stage);
          s = scene.setOption(s, 'way', 'asexual');
          s = scene.setOption(s, 'example', target.options.example);
        }
        for (const [key, value] of Object.entries(target.options)) s = scene.setOption(s, key, value);
        return boards.checkPrompt(prompt, scene.trace(s).measures, s);
      }), prompt.id);
    }
  }
  assert.equal(count, 12);
});
