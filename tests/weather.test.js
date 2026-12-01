// 気象4盤の全175配置と境界値を、説明用の表・式から照合する。
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const weather = require('../js/weather.js');
const boards = require('../js/boards.js');
const scene = require('../js/scene.js');
const explain = require('../js/explain.js');
const scripts = require('../content/scripts-weather2.js');
const C = require('../js/config.js').weather;
const ids = Object.keys(scripts.BOARDS);
const widths = [279, 335, 419, 420, 700, 1100];
function variants(id) {
  const b = boards.get(id), options = b.controls.reduce((all, c) => all.flatMap(o => c.choices.map(v => ({ ...o, [c.key]: v.value }))), [{}]);
  const field = { 'weather-pressure': 'newtons', 'weather-humidity': 'temp', 'weather-cloud': 'height', 'weather-front': 'position' }[id];
  const values = field === 'position' ? C.positions : Array.from({ length: (C[field].max - C[field].min) / C[field].step + 1 }, (_, i) => C[field].min + i * C[field].step);
  return options.flatMap(options => values.map(value => {
    const s = boards.get(id).scene; s.options = options; s.elements[0][field] = value; return s;
  }));
}

test('気象修正: 圧力15配置・全幅で矢印が重りの上面中央に届く', () => {
  for (const s of variants('weather-pressure')) for (const widthPx of widths) {
    const p = scene.trace(s, { widthPx }).matter, weight = p.rectangles.find(r => r.key === 'weight');
    const force = p.lines.find(l => l.key === 'force'), unit = 600 / widthPx;
    assert.ok(Math.abs(force.to.x - weight.x - weight.width / 2) / unit <= 1);
    assert.ok(Math.abs(force.to.y - weight.y) / unit <= 1);
    assert.equal(force.from.x, force.to.x); assert.ok(force.from.y < force.to.y);
  }
});

test('気象修正: 雲126配置・全幅で塗った山と空気・雲・帯が重ならない', () => {
  for (const s of variants('weather-cloud')) for (const widthPx of widths) {
    const p = scene.trace(s, { widthPx }).matter, mountain = p.polylines.find(l => l.key === 'mountain');
    assert.equal(mountain.fill, 'normal'); assert.ok(mountain.opacity > 0);
    assert.equal(p.labels.mountain.text, '山'); assert.deepEqual(mountain.points[0], mountain.points.at(-1));
    const left = Math.min(...mountain.points.map(point => point.x));
    assert.ok(p.parcel.x + p.parcel.radius < left);
    for (const line of p.polylines.filter(l => ['parcel', 'cloud'].includes(l.key)))
      for (const point of line.points) assert.ok(point.x < left);
    const zone = p.rectangles.find(r => r.key === 'cloud-zone'); assert.ok(zone.x + zone.width < left);
    assert.ok(Math.abs(mountain.points[1].y - (p.control.y - p.control.height)) < 1e-8);
    assert.ok(mountain.points[0].y > p.control.y);
  }
});

