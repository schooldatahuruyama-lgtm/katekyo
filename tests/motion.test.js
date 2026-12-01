// 運動の全配置、整数計算、作図、操作、不正入力、課題を独立した期待値で検査する。
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const motion = require('../js/motion.js');
const scene = require('../js/scene.js');
const boards = require('../js/boards.js');
const explain = require('../js/explain.js');
const scripts = require('../content/scripts-motion3.js');
const view = require('../js/view-math.js');
const ids = Object.keys(scripts.BOARDS);
const close = (a, b, tolerance = 1e-7) => assert.ok(Math.abs(a - b) <= tolerance, a + ' / ' + b);
const vectors = (x, y) => Array.from({ length: (x + 1) * (y + 1) }, (_, i) => ({ dx: Math.floor(i / (y + 1)), dy: i % (y + 1) })).slice(1);
const expectedN = v => !v.dx || !v.dy ? v.dx + v.dy : [[3,4,5],[4,3,5],[6,8,10],[8,6,10]].find(([x,y]) => v.dx === x && v.dy === y)?.[2] ?? null;

test('運動の表示調整は計算・元のシーン・力の長さを変えず、重ねて適用しても変わらない', () => {
  for (const id of ids) for (const current of variants(id)) for (const width of [419, 420, 560, 1240]) {
    const before = structuredClone(current), result = scene.trace(current, { widthPx: width });
    const measures = structuredClone(result.measures), lines = structuredClone(result.matter.lines);
    view.layoutMotion(result, view.sizes(width));
    assert.deepEqual(result.measures, measures); assert.deepEqual(current, before);
    result.matter.lines.forEach((line, i) => {
      assert.equal(line.key, lines[i].key); assert.equal(line.color, lines[i].color);
      close(line.to.x - line.from.x, lines[i].to.x - lines[i].from.x);
      close(line.to.y - line.from.y, lines[i].to.y - lines[i].from.y);
    });
    const displayed = structuredClone(result);
    view.layoutMotion(result, view.sizes(width)); assert.deepEqual(result, displayed);
  }
});

