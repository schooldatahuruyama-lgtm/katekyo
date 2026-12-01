// 6 つの盤と先生の台本の用語・長さ・描画指定を確かめる。
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const scripts = require('../content/scripts-light.js');
const boards = require('../js/boards.js');
const explain = require('../js/explain.js');
const config = require('../js/config.js');
const soundScripts = require('../content/scripts-sound.js');
const forceScripts = require('../content/scripts-force.js');
const allScripts = { ...scripts.BOARDS, ...soundScripts.BOARDS, ...forceScripts.BOARDS, ...require('../content/scripts-bio1.js').BOARDS, ...require('../content/scripts-matter1.js').BOARDS, ...require('../content/scripts-earth1.js').BOARDS, ...require('../content/scripts-chem2.js').BOARDS, ...require('../content/scripts-elec2.js').BOARDS, ...require('../content/scripts-weather2.js').BOARDS, ...require('../content/scripts-bio2.js').BOARDS, ...require('../content/scripts-ion3.js').BOARDS, ...require('../content/scripts-life3.js').BOARDS, ...require('../content/scripts-motion3.js').BOARDS, ...require('../content/scripts-space3.js').BOARDS, ...require('../content/scripts-eco3.js').BOARDS };
const scene = require('../js/scene.js');

test('光・音・力・生物・物質・大地・化学・電流・気象・イオン・運動・宇宙の56の盤と6体の先生がそろい、基本の台本はE', () => {
  assert.deepEqual(Object.keys(allScripts), boards.list().map(b => b.id));
  assert.deepEqual(scripts.TEACHERS.map(t => t.id), ['A', 'B', 'C', 'D', 'E', 'F']);
  assert.equal(scripts.DEFAULT_TEACHER, 'E');
  assert.equal(soundScripts.TEACHERS, scripts.TEACHERS);
  assert.equal(soundScripts.DEFAULT_TEACHER, 'E');
  assert.equal(forceScripts.TEACHERS, scripts.TEACHERS);
  assert.equal(forceScripts.DEFAULT_TEACHER, 'E');
});

for (const [id, steps] of Object.entries(allScripts)) {
  test(`${id}: 全手に6体の文があり、同じ用語が同じ数で75文字以内`, () => {
    assert.ok(steps.length > 0);
    for (const { id: teacher } of scripts.TEACHERS) assert.equal(steps.filter(step => typeof step.lines[teacher] === 'string').length, steps.length);
    steps.forEach((step, index) => {
      assert.deepEqual(Object.keys(step.lines).sort(), ['A', 'B', 'C', 'D', 'E', 'F']);
      const terms = text => (text.match(/「[^」]+」/g) || []).sort();
      for (const [teacher, text] of Object.entries(step.lines)) {
        assert.equal(typeof text, 'string');
        assert.ok(text.length > 0 && Array.from(text).length <= config.explain.maxTextLength, `${id} ${index} ${teacher}`);
        assert.deepEqual(terms(text), terms(step.lines.E), `${id} ${index} ${teacher}`);
      }
      assert.ok(step.draw.length > 0);
      for (const token of step.draw) {
        assert.ok(explain.parseDraw(token), token);
        const current = boards.get(id).scene;
        assert.ok(explain.resolve(token, current, scene.trace(current), scene.handles(current)).items.length, token);
      }
    });
  });
}