test('気象修正: 前線6配置・全幅で雲は暖気側、縦横比と斜面・雨の端が一致', () => {
  for (const s of variants('weather-front')) for (const widthPx of widths) {
    const p = scene.trace(s, { widthPx }).matter, cold = s.options.front === 'cold', f = p.front;
    const cloud = p.polylines.find(l => l.key === (cold ? 'cloud-tall' : 'cloud-wide'));
    const xs = cloud.points.map(point => point.x), ys = cloud.points.map(point => point.y);
    const width = Math.max(...xs) - Math.min(...xs), height = Math.max(...ys) - Math.min(...ys);
    assert.ok(cold ? height >= width * 1.5 : width >= height * 3);
    // すべての辺も調べ、雲が前線面をまたがないことを確かめる。
    for (let i = 1; i < cloud.points.length; i++) for (let t = 0; t <= 1; t += .05) {
      const a = cloud.points[i - 1], b = cloud.points[i], x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t;
      const surfaceX = f.x + (f.topX - f.x) * (y - f.bottom) / (f.top - f.bottom);
      const surfaceY = f.bottom + (f.top - f.bottom) * (x - f.x) / (f.topX - f.x);
      assert.ok(cold ? x >= surfaceX - 1e-8 : y < surfaceY);
    }
    const left = cloud.points[0], right = cloud.points.at(-2);
    if (!cold) assert.ok(Math.abs((right.y - left.y) / (right.x - left.x) - (f.top - f.bottom) / (f.topX - f.x)) < 1e-8);
    for (const rain of p.lines.filter(l => l.key.startsWith('rain-'))) {
      const y = left.y + (right.y - left.y) * (rain.from.x - left.x) / (right.x - left.x);
      assert.ok(Math.abs(rain.from.y - y) < 1e-8); assert.equal(rain.to.y, f.bottom);
      assert.ok(rain.to.x >= p.rain.left && rain.to.x <= p.rain.right);
      assert.ok(cold ? rain.to.x < f.x : rain.to.x > f.x);
      if (cold) {
        const surfaceY = f.bottom + (f.top - f.bottom) * (rain.from.x - f.x) / (f.topX - f.x);
        assert.ok(Math.abs(rain.from.y - surfaceY) * widthPx / 600 <= 1);
        for (let t = 0; t <= 1; t += .05) {
          const y = rain.from.y + (rain.to.y - rain.from.y) * t;
          assert.ok(y >= surfaceY - 1e-8 && y <= f.bottom + 1e-8);
        }
      }
    }
    assert.ok(p.stations.before > f.x && p.stations.before > p.rain.right);
    assert.ok(Math.abs(p.stations.rain - (p.rain.left + p.rain.right) / 2) < 1e-8);
    assert.ok(p.stations.after < p.rain.left && p.stations.after < f.x);
    if (cold) {
      assert.ok(width >= 600 * .10 && width <= 600 * .15);
      for (const point of [left, right]) {
        const y = f.bottom + (f.top - f.bottom) * (point.x - f.x) / (f.topX - f.x);
        assert.ok(Math.abs(point.y - y) * widthPx / 600 <= 1);
      }
      if (!p.narrow) assert.equal(p.labels.rain.x, p.stations.rain);
    }
  }
});

test('気象修正: 圧力15配置・6幅で十分な深さと板幅の段差、図形の収まりを保つ', () => {
  for (const s of variants('weather-pressure')) for (const widthPx of widths) {
    const { matter: p, measures: m } = scene.trace(s, { widthPx }), scale = widthPx / 600;
    const max = structuredClone(s); max.options.area = '0.01'; max.elements[0].newtons = 50;
    const depth = p.dentDepth * scale, maximum = scene.trace(max, { widthPx }).matter.dentDepth * scale;
    assert.ok(Math.abs(depth - maximum * m.pascals / 5000) <= .5);
    if (m.pascals === 200) assert.ok(depth >= (widthPx < 420 ? 2 : 3) - 1e-8);
    if (widthPx >= 420 && m.pascals === 1000) assert.ok(depth >= 12);
    if (widthPx >= 420 && m.pascals === 5000) assert.ok(depth >= 60);
    const sponge = p.polylines.find(l => l.key === 'sponge').points, plate = p.plate;
    assert.equal(sponge[1].x, plate.x); assert.ok(Math.abs(sponge[4].x - plate.x - plate.width) < 1e-8);
    assert.ok(Math.abs(sponge[2].y - plate.y - plate.height) < 1e-8); assert.equal(sponge[3].y, sponge[2].y);
    assert.ok(Math.abs(sponge[2].y - sponge[1].y - p.dentDepth) * scale <= .5);
    assert.equal(sponge[1].y, sponge[4].y);
    const weight = p.rectangles.find(r => r.key === 'weight'), force = p.lines.find(l => l.key === 'force');
    assert.ok(weight.x >= plate.x && weight.x + weight.width <= plate.x + plate.width);
    assert.ok(Math.abs(weight.y + weight.height - plate.y) < 1e-8);
    assert.ok(force.to.y <= weight.y && force.from.y < force.to.y);
    for (const r of [plate, weight]) {
      assert.ok(r.x >= p.sponge.x && r.x + r.width <= p.sponge.x + p.sponge.width);
      assert.ok(r.y >= 0 && r.y + r.height < p.sponge.y + p.sponge.height);
    }
    for (const point of [...sponge, force.from, force.to])
      assert.ok(point.x >= 0 && point.x <= 600 && point.y >= 0 && point.y <= 420);
  }
});