test('運動の凡例は矢印がない・色が不明な場合に印を付けず黒い文字にする', () => {
  for (const id of ['motion-slope', 'motion-work']) for (const missing of [true, false]) {
    const result = scene.trace(boards.get(id).scene, { widthPx: 420 });
    if (missing) result.matter.lines = result.matter.lines.filter(l => l.key !== 'gravity');
    else result.matter.lines.find(l => l.key === 'gravity').color = 'unknown';
    view.layoutMotion(result, view.sizes(420));
    assert.equal(result.matter.labels.gravity.legendColor, undefined);
    assert.equal(result.matter.labels.gravity.color, 'text');
    assert.equal(result.matter.labels.gravity.x, 10 * 600 / 420);
  }
});
test('純粋関数も不正値にnullを返し、整数の組だけをNで表示する', () => {
  for (const v of [undefined, null, NaN, Infinity, '4', {}, { dx: 0, dy: 0 }, { dx: '4', dy: 3 }, { dx: .5, dy: 3 }, { dx: -1, dy: 3 }]) {
    assert.equal(motion.newtons(v), null); assert.equal(motion.direction(v), null); assert.equal(motion.magnitude(v), null);
  }
  assert.equal(motion.magnitude({ dx: 6, dy: 8 }), '10 N');
  for (const v of [undefined, null, NaN, Infinity, '4', -1, .5]) assert.equal(motion.tenthsText(v), null);
});
function variants(id) {
  if (id === 'motion-compose') return [
    ...vectors(5, 3).flatMap(a => vectors(5, 3).map(b => { const s = boards.get(id).scene; Object.assign(s.elements[0], a); Object.assign(s.elements[1], b); return s; })),
    ...vectors(10, 6).map(f => { const s = scene.setOption(boards.get(id).scene, 'view', 'decompose'); Object.assign(s.elements[2], f); return s; }),
  ];
  if (id === 'motion-energy') return ['10','15','20'].flatMap(start => motion.positions(start).map(v => { const s = boards.get(id).scene; s.options.start = start; Object.assign(s.elements[0], v); return s; }));
  return boards.get(id).controls.reduce((all, c) => all.flatMap(o => c.choices.map(v => ({ ...o, [c.key]: v.value }))), [{}]).map(options => ({ ...boards.get(id).scene, options }));
}
for (const id of ids) test(id + ': 全配置の計算・作図・読み出し・12課題', () => {
  const goals = new Set(), board = boards.get(id);
  assert.ok(board.prompts.every(p => !boards.checkPrompt(p, scene.trace(board.scene).measures, board.scene)));
  assert.equal(variants(id).length, { 'motion-compose': 605, 'motion-slope': 3, 'motion-work': 9, 'motion-energy': 21 }[id]);
  for (const s of variants(id)) {
    const r = scene.trace(s), m = r.measures, p = r.matter;
    assert.deepEqual(scene.validateScene(s), []); assert.deepEqual(r.notes, []);
    const readout = boards.readout(id, m, s); assert.equal(readout.length, 3);
    assert.deepEqual(boards.readout(id, { ...m, [Object.keys(m)[0]]: null }, s), []);
    board.prompts.forEach((goal, i) => { if (boards.checkPrompt(goal, m, s)) goals.add(i); });
    const line = key => p.lines.find(l => l.key === key), length = l => Math.hypot(l.to.x - l.from.x, l.to.y - l.from.y);
    if (id === 'motion-compose') {
      const [a, b, f] = s.elements, sum = { dx: a.dx + b.dx, dy: a.dy + b.dy };
      assert.deepEqual(m.resultant, sum);
      for (const [key, v] of Object.entries({ a, b, f, resultant: sum })) {
        assert.equal(m.newtons[key], expectedN(v));
        assert.equal(m.texts[key], expectedN(v) === null ? '右へ ' + v.dx + '・上へ ' + v.dy + ' 目もり' : expectedN(v) + ' N');
      }
      if (m.view === 'compose') {
        const same = a.dx * b.dy === a.dy * b.dx;
        close(line('resultant').to.x - line('resultant').from.x, sum.dx * p.grid.cell);
        close(line('resultant').from.y - line('resultant').to.y, sum.dy * p.grid.cell);
        const dashed = p.lines.filter(l => l.dashed);
        assert.equal(dashed.length, same ? 0 : 2);
        if (!same) dashed.forEach(l => { close(l.to.x, line('resultant').to.x, .5); close(l.to.y, line('resultant').to.y, .5); });
        else {
          assert.equal(p.labels.rule.text, '同じ向きの力は、たし合わせる');
          const origins = ['a','b','resultant'].map(k => line(k).from);
          for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) assert.ok(Math.hypot(origins[i].x - origins[j].x, origins[i].y - origins[j].y) >= 18);
        }
        assert.deepEqual(p.handles.map(h => h.elementId), ['a','b']);
      } else {
        assert.equal(m.newtons.fx, f.dx); assert.equal(m.newtons.fy, f.dy);
        assert.equal(!!line('fx'), f.dx > 0); assert.equal(!!line('fy'), f.dy > 0);
        if (f.dx && f.dy) {
          close(line('fx').to.x, line('f').to.x); close(line('fy').to.y, line('f').to.y);
          for (const l of p.lines.filter(l => l.dashed)) { close(l.to.x, line('f').to.x); close(l.to.y, line('f').to.y); }
        } else assert.equal(m.texts[f.dx ? 'fy' : 'fx'], '0 N');
        assert.deepEqual(p.handles.map(h => h.elementId), ['f']);
      }
      assert.ok(readout.every(row => !/NaN|undefined/.test(row.text)));
    } else if (id === 'motion-slope') {
      const expected = { '10': [17,98,[9,26,43,60,77]], '20': [34,94,[17,51,85,119,153]], '30': [50,87,[25,75,125,175,225]] }[m.angle];
      assert.deepEqual([m.parallelTenths,m.normalTenths,m.tapesTenths], expected);
      close(m.stepTenths, expected[0]);
      const sl = line('slope'), parallel = line('parallel'), normal = line('normal'), gravity = line('gravity');
      close(Math.atan2(sl.to.y-sl.from.y, sl.to.x-sl.from.x)*180/Math.PI, Number(m.angle), .5);
      close(length(parallel)/(m.parallelTenths/10), 10); close(length(normal)/(m.normalTenths/10), 10); close(length(gravity)/10, 10);
      close(parallel.to.x + normal.to.x - parallel.from.x, gravity.to.x, 1);
      close(parallel.to.y + normal.to.y - parallel.from.y, gravity.to.y, 1);
      close((parallel.to.x-parallel.from.x)*(normal.to.x-normal.from.x)+(parallel.to.y-parallel.from.y)*(normal.to.y-normal.from.y), 0);
      assert.ok(parallel.to.x > parallel.from.x && parallel.to.y > parallel.from.y && normal.to.x < normal.from.x && normal.to.y > normal.from.y);
      m.tapesTenths.forEach((n, i) => { close(p.rectangles.find(v => v.key === 'tape-'+i).height/n, 210/250); assert.equal(p.labels['tape-'+i].text, (n/10).toFixed(1)); });
    } else if (id === 'motion-work') {
      assert.equal(m.force, m.method === 'direct' ? 20 : 10); assert.equal(m.distance, m.method === 'direct' ? 1 : 2);
      assert.equal(m.work, 20); assert.equal(m.power, 20 / Number(m.seconds));
      const area = p.rectangles.find(v => v.key === 'area'), dashed = p.polylines.find(v => v.key === 'direct');
      close(area.width*area.height, 234*90);
      close(dashed.points[2].x-dashed.points[1].x, m.method === 'direct' ? 234 : 117);
      close(dashed.points[0].y-dashed.points[1].y, m.method === 'direct' ? 90 : 180);
      close(length(line('force'))/m.force, length(line('gravity'))/20);
    } else {
      assert.equal(m.pe, m.height/5); assert.equal(m.total, Number(m.start)/5); assert.equal(m.ke, m.total-m.pe);
      assert.equal(m.speedText, !m.ke ? '止まっている' : !m.pe ? 'いちばん速い' : m.ke*2 >= m.total ? '速い' : 'おそい');
      const bob = p.points.find(v=>v.key === 'bob'); close(Math.hypot(bob.x-p.pivot.x,bob.y-p.pivot.y),p.radius,.5);
      close(p.base-bob.y,m.height/60*p.radius);
      close(line('x-axis').from.y - line('sum').from.y, m.total * 30);
      for (const key of ['pe','ke']) { const bar = p.rectangles.find(v=>v.key === key); assert.equal(!!bar,m[key]>0); if (bar) close(bar.height, m[key]*30); }
    }
  }
  assert.equal(goals.size, 3);
});