// SVGの半楕円弧を細かくたどり、表示される曲線そのものも検査する。
function cloudOutline(path) {
  const tokens = path.match(/[MLAZ]|[-+]?(?:\d*\.)?\d+(?:e[-+]?\d+)?/gi), points = [];
  let at = 0, current;
  while (at < tokens.length) {
    const command = tokens[at++];
    if (command === 'Z') break;
    if (command === 'M' || command === 'L') {
      current = { x: Number(tokens[at++]), y: Number(tokens[at++]) }; points.push(current); continue;
    }
    assert.equal(command, 'A');
    const rx = Number(tokens[at++]), ry = Number(tokens[at++]), angle = Number(tokens[at++]) * Math.PI / 180;
    assert.ok(rx > 0 && ry > 0); assert.equal(tokens[at++], '0'); assert.equal(tokens[at++], '1');
    const end = { x: Number(tokens[at++]), y: Number(tokens[at++]) }, cx = (current.x + end.x) / 2, cy = (current.y + end.y) / 2;
    assert.ok(Math.abs(Math.hypot(end.x - current.x, end.y - current.y) - rx * 2) < 1e-7);
    for (let i = 0; i <= 64; i++) {
      const t = Math.PI + i / 64 * Math.PI, x = rx * Math.cos(t), y = ry * Math.sin(t);
      points.push({ x: cx + x * Math.cos(angle) - y * Math.sin(angle), y: cy + x * Math.sin(angle) + y * Math.cos(angle) });
    }
    current = end;
  }
  return points;
}