for (const id of ids) test(id + ': 不正なシーンを修復せず理由付きで拒否する', () => {
  const base = boards.get(id).scene;
  const bad = s => { assert.ok(scene.validateScene(s).length); const r = scene.trace(s); assert.equal(r.notes[0], 'この図は表示できません'); assert.ok(r.notes[1]); assert.deepEqual(scene.handles(s), []); };
  for (const options of [undefined,null,[],{}, {...base.options, unknown:1}]) bad({...base, options});
  for (const elements of [undefined,null,[],[null],[...base.elements,base.elements[0]]]) bad({...base,elements});
  for (const key of Object.keys(base.options)) for (const value of [null,NaN,Infinity,1,{},[],true,'25','3','lever','30','__proto__']) {
    if (boards.get(id).controls.find(c=>c.key===key).choices.some(c=>c.value===value)) continue;
    bad({...base,options:{...base.options,[key]:value}}); assert.equal(scene.setOption(base,key,value),base);
  }
  if (id === 'motion-compose') {
    for (const index of [0,1,2]) for (const key of ['dx','dy']) for (const value of ['4',.5,NaN,Infinity,null,-1,100]) {
      const s = structuredClone(base); s.elements[index][key]=value; bad(s);
    }
    for (const [index,key,value] of [[0,'dx',6],[1,'dy',4],[2,'dy',7]]) { const s=structuredClone(base); s.elements[index][key]=value; bad(s); }
    for (const i of [0,1,2]) { const s=structuredClone(base); Object.assign(s.elements[i],{dx:0,dy:0}); bad(s); }
    const duplicate=structuredClone(base); duplicate.elements[1].id='a'; bad(duplicate);
  }
  if (id === 'motion-energy') for (const [side,height] of [['bottom',5],['left',0],['left',25],['right',7],['left','5'],['left',NaN],['left',Infinity],['left',null],['bad',5],['left',-5],['left',.5]]) {
    const s=structuredClone(base); Object.assign(s.elements[0],{side,height}); bad(s);
  }
  if (id === 'motion-energy') { const s=structuredClone(base); s.options.start='10';s.elements[0].height=15;bad(s); }
});

test('力のつまみ: 全配置のキーと最近傍、巨大座標、NaN、切替リセット', () => {
  for (const s of variants('motion-compose')) {
    const p = scene.trace(s).matter;
    for (const h of p.handles) {
      const e=s.elements.find(e=>e.id===h.elementId), maxX=e.id==='f'?10:5,maxY=e.id==='f'?6:3;
      for (const [key,dx,dy] of [['ArrowRight',1,0],['ArrowLeft',-1,0],['ArrowUp',0,1],['ArrowDown',0,-1]]) {
        const next=scene.stepHandle(s,e.id,'tip',key), v=next.elements.find(v=>v.id===e.id);
        if (motion.vector({dx:e.dx+dx,dy:e.dy+dy},maxX,maxY)) assert.deepEqual([v.dx,v.dy],[e.dx+dx,e.dy+dy]); else assert.equal(next,s);
      }
      for (const [x,y] of [[-.2,.3],[2.4,1.6],[-1000,-1],[-1,-1000],[-1e300,-1e300],[1e300,1e300],[0,0]]) {
        const next=scene.moveElement(s,e.id,'tip',{x:h.x+(x-e.dx)*p.grid.cell,y:h.y-(y-e.dy)*p.grid.cell}),v=next.elements.find(v=>v.id===e.id);
        const scale=Math.max(1,Math.abs(x),Math.abs(y)), score=v=>(v.dx*v.dx+v.dy*v.dy)/scale-2*(v.dx*(x/scale)+v.dy*(y/scale));
        close(score(v),Math.min(...vectors(maxX,maxY).map(score)));
      }
      assert.equal(scene.moveElement(s,e.id,'tip',{x:NaN,y:10}),s);
    }
    const reset=scene.setOption(s,'view',s.options.view==='compose'?'decompose':'compose');
    assert.deepEqual(reset.elements,boards.get('motion-compose').scene.elements);
  }
  const b=boards.get('motion-compose'), s=b.scene; Object.assign(s.elements[0],{dx:2,dy:2});Object.assign(s.elements[1],{dx:1,dy:2});
  assert.equal(boards.checkPrompt(b.prompts[1],scene.trace(s).measures,s),true);
});
test('ふりこのつまみ: 全21位置の最近傍、隣のキー、端、開始高さ', () => {
  for (const s of variants('motion-energy')) {
    const p=scene.trace(s).matter,index=p.positions.findIndex(v=>v.side===s.elements[0].side&&v.height===s.elements[0].height);
    for (const [key,delta] of [['ArrowLeft',-1],['ArrowRight',1]]) {
      const next=scene.stepHandle(s,'bob','position',key),v=p.positions[Math.max(0,Math.min(p.positions.length-1,index+delta))];
      assert.deepEqual([next.elements[0].side,next.elements[0].height],[v.side,v.height]);
    }
    for (const target of p.positions) {
      const next=scene.moveElement(s,'bob','position',{x:target.x+1,y:target.y+1});
      assert.deepEqual([next.elements[0].side,next.elements[0].height],[target.side,target.height]);
    }
    assert.equal(scene.moveElement(s,'bob','position',{x:NaN,y:0}),s);
    assert.equal(scene.stepHandle(s,'bob','position','ArrowUp'),s);
    for (const start of ['10','15','20'].filter(v=>v!==s.options.start)) {
      const next=scene.setOption(s,'start',start);assert.deepEqual([next.elements[0].side,next.elements[0].height],['left',Number(start)]);
    }
  }
});
test('全台本の draw は幅なし・指定8幅で項目に解ける', () => {
  for (const id of ids) for (const widthPx of [undefined,279,335,419,420,424,599,700,1100]) {
    const s=boards.get(id).scene,r=scene.trace(s,{widthPx});
    for (const step of scripts.BOARDS[id]) for (const token of step.draw) assert.ok(explain.resolve(token,s,r,scene.handles(s)).items.length,id+'/'+widthPx+'/'+token);
  }
});