test('気象修正: 3種類の雲は灰色の塗りと円弧を持ち、曲線も寒気と盤の外へ出ない', () => {
  const colors = require('../js/config.js').colors;
  assert.match(colors.cloud, /^#[0-9a-f]{6}$/i);
  assert.notEqual(colors.cloud, colors.paper);
  for (const id of ['weather-front', 'weather-cloud']) for (const s of variants(id)) for (const widthPx of widths) {
    const p = scene.trace(s, { widthPx }).matter;
    for (const cloud of p.polylines.filter(l => l.group === 'el:cloud')) {
      assert.equal(cloud.fill, 'cloud'); assert.ok((cloud.path.match(/A/g) || []).length >= 3);
      const outline = cloudOutline(cloud.path);
      for (const point of outline) {
        assert.ok(point.x >= 0 && point.x <= 600 && point.y >= 0 && point.y <= 420);
        if (p.front) {
          const f = p.front, surface = f.bottom + (f.top - f.bottom) * (point.x - f.x) / (f.topX - f.x);
          assert.ok(point.y <= surface + 1e-8, id + '/' + widthPx);
        }
      }
      const left = Math.min(...outline.map(p => p.x)), right = Math.max(...outline.map(p => p.x));
      assert.ok(p.labels.cloud.x >= left && p.labels.cloud.x <= right);
      if (cloud.key === 'cloud-wide') {
        const height = Math.max(...outline.map(p => p.y)) - Math.min(...outline.map(p => p.y));
        assert.ok(right - left >= height * 3, '円弧を含む全体の縦横比/' + widthPx);
        // 丸く絞る両端を除き、帯の中央部は盤の高さの1割以上。
        for (const fraction of [.4, .5, .6]) {
          const x = p.rain.left + (p.rain.right - p.rain.left) * fraction, intersections = [];
          for (let i = 1; i < outline.length; i++) {
            const a = outline[i - 1], b = outline[i];
            if (a.x !== b.x && x >= Math.min(a.x, b.x) && x <= Math.max(a.x, b.x))
              intersections.push(a.y + (b.y - a.y) * (x - a.x) / (b.x - a.x));
          }
          assert.ok(intersections.length >= 2);
          assert.ok(Math.max(...intersections) - Math.min(...intersections) >= 420 * .10, '帯の厚み/' + widthPx + '/' + fraction);
        }
      }
    }
  }
});
test('気象: 圧力15通り、式・読み出し・へこみの比例・板の面積順', () => {
  assert.equal(variants(ids[0]).length, 15);
  for (const s of variants(ids[0])) {
    const m = scene.trace(s).measures, expected = s.elements[0].newtons * { '0.01': 100, '0.02': 50, '0.05': 20 }[s.options.area];
    assert.deepEqual(m, { newtons: s.elements[0].newtons, area: s.options.area, pascals: expected });
    assert.deepEqual(boards.readout(s.kind, m, s).map(r => r.text), ['力 ' + m.newtons + ' N', '面積 ' + m.area + ' m²', '圧力 ' + expected + ' Pa']);
    for (const widthPx of [279, 335, 419, 420, 700, 1100]) {
      const p = scene.trace(s, { widthPx }).matter, max = structuredClone(s); max.options.area = '0.01'; max.elements[0].newtons = 50;
      assert.ok(Math.abs(p.dentDepth / scene.trace(max, { widthPx }).matter.dentDepth - expected / 5000) < 1e-8);
      assert.ok(p.plate.y + p.plate.height < p.sponge.y + p.sponge.height);
      const widths = ['0.01', '0.02', '0.05'].map(area => scene.trace(scene.setOption(s, 'area', area), { widthPx }).matter.plate.width);
      assert.ok(widths[0] < widths[1] && widths[1] < widths[2]);
    }
  }
});
test('気象: 湿度28通り、整数丸め・露点・凝結・現在点・帯・読み出し', () => {
  assert.equal(variants(ids[1]).length, 28);
  const sats = [48, 68, 94, 128, 173, 231, 304];
  for (const s of variants(ids[1])) {
    const t = s.elements[0].temp, v = { '6.8': 68, '9.4': 94, '12.8': 128, '17.3': 173 }[s.options.vapor], sat = sats[t / 5];
    const expected = { temp: t, vapor: s.options.vapor, saturationTenths: sat, humidity: Math.min(100, Math.round(v / sat * 100)), dewPoint: sats.indexOf(v) * 5, dropletTenths: Math.max(0, v - sat), roomTenths: Math.max(0, sat - v) };
    assert.deepEqual(scene.trace(s).measures, expected);
    const m = expected;
    assert.deepEqual(boards.readout(s.kind, m, s).map(r => r.text), ['湿度 ' + m.humidity + ' %', '露点 ' + m.dewPoint + ' ℃', '水滴になる量 ' + m.dropletTenths / 10 + ' g']);
    for (const widthPx of [279, 335, 419, 420, 700, 1100]) {
      const p = scene.trace(s, { widthPx }).matter, g = p.graph;
      assert.ok(Math.abs((p.current.x - g.x) / g.width * 30 - t) < 1e-8);
      assert.ok(Math.abs((g.y - p.current.y) / g.height * 320 - Math.min(v, sat)) < 1e-8);
      assert.equal(p.labels.room.text, v > sat ? '水滴 ' + (v - sat) / 10 + ' g' : sat === v ? 'あと 0 g（飽和）' : 'あと ' + (sat - v) / 10 + ' g');
      assert.ok(Math.abs(p.rectangles.find(r => r.key === 'room').height / g.height * 320 - Math.abs(v - sat)) < 1e-8);
    }
  }
});
test('気象: 雲126通り、雲底・温度・雲の有無・膨張・読み出し', () => {
  assert.equal(variants(ids[2]).length, 126);
  for (const s of variants(ids[2])) {
    const height = s.elements[0].height, { ground, dew } = s.options, baseHeight = (+ground - +dew) * 100;
    const tempTenths = +ground * 10 - Math.min(height, baseHeight) / 10 - Math.max(0, height - baseHeight) / 20;
    const m = { height, ground, dew, baseHeight, tempTenths, cloud: height >= baseHeight };
    assert.deepEqual(scene.trace(s).measures, m);
    assert.deepEqual(boards.readout(s.kind, m, s).map(r => r.text), ['高さ ' + height + ' m', '空気の温度 ' + tempTenths / 10 + ' ℃', '雲 ' + (m.cloud ? 'できている' : 'まだできない')]);
    for (const widthPx of [279, 335, 419, 420, 700, 1100]) {
      const p = scene.trace(s, { widthPx }).matter;
      assert.equal(p.polylines.some(l => l.key === 'cloud'), m.cloud);
      assert.equal(p.labels['cloud-zone'].text, '雲ができるところ');
      if (height < 2000) { const next = structuredClone(s); next.elements[0].height += 100; assert.ok(p.parcel.radius < scene.trace(next, { widthPx }).matter.parcel.radius); }
      assert.equal(p.labels.rate.text, height > baseHeight ? '雲の中では 100 m で 0.5 ℃ 下がる（暫定）' : '100 m で 1 ℃ 下がる（暫定）');
    }
  }
});
test('気象: 前線6通り、表・前線面・空気の位置・雲・雨の範囲と地点', () => {
  const table = { cold: { before: [22, '南寄り', 'なし'], rain: [16, '北寄り', '強い雨'], after: [14, '北寄り', 'なし'] }, warm: { before: [12, '東寄り', 'なし'], rain: [13, '東寄り', '弱い雨'], after: [20, '南寄り', 'なし'] } };
  assert.equal(variants(ids[3]).length, 6);
  for (const s of variants(ids[3])) {
    const m = scene.trace(s).measures, cold = m.front === 'cold';
    assert.deepEqual([m.temp, m.wind, m.rain], table[m.front][m.position]);
    assert.deepEqual(boards.readout(s.kind, m, s).map(r => r.text), ['気温 ' + m.temp + ' ℃（暫定）', '風向 ' + m.wind, '雨 ' + m.rain]);
    for (const widthPx of [279, 335, 419, 420, 700, 1100]) {
      const p = scene.trace(s, { widthPx }).matter, other = scene.trace(scene.setOption(s, 'front', cold ? 'warm' : 'cold'), { widthPx }).matter;
      const c = cold ? p : other, w = cold ? other : p;
      assert.ok(w.rain.right - w.rain.left >= 2 * (c.rain.right - c.rain.left));
      assert.ok(c.front.topX < c.front.x); assert.ok(w.front.topX > w.front.x);
      assert.ok(Math.abs(c.front.topX - c.front.x) < Math.abs(w.front.topX - w.front.x));
      assert.equal(p.labels['west-air'].text, cold ? '寒気' : '暖気'); assert.equal(p.labels['east-air'].text, cold ? '暖気' : '寒気');
      assert.equal(p.labels.cloud.text, cold ? '積乱雲' : '乱層雲');
      assert.ok(p.stations.before > p.rain.right && p.stations.after < p.rain.left && p.stations.rain > p.rain.left && p.stations.rain < p.rain.right);
      assert.equal(p.handle.x, p.stations[m.position]);
    }
  }
});
for (const id of ids) test(id + ': 型・範囲・刻み・不足・重複を補正せず拒否', () => {
  const b = boards.get(id), field = scene.handles(b.scene)[0].handle;
  function invalid(s) {
    assert.ok(scene.validateScene(s).length); const r = scene.trace(s); assert.equal(r.notes[0], 'この図は表示できません');
    assert.ok(r.notes.length > 1); assert.equal(r.matter, null); assert.deepEqual(scene.handles(s), []); assert.deepEqual(boards.readout(id, {}, s), []);
  }
  const bad = [null, undefined, {}, [], true, NaN, Infinity, -Infinity, .5, 'unknown', '20', 'middle'];
  for (const value of [...bad, ...({ newtons: [0, 60, 25], temp: [-5, 35, 12], height: [-100, 2100, 450], position: ['middle'] }[field]), ...(field === 'position' ? [0, 1, 2] : [C[field].min - C[field].step, C[field].max + C[field].step, (C[field].min + C[field].step / 2)])]) {
    const s = structuredClone(b.scene); s.elements[0][field] = value; invalid(s);
    assert.equal(id === ids[0] ? weather.pressure(value, '0.02') : id === ids[1] ? weather.humidity(value, '12.8') : id === ids[2] ? weather.cloud(value, '25', '15') : weather.front('cold', value), null);
  }
  for (const key of Object.keys(b.scene.options)) for (const value of [...bad, 0.02, '0.03', 10, '10.0', '35', '20.0']) {
    if (b.controls.find(c => c.key === key).choices.some(c => c.value === value)) continue;
    invalid({ ...b.scene, options: { ...b.scene.options, [key]: value } }); assert.equal(scene.setOption(b.scene, key, value), b.scene);
  }
  for (const options of [null, undefined, [], {}, { wrong: 'value' }]) invalid({ ...b.scene, options });
  for (const elements of [null, undefined, [], [null], [b.scene.elements[0], b.scene.elements[0]], [{ id: 'wrong', type: 'wrong' }]]) invalid({ ...b.scene, elements });
  for (const value of ['', null, 1]) invalid({ ...b.scene, elements: [{ ...b.scene.elements[0], id: value }] });
});
for (const id of ids) test(id + ': 全配置の操作・切替保持・課題・draw・盤内の図形', () => {
  const b = boards.get(id), initial = scene.trace(b.scene), all = variants(id);
  assert.ok(b.prompts.every(p => !boards.checkPrompt(p, initial.measures, b.scene)));
  for (const prompt of b.prompts) assert.ok(all.some(s => boards.checkPrompt(prompt, scene.trace(s).measures, s)));
  for (const s of all) {
    const h = scene.handles(s)[0], value = s.elements[0][h.handle], vertical = h.handle === 'height';
    for (const key of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']) {
      const delta = key === (vertical ? 'ArrowUp' : 'ArrowRight') ? 1 : key === (vertical ? 'ArrowDown' : 'ArrowLeft') ? -1 : 0;
      const expected = h.handle === 'position' ? C.positions[Math.max(0, Math.min(2, C.positions.indexOf(value) + delta))] : Math.max(C[h.handle].min, Math.min(C[h.handle].max, value + delta * C[h.handle].step));
      assert.equal(scene.stepHandle(s, h.elementId, h.handle, key).elements[0][h.handle], expected);
    }
    for (const sign of [-1, 1]) {
      const expected = h.handle === 'position' ? sign < 0 ? 'after' : 'before' : C[h.handle][(vertical ? sign > 0 : sign < 0) ? 'min' : 'max'];
      assert.equal(scene.moveElement(s, h.elementId, h.handle, { x: sign * Number.MAX_VALUE, y: sign * Number.MAX_VALUE }).elements[0][h.handle], expected);
    }
    for (const p of [{ x: NaN, y: 0 }, { x: 0, y: NaN }]) assert.equal(scene.moveElement(s, h.elementId, h.handle, p), s);
    for (const control of b.controls) for (const c of control.choices) assert.deepEqual(scene.setOption(s, control.key, c.value).elements, s.elements);
    const m = scene.trace(s).measures;
    const expected = id === ids[0] ? [m.newtons === 50 && m.area === '0.02', m.newtons === 20 && m.area === '0.01', m.newtons === 50 && m.area === '0.05'] : id === ids[1] ? [m.vapor === '12.8' && m.temp === 15, m.vapor === '12.8' && m.temp === 10, m.vapor === '17.3'] : id === ids[2] ? [m.ground === '25' && m.dew === '15' && m.height === 1000, m.ground === '30' && m.dew === '15', m.ground === '20' && m.dew === '15' && m.height === 500] : [m.front === 'cold' && m.position === 'after', m.front === 'warm' && m.position === 'rain', m.front === 'warm' && m.position === 'after'];
    assert.deepEqual(b.prompts.map(prompt => boards.checkPrompt(prompt, m, s)), expected);
    for (const widthPx of [279, 335, 419, 420, 700, 1100]) {
      const r = scene.trace(s, { widthPx }), p = r.matter;
      for (const point of [...p.lines.flatMap(l => [l.from, l.to]), ...p.polylines.flatMap(l => l.points)]) assert.ok(point.x >= 0 && point.x <= 600 && point.y >= 0 && point.y <= 420, id);
      for (const point of p.points) assert.ok(point.x >= point.radius && point.x + point.radius <= 600 && point.y >= point.radius && point.y + point.radius <= 420);
      for (const box of p.rectangles) assert.ok(box.x >= 0 && box.y >= 0 && box.width >= 0 && box.height >= 0 && box.x + box.width <= 600 && box.y + box.height <= 420);
      for (const step of scripts.BOARDS[id]) for (const token of step.draw) assert.ok(explain.resolve(token, b.scene, scene.trace(b.scene, { widthPx }), scene.handles(b.scene)).items.length, token);
    }
  }
});
