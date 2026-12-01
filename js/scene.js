// 配置データを検査し、光の法則から光線・像・測った値を求める。
// 操作は新しいシーンを返す。座標は右向き・下向きに増える。
(function (root) {
  'use strict';

  const config = typeof module === 'object' && module.exports ? require('./config.js') : root.Hikari.config;
  const geometry = typeof module === 'object' && module.exports ? require('./geometry.js') : root.Hikari.geometry;
  const optics = typeof module === 'object' && module.exports ? require('./optics.js') : root.Hikari.optics;
  const sound = typeof module === 'object' && module.exports ? require('./sound.js') : root.Hikari.sound;
  const force = typeof module === 'object' && module.exports ? require('./force.js') : root.Hikari.force;
  const matter = typeof module === 'object' && module.exports ? require('./matter.js') : root.Hikari.matter;
  const T = config.matter;
  const chem = typeof module === 'object' && module.exports ? require('./chem.js') : root.Hikari.chem;
  const C = config.chem;
  const elec = typeof module === 'object' && module.exports ? require('./elec.js') : root.Hikari.elec;
  const E = config.elec;
  const weather = typeof module === 'object' && module.exports ? require('./weather.js') : root.Hikari.weather;
  const ion = typeof module === 'object' && module.exports ? require('./ion.js') : root.Hikari.ion;
  const ION = config.ion;
  const motion = typeof module === 'object' && module.exports ? require('./motion.js') : root.Hikari.motion;
  const space = typeof module === 'object' && module.exports ? require('./space.js') : root.Hikari.space;
  const spaceKind = kind => ['space-sun', 'space-stars', 'space-moon', 'space-venus'].includes(kind);
  const motionKind = kind => ['motion-compose', 'motion-slope', 'motion-work', 'motion-energy'].includes(kind);
  const ionKind = kind => ['ion-atom', 'ion-electrolysis', 'ion-neutral', 'ion-battery'].includes(kind);
  const WEATHER = config.weather;
  const weatherKind = kind => ['weather-pressure', 'weather-humidity', 'weather-cloud', 'weather-front'].includes(kind);
  const elecKind = kind => ['elec-ohm', 'elec-circuit', 'elec-power', 'elec-magnet'].includes(kind);
  const chemKind = kind => ['chem-equation', 'chem-mass', 'chem-decompose', 'chem-heat'].includes(kind);
  const matterKind = kind => ['matter-density', 'matter-solution', 'matter-solubility', 'matter-state'].includes(kind);
  const S = config.sound;
  const F = config.force;
  const picture = typeof module === 'object' && module.exports ? require('./picture.js') : root.Hikari.picture;
  const KINDS = Object.freeze(['straight', 'reflect', 'mirror-image', 'refract', 'lens', 'lens-image',
    'sound-wave', 'sound-string', 'sound-speed', 'force-spring', 'force-arrow', 'force-balance', 'bio-flower', 'bio-plants', 'bio-animals', 'matter-density', 'matter-solution', 'matter-solubility', 'matter-state', 'earth-quake', 'earth-volcano', 'earth-strata', 'chem-equation', 'chem-mass', 'chem-decompose', 'chem-heat', 'elec-ohm', 'elec-circuit', 'elec-power', 'elec-magnet', 'weather-pressure', 'weather-humidity', 'weather-cloud', 'weather-front', 'bio-photosynthesis', 'bio-digestion', 'bio-circulation', 'bio-reflex', 'ion-atom', 'ion-electrolysis', 'ion-neutral', 'ion-battery', 'life-division', 'life-reproduction', 'life-heredity', 'life-generations', 'motion-compose', 'motion-slope', 'motion-work', 'motion-energy', 'space-sun', 'space-stars', 'space-moon', 'space-venus', 'eco-pyramid', 'eco-carbon']);
  const W = config.width, H = config.height, M = config.motion.margin, GAP = config.motion.gap;
  const EPS = config.criticalEpsilon;
  const DEG = 180 / Math.PI;
  const roles = {
    'earth-quake': ['station'], 'earth-volcano': ['picture'], 'earth-strata': ['picture'],
    'matter-density': ['block', 'tank'], 'matter-solution': ['beaker'], 'matter-solubility': ['solution'], 'matter-state': ['heating'],
    'eco-pyramid': ['picture'], 'eco-carbon': ['picture'],
    'life-division': ['picture'], 'life-reproduction': ['picture'], 'life-heredity': ['picture'], 'life-generations': ['picture'],
    'bio-photosynthesis': ['picture'], 'bio-digestion': ['picture'], 'bio-circulation': ['picture'], 'bio-reflex': ['picture'],
    'bio-flower': ['picture'], 'bio-plants': ['picture'], 'bio-animals': ['picture'],
    straight: ['source', 'blocker', 'screen'], reflect: ['source', 'mirror'],
    'mirror-image': ['object', 'eye', 'mirror'], refract: ['source', 'boundary'],
    lens: ['source', 'lens'], 'lens-image': ['object', 'lens', 'screen'],
    'sound-wave': ['tuning-fork', 'wave'], 'sound-string': ['string'], 'sound-speed': ['firework', 'listener'],
    'force-spring': ['stand', 'spring', 'weights'], 'force-arrow': ['box', 'force'], 'force-balance': ['card', 'pull'],
  };
  const fields = {
    station: ['distance'],
    block: ['volume'], tank: [], beaker: ['sugar', 'water'], solution: ['temperature'], heating: ['minutes'],
    picture: [],
    source: [], blocker: ['height'], screen: ['height'], object: ['height'], eye: [],
    mirror: ['length', 'tiltDeg'], boundary: [], lens: ['focalLength'],
    'tuning-fork': [], wave: ['frequencyHz', 'amplitude'], string: ['lengthPercent', 'pluck'], firework: [], listener: ['distance'],
    stand: [], spring: [], weights: [], box: [], force: ['newtons', 'direction'], card: [], pull: ['side', 'newtons'],
  };

  function record(value) { return value !== null && typeof value === 'object' && !Array.isArray(value); }
  function number(value) { return typeof value === 'number' && Number.isFinite(value); }
  function short(value) { return typeof value === 'string' && value.length > 0 && value.length <= config.boardParamMaxLength; }
  function clamp(value, low, high) { return Math.max(low, Math.min(high, value)); }
  function between(value, low, high) { return number(value) && value >= low - EPS && value <= high + EPS; }
  function part(scene, type) { return scene.elements.find(e => e.type === type); }
  function copy(scene) { return JSON.parse(JSON.stringify(scene)); }
  function dot(a, b) { return a.x * b.x + a.y * b.y; }
  function scale(v, k) { return { x: v.x * k, y: v.y * k }; }
  function add(a, b) { return { x: a.x + b.x, y: a.y + b.y }; }

  function mirrorFrame(mirror) {
    const t = mirror.tiltDeg / DEG;
    const tangent = { x: Math.cos(t), y: Math.sin(t) };
    const normal = { x: Math.sin(t), y: -Math.cos(t) };
    return { tangent, normal, a: add(mirror, scale(tangent, -mirror.length / 2)),
      b: add(mirror, scale(tangent, mirror.length / 2)) };
  }

  function validateScene(scene) {
    const errors = [];
    if (!record(scene)) return ['シーンをオブジェクトにしてください'];
    if (Object.keys(scene).some(key => !['id', 'kind', 'elements', 'options'].includes(key))) errors.push('シーンに知らない項目があります');
    if (!short(scene.id)) errors.push('シーンの id を短い文字列にしてください');
    if (!KINDS.includes(scene.kind)) errors.push('kind を盤の種類から選んでください');
    if (spaceKind(scene.kind)) return errors.concat(validateSpace(scene));
    if (motionKind(scene.kind)) return errors.concat(validateMotion(scene));
    if (ionKind(scene.kind)) return errors.concat(validateIon(scene));
    if (weatherKind(scene.kind)) return errors.concat(validateWeather(scene));
    if (elecKind(scene.kind)) return errors.concat(validateElec(scene));
    if (chemKind(scene.kind)) return errors.concat(validateChem(scene));
    if (!Array.isArray(scene.elements) || !scene.elements.length) {
      errors.push('elements に必要な部品を入れてください');
      return errors;
    }
    const ids = new Set();
    for (const e of scene.elements) {
      if (!record(e)) { errors.push('部品をオブジェクトにしてください'); continue; }
      if (!short(e.id) || ids.has(e.id)) errors.push('部品の id を重ならない短い文字列にしてください');
      ids.add(e.id);
      if (typeof e.type !== 'string' || !Object.hasOwn(fields, e.type)) {
        errors.push('知らない部品の type です'); continue;
      }
      const picturePart = e.type === 'picture' || e.type === 'station';
      if (e.type === 'station' && !matter.quake(e.distance)) errors.push('震源からの距離を 30〜240 km の 30 km きざみの整数にしてください');
      const matterPart = ['block', 'tank', 'beaker', 'solution', 'heating'].includes(e.type);
      const soundPart = ['tuning-fork', 'wave', 'string', 'firework', 'listener'].includes(e.type);
      const forcePart = ['stand', 'spring', 'weights', 'box', 'force', 'card', 'pull'].includes(e.type);
      const allowed = ['id', 'type', ...(soundPart || forcePart || picturePart || matterPart ? [] : ['x', 'y']), ...fields[e.type]];
      if (Object.keys(e).some(key => !allowed.includes(key))) errors.push(`${e.id}: 知らない項目があります`);
      if (!soundPart && !forcePart && !picturePart && !matterPart && (!between(e.x, M, W - M) || !between(e.y, M, H - M))) errors.push(`${e.id}: 座標を盤の操作範囲内の数値にしてください`);
      for (const key of fields[e.type]) {
        if (!['direction', 'side'].includes(key) && !number(e[key])) errors.push(`${e.id}: ${key} を有限の数値にしてください`);
      }
      if (matterPart) for (const key of fields[e.type]) {
        if (!matter.valid(e[key], key)) errors.push(e.id + ': ' + key + ' を範囲内の整数のきざみに合わせてください');
      }
      if (forcePart && fields[e.type].includes('newtons') &&
          (!Number.isInteger(e.newtons) || e.newtons < F.newtons.min || e.newtons > F.newtons.max)) errors.push(`${e.id}: newtons を 1〜5 の整数にしてください`);
      if (e.type === 'force' && !['up', 'down', 'left', 'right'].includes(e.direction)) errors.push('力の direction を選んでください');
      if (e.type === 'pull' && !['left', 'right'].includes(e.side)) errors.push('力の side を選んでください');
      const ranges = { frequencyHz: S.frequency, amplitude: S.amplitude, lengthPercent: S.string.length,
        pluck: S.string.pluck, distance: S.distance };
      if (soundPart) for (const key of fields[e.type]) {
        const range = ranges[key], value = e[key];
        if (!number(value) || value < range.min || value > range.max || (value - range.min) % range.step !== 0) {
          errors.push(`${e.id}: ${key} を範囲内のきざみに合わせてください`);
        }
      }
      if (Object.hasOwn(e, 'height') && !between(e.height, config.motion.minObjectHeight, H - 2 * M)) errors.push(`${e.id}: 高さが範囲外です`);
      if (e.type === 'mirror' && (!between(e.length, config.motion.minLength, W - 2 * M) || !between(e.tiltDeg, -90, 90))) errors.push(`${e.id}: 鏡の長さ・傾きが範囲外です`);
      if (e.type === 'lens' && !between(e.focalLength, config.motion.minFocalLength, config.motion.maxFocalLength)) errors.push(`${e.id}: 焦点距離が範囲外です`);
    }
    if (!KINDS.includes(scene.kind)) return errors;
    for (const type of roles[scene.kind]) {
      const count = scene.kind === 'force-balance' && type === 'pull' ? 2 : 1;
      if (scene.elements.filter(e => record(e) && e.type === type).length !== count) errors.push(`${type} を${count}つだけ入れてください`);
    }
    if (scene.kind === 'force-balance' && ['left', 'right'].some(side =>
      scene.elements.filter(e => record(e) && e.type === 'pull' && e.side === side).length !== 1)) errors.push('左右の力を1つずつ入れてください');
    if (scene.elements.some(e => record(e) && !roles[scene.kind].includes(e.type))) errors.push('この盤では使えない部品があります');
    if (matterKind(scene.kind)) {
      const choices = scene.kind === 'matter-density' ? Object.keys(T.densities) : scene.kind === 'matter-solubility' ? Object.keys(T.solubilities) : null;
      if (choices ? !record(scene.options) || !choices.includes(scene.options.substance) || Object.keys(scene.options).some(k => k !== 'substance') : scene.options !== undefined) errors.push('物質の切り替えを決められた値から選んでください');
    } else if (picture.isKind(scene.kind)) {
      if (!picture.validOptions(scene.kind, scene.options)) errors.push('画像の図・特徴を決められた値から選んでください');
    } else if (scene.kind === 'refract') {
      if (!record(scene.options) || !['air-to-medium', 'medium-to-air'].includes(scene.options.direction) ||
          !['water', 'glass'].includes(scene.options.medium) || Object.keys(scene.options).some(k => !['direction', 'medium'].includes(k))) {
        errors.push('屈折の direction・medium を選んでください');
      }
    } else if (scene.kind === 'sound-string') {
      if (!record(scene.options) || !['thin', 'thick'].includes(scene.options.thickness) ||
          !['weak', 'strong'].includes(scene.options.tension) || Object.keys(scene.options).some(k => !['thickness', 'tension'].includes(k))) {
        errors.push('弦の thickness・tension を選んでください');
      }
    } else if (scene.kind === 'force-spring') {
      if (!record(scene.options) || force.forceTenths(scene.options.weights) === null ||
          !['A', 'B'].includes(scene.options.spring) || Object.keys(scene.options).some(k => !['weights', 'spring'].includes(k))) {
        errors.push('ばねの weights を 0〜5 の整数、spring を A・B から選んでください');
      }
    } else if (scene.kind === 'force-balance') {
      if (!record(scene.options) || !['same', 'offset'].includes(scene.options.line) ||
          Object.keys(scene.options).some(k => k !== 'line')) errors.push('2 つの力の line を選んでください');
    } else if (scene.options !== undefined) errors.push('この盤には切り替えはありません');
    if (errors.length) return errors;

    const src = part(scene, 'source'), mirror = part(scene, 'mirror'), object = part(scene, 'object');
    const screen = part(scene, 'screen'), lens = part(scene, 'lens');
    if (screen && (!between(screen.y - screen.height / 2, M, H - M) || !between(screen.y + screen.height / 2, M, H - M))) errors.push('スクリーンが盤からはみ出しています');
    if (object && !between(object.height, config.motion.minObjectHeight, config.motion.maxObjectHeight)) errors.push('物体の高さが範囲外です');
    if (scene.kind === 'straight') {
      const blocker = part(scene, 'blocker');
      if (blocker.x - src.x < GAP || screen.x - blocker.x < GAP) errors.push('光源・ついたて・スクリーンの順に間を空けて置いてください');
      if (!between(blocker.y - blocker.height / 2, M, H - M) || !between(blocker.y + blocker.height / 2, M, H - M)) errors.push('ついたてが盤からはみ出しています');
    }
    if (scene.kind === 'reflect') {
      const frame = mirrorFrame(mirror);
      if (!between(mirror.tiltDeg, -config.motion.maxMirrorTiltDeg, config.motion.maxMirrorTiltDeg)) errors.push('鏡の傾きが操作範囲外です');
      if ([frame.a, frame.b].some(p => !between(p.x, M, W - M) || !between(p.y, M, H - M))) errors.push('鏡が盤からはみ出しています');
      if (dot(geometry.sub(src, mirror), frame.normal) < GAP - EPS) errors.push('光源を鏡の手前に置いてください');
    }
    if (scene.kind === 'mirror-image') {
      const eye = part(scene, 'eye');
      const top = mirror.y - mirror.length / 2, bottom = mirror.y + mirror.length / 2;
      if (mirror.tiltDeg !== 90 || !between(top, M, H - M) || !between(bottom, M, H - M)) errors.push('縦の鏡を盤の中に置いてください');
      if (mirror.x - object.x < GAP || mirror.x - eye.x < GAP) errors.push('物体と目を鏡の手前に置いてください');
      if (!between(object.y - object.height, top, bottom) || !between(object.y, top, bottom) ||
          !between(eye.y - config.motion.eyeSpread, top, bottom) || !between(eye.y + config.motion.eyeSpread, top, bottom)) errors.push('物体と目を鏡に映る高さに置いてください');
    }
    if (scene.kind === 'refract') {
      const boundary = part(scene, 'boundary');
      const side = scene.options.direction === 'air-to-medium' ? -1 : 1;
      if (!between(boundary.y, M + GAP, H - M - GAP)) errors.push('境界の両側に光源を置く場所が必要です');
      if (side * (src.y - boundary.y) < GAP) errors.push('光源を選んだ向きの側に置いてください');
    }
    if (lens) {
      if (!between(lens.x, M + config.motion.maxFocalLength, W - M - config.motion.maxFocalLength)) errors.push('レンズの両側に焦点を置く場所が必要です');
      if (!between(lens.y, M + config.lensHalfHeight, H - M - config.lensHalfHeight)) errors.push('レンズの高さが操作範囲外です');
      if (scene.kind === 'lens') {
        if (lens.x - src.x < GAP || !between(lens.y - src.y, config.motion.minBeamOffset,
          Math.min(config.motion.maxBeamOffset, config.lensHalfHeight))) errors.push('光源をレンズの手前の操作範囲に置いてください');
      } else {
        if (lens.x - object.x < GAP || object.y !== lens.y || object.y - object.height < M) errors.push('物体を光軸上でレンズから離して置いてください');
        if (screen.x - lens.x < GAP || screen.y !== lens.y) errors.push('スクリーンをレンズの右の光軸上に置いてください');
      }
    }
    return errors;
  }

  function empty() { return { rays: [], angles: [], images: [], marks: [], notes: [], measures: {}, sound: null, force: null, picture: null, matter: null }; }

  function spaceSpec(kind) {
    return { 'space-sun': ['sun', 'hour', '太陽', 'season'], 'space-stars': ['earth', 'month', '地球', 'time'],
      'space-moon': ['moon', 'position', '月'], 'space-venus': ['venus', 'position', '金星'] }[kind];
  }
  function spaceMeasures(scene) {
    const [id, field, , option] = spaceSpec(scene.kind);
    return space[id === 'earth' ? 'stars' : id](scene.elements[0][field], scene.options?.[option]);
  }
  function validateSpace(scene) {
    const [id, field, , option] = spaceSpec(scene.kind), errors = [];
    if (option ? !record(scene.options) || Object.keys(scene.options).length !== 1 || !Object.hasOwn(scene.options, option) : Object.hasOwn(scene, 'options')) errors.push('必要な切り替えだけを決められた値で入れてください');
    if (!Array.isArray(scene.elements) || scene.elements.length !== 1 || !record(scene.elements[0]) ||
        scene.elements[0].id !== id || scene.elements[0].type !== id || Object.keys(scene.elements[0]).some(k => !['id', 'type', field].includes(k))) errors.push('必要な部品と重ならない id を確かめてください');
    if (!errors.length && !spaceMeasures(scene)) errors.push('時刻・月・位置・切り替えを決められた範囲の整数と値にしてください');
    return errors;
  }
  function moveSpace(scene, id, field, point, key) {
    const spec = spaceSpec(scene.kind);
    if (id !== spec[0] || field !== spec[1]) return scene;
    const positions = spacePositions(scene), current = positions.findIndex(v => v.value === scene.elements[0][field]);
    let index = current;
    if (key) {
      if (!['ArrowLeft', 'ArrowRight'].includes(key)) return scene;
      index += key === 'ArrowRight' ? 1 : -1;
      index = scene.kind === 'space-sun' ? clamp(index, 0, positions.length - 1) : (index + positions.length) % positions.length;
    } else {
      // 距離の二乗の共通項を除き、巨大な座標でも有限の値で比較する。
      const scale = Math.max(1, Math.abs(point.x), Math.abs(point.y));
      const score = v => (v.x * v.x + v.y * v.y) / scale - 2 * (v.x * (point.x / scale) + v.y * (point.y / scale));
      positions.forEach((v, i) => { if (score(v) < score(positions[index])) index = i; });
    }
    if (index === current) return scene;
    const next = copy(scene); next.elements[0][field] = positions[index].value; return next;
  }
  function spaceLayout(kind, w) {
    const panelWidth = w < 420 ? w : w * .56, moon = kind === 'space-moon';
    const radius = kind === 'space-sun' ? (w - 76) / 2 : kind === 'space-stars' ? w * (w < 420 ? .24 : .22) :
      moon ? Math.min(100, (panelWidth - 100) / 2) : Math.min(110, (panelWidth - 70) / 2);
    return { radius, origin: kind === 'space-sun' ? { x: w / 2, y: radius + 72 } : kind === 'space-stars' ? { x: w / 2, y: radius + 100 } :
      { x: panelWidth / 2 + (moon ? 12 : 0), y: radius + 90 }, panelWidth };
  }
  function spacePositions(scene) {
    const { radius, origin } = spaceLayout(scene.kind, 600), m = spaceMeasures(scene);
    if (scene.kind === 'space-sun') {
      const [, , lo, hi] = config.space.seasons[m.season];
      return Array.from({ length: hi - lo + 1 }, (_, i) => ({ value: lo + i, ...space.project(space.sun(lo + i, m.season).position, origin, radius) }));
    }
    const stars = scene.kind === 'space-stars', moon = scene.kind === 'space-moon', r = scene.kind === 'space-venus' ? radius * config.space.venusRadius / config.space.earthRadius : radius;
    return Array.from({ length: moon ? 8 : 12 }, (_, i) => {
      const value = stars ? i + 1 : i, angle = (stars ? space.stars(value, m.time) : moon ? space.moon(value) : space.venus(value)).theta / DEG;
      return { value, x: origin.x + r * Math.cos(angle), y: origin.y - r * Math.sin(angle) };
    });
  }

  function traceSpace(scene, result, layout = {}) {
    const C = config.space, kind = scene.kind, m = result.measures = spaceMeasures(scene);
    const math = typeof module === 'object' && module.exports ? require('./view-math.js') : root.Hikari.viewMath;
    const w = Math.min(600, number(layout.widthPx) && layout.widthPx > 0 ? layout.widthPx : 600), u = 600 / w;
    const p = result.matter = { kind, narrow: w < 420, rectangles: [], vessels: [], lines: [], polylines: [], points: [], labels: {}, anchors: {}, handles: [], disks: [], positions: [] };
    const xy = (x, y) => ({ x: x * u, y: y * u }), at = (x, y, r, angle) => ({ x: x + r * Math.cos(angle / DEG), y: y - r * Math.sin(angle / DEG) });
    const pending = [], rows = []; let bottom = 0;
    const poly = (key, group, points, color = 'normal', fill, width = 2) => {
      const item = { key, group, points: points.map(v => xy(v.x, v.y)), color, fill, width };
      p.polylines.push(item); bottom = Math.max(bottom, ...points.map(v => v.y)); return item;
    };
    const arc = (key, group, x, y, rx, ry, a = 0, b = 360, color = 'normal') =>
      poly(key, group, Array.from({ length: 97 }, (_, i) => ({ x: x + rx * Math.cos((a + (b - a) * i / 96) / DEG), y: y - ry * Math.sin((a + (b - a) * i / 96) / DEG) })), color);
    const line = (key, group, a, b, color = 'normal', width = 2) => { p.lines.push({ key, group, from: xy(a.x, a.y), to: xy(b.x, b.y), color, width }); bottom = Math.max(bottom, a.y, b.y); };
    const arrow = (key, group, a, b, color = 'bluePen') => {
      line(key, group, a, b, color, 3);
      const d = Math.hypot(b.x - a.x, b.y - a.y), dx = (b.x - a.x) / d, dy = (b.y - a.y) / d;
      poly(key + '-head', group, [{ x: b.x - 8 * dx + 4 * dy, y: b.y - 8 * dy - 4 * dx }, b, { x: b.x - 8 * dx - 4 * dy, y: b.y - 8 * dy + 4 * dx }], color);
    };
    const disk = (key, group, x, y, radius, color) => {
      arc(key, group, x, y, radius, radius, 0, 360, color).fill = color;
      p.disks.push({ key, ...xy(x, y), radius: radius * u });
    };
    const text = (key, group, value, x, y, width = 100, bounds) => pending.push({ key, group, text: value, x, y, width, bounds });
    const row = (key, group, value) => rows.push({ key, group, text: value });
    const anchor = (key, v) => { p.anchors[key] = xy(v.x, v.y); };
    const body = (id, name, v, lightAngle) => {
      const group = 'el:' + id;
      if (lightAngle !== undefined) {
        disk(id + '-night', group, v.x, v.y, 21, 'text');
        const points = Array.from({ length: 49 }, (_, i) => at(v.x, v.y, 21, lightAngle - 90 + i * 180 / 48));
        points.push(points[0]); poly(id + '-day', group, points, 'normal', 'white', 1);
      } else disk(id, group, v.x, v.y, 15, id === 'sun' ? 'ray' : 'bluePen');
      text(id, group, name, v.x + 25, v.y - 24, 36);
      anchor(id, v);
    };
    const [id, field, name] = spaceSpec(kind);
    let current, diagramBottom;
    const { radius, origin, panelWidth } = spaceLayout(kind, w);
    if (kind === 'space-sun') {
      const dome = space.domeOutline(origin, radius);
      poly('dome', 'el:dome', dome, 'text');
      const horizon = Array.from({ length: 97 }, (_, i) => space.project({ s: Math.cos(i * Math.PI / 48), e: Math.sin(i * Math.PI / 48), u: 0 }, origin, radius));
      poly('horizon', 'el:dome', horizon); disk('origin', 'el:dome', origin.x, origin.y, 3, 'text');
      text('origin', 'el:dome', 'O', origin.x + 12, origin.y + 12, 20);
      for (const [key, value, v] of [['south', '南', { x: dome.at(-1).x - 25, y: dome.at(-1).y }], ['north', '北', { x: dome[0].x + 8, y: dome[0].y }],
        ['east', '東', space.project({ s: 0, e: 1, u: 0 }, origin, radius)], ['west', '西', space.project({ s: 0, e: -1, u: 0 }, origin, radius)]]) text(key, 'el:directions', value, v.x, v.y + 12, 20);
      const seasons = m.season === 'summer' ? ['spring', 'winter'] : m.season === 'winter' ? ['summer', 'spring'] : ['summer', 'winter'];
      for (const season of [...seasons, m.season]) {
        const active = season === m.season, [, , lo, hi] = C.seasons[season];
        // 操作位置は整数時刻のまま、通り道だけを日の出・日の入りまで描く。
        const samples = Array.from({ length: hi - lo + 1 }, (_, i) => space.project(space.sun(lo + i, season).position, origin, radius));
        const curve = space.sunPath(season).points.map(v => space.project(v, origin, radius));
        poly(active ? 'path' : 'path-' + season, active ? 'el:path' : 'el:other-paths', curve, active ? 'ray' : 'normal', undefined, active ? 4 : 1.5);
        if (active) {
          p.positions = samples.map((v, i) => ({ ...xy(v.x, v.y), value: lo + i }));
          samples.forEach((v, i) => { const item = { key: 'hour-' + (lo + i), group: 'el:path', ...xy(v.x, v.y), radius: 2 * u, color: 'ray' }; p.points.push(item); p.disks.push(item); });
        }
        else { const v = samples[12 - lo]; text('path-' + season, 'el:other-paths', season === 'spring' ? '春分・秋分' : C.seasons[season][0], v.x + 12, v.y - 28, 80); }
      }
      current = space.project(m.position, origin, radius); body('sun', '太陽', current);
      const noon = space.project(space.sun(12, m.season).position, origin, radius);
      line('altitude', 'label:altitude', origin, noon, 'green');
      arc('angle', 'label:altitude', origin.x, origin.y, 32, 32, 180 - m.altitudeNoon, 180, 'green');
      text('angle', 'label:altitude', String(Number(m.altitudeNoon.toFixed(1))) + '°', origin.x - 82, origin.y - 24, 65);
      anchor('path', noon);
      row('path', 'el:path', '太い線：' + C.seasons[m.season][0] + 'の太陽の通り道');
      row('time', 'label:time', C.seasons[m.season][0] + '・' + m.hour + ' 時');
      row('altitude', 'label:altitude', '南中高度 ' + Number(m.altitudeNoon.toFixed(1)) + '°');
      diagramBottom = origin.y + radius * .35 + 60;
    } else if (kind === 'space-stars') {
      arc('orbit', 'el:orbit', origin.x, origin.y, radius, radius);
      p.positions = Array.from({ length: 12 }, (_, i) => ({ value: i + 1, ...xy(...Object.values(at(origin.x, origin.y, radius, space.stars(i + 1, m.time).theta))) }));
      current = at(origin.x, origin.y, radius, m.theta);
      body('sun', '太陽', origin); body('earth', '地球', current, m.theta + 180);
      for (const month of [3, 6, 9, 12]) if (month !== m.month) { const v = at(origin.x, origin.y, radius, space.stars(month, m.time).theta); text('month-' + month, 'el:orbit', month + ' 月', v.x - 16, v.y - 30, 48); }
      for (let i = 0; i < 4; i++) {
        const v = at(origin.x, origin.y, radius + 52, i * 90), width = p.narrow && i % 2 === 0 ? 48 : 96;
        text('star-' + i, 'el:constellations', C.constellations[i], clamp(v.x - width / 2, 8, w - width - 8), v.y - 8, width);
      }
      const a = at(origin.x, origin.y, radius + 17, 225), b = at(origin.x, origin.y, radius + 17, 250);
      arrow('revolve', 'el:orbit', a, b, 'normal'); row('revolve', 'el:orbit', '公転の向き：反時計回り');
      const from = at(current.x, current.y, 26, m.southDirection), to = at(current.x, current.y, 55, m.southDirection);
      arrow('south', 'label:south', from, to); row('south', 'label:south', C.times[m.time][0] + 'に南');
      const hidden = m.hiddenText.includes('あいだ');
      if (hidden) text('hidden', 'label:hidden', '太陽の方向は見えない', origin.x - 65, origin.y - 60, 112);
      else { const v = at(origin.x, origin.y, radius + 52, m.theta + 180); text('hidden', 'label:hidden', '（見えない）', clamp(v.x - 48, 8, w - 104), v.y + 26, 96); }
      row('light', 'el:earth', '地球の輪：白い半分は昼、黒い半分は夜');
      diagramBottom = origin.y + radius + 100;
    } else {
      const moon = kind === 'space-moon';
      const orbitR = moon ? radius : radius * C.venusRadius / C.earthRadius;
      arc(moon ? 'orbit' : 'earth-orbit', moon ? 'el:moon' : 'el:orbits', origin.x, origin.y, radius, radius);
      if (moon) {
        body('earth', '地球', origin);
        for (const y of [origin.y - radius, origin.y, origin.y + radius]) arrow('light-' + y, 'el:sunlight', { x: 8, y }, { x: 35, y }, 'ray');
        text('sunlight', 'el:sunlight', '太陽の光', 8, 12, 100);
      } else {
        body('sun', '太陽', origin); body('earth', '地球', at(origin.x, origin.y, radius, 270));
        arc('venus-orbit', 'el:orbits', origin.x, origin.y, orbitR, orbitR);
        text('venus-orbit', 'el:orbits', '金星の軌道', origin.x - 40, origin.y - orbitR - 30, 80);
        text('earth-orbit', 'el:orbits', '地球の軌道', origin.x - 40, origin.y - radius - 55, 80);
        text('left-side', 'label:left-side', '左がわ：夕方、西の空', 8, origin.y + radius + 60, panelWidth / 2 - 15);
        text('right-side', 'label:right-side', '右がわ：明け方、東の空', panelWidth / 2 + 5, origin.y + radius + 60, panelWidth / 2 - 15);
      }
      current = at(origin.x, origin.y, orbitR, m.theta); body(id, name, current, moon ? 180 : m.theta + 180);
      p.positions = Array.from({ length: moon ? 8 : 12 }, (_, value) => ({ value, ...xy(...Object.values(at(origin.x, origin.y, orbitR, (moon ? space.moon(value) : space.venus(value)).theta))) }));
      anchor('orbit', origin); anchor('orbits', origin);
      diagramBottom = origin.y + radius + (moon ? 70 : 150);
      const vx = p.narrow ? (w - 180) / 2 : panelWidth + 12, vy = p.narrow ? diagramBottom + 32 : 90, vw = p.narrow ? 180 : w - vx - 10, vh = 140;
      const frame = { key: 'view', group: 'el:view', ...xy(vx, vy), width: vw * u, height: vh * u, fill: 'text', opacity: 1 }; p.rectangles.push(frame);
      text('view', 'el:view', '地球から見た' + name, vx, vy - 48, vw);
      const r = moon ? 42 : 2600 / m.distance, center = { x: vx + vw / 2, y: vy + vh / 2 };
      if (!moon && !m.visible) { text('invisible', 'el:view', '見えない', center.x - 32, center.y - 8, 80); pending.at(-1).inside = ['view']; pending.at(-1).color = 'white'; }
      else {
        arc('view-outline', 'el:view', center.x, center.y, r, r, 0, 360);
        const outline = space.phaseOutline(m.litFraction, m.litSide, r);
        if (outline.length) poly('phase-lit', 'el:view', outline.map(v => ({ x: center.x + v.x, y: center.y + v.y })), 'white', 'white', 0);
      }
      // 形・時の文は四角の下に保ち、狭い幅でも両方の図を残す。
      text(moon ? 'phase' : 'shape', moon ? 'label:phase' : 'label:shape', moon ? m.phase : m.visible ? m.shapeText + '・大きさ ' + m.sizeText : '見えない', vx, vy + vh + 16, vw);
      if (moon) text('when', 'label:when', m.when, vx, vy + vh + 100, vw);
      else { row('position', 'label:position', '金星の位置 ' + m.placeText); row('when', 'label:when', '見える時 ' + m.when); }
      row('light', 'el:' + id, name + 'の輪：白い半分は光の当たる側、黒い半分はかげの側');
      if (moon) row('side', 'label:phase', '光って見える側 ' + m.sideText);
      diagramBottom = Math.max(diagramBottom, vy + vh + (moon ? 150 : 100));
      p.viewRadius = r * u;
    }
    p.radius = radius * u; p.origin = xy(origin.x, origin.y);
    p.handles.push({ elementId: id, handle: field, label: name, ...xy(current.x, current.y) });
    // 名前は図の近くで線と丸を避ける。長い説明は専用の行にまとめる。
    const occupied = [], segments = [...p.lines, ...p.polylines.flatMap(l => l.points.slice(1).map((to, i) => ({ from: l.points[i], to, width: l.width })))];
    const wrap = (value, width) => {
      const tokens = value.match(/\d+(?:\.\d+)?\s*(?:°|時|月)|./gu) || [], lines = []; let line = '';
      for (const token of tokens) { if (line && math.pictureTextWidth(line + token, 16) > width) { lines.push(line); line = ''; } line += token; }
      if (line) lines.push(line); return lines;
    };
    const put = (item, x, top, lines) => {
      const label = { ...item, ...xy(x, top + 16), width: item.width * u, lines, color: item.color || 'text', anchor: 'start', attached: true };
      delete label.bounds; p.labels[label.key] = label; result.marks.push(label);
      const box = math.labelBox({ ...label, fontSize: 16 * u, textLength: Math.max(...lines.map(t => math.pictureTextWidth(t, 16 * u))) });
      occupied.push(box); bottom = Math.max(bottom, box.bottom / u); return box;
    };
    const priority = item => ['sun', 'earth', 'moon', 'venus'].includes(item.key) ? 0 : item.key.startsWith('star-') ? 1 : item.key === 'hidden' ? 2 : 3;
    for (const item of pending.sort((a, b) => priority(a) - priority(b))) {
      const lines = wrap(item.text, item.width), tw = Math.max(...lines.map(t => math.pictureTextWidth(t, 16))), th = lines.length * 19.2;
      const fits = (x, y) => {
        const box = { left: x * u, right: (x + tw) * u, top: y * u, bottom: (y + th) * u }, gap = 5 * u;
        return x >= 6 && x + tw <= w - 6 && y >= 6 && y + th <= diagramBottom &&
          !occupied.some(b => box.left - gap < b.right && box.right + gap > b.left && box.top - gap < b.bottom && box.bottom + gap > b.top) &&
          !p.rectangles.some(r => !item.inside?.includes(r.key) && box.left < r.x + r.width + gap && box.right > r.x - gap && box.top < r.y + r.height + gap && box.bottom > r.y - gap) &&
          !segments.some(l => math.crossesBox({ x1:l.from.x, y1:l.from.y, x2:l.to.x, y2:l.to.y }, box, (l.width / 2 + 3) * u)) &&
          !p.disks.some(d => Math.hypot(Math.max(box.left - d.x, 0, d.x - box.right), Math.max(box.top - d.y, 0, d.y - box.bottom)) < d.radius + gap);
      };
      let candidate = fits(item.x, item.y) ? { x: item.x, y: item.y } : null;
      if (!candidate) {
        const candidates = [];
        for (let y = 6; y + th <= diagramBottom; y += 6) for (let x = 6; x + tw <= w - 6; x += 6) candidates.push({ x, y });
        candidates.sort((a,b) => Math.hypot(a.x-item.x,a.y-item.y)-Math.hypot(b.x-item.x,b.y-item.y));
        candidate = candidates.find(v => fits(v.x, v.y));
      }
      if (candidate) put(item, candidate.x, candidate.y, lines);
      else put(item, 8, Math.max(bottom, diagramBottom) + 12, wrap(item.text, w - 16));
    }
    for (const item of rows) { item.width = w - 16; put(item, 8, bottom + 12, wrap(item.text, item.width)); }
    p.boardHeight = (bottom + 12) * u;
  }

  function motionMeasures(scene) {
    const o = scene.options, e = scene.elements;
    return scene.kind === 'motion-compose' ? motion.compose(...['a', 'b', 'f'].map(id => e.find(v => v.id === id)), o.view) :
      scene.kind === 'motion-slope' ? motion.slope(o.angle) : scene.kind === 'motion-work' ? motion.work(o.method, o.seconds) : motion.energy(o.start, e[0].side, e[0].height);
  }
  function validateMotion(scene) {
    const errors = [], kind = scene.kind;
    const options = { 'motion-compose': ['view'], 'motion-slope': ['angle'], 'motion-work': ['method', 'seconds'], 'motion-energy': ['start'] }[kind];
    if (!record(scene.options) || options.some(k => !Object.hasOwn(scene.options, k)) || Object.keys(scene.options).some(k => !options.includes(k))) errors.push('必要な切り替えを決められた値で入れてください');
    const types = kind === 'motion-compose' ? { a: 'force', b: 'force', f: 'force' } : kind === 'motion-slope' ? { cart: 'cart' } : kind === 'motion-work' ? { load: 'load' } : { bob: 'bob' };
    const fields = kind === 'motion-compose' ? ['dx', 'dy'] : kind === 'motion-energy' ? ['side', 'height'] : [];
    if (!Array.isArray(scene.elements) || scene.elements.length !== Object.keys(types).length ||
        Object.entries(types).some(([id, type]) => scene.elements.filter(e => record(e) && e.id === id && e.type === type).length !== 1) ||
        scene.elements.some(e => !record(e) || Object.keys(e).some(k => !['id', 'type', ...fields].includes(k)))) errors.push('必要な部品と重ならない id を確かめてください');
    if (!errors.length && !motionMeasures(scene)) errors.push('数値・力の向き・高さ・切り替えを決められた範囲ときざみにしてください');
    return errors;
  }

  // 座標は表示幅で組み直し、文字の大きさと図の比例関係を保つ。
  function traceMotion(scene, result, layout = {}) {
    const m = result.measures = motionMeasures(scene), kind = scene.kind;
    const p = result.matter = { kind, rectangles: [], vessels: [], lines: [], polylines: [], points: [], labels: {}, anchors: {}, handles: [] };
    const w = Math.min(600, layout.widthPx > 0 ? layout.widthPx : 600), u = 600 / w, narrow = p.narrow = w < 420;
    const math = typeof module === 'object' && module.exports ? require('./view-math.js') : root.Hikari.viewMath;
    const pos = (x, y) => ({ x: x * u, y: y * u });
    let bottom = 0;
    const text = (key, group, x, top, value, anchor = 'start', width = w - 20, color = 'text', below = false) => {
      const lines = math.wrapPictureText(value, width, 16);
      const item = { key, group, ...pos(x, top + 16), text: value, lines, width: width * u, color, attached: true, anchor, below };
      p.labels[key] = item; result.marks.push(item); if (!below) bottom = Math.max(bottom, top + lines.length * 20);
      return item;
    };
    const line = (key, group, x1, y1, x2, y2, color = 'normal', dashed = false, width = 2) => {
      const item = { key, group, from: pos(x1, y1), to: pos(x2, y2), color, dashed, width }; p.lines.push(item); bottom = Math.max(bottom, y1, y2); return item;
    };
    const poly = (key, group, points, color = 'normal', dashed = false) => {
      const item = { key, group, points: points.map(([x, y]) => pos(x, y)), color, width: 2, dashed }; p.polylines.push(item); bottom = Math.max(bottom, ...points.map(v => v[1])); return item;
    };
    const rect = (key, group, x, y, width, height, fill = 'paper', opacity = 1) => {
      const item = { key, group, ...pos(x, y), width: width * u, height: height * u, fill, opacity }; p.rectangles.push(item); bottom = Math.max(bottom, y + height); return item;
    };
    const point = (key, group, x, y, radius = 4, color = 'text') => {
      const item = { key, group, ...pos(x, y), radius: radius * u, color }; p.points.push(item); bottom = Math.max(bottom, y + radius); return item;
    };
    const arrow = (key, group, x, y, dx, dy, color) => {
      if (!dx && !dy) return;
      line(key, group, x, y, x + dx, y + dy, color, false, 3);
      const length = Math.hypot(dx, dy), a = dx / length, b = dy / length, head = Math.min(8, length * .4);
      poly(key + '-head', group, [[x + dx - head * a + 4 * b, y + dy - head * b - 4 * a], [x + dx, y + dy], [x + dx - head * a - 4 * b, y + dy - head * b + 4 * a]], color);
    };
    const knob = (id, handle, x, y, label) => { p.handles.push({ elementId: id, handle, ...pos(x, y), label }); bottom = Math.max(bottom, y + 15); };
    const anchor = (key, x, y, labelKeys) => { p.anchors[key] = { ...pos(x, y), labelKeys }; };
    const tick = (key, group, x, top, value, align = 'end') => { text(key, group, x, top, String(value), align, 55).tick = true; };
    if (kind === 'motion-compose') {
      const compose = m.view === 'compose', vectors = compose ? [m.a, m.b, m.resultant] : [{ dx: m.f.dx, dy: 0 }, { dx: 0, dy: m.f.dy }, m.f];
      const same = compose && m.a.dx * m.b.dy === m.a.dy * m.b.dx;
      const cell = Math.min(40, (w - 90) / 10), ox = 42, oy = 160 + 6 * cell;
      p.grid = { ...pos(ox, oy), cell: cell * u };
      for (let i = 0; i <= 10; i++) line('grid-x-' + i, 'el:grid', ox + i * cell, oy, ox + i * cell, oy - 6 * cell, 'cloud', false, 1);
      for (let i = 0; i <= 6; i++) line('grid-y-' + i, 'el:grid', ox, oy - i * cell, ox + 10 * cell, oy - i * cell, 'cloud', false, 1);
      point('origin', 'el:grid', ox, oy);
      text('origin', 'el:grid', 10, oy + 35, '作用点');
      text('scale', 'el:grid', w - 10, oy + 35, '1 目もり ＝ 1 N', 'end');
      const keys = compose ? ['a', 'b', 'resultant'] : ['fx', 'fy', 'f'];
      const names = compose ? ['力 A', '力 B', '合力'] : ['分力（右へ）', '分力（上へ）', 'もとの力'];
      const colors = ['bluePen', 'green', 'redPen'];
      vectors.forEach((v, i) => {
        const key = keys[i], group = i === 2 ? 'el:resultant' : 'el:force-' + (i ? 'b' : 'a');
        const length = Math.hypot(v.dx, v.dy), offset = same ? [-19, 19, 0][i] : !compose && (!m.f.dx || !m.f.dy) ? (i === 2 ? 18 : -18) : 0;
        const x = ox + (length ? v.dy / length * offset : 0), y = oy + (length ? v.dx / length * offset : 0);
        arrow(key, group, x, y, v.dx * cell, -v.dy * cell, colors[i]);
        text(key, i === 2 ? 'label:resultant' : group, 10, 8 + i * 44, names[i] + ' ' + m.texts[key], 'start', w - 20, colors[i]);
        if (compose && i < 2 || !compose && i === 2) knob(compose ? key : 'f', 'tip', x + v.dx * cell, y - v.dy * cell, names[i]);
      });
      if (!same && vectors[0].dx + vectors[0].dy && vectors[1].dx + vectors[1].dy) {
        const a = vectors[0], b = vectors[1], f = vectors[2];
        line('parallel-a', 'el:parallelogram', ox + a.dx * cell, oy - a.dy * cell, ox + f.dx * cell, oy - f.dy * cell, 'normal', true);
        line('parallel-b', 'el:parallelogram', ox + b.dx * cell, oy - b.dy * cell, ox + f.dx * cell, oy - f.dy * cell, 'normal', true);
      }
      text('rule', 'el:parallelogram', 10, oy + 67, same ? '同じ向きの力は、たし合わせる' : compose ? '平行四辺形の対角線が合力' : 'もとの力を対角線とする平行四辺形（長方形）の 2 辺が分力');
    } else if (kind === 'motion-slope') {
      const parallel = motion.tenthsText(m.parallelTenths), normal = motion.tenthsText(m.normalTenths);
      const stacked = !narrow && w < 560, gx = narrow || stacked ? 42 : w * .52 + 32, gy = stacked ? 610 : 310, gw = w - gx - 22, gh = 210;
      if (!narrow) {
        const angle = Number(m.angle) / DEG, x = w * .20, y = 150, length = w * .40, left = 18, sy = y + 26 - (x - left) * Math.tan(angle);
        line('slope', 'el:slope', left, sy, left + length, sy + length * Math.tan(angle), 'text', false, 3);
        poly('cart', 'el:slope', [[-22,-12],[22,-12],[22,12],[-22,12],[-22,-12]].map(([a,b]) => [x+a*Math.cos(angle)-b*Math.sin(angle),y+a*Math.sin(angle)+b*Math.cos(angle)]), 'text');
        for (const a of [-14,14]) point('wheel-' + a, 'el:slope', x + a*Math.cos(angle)-19*Math.sin(angle), y+a*Math.sin(angle)+19*Math.cos(angle), 5, 'text');
        text('cart', 'el:slope', x, y - 48, '台車', 'middle', 60);
        text('angle', 'el:slope', 10, 8, 'かたむき ' + m.angle + '°');
        const px = m.parallelTenths * Math.cos(angle), py = m.parallelTenths * Math.sin(angle), nx = -m.normalTenths * Math.sin(angle), ny = m.normalTenths * Math.cos(angle);
        arrow('gravity', 'label:gravity', x, y, 0, 100, 'redPen');
        arrow('parallel', 'el:components', x, y, px, py, 'ray'); arrow('normal', 'el:components', x, y, nx, ny, 'bluePen');
        line('component-a', 'el:components', x + px, y + py, x + px + nx, y + py + ny, 'normal', true);
        line('component-b', 'el:components', x + nx, y + ny, x + px + nx, y + py + ny, 'normal', true);
      } else {
        const summary = text('slope-summary', 'el:slope', 10, 0, '斜面のかたむき ' + m.angle + '°: 重力 10 N を、斜面に平行な分力 ' + parallel + ' N と、垂直な分力 ' + normal + ' N に分ける', 'start', w - 20, 'text', true);
        summary.groups = ['label:gravity', 'el:components', 'label:parallel', 'label:normal'];
      }
      text('graph-title', 'graph', gx - 30, gy - 265, 'テープの長さ〔cm〕', 'start', w - gx + 20);
      line('y-axis', 'graph', gx, gy - gh, gx, gy, 'text'); line('x-axis', 'graph', gx, gy, gx + gw, gy, 'text');
      for (const n of [0, 5, 10, 15, 20, 25]) tick('y-' + n, 'graph', gx - 7, gy - n / 25 * gh - 10, n);
      m.tapesTenths.forEach((n, i) => {
        const x = gx + (i + .5) * gw / 5, h = n / 250 * gh;
        rect('tape-' + i, 'graph', x - gw / 16, gy - h, gw / 8, h, 'bluePen', .4);
        text('tape-' + i, 'graph', x, gy - h - 32 - (i % 2 ? 0 : 18), motion.tenthsText(n), 'middle', 50);
      });
      text('graph-x', 'graph', gx + gw / 2, gy + 20, '0.1 秒ごとのテープ', 'middle', gw + 20);
      let y = Math.max(bottom + 16, 370);
      if (!narrow) { for (const [key, value] of [['gravity', '重力 10 N'], ['parallel', '平行な分力 ' + parallel + ' N'], ['normal', '垂直な分力 ' + normal + ' N']]) { text(key, 'label:' + key, 10, y, value); y = bottom + 8; } }
      text('tape', 'label:tape', 10, y, motion.tenthsText(m.stepTenths) + ' cm ずつ長くなる（値は暫定）'); anchor('tape', gx + gw / 2, gy - 70, ['tape']);
    } else if (kind === 'motion-work') {
      const direct = m.method === 'direct', slope = m.method === 'slope', name = { direct: 'そのまま', pulley: '動滑車 1 個', slope: '斜面（長さ 2 m）' }[m.method];
      const distance = direct ? '1 m 引き上げる' : slope ? '斜面にそって 2 m 引く' : 'ひもを 2 m 引く';
      const gx = narrow ? 42 : w * .52 + 30, gy = 310, gw = w - gx - 24, gh = 180;
      if (!narrow) {
        const x = w * .25, y = slope ? 290 - (x - 20) * Math.tan(Math.PI / 6) - 18 : 230;
        if (slope) { poly('slope', 'el:setup', [[20, 290], [20 + 180 * Math.cos(Math.PI / 6), 200], [20 + 180 * Math.cos(Math.PI / 6), 290], [20, 290]], 'text'); }
        if (m.method === 'pulley') {
          line('ceiling', 'el:setup', x - 65, 70, x + 65, 70, 'text', false, 3);
          point('pulley', 'el:setup', x, y - 55, 22, 'white').outline = true;
          poly('rope', 'el:setup', [[x - 22, 70], [x - 22, y - 55], ...Array.from({ length: 25 }, (_, i) => [x - 22 * Math.cos(i * Math.PI / 24), y - 55 + 22 * Math.sin(i * Math.PI / 24)]), [x + 22, 110]], 'text');
          line('hook', 'el:setup', x, y - 55, x, y, 'text'); text('pulley', 'el:setup', x - 28, y - 65, '動滑車', 'end', 65);
        }
        if (slope) poly('load', 'el:setup', [[-23,-15],[23,-15],[23,15],[-23,15],[-23,-15]].map(([a,b]) => [x+a*Math.cos(Math.PI/6)+b*.5,y-a*.5+b*Math.cos(Math.PI/6)]), 'text');
        else rect('load', 'el:setup', x - 23, y - 15, 46, 30, 'cloud');
        text('load', 'el:setup', x - 30, y - 25, '物体', 'end', 50);
        arrow('gravity', 'el:setup', x, y, 0, 60, 'redPen');
        arrow('force', 'label:force', m.method === 'pulley' ? x + 22 : x, m.method === 'pulley' ? 110 : y,
          slope ? m.force * 3 * Math.cos(Math.PI / 6) : 0, -m.force * 3 * (slope ? .5 : 1), 'bluePen');
        text('method', 'el:setup', 10, 8, name, 'start', gx - 25);
      } else {
        const summary = text('setup-summary', 'el:setup', 10, 0, name + ': 引く力 ' + m.force + ' N で、' + distance + '（重力 20 N の物体は 1 m 上がる）', 'start', w - 20, 'text', true);
        summary.groups = ['label:force', 'label:distance'];
      }
      text('graph-y', 'el:area', gx - 25, 65, '力〔N〕', 'start', 100);
      line('y-axis', 'el:area', gx, gy - gh - 10, gx, gy, 'text'); line('x-axis', 'el:area', gx, gy, gx + gw, gy, 'text');
      for (const n of [0, 10, 20]) tick('y-' + n, 'el:area', gx - 7, gy - n / 20 * gh - 10, n);
      for (const n of [1, 2]) tick('x-' + n, 'el:area', gx + n / 2 * gw, gy + 7, n, 'middle');
      const area = rect('area', 'el:area', gx, gy - m.force / 20 * gh, m.distance / 2 * gw, m.force / 20 * gh, 'bluePen', .22);
      const dw = direct ? gw : gw / 2, dh = direct ? gh / 2 : gh;
      poly('direct', 'el:direct', [[gx, gy], [gx, gy - dh], [gx + dw, gy - dh], [gx + dw, gy], [gx, gy]], 'normal', true);
      text('direct', 'el:direct', gx, 8, direct ? '破線: 道具を使うとき' : '破線: そのまま', 'start', gw);
      const wx = gx + (direct ? gw / 4 : gw * .75), wy = gy - (direct ? gh * .75 : gh / 4);
      text('work', 'label:work', wx, wy - 10, '20 J', 'middle', 70, 'bluePen').inside = [area.key]; anchor('work', wx, wy, ['work']);
      text('graph-x', 'el:area', gx + gw / 2, gy + 40, '引く距離〔m〕', 'middle', gw + 10);
      let y = bottom + 18;
      if (!narrow) for (const [key, value] of [['force', '引く力 ' + m.force + ' N'], ['distance', distance], ['gravity', '重力 20 N・物体は 1 m 上がる']]) { text(key, key === 'gravity' ? 'el:setup' : 'label:' + key, 10, y, value); y = bottom + 8; }
      text('formula', 'label:formula', 10, y, '仕事 ＝ 力 × 距離');
      text('power', 'label:power', 10, bottom + 8, '仕事率 ' + m.power + ' W（20 J ÷ ' + m.seconds + ' 秒）');
    } else {
      const stacked = w < 560, pw = stacked ? w : w * .57, radius = (pw - 40) / 1.5, cx = pw / 2, cy = 70, base = cy + radius;
      const bob = value => { const h = value.height / config.motion.stringCm * radius; return { x: cx + (value.side === 'left' ? -1 : value.side === 'right' ? 1 : 0) * Math.sqrt(2 * radius * h - h * h), y: base - h }; };
      const positions = motion.positions(m.start).map(v => ({ ...v, ...pos(bob(v).x, bob(v).y) }));
      p.positions = positions; p.pivot = pos(cx, cy); p.radius = radius * u; p.base = base * u;
      const b = bob(m), angle = Math.acos(1 - Number(m.start) / config.motion.stringCm);
      poly('path', 'el:pendulum', Array.from({ length: 65 }, (_, i) => { const a = -angle + i / 64 * angle * 2; return [cx + radius * Math.sin(a), cy + radius * Math.cos(a)]; }), 'normal', true);
      line('string', 'el:pendulum', cx, cy, b.x, b.y, 'text'); point('pivot', 'el:pendulum', cx, cy);
      point('bob', 'el:bob', b.x, b.y, 13, 'white').outline = true; knob('bob', 'position', b.x, b.y, 'おもり');
      const left = bob({ height: Number(m.start), side: 'left' }), right = bob({ height: Number(m.start), side: 'right' });
      text('left', 'el:pendulum', Math.max(40, left.x), 8, '左のはし', 'middle', 80); text('right', 'el:pendulum', Math.min(pw - 40, right.x), 38, '右のはし', 'middle', 80);
      for (const n of [0, 10, 20]) { const y = base - n / 60 * radius; tick('height-' + n, 'label:height', 49, y + (n === 0 ? 6 : -24), n + ' cm'); }
      line('height-guide', 'label:height', b.x + 16, b.y, Math.min(pw - 8, b.x + 45), b.y, 'normal', true);
      text('bottom', 'el:pendulum', pw / 2, base + 35, 'いちばん下（速さが最大）', 'middle', pw - 20);
      anchor('bottom', pw / 2, base + 46, ['bottom']); anchor('ends', cx, 36, ['left', 'right']);
      if (!narrow) {
        const gx = stacked ? 45 : pw + 25, gy = stacked ? base + 240 : base, gw = w - gx - 25, gh = 120;
        line('y-axis', 'label:pe', gx, gy - gh, gx, gy, 'text'); line('x-axis', 'label:pe', gx, gy, gx + gw, gy, 'text');
        for (const n of [0, 1, 2, 3, 4]) tick('energy-' + n, 'label:pe', gx - 7, gy - n / 4 * gh - 10, n);
        for (const [i, key, name, color] of [[0, 'pe', '位置', 'bluePen'], [1, 'ke', '運動', 'redPen']]) {
          const x = gx + (i + .5) * gw / 2, h = m[key] / 4 * gh;
          if (h) rect(key, 'label:' + key, x - 17, gy - h, 34, h, color, .4);
          text(key + '-value', 'label:' + key, x, gy - h - 24, String(m[key]), 'middle', 40);
          text(key + '-name', 'label:' + key, x, gy + 12, name, 'middle', 50);
        }
        line('sum', 'label:sum', gx, gy - m.total / 4 * gh, gx + gw, gy - m.total / 4 * gh, 'green', true);
      }
      const heightBoxes = [];
      for (const n of [0, 10, 20]) {
        const label = p.labels['height-' + n], y = base - n / 60 * radius;
        const width = math.pictureTextWidth(label.text, 16);
        const obstacles = Object.values(p.labels).filter(v => !v.key.startsWith('height-')).map(v => math.labelBox({ ...v, fontSize: 16 * u, textLength: Math.max(...v.lines.map(t => math.pictureTextWidth(t, 16 * u))) }));
        heightPlacement: for (const offset of n === 0 ? [6, -24] : [-24, 6]) for (let x = width + 8; x < pw - 16; x += 2) {
          const top = y + offset;
          const box = { left: (x - width) * u, right: (x + 10) * u, top: top * u, bottom: (top + 19.2) * u };
          if ([...heightBoxes, ...obstacles].some(v => math.crossesBox({ x1: (x + 4) * u, y1: y * u, x2: (x + 10) * u, y2: y * u }, v, 3 * u)) ||
              [...heightBoxes, ...obstacles].some(v => box.left - 4 * u < v.right && box.right + 4 * u > v.left && box.top - 4 * u < v.bottom && box.bottom + 4 * u > v.top) ||
              [...p.lines, ...p.polylines.flatMap(l => l.points.slice(1).map((to, i) => ({ from: l.points[i], to })))].some(l => math.crossesBox({ x1: l.from.x, y1: l.from.y, x2: l.to.x, y2: l.to.y }, box, 4 * u)) ||
              p.points.some(v => Math.hypot(Math.max(box.left - v.x, 0, v.x - box.right), Math.max(box.top - v.y, 0, v.y - box.bottom)) < v.radius + 4 * u)) continue;
          label.x = x * u; label.y = (top + 16) * u; line('height-tick-' + n, 'label:height', x + 4, y, x + 10, y); heightBoxes.push(box); break heightPlacement;
        }
      }
      let y = bottom + 18;
      text('height', 'label:height', 10, y, '高さ ' + m.height + ' cm'); y = bottom + 8;
      if (narrow) {
        const summary = text('energy-summary', 'label:pe', 10, 0, '位置エネルギー ' + m.pe + ' 目もり ＋ 運動エネルギー ' + m.ke + ' 目もり ＝ 力学的エネルギー ' + m.total + ' 目もり', 'start', w - 20, 'text', true);
        summary.groups = ['label:ke', 'label:sum']; anchor('sum', w / 2, y, ['energy-summary']);
      } else {
        text('pe', 'label:pe', 10, y, '位置エネルギー ' + m.pe + ' 目もり');
        text('ke', 'label:ke', 10, bottom + 8, '運動エネルギー ' + m.ke + ' 目もり（' + m.speedText + '）');
        text('sum', 'label:sum', 10, bottom + 8, '和は ' + m.total + ' 目もり'); anchor('sum', w / 2, bottom - 8, ['sum']);
      }
    }
    if (kind === 'motion-compose' || kind === 'motion-energy') {
      const keys = kind === 'motion-energy' ? ['left', 'right'] : m.view === 'compose' ? ['a', 'b', 'resultant'] : ['fx', 'fy', 'f'];
      const boxFor = label => math.labelBox({ ...label, fontSize: 16 * u, textLength: Math.max(...label.lines.map(t => math.pictureTextWidth(t, 16 * u))) });
      const segments = [...p.lines.filter(l => !l.key.startsWith('grid-')), ...p.polylines.flatMap(l => l.points.slice(1).map((to, i) => ({ from: l.points[i], to })))];
      for (const key of keys) {
        const label = p.labels[key], vector = kind === 'motion-energy' ? { to: p.positions[key === 'left' ? 0 : p.positions.length - 1] } : p.lines.find(l => l.key === key);
        if (!vector) continue;
        const own = boxFor(label), width = (own.right - own.left) / u, height = (own.bottom - own.top) / u;
        const tx = vector.to.x / u, ty = vector.to.y / u;
        const candidates = [tx + 22, tx - width - 22, tx - width / 2, 10, w - width - 10].flatMap(x =>
          [ty - height - 22, ty - height - 50, ty + 22, ty - height / 2, 8, 52, 96].map(top => ({ x: x * u, y: (top + 16) * u, anchor: 'start' })))
          .sort((a,b) => Math.hypot(a.x + width*u/2-vector.to.x,a.y-vector.to.y)-Math.hypot(b.x+width*u/2-vector.to.x,b.y-vector.to.y));
        for (const candidate of candidates) {
          const box = boxFor({ ...label, ...candidate });
          if (Math.min(box.left, 600-box.right, box.top, (bottom+7)*u-box.bottom) < 5*u ||
              Object.values(p.labels).filter(v=>v!==label).some(v=>{ const b=boxFor(v);return box.left-4*u<b.right && box.right+4*u>b.left && box.top-4*u<b.bottom && box.bottom+4*u>b.top; }) ||
              p.rectangles.some(r=>box.left<r.x+r.width+3*u && box.right>r.x-3*u && box.top<r.y+r.height+3*u && box.bottom>r.y-3*u) ||
              segments.some(l=>math.crossesBox({x1:l.from.x,y1:l.from.y,x2:l.to.x,y2:l.to.y},box,4*u)) ||
              [...p.points,...p.handles.map(h=>({...h,radius:16*u}))].some(v=>Math.hypot(Math.max(box.left-v.x,0,v.x-box.right),Math.max(box.top-v.y,0,v.y-box.bottom))<v.radius+3*u)) continue;
          Object.assign(label,candidate); break;
        }
      }
    }
    p.boardHeight = (bottom + 12) * u;
  }

  function weatherSpec(kind) {
    return { 'weather-pressure': ['weight', 'newtons', ['area'], 'おもりが板をおす力'],
      'weather-humidity': ['air', 'temp', ['vapor'], '気温'], 'weather-cloud': ['parcel', 'height', ['ground', 'dew'], '高さ'],
      'weather-front': ['station', 'position', ['front'], '観測地点'] }[kind];
  }
  function weatherMeasures(scene) {
    const e = scene.elements[0], o = scene.options;
    return scene.kind === 'weather-pressure' ? weather.pressure(e.newtons, o.area) : scene.kind === 'weather-humidity' ?
      weather.humidity(e.temp, o.vapor) : scene.kind === 'weather-cloud' ? weather.cloud(e.height, o.ground, o.dew) : weather.front(o.front, e.position);
  }
  function validateWeather(scene) {
    const errors = [], [type, field, options] = weatherSpec(scene.kind);
    if (!record(scene.options) || options.some(key => !Object.hasOwn(scene.options, key)) ||
        Object.keys(scene.options).some(key => !options.includes(key))) errors.push('必要な切り替えの値を入れてください');
    if (!Array.isArray(scene.elements) || scene.elements.length !== 1 || !record(scene.elements[0])) errors.push('必要な部品を一つ入れてください');
    else {
      const e = scene.elements[0];
      if (!short(e.id) || e.type !== type || Object.keys(e).some(key => !['id', 'type', field].includes(key))) errors.push('部品の id と種類と項目を確かめてください');
    }
    if (!errors.length && !weatherMeasures(scene)) errors.push('数値は範囲内の整数のきざみ、切り替えと地点は決められた文字列にしてください');
    return errors;
  }
  function weatherValue(scene, value) {
    const next = copy(scene); next.elements[0][weatherSpec(scene.kind)[1]] = value; return next;
  }
  function ionSpec(kind) {
    return { 'ion-atom': ['atom', null, ['atom', 'electrons'], 0],
      'ion-electrolysis': ['timer', 'minutes', ['source'], ION.electrolysisMax],
      'ion-neutral': ['dropper', 'added', ['graph'], ION.addedMax],
      'ion-battery': ['timer', 'minutes', ['metals'], ION.batteryMax] }[kind];
  }
  function ionMeasures(scene) {
    const o = scene.options, e = scene.elements[0];
    return scene.kind === 'ion-atom' ? ion.atom(o.atom, o.electrons) : scene.kind === 'ion-electrolysis' ?
      ion.electrolysis(e.minutes, o.source) : scene.kind === 'ion-neutral' ? ion.neutral(e.added, o.graph) : ion.battery(e.minutes, o.metals);
  }
  function validateIon(scene) {
    const errors = [], [type, field, options] = ionSpec(scene.kind);
    if (!record(scene.options) || Object.keys(scene.options).length !== options.length || options.some(k => !Object.hasOwn(scene.options, k))) errors.push('必要な切り替えの項目を入れてください');
    if (!Array.isArray(scene.elements) || scene.elements.length !== 1 || !record(scene.elements[0])) errors.push('必要な部品を一つだけ入れてください（id は重複できません）');
    else {
      const e = scene.elements[0], keys = ['id', 'type', ...(field ? [field] : [])];
      if (!short(e.id) || e.type !== type || Object.keys(e).length !== keys.length || keys.some(k => !Object.hasOwn(e, k))) errors.push('部品の種類・id・項目を確かめてください');
    }
    if (!errors.length && !ionMeasures(scene)) errors.push('数値は範囲内の整数、切り替えは決められた文字列にしてください');
    return errors;
  }
  function ionValue(scene, value) {
    const next = copy(scene); next.elements[0][ionSpec(scene.kind)[1]] = value; return next;
  }

  function elecMeasures(scene) {
    const o = scene.options, e = scene.elements[0];
    return scene.kind === 'elec-ohm' ? elec.ohm(o.resistor, e.volts, e.tried) : scene.kind === 'elec-circuit' ?
      elec.circuit(o.connection, o.order) : scene.kind === 'elec-power' ? elec.power(o.heater, e.minutes) : elec.magnet(o.current, o.magnet, o.amps);
  }
  function validateElec(scene) {
    const errors = [], kind = scene.kind, type = { 'elec-ohm': 'source', 'elec-circuit': 'circuit', 'elec-power': 'timer', 'elec-magnet': 'wire' }[kind];
    const options = { 'elec-ohm': ['resistor'], 'elec-circuit': ['connection', 'order'], 'elec-power': ['heater'], 'elec-magnet': ['current', 'magnet', 'amps'] }[kind];
    if (!record(scene.options) || Object.keys(scene.options).length !== options.length || options.some(k => !Object.hasOwn(scene.options, k))) errors.push('電流の切り替えを決められた項目で指定してください');
    if (!Array.isArray(scene.elements) || scene.elements.length !== 1 || !record(scene.elements[0])) errors.push('必要な部品を1つだけ入れてください');
    else {
      const e = scene.elements[0], keys = ['id', 'type', ...(kind === 'elec-ohm' ? ['volts', 'tried'] : kind === 'elec-power' ? ['minutes'] : [])];
      if (!short(e.id) || e.type !== type || Object.keys(e).length !== keys.length || keys.some(k => !Object.hasOwn(e, k))) errors.push('部品の種類・id・項目が正しくありません');
      if (kind === 'elec-ohm' && !Array.isArray(e.tried)) errors.push('ためした電圧は配列にしてください');
    }
    if (!errors.length && !elecMeasures(scene)) errors.push('数値は範囲内の整数、切り替えは決められた値にしてください。ためした点は重複なしの昇順で今の電圧を含めてください');
    return errors;
  }
  function elecSetValue(scene, value) {
    const next = copy(scene), e = next.elements[0];
    if (scene.kind === 'elec-ohm') { e.volts = value; e.tried = [...new Set([...e.tried, value])].sort((a, b) => a - b); }
    else e.minutes = value;
    return next;
  }
  function elecHandle(scene) {
    const ohm = scene.kind === 'elec-ohm', field = ohm ? 'volts' : 'minutes', range = E[field], l = E.control;
    return { elementId: scene.elements[0].id, handle: field, label: ohm ? '電源の電圧' : '時間',
      x: l.x + (scene.elements[0][field] - range.min) / (range.max - range.min) * l.width, y: l.y };
  }

  function chemMeasures(scene) {
    const o = scene.options, e = scene.elements[0];
    return scene.kind === 'chem-equation' ? chem.equation(o.reaction, o.a, o.b, o.c) : scene.kind === 'chem-mass' ?
      chem.mass(o.metal, e.massTenths, e.tried) : scene.kind === 'chem-decompose' ? chem.decompose(e.minutes, o.model) : chem.heat(o.reaction, e.minutes);
  }
  function validateChem(scene) {
    const kind = scene.kind, errors = [], type = kind === 'chem-equation' ? 'equation' : kind === 'chem-mass' ? 'metal' : 'timer';
    const options = kind === 'chem-equation' ? ['reaction', 'a', 'b', 'c'] : [kind === 'chem-mass' ? 'metal' : kind === 'chem-decompose' ? 'model' : 'reaction'];
    if (!record(scene.options) || Object.keys(scene.options).length !== options.length || options.some(k => !Object.hasOwn(scene.options, k))) errors.push('化学の切り替えを決められた項目で指定してください');
    if (!Array.isArray(scene.elements) || scene.elements.length !== 1 || !record(scene.elements[0])) errors.push('必要な部品を1つだけ入れてください');
    else {
      const e = scene.elements[0], keys = ['id', 'type', ...(kind === 'chem-mass' ? ['massTenths', 'tried'] : type === 'timer' ? ['minutes'] : [])];
      if (!short(e.id) || e.type !== type || Object.keys(e).length !== keys.length || keys.some(k => !Object.hasOwn(e, k))) errors.push('部品の種類・id・項目が正しくありません');
      if (kind === 'chem-mass' && !Array.isArray(e.tried)) errors.push('ためした質量は配列にしてください');
    }
    if (!errors.length && !chemMeasures(scene)) errors.push('数値は範囲内の整数のきざみ、切り替えは決められた値にしてください。ためした点は重複なしの昇順で今の質量を含めてください');
    return errors;
  }

  function chemRange(scene) { return scene.kind === 'chem-mass' ? C.metals[scene.options.metal] : scene.kind === 'chem-decompose' ? C.decompose : C.heat; }
  function chemPosition(scene) {
    const m = chemMeasures(scene), l = C.layout;
    if (scene.kind === 'chem-mass') { const r = C.metals[m.metal]; return { x: l.mass.x + m.massTenths / r.max * l.mass.width, y: l.mass.y - m.oxygenTenths / r.maxOxygen * l.mass.height }; }
    if (scene.kind === 'chem-decompose') return { x: l.timer.x + m.minutes / C.decompose.max * l.timer.width, y: l.timer.y };
    return { x: l.heat.x + m.minutes / C.heat.max * l.heat.width, y: l.heat.y - m.temp / 80 * l.heat.height };
  }
  function chemSetValue(scene, value) {
    const next = copy(scene), e = next.elements[0];
    if (scene.kind === 'chem-mass') { e.massTenths = value; e.tried = [...new Set([...e.tried, value])].sort((a, b) => a - b); }
    else e.minutes = value;
    return next;
  }

  // 線分も半直線も盤の四辺で切る。始点が盤の外でも、見える部分だけを返す。
  function ray(result, start, dir, end = Infinity, style = 'solid', role) {
    if (dir.x === 0 && dir.y === 0) return;
    let low = 0, high = end;
    for (const [key, limit] of [['x', W], ['y', H]]) {
      if (dir[key] === 0) { if (start[key] < 0 || start[key] > limit) return; }
      else {
        const a = -start[key] / dir[key], b = (limit - start[key]) / dir[key];
        low = Math.max(low, Math.min(a, b));
        high = Math.min(high, Math.max(a, b));
      }
    }
    if (high <= low) return;
    const a = add(start, scale(dir, low)), b = add(start, scale(dir, high));
    if (geometry.len(geometry.sub(a, b)) <= EPS) return;
    result.rays.push({ x1: clamp(a.x, 0, W), y1: clamp(a.y, 0, H),
      x2: clamp(b.x, 0, W), y2: clamp(b.y, 0, H), style, arrow: style === 'solid', role });
  }
  function segment(result, a, b, style = 'solid', role) { ray(result, a, geometry.sub(b, a), 1, style, role); }
  function mark(result, key, p, text, away) {
    result.marks.push({ key, x: clamp(p.x, 0, W), y: clamp(p.y, 0, H), text, ...(away ? { away } : {}) });
  }
  function normalMark(result, vertex, normal) {
    // 描画する法線の長さ 190 と盤の端の、近い方に文字を添える。
    let distance = 190;
    for (const [key, limit] of [['x', W], ['y', H]]) {
      if (normal[key] > 0) distance = Math.min(distance, (limit - vertex[key]) / normal[key]);
      else if (normal[key] < 0) distance = Math.min(distance, -vertex[key] / normal[key]);
    }
    const right = normal.y < 0 ? { x: -normal.y, y: normal.x } : { x: normal.y, y: -normal.x };
    mark(result, 'normal', add(vertex, scale(normal, distance)), '法線', right);
  }
  function angle(result, key, name, vertex, normal, direction) {
    const fromDeg = Math.atan2(normal.y, normal.x) * DEG;
    const delta = geometry.normalizeDeg(Math.atan2(direction.y, direction.x) * DEG - fromDeg);
    result.angles.push({ key, name, valueDeg: optics.incidenceDeg(direction, normal),
      vertex: { x: vertex.x, y: vertex.y }, fromDeg, toDeg: fromDeg + delta });
  }
  function addImage(result, kind, x, y, height) {
    const offBoard = x < 0 || x > W || y < 0 || y > H || y - height < 0 || y - height > H;
    result.images.push({ kind, x, y, height, offBoard });
    if (offBoard) result.notes.push('像はこの先にできます');
  }

  function traceStraight(scene, result) {
    const src = part(scene, 'source'), blocker = part(scene, 'blocker'), screen = part(scene, 'screen');
    const ratio = (screen.x - src.x) / (blocker.x - src.x);
    const ends = [-1, 1].map(sign => src.y + (blocker.y + sign * blocker.height / 2 - src.y) * ratio);
    ends.forEach(y => segment(result, src, { x: screen.x, y }, 'solid', 'edge'));
    const shadowTop = clamp(ends[0], screen.y - screen.height / 2, screen.y + screen.height / 2);
    const shadowBottom = clamp(ends[1], screen.y - screen.height / 2, screen.y + screen.height / 2);
    result.measures = { shadowTop, shadowBottom, shadowSize: shadowBottom - shadowTop };
    mark(result, 'blocker', { x: blocker.x, y: blocker.y - blocker.height / 2 }, 'ついたて', { x: 1, y: 0 });
    mark(result, 'screen', { x: screen.x, y: screen.y - screen.height / 2 }, 'スクリーン', { x: 1, y: 0 });
    if (shadowBottom > shadowTop) mark(result, 'shadow', { x: screen.x, y: (shadowTop + shadowBottom) / 2 }, '影');
  }

  function traceReflect(scene, result) {
    const src = part(scene, 'source'), mirror = part(scene, 'mirror');
    const { normal, a } = mirrorFrame(mirror);
    const incoming = geometry.sub(mirror, src), outgoing = optics.reflect(incoming, normal);
    segment(result, src, mirror, 'solid', 'incident');
    ray(result, mirror, outgoing, Infinity, 'solid', 'reflected');
    angle(result, 'in', '入射角', mirror, normal, geometry.sub(src, mirror));
    angle(result, 'out', '反射角', mirror, normal, outgoing);
    normalMark(result, mirror, normal);
    mark(result, 'mirror', a, '鏡', scale(normal, -1));
    result.measures = { incidenceDeg: result.angles[0].valueDeg, reflectionDeg: result.angles[1].valueDeg, mirrorTiltDeg: mirror.tiltDeg };
  }

  function traceMirrorImage(scene, result) {
    const object = part(scene, 'object'), eye = part(scene, 'eye'), mirror = part(scene, 'mirror');
    const imageX = 2 * mirror.x - object.x;
    const tip = { x: object.x, y: object.y - object.height }, imageTip = { x: imageX, y: tip.y };
    for (const sign of [-1, 1]) {
      const target = { x: eye.x, y: eye.y + sign * config.motion.eyeSpread };
      const hit = geometry.intersectLine(target, geometry.sub(imageTip, target),
        { x: mirror.x, y: 0 }, { x: mirror.x, y: H });
      segment(result, tip, hit, 'solid', 'to-mirror');
      segment(result, hit, target, 'solid', 'to-eye');
      segment(result, hit, imageTip, 'dashed', 'extension');
    }
    addImage(result, 'mirror', imageX, object.y, object.height);
    mark(result, 'mirror', { x: mirror.x, y: mirror.y - mirror.length / 2 }, '鏡', { x: 1, y: 0 });
    mark(result, 'eye', eye, '目');
    result.measures = { objectDistance: mirror.x - object.x, imageDistance: imageX - mirror.x };
  }

  function traceRefract(scene, result) {
    const src = part(scene, 'source'), boundary = part(scene, 'boundary');
    const { direction, medium } = scene.options;
    const entering = direction === 'air-to-medium';
    const n1 = config.refractiveIndex[entering ? 'air' : medium];
    const n2 = config.refractiveIndex[entering ? medium : 'air'];
    const normal = { x: 0, y: entering ? -1 : 1 };
    const incoming = geometry.sub(boundary, src);
    const incidenceDeg = optics.incidenceDeg(incoming, normal);
    const refraction = optics.refract(incidenceDeg, n1, n2);
    segment(result, src, boundary, 'solid', 'incident');
    const reflected = optics.reflect(incoming, normal);
    if (refraction.total) {
      ray(result, boundary, reflected, Infinity, 'solid', 'reflected');
      result.notes.push('全反射');
    } else {
      const t = refraction.refractionDeg / DEG;
      const outgoing = { x: Math.sign(incoming.x) * Math.sin(t), y: -normal.y * Math.cos(t) };
      ray(result, boundary, outgoing, Infinity, 'solid', 'refracted');
      // 通常の屈折でも境界で一部が反射する。角度の out は屈折角を示す。
      ray(result, boundary, reflected, Infinity, 'solid', 'reflected');
    }
    angle(result, 'in', '入射角', boundary, normal, geometry.sub(src, boundary));
    if (refraction.total) angle(result, 'out', '反射角', boundary, normal, reflected);
    else {
      const t = refraction.refractionDeg / DEG;
      angle(result, 'out', '屈折角', boundary, scale(normal, -1),
        { x: Math.sign(incoming.x) * Math.sin(t), y: -normal.y * Math.cos(t) });
    }
    normalMark(result, boundary, normal);
    mark(result, 'air', { x: 16, y: boundary.y - 28 }, '空気');
    mark(result, 'medium', { x: 16, y: boundary.y + 28 }, medium === 'water' ? '水' : 'ガラス');
    result.measures = { incidenceDeg, refractionDeg: refraction.refractionDeg, totalReflection: refraction.total,
      criticalDeg: optics.criticalDeg(n1, n2), direction, medium };
  }

  function lensMarks(result, lens) {
    for (const [key, sign] of [['focus-left', -1], ['focus-right', 1]]) {
      const x = lens.x + sign * lens.focalLength;
      if (x < 0 || x > W || lens.y < 0 || lens.y > H) continue;
      mark(result, key, { x, y: lens.y }, '焦点', { x: 0, y: 1 });
    }
    mark(result, 'axis', { x: W - 60, y: lens.y }, '光軸', { x: 0, y: 1 });
  }

  function traceLens(scene, result) {
    const src = part(scene, 'source'), lens = part(scene, 'lens');
    const offset = lens.y - src.y;
    const focus = { x: lens.x + lens.focalLength, y: lens.y };
    for (const height of [-offset, 0, offset]) {
      const hit = { x: lens.x, y: lens.y + height };
      segment(result, { x: src.x, y: hit.y }, hit, 'solid', 'to-lens');
      segment(result, hit, focus, 'solid', 'to-focus');
      ray(result, focus, { x: lens.focalLength, y: -height }, Infinity, 'solid', 'beyond-focus');
    }
    lensMarks(result, lens);
    result.measures = { focalLength: lens.focalLength, beamOffset: offset };
  }

  function traceLensImage(scene, result) {
    const object = part(scene, 'object'), lens = part(scene, 'lens'), screen = part(scene, 'screen');
    const a = lens.x - object.x, f = lens.focalLength, h = object.height;
    const image = optics.thinLens(a, f);
    const tip = { x: object.x, y: object.y - h };
    const paths = [
      { hit: { x: lens.x, y: tip.y }, dir: { x: f, y: h }, role: 'ray1' },
      { hit: { x: lens.x, y: lens.y }, dir: { x: a, y: h }, role: 'ray2' },
    ];
    // 焦点の上では「手前の焦点を通る光」はレンズと平行になり、レンズへ届かない。
    if (image.kind !== 'none') paths.push({ hit: { x: lens.x, y: lens.y + h * f / (a - f) }, dir: { x: 1, y: 0 }, role: 'ray3' });
    for (const { hit, dir, role } of paths) {
      if (!between(hit.y, lens.y - config.lensHalfHeight, lens.y + config.lensHalfHeight)) continue;
      segment(result, tip, hit, 'solid', role);
      ray(result, hit, dir, Infinity, 'solid', role);
      if (image.kind === 'virtual') ray(result, hit, scale(dir, -1), Infinity, 'dashed', 'extension');
    }
    lensMarks(result, lens);
    if (image.kind === 'none') result.notes.push('像はできません（レンズを出た光が平行になります）');
    else {
      if (image.kind === 'virtual') result.notes.push('虚像（スクリーンには映りません）');
      addImage(result, image.kind, lens.x + (image.inverted ? image.b : -image.b), lens.y,
        (image.inverted ? -1 : 1) * h * image.magnification);
    }
    result.measures = { objectDistance: a, imageDistance: image.b, magnification: image.magnification,
      imageKind: image.kind, inverted: image.inverted,
      screenSharp: image.kind === 'real' && Math.abs(screen.x - lens.x - image.b) <= config.positionTolerance };
  }

  function soundGrid(layout) {
    return { x: layout.x, y: layout.axisY - 4 * layout.cellH, width: layout.width, height: 8 * layout.cellH,
      cols: S.cells, rows: 8, cellW: layout.width / S.cells, cellH: layout.cellH, axisY: layout.axisY };
  }

  function soundWave(frequency, amplitude, grid) {
    const count = sound.cycles(frequency, S.windowSec), offsets = new Set([0, grid.width]);
    for (let x = 0; x < grid.width; x += 2) offsets.add(x);
    // 山・谷と横軸を通る点も入れ、粗い標本で振幅や振動の回数を失わない。
    for (let quarter = 1; quarter <= count * 4; quarter++) offsets.add(quarter / (count * 4) * grid.width);
    const points = [...offsets].sort((a, b) => a - b).map(x => ({ x: grid.x + x,
      y: grid.axisY - grid.cellH * sound.wavePoint(frequency, amplitude, x / grid.width * S.windowSec) }));
    const peak = { x: grid.x + grid.width / count / 4, y: grid.axisY - amplitude * grid.cellH };
    return { wave: { points }, amplitude: { from: { x: peak.x, y: grid.axisY }, to: peak } };
  }

  function soundLabel(result, key, p, text) {
    mark(result, key, p, text);
    result.sound.labels[key] = result.marks[result.marks.length - 1];
  }

  function traceSoundWave(scene, result) {
    const e = part(scene, 'wave'), layout = S.layout.wave, grid = soundGrid(layout);
    const shapes = soundWave(e.frequencyHz, e.amplitude, grid);
    const periodWidth = grid.width / sound.cycles(e.frequencyHz, S.windowSec);
    const startX = e.frequencyHz < 125 ? grid.x : shapes.amplitude.to.x;
    const y = grid.y - 16;
    shapes.amplitude.guide = { from: { ...shapes.amplitude.to },
      to: { x: grid.x + layout.amplitudeCol * grid.cellW, y: shapes.amplitude.to.y } };
    result.sound = { kind: scene.kind, fork: { x: layout.forkX, y: grid.axisY }, grid, ...shapes,
      period: { from: { x: startX, y }, to: { x: startX + periodWidth, y }, y }, labels: {} };
    result.measures = { frequencyHz: e.frequencyHz, amplitude: e.amplitude,
      cycles: sound.cycles(e.frequencyHz, S.windowSec), periodSec: 1 / e.frequencyHz };
    soundLabel(result, 'tuning-fork', { x: 20, y: 260 }, 'おんさ（音源）');
    soundLabel(result, 'grid', { x: grid.x, y: 400 }, '1 目もり ＝ 0.001 秒');
    soundLabel(result, 'amplitude', { x: shapes.amplitude.from.x + 12, y: (grid.axisY + shapes.amplitude.to.y) / 2 }, '振幅');
    soundLabel(result, 'period', { x: (startX * 2 + periodWidth) / 2, y: 20 }, '1 回の振動');
    soundLabel(result, 'frequency', { x: 400, y: 20 }, '振動数 ' + result.measures.frequencyHz + ' Hz');
  }

  function traceSoundString(scene, result) {
    const e = part(scene, 'string'), layout = S.layout.string, grid = soundGrid(layout);
    const { thickness, tension } = scene.options;
    const frequency = sound.stringFrequency(e.lengthPercent, thickness, tension);
    const initial = sound.stringFrequency(S.string.length.initial, S.string.initial.thickness, S.string.initial.tension);
    const from = { x: layout.x, y: layout.stringY };
    const bridge = { x: layout.x + layout.width * e.lengthPercent / 100, y: layout.stringY };
    const shapes = soundWave(frequency, e.pluck, grid);
    result.sound = { kind: scene.kind,
      box: { x: layout.boxX, y: layout.boxY, width: layout.boxWidth, height: layout.boxHeight },
      string: { from, to: { x: layout.x + layout.width, y: layout.stringY }, thick: thickness === 'thick' },
      bridge, vibration: { from: { ...from }, to: { ...bridge }, heightPx: layout.pluckPx * e.pluck },
      grid, ...shapes, labels: {} };
    result.measures = { pitch: sound.compare(frequency, initial),
      loudness: { higher: 'louder', same: 'same', lower: 'softer' }[sound.compare(e.pluck, S.string.pluck.initial)],
      thickness, tension, lengthPercent: e.lengthPercent, pluck: e.pluck, cycles: sound.cycles(frequency, S.windowSec) };
    soundLabel(result, 'string', { x: 90, y: 75 }, '弦');
    soundLabel(result, 'bridge', { x: bridge.x, y: 160 }, 'ことじ');
    soundLabel(result, 'grid', { x: grid.x, y: 410 }, '1 目もり ＝ 0.001 秒');
    soundLabel(result, 'amplitude', { x: shapes.amplitude.from.x + 12,
      y: (grid.axisY + shapes.amplitude.to.y) / 2 }, '振幅');
  }

  function listenerX(distance) {
    const layout = S.layout.speed;
    return layout.listenerMinX + (distance - S.distance.min) / (S.distance.max - S.distance.min) *
      (layout.listenerMaxX - layout.listenerMinX);
  }

  function traceSoundSpeed(scene, result) {
    const distance = part(scene, 'listener').distance, layout = S.layout.speed;
    const firework = { x: layout.fireworkX, y: layout.fireworkY }, x = listenerX(distance);
    const ear = { x, y: layout.earY }, eye = { x, y: layout.eyeY };
    const dx = ear.x - firework.x, dy = ear.y - firework.y, radius = Math.hypot(dx, dy);
    const offset = { x: dy / radius * layout.arrowOffset, y: -dx / radius * layout.arrowOffset };
    const waves = [];
    for (let i = 1; i <= 4; i++) {
      const r = radius * i / 4;
      // 右下の弧を盤の右辺・下辺で切る。最外周は必ず耳を通る。
      const startDeg = Math.acos(Math.min(1, (W - firework.x) / r)) * DEG;
      const endDeg = Math.asin(Math.min(1, (H - firework.y) / r)) * DEG;
      waves.push({ cx: firework.x, cy: firework.y, r, startDeg, endDeg });
    }
    result.sound = { kind: scene.kind, firework,
      ground: { from: { x: 30, y: layout.groundY }, to: { x: 580, y: layout.groundY } },
      listener: { x, feetY: layout.groundY, ear, eye }, waves,
      distanceArrow: { from: add(firework, offset), to: add(ear, offset) }, labels: {} };
    const delayTenths = sound.delayTenths(distance);
    result.measures = { distance, delayTenths, delaySec: delayTenths / 10, speed: S.speed };
    segment(result, firework, eye, 'dotted', 'light');
    soundLabel(result, 'firework', { x: 25, y: 45 }, '花火（音源）');
    soundLabel(result, 'listener', { x, y: 385 }, '見る人');
    soundLabel(result, 'distance', add({ x: (firework.x + ear.x) / 2, y: (firework.y + ear.y) / 2 }, scale(offset, 2)), distance + ' m');
    soundLabel(result, 'time', { x: Math.min(x, 400), y: 265 }, (delayTenths / 10).toFixed(1) + ' 秒後に聞こえる');
    soundLabel(result, 'speed', { x: 330, y: 30 }, '音の速さ 約 ' + S.speed + ' m/s');
  }

  function forceLabel(result, key, p, text) {
    mark(result, key, p, text);
    result.force.labels[key] = result.marks[result.marks.length - 1];
  }

  function traceForceSpring(scene, result) {
    const { weights, spring } = scene.options, l = F.layout.spring;
    const forceTenths = force.forceTenths(weights), stretchMm = force.stretchMm(weights, spring);
    const top = { x: l.x, y: l.y }, naturalBottom = { x: l.x, y: l.y + l.naturalLength };
    const bottom = { x: l.x, y: naturalBottom.y + stretchMm / 10 * l.cmPx };
    const springPoints = end => {
      const points = [top, { x: l.x, y: top.y + 10 }];
      for (let i = 0; i < l.turns * 2; i++) points.push({
        x: l.x + (i % 2 ? l.halfWidth : -l.halfWidth),
        y: top.y + 10 + (end.y - top.y - 20) * (i + .5) / (l.turns * 2),
      });
      points.push({ x: l.x, y: end.y - 10 }, end);
      return points;
    };
    const points = springPoints(bottom), naturalPoints = springPoints(naturalBottom);
    const weightBottom = { x: bottom.x, y: bottom.y + weights * l.weightHeight };
    const origin = { x: l.graphX, y: l.graphY };
    const graphPoints = Array.from({ length: F.weights.max + 1 }, (_, n) => ({
      x: origin.x + n * l.graphStepX, y: origin.y - force.stretchMm(n, spring) / 10 * l.graphCmPx, current: n === weights,
    }));
    result.force = { kind: scene.kind,
      stand: { lines: [[{ x: 60, y: l.y }, { x: 180, y: l.y }],
        [{ x: 70, y: l.y }, { x: 70, y: 390 }], [{ x: 40, y: 390 }, { x: 250, y: 390 }]] },
      spring: { points, naturalPoints, top, bottom, naturalBottom },
      weights: Array.from({ length: weights }, (_, i) => ({ x: l.x - l.weightWidth / 2,
        y: bottom.y + i * l.weightHeight, width: l.weightWidth, height: l.weightHeight })),
      stretch: weights ? { from: { x: 100, y: naturalBottom.y }, to: { x: 100, y: bottom.y } } : null,
      forceArrow: weights ? { from: weightBottom, to: { x: weightBottom.x, y: weightBottom.y + weights * l.forceStep } } : null,
      graph: { origin, xEnd: { x: 580, y: origin.y }, yEnd: { x: origin.x, y: 60 },
        xTicks: graphPoints.map((p, i) => ({ x: p.x, text: force.tenthsText(force.forceTenths(i)) })),
        yTicks: Array.from({ length: 11 }, (_, i) => ({ y: origin.y - i * l.graphCmPx, text: String(i) })),
        line: { from: { ...origin }, to: { x: graphPoints[5].x, y: graphPoints[5].y } }, points: graphPoints }, labels: {} };
    result.measures = { weights, spring, forceTenths, stretchMm };
    forceLabel(result, 'spring', { x: 175, y: 110 }, 'ばね ' + spring);
    forceLabel(result, 'weights', { x: 175, y: bottom.y + 15 }, weights ? 'おもり ' + weights + ' 個' : 'おもり なし');
    forceLabel(result, 'stretch', { x: 85, y: naturalBottom.y - 15 }, 'のび');
    forceLabel(result, 'force', { x: 175, y: weightBottom.y + weights * l.forceStep / 2 }, force.tenthsText(forceTenths) + ' N');
    forceLabel(result, 'graph-x', { x: 430, y: 390 }, '力の大きさ〔N〕');
    forceLabel(result, 'graph-y', { x: 330, y: 40 }, 'ばねののび〔cm〕');
  }

  function forceGrid(l) { return { x: l.x - 8 * l.cell, y: l.y - 5 * l.cell, width: 16 * l.cell, height: 10 * l.cell, cell: l.cell }; }
  function forceVector(direction) { return { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } }[direction]; }
  function forceArrow(from, newtons, direction, cell) { return { from, to: add(from, scale(forceVector(direction), newtons * cell)) }; }

  function forceOrigin(direction) {
    const l = F.layout.arrow;
    return { x: l.x, y: l.y - forceVector(direction).y * l.verticalOffset };
  }

  function traceForceArrow(scene, result) {
    const { newtons, direction } = part(scene, 'force'), l = F.layout.arrow;
    const application = forceOrigin(direction), arrow = forceArrow(application, newtons, direction, l.cell);
    const v = forceVector(direction), offset = { x: -v.y * l.magnitudeOffset, y: v.x * l.magnitudeOffset };
    const magnitude = { from: add(arrow.from, offset), to: add(arrow.to, offset) };
    result.force = { kind: scene.kind, grid: forceGrid({ ...l, ...application }),
      box: { x: application.x - l.boxSize / 2, y: application.y - l.boxSize / 2, width: l.boxSize, height: l.boxSize },
      application, arrow, magnitude, labels: {} };
    result.measures = { newtons, direction };
    forceLabel(result, 'box', { x: l.x - 30, y: l.y - 45 }, '箱');
    forceLabel(result, 'application', add(application, { x: 12, y: 55 }), '作用点');
    forceLabel(result, 'direction', add(arrow.to, { x: 12, y: -12 }), '力の向き');
    forceLabel(result, 'magnitude', add(scale(add(magnitude.from, magnitude.to), .5), { x: 12, y: 20 }), '力の大きさ ' + newtons + ' N');
    forceLabel(result, 'scale', { x: 360, y: 400 }, '1 目もり ＝ 1 N');
  }

  function pullArrow(e, line) {
    const l = F.layout.balance, sign = e.side === 'left' ? -1 : 1;
    return forceArrow({ x: l.x + sign * l.cardSize / 2, y: l.y + (line === 'offset' ? sign * l.offset : 0) }, e.newtons, e.side, l.cell);
  }

  function traceForceBalance(scene, result) {
    const l = F.layout.balance, line = scene.options.line;
    const left = scene.elements.find(e => e.side === 'left'), right = scene.elements.find(e => e.side === 'right');
    const state = force.balanceState(left.newtons, right.newtons, line);
    const pulls = { left: pullArrow(left, line), right: pullArrow(right, line) };
    result.force = { kind: scene.kind, grid: forceGrid(l),
      card: { x: l.x - l.cardSize / 2, y: l.y - l.cardSize / 2, width: l.cardSize, height: l.cardSize }, pulls,
      lines: (line === 'same' ? [l.y] : [pulls.left.from.y, pulls.right.from.y]).map(y => ({ from: { x: 44, y }, to: { x: 556, y } })), labels: {} };
    result.measures = { left: left.newtons, right: right.newtons, line, state };
    forceLabel(result, 'card', { x: 275, y: 145 }, '厚紙');
    forceLabel(result, 'left', { x: 80, y: pulls.left.to.y - 25 }, '左の力 ' + left.newtons + ' N');
    forceLabel(result, 'right', { x: 400, y: pulls.right.to.y - 25 }, '右の力 ' + right.newtons + ' N');
    forceLabel(result, 'state', { x: 180, y: 330 }, { balanced: 'つり合っている（動かない）',
      'moves-right': 'つり合わない（右へ動く）', 'moves-left': 'つり合わない（左へ動く）', turns: 'つり合わない（回って動く）' }[state]);
    forceLabel(result, 'scale', { x: 360, y: 400 }, '1 目もり ＝ 1 N');
  }

  function matterHandles(scene) {
    const names = { volume: '体積', sugar: '砂糖', water: '水', temperature: '温度', minutes: '加熱した時間' };
    return scene.elements.flatMap(e => fields[e.type].map(handle => {
      const r = T.ranges[handle], l = T.layout[handle], distance = (e[handle] - r.min) / (r.max - r.min) * l.length;
      return { elementId: e.id, handle, label: names[handle], x: l.x + (l.vertical ? 0 : distance), y: l.y - (l.vertical ? distance : 0) };
    }));
  }

  // 図形と文字はすべて盤座標。group は台本の draw と対応する。
  function traceMatter(scene, result, layout = {}) {
    const kind = scene.kind, e = scene.elements[0], substance = scene.options?.substance;
    const m = kind === 'matter-density' ? matter.density(substance, part(scene, 'block').volume) :
      kind === 'matter-solution' ? matter.solution(e.sugar, e.water) :
        kind === 'matter-solubility' ? matter.solubility(substance, e.temperature) : matter.heating(e.minutes);
    result.measures = m;
    const shapes = result.matter = { kind, rectangles: [], vessels: [], lines: [], polylines: [], points: [], labels: {}, anchors: {} };
    const compact = layout.widthPx > 0 && layout.widthPx < 420;
    const label = (key, group, x, y, text, width = 260, color = 'text') => {
      const item = { key, group, x, y, text, width, color };
      shapes.labels[key] = item; result.marks.push(item); return item;
    };
    const rect = (key, group, box, fill = 'paper', opacity = 1) => {
      const item = { key, group, ...box, fill, opacity }; shapes.rectangles.push(item); return item;
    };
    const line = (key, group, from, to, color = 'normal', dashed = false, width = 2) => {
      const item = { key, group, from, to, color, dashed, width }; shapes.lines.push(item); return item;
    };
    const poly = (key, group, points, color = 'bluePen', width = 3, dashed = false) => {
      const item = { key, group, points, color, width, dashed }; shapes.polylines.push(item); return item;
    };
    const point = (key, group, x, y, radius = 6, color = 'ray') => {
      const item = { key, group, x, y, radius, color }; shapes.points.push(item); return item;
    };
    const vessel = (key, group, b, surface) => {
      shapes.vessels.push({ key, ...b });
      rect(key + '-water', group, { x: b.x, y: surface, width: b.width, height: b.y + b.height - surface }, 'bluePen', .14);
      line(key + '-surface', group, { x: b.x, y: surface }, { x: b.x + b.width, y: surface }, 'bluePen');
      poly(key, group, [{ x: b.x, y: b.y }, { x: b.x, y: b.y + b.height },
        { x: b.x + b.width, y: b.y + b.height }, { x: b.x + b.width, y: b.y }], 'text');
    };
    const slider = (field, group, title) => {
      const l = T.layout[field], r = T.ranges[field];
      line(field + '-rail', group, l, { x: l.x + (l.vertical ? 0 : l.length), y: l.y - (l.vertical ? l.length : 0) });
      for (let n = r.min; n <= r.max; n += r.step) {
        const d = (n - r.min) / (r.max - r.min) * l.length;
        const x = l.x + (l.vertical ? 0 : d), y = l.y - (l.vertical ? d : 0);
        line(field + '-tick-' + n, group, { x: x - (l.vertical ? 5 : 0), y: y - (l.vertical ? 0 : 5) },
          { x: x + (l.vertical ? 5 : 0), y: y + (l.vertical ? 0 : 5) });
        if (field === 'volume' && (!compact || n === r.min || n === r.max)) label(field + '-' + n, group, x - 15, 188, String(n), 60).tick = true;
        if (l.vertical && (n === r.min || n === r.max || !compact && (n - r.min) % 40 === 0))
          label(field + '-' + n, group, field === 'sugar' ? 8 : 548, y + 7, String(n), 70).tick = true;
      }
      if (field === 'volume') label('volume', group, 30, 40, title, 260);
      else if (l.vertical) label(field, group, field === 'sugar' ? 15 : 450, 85, title, 145);
      else label(field, group, 65, 411, title, 500);
    };
    if (kind === 'matter-density') {
      slider('volume', 'label:volume', '体積〔cm³〕');
      const side = 45 + m.volume, b = T.layout.tank;
      shapes.block = rect('block', 'el:block', { x: 170 - side / 2, y: 310 - side, width: side, height: side });
      label('block', 'el:block', 30, 240, T.names[substance] + ' ' + m.volume + ' cm³', 280);
      rect('scale', 'el:scale', { x: 85, y: 310, width: 170, height: 55 });
      label('scale', 'el:scale', 112, 348, matter.tenthsText(m.massTenths) + ' g', 150).inside = ['scale'];
      label('formula', 'label:formula', 20, 410, matter.densityText(m.density100) + ' × ' + m.volume + ' ＝ ' + matter.tenthsText(m.massTenths) + '〔g〕', 570);
      vessel('tank', 'el:tank', b, b.surfaceY);
      label('tank', 'el:tank', 345, 60, '水（密度 1.00 g/cm³）', 245);
      shapes.tank = { ...b };
      shapes.immersed = rect('immersed', 'float', { x: b.x + (b.width - side) / 2,
        y: m.floats ? b.surfaceY - side * (100 - m.density100) / 100 : b.y + b.height - side, width: side, height: side });
      if (m.floats) {
        const block = shapes.immersed, underwater = Math.round(m.density100);
        shapes.lines.find(l => l.key === 'tank-surface').to.x = block.x;
        line('tank-surface-right', 'el:tank', { x: block.x + side, y: b.surfaceY }, { x: b.x + b.width, y: b.surfaceY }, 'bluePen');
        line('immersed-surface', 'float', { x: block.x, y: b.surfaceY }, { x: block.x + side, y: b.surfaceY }, 'bluePen', false, 1);
        label('above-water', 'float', 260, 150, '水の上 ' + (100 - underwater) + ' %', 150);
        label('under-water', 'float', 260, 260, '水の中 ' + underwater + ' %', 150);
      }
      label('float', 'float', 415, 145, m.floats ? '浮く' : '沈む', 150, 'redPen');
      shapes.anchors = { block: { x: 170, y: 265 }, formula: { x: 230, y: 395 } };
    } else if (kind === 'matter-solution') {
      slider('sugar', 'el:sugar', '砂糖 ' + m.sugar + ' g'); slider('water', 'el:beaker', '水 ' + m.water + ' g');
      const b = T.layout.beaker, surface = b.y + b.height - m.total / 240 * 170;
      vessel('beaker', 'el:beaker', b, surface);
      shapes.liquid = { x: b.x, y: surface, width: b.width, height: b.y + b.height - surface };
      const count = m.sugar / 5, cols = Math.ceil(Math.sqrt(count)), rows = Math.ceil(count / cols);
      for (let i = 0; i < count; i++) {
        const row = Math.floor(i / cols), rowCount = Math.min(cols, count - row * cols);
        point('sugar-' + i, 'particles', b.x + b.width * (i % cols + 1) / (rowCount + 1),
          surface + shapes.liquid.height * (row + 1) / (rows + 1));
      }
      label('concentration', 'label:formula', 170, 38, '濃度 ' + matter.percentText(m.percentTenths, m.exact) + ' %', 420, 'green');
      label('total', 'label:total', 205, 140, '砂糖水 ' + m.total + ' g', 190).inside = ['beaker', 'beaker-water'];
      label('particles', 'particles', 205, 200, '● ＝ 砂糖の粒（5 g で 1 つ）', 190, 'ray').below = true;
      label('formula', 'label:formula', 15, 370, m.sugar + ' ÷ (' + m.sugar + ' ＋ ' + m.water + ') × 100 ' +
        (m.exact ? '＝ ' : '≒ ') + matter.percentText(m.percentTenths, m.exact) + '〔%〕', 570);
      shapes.anchors = { formula: { x: 300, y: 380 }, beaker: { x: 300, y: 240 } };
    } else {
      const base = T.layout.graph, g = compact ? { ...base, y: base.compactY, height: base.compactHeight } : base;
      const sol = kind === 'matter-solubility';
      const xy = (x, y) => ({ x: g.x + x / (sol ? 80 : 30) * g.width,
        y: g.y - (y + (sol ? 0 : 20)) / (sol ? 170 : 120) * g.height });
      shapes.graph = { ...g };
      poly('axes', 'graph', [{ x: g.x, y: g.y - g.height }, { x: g.x, y: g.y }, { x: g.x + g.width, y: g.y }], 'text', 2);
      const xs = sol ? [0, 20, 40, 60, 80] : [0, 10, 20, 30], ys = sol ? [0, 50, 100, 170] : [-20, 0, 50, 100];
      xs.forEach((v, i) => { if (!compact || i === 0 || i === xs.length - 1) label('graph-x-' + v, 'graph', xy(v, 0).x - 12, 295, String(v), 70).tick = true; });
      ys.forEach((v, i) => { if (!compact || i === 0 || i === ys.length - 1) label('graph-y-' + v, 'graph', 5, xy(0, v).y + 8, String(v), 70).tick = true; });
      label('graph-y', 'graph', 10, sol ? 78 : 38, sol ? '100 g の水にとける量〔g〕' : '温度〔℃〕', 380);
      slider(sol ? 'temperature' : 'minutes', 'graph', sol ? '温度〔℃〕' : '加熱した時間〔分〕');
      if (sol) {
        label('title', 'title', 12, 35, '再結晶: 冷やして結晶をとり出す', 580);
        for (const name of ['kno3', 'nacl']) {
          poly(name, 'graph-line:' + name, T.solubilities[name].map((v, i) => xy(i * 20, v)),
            name === 'kno3' ? 'bluePen' : 'green', name === substance ? 4 : 2, name === 'nacl');
          label(name, 'graph-line:' + name, name === 'kno3' ? 110 : 290, name === 'kno3' ? 145 : 270, T.names[name], name === 'kno3' ? 270 : 90);
        }
        line('added', 'graph-point', xy(0, m.added), xy(80, m.added), 'normal', true);
        label('added', 'graph-point', 90, 193, 'とかした量 ' + m.added + ' g', 290);
        const p = xy(m.temperature, m.solubility);
        shapes.current = point('current', 'graph-point', p.x, p.y, 8, 'redPen');
        line('temperature', 'graph-point', xy(m.temperature, 0), p, 'normal', true);
        if (m.crystals) line('crystal-amount', 'crystals', xy(m.temperature, m.added), xy(m.temperature, m.dissolved), 'redPen', false, 6);
        if (m.crystals) label('graph-crystals', 'crystals', 90, 243, '結晶 ' + m.crystals + ' g', 220, 'redPen');
        const b = T.layout.solution; vessel('beaker', 'el:beaker', b, b.y + 35);
        label('beaker', 'el:beaker', 420, 108, '水 100 g・' + m.temperature + ' ℃', 175);
        label('dissolved', 'el:beaker', 430, 210, 'とけている ' + m.dissolved + ' g', 160, 'bluePen').inside = ['beaker', 'beaker-water'];
        label('crystals', 'crystals', 425, 263, m.crystals ? '結晶 ' + m.crystals + ' g' : '結晶 なし', 170, 'redPen').inside = ['beaker', 'beaker-water'];
        for (let i = 0; i < Math.ceil(m.crystals / 15); i++) rect('crystal-' + i, 'crystals',
          { x: b.x + 10 + i * 21, y: b.y + b.height - 16, width: 13, height: 13 });
      } else {
        const nodes = [[0, -20], [1, 0], [9, 0], [19, 100], [30, 100]];
        ['rise1', 'flat1', 'rise2', 'flat2'].forEach((name, i) => poly(name, 'graph-line:' + name, [xy(...nodes[i]), xy(...nodes[i + 1])]));
        for (const [name, temp, text] of [['melting', 0, '融点 0 ℃'], ['boiling', 100, '沸点 100 ℃']]) {
          line(name, 'label:' + name, xy(0, temp), xy(30, temp), 'normal', true);
          label(name, 'label:' + name, 150, temp ? 85 : 230, text, 245, 'bluePen');
        }
        const p = xy(m.minutes, m.temperature); shapes.current = point('current', 'graph-point', p.x, p.y, 8, 'redPen');
        label('current', 'graph-point', 410, 43, m.minutes + ' 分・' + m.temperature + ' ℃', 185, 'redPen');
        const b = T.layout.model; shapes.model = { ...b }; rect('model', 'particles', b);
        label('model', 'particles', 420, 105, '粒のモデル', 170);
        label('state', 'particles', 420, 310, T.states[m.state], 175);
        label('state-note', 'particles', 410, 355, { solid: '氷', melting: '氷がとけている途中', liquid: '水', boiling: '水が沸とうしている' }[m.state], 185);
        for (let i = 0; i < 18; i++) {
          const mixed = m.state === 'melting' || m.state === 'boiling', j = mixed ? i % 9 : i;
          const solid = m.state === 'solid' || m.state === 'melting' && i < 9;
          const gas = m.state === 'boiling' && i >= 9;
          const cols = mixed ? 3 : 6, span = mixed ? b.width / 2 : b.width;
          const x = b.x + (mixed && i >= 9 ? span : 0) + 13 + j % cols * (span - 26) / (cols - 1) + (solid ? 0 : Math.sin(j * 4) * 3);
          const y = gas ? b.y + 18 + Math.floor(j / cols) * 44 : b.y + b.height - 18 - Math.floor(j / cols) * 22 + (solid ? 0 : Math.cos(j * 5) * 4);
          point('particle-' + i, 'particles', x, y, 6, 'bluePen');
        }
        shapes.anchors = { model: { x: 490, y: 210 }, melting: xy(5, 0) };
      }
    }
  }

  function traceChem(scene, result, layout = {}) {
    const m = result.measures = chemMeasures(scene), kind = scene.kind;
    const p = result.matter = { kind, rectangles: [], vessels: [], lines: [], polylines: [], points: [], labels: {}, anchors: {} };
    const compact = layout.widthPx > 0 && layout.widthPx < 600;
    const label = (key, group, x, y, text, width = 250, color = 'text') => {
      const item = { key, group, x, y, text, width, color }; p.labels[key] = item; result.marks.push(item); return item;
    };
    const rect = (key, group, x, y, width, height, fill = 'paper', opacity = 1) => {
      const item = { key, group, x, y, width, height, fill, opacity }; p.rectangles.push(item); return item;
    };
    const line = (key, group, from, to, color = 'normal', dashed = false, width = 2) => {
      const item = { key, group, from, to, color, dashed, width }; p.lines.push(item); return item;
    };
    const poly = (key, group, points, color = 'text', width = 2) => p.polylines.push({ key, group, points, color, width });
    const point = (key, group, x, y, radius = 6, color = 'bluePen') => {
      const item = { key, group, x, y, radius, color }; p.points.push(item); return item;
    };
    const molecule = (key, group, formula, x, y, scale = 1) => {
      const positions = { 'H₂': [['H', -10, 0], ['H', 10, 0]], 'O₂': [['O', -14, 0], ['O', 14, 0]],
        'H₂O': [['O', 0, -6], ['H', -17, 12], ['H', 17, 12]], Cu: [['Cu', 0, 0]], CuO: [['Cu', -14, 0], ['O', 14, 0]] };
      positions[formula].forEach(([atom, dx, dy], i) => {
        const a = C.atoms[atom], dot = point(key + '-' + i, group, x + dx * scale, y + dy * scale, a.radius * scale, a.color);
        dot.atom = atom;
        // 小さな丸では記号を無理に縮めず、同じ手に現れる凡例を使う。
        dot.symbol = !compact && scale === 1 ? atom : null;
      });
    };
    const legend = (group, atoms) => atoms.forEach(atom => {
      const a = C.atoms[atom]; label('legend-' + atom, group, 20, 410,
        { H: '白', O: '赤', Cu: '茶色' }[atom] + ' ＝ ' + a.name + ' ' + atom, 560).below = true;
    });
    const graph = (g, maxX, maxY, titleX, titleY, xs, ys) => {
      p.graph = { ...g };
      const xy = (x, y) => ({ x: g.x + x / maxX * g.width, y: g.y - y / maxY * g.height });
      poly('axes', 'graph', [xy(0, maxY), xy(0, 0), xy(maxX, 0)]);
      xs.forEach(([n, text]) => label('graph-x-' + n, 'graph', xy(n, 0).x - 10, g.y + 28, text, 70).tick = true);
      ys.forEach(([n, text]) => label('graph-y-' + n, 'graph', g.x - 55, xy(0, n).y + 6, text, 50).tick = true);
      label('graph-x', 'graph', g.x, 408, titleX, 260);
      label('graph-y', 'graph', g.x - 14, 38, titleY, 280);
      return xy;
    };
    const guides = (xy, x, y) => {
      const here = xy(x, y); p.current = point('current', 'graph-point', here.x, here.y, 8, 'redPen');
      line('guide-x', 'graph-point', here, xy(x, 0), 'normal', true);
      line('guide-y', 'graph-point', here, xy(0, y), 'normal', true);
    };
    // せまい盤は実表示の px で余白を取り、軸の数字を移動探索に渡さない。
    if (layout.widthPx > 0 && layout.widthPx < 420 && kind !== 'chem-equation') {
      const w = layout.widthPx, u = config.width / w, h = config.height / u;
      p.narrow = true;
      const text = (key, group, x, top, value, anchor = 'start', color = 'text') => {
        const item = label(key, group, x * u, (top + 16) * u, value, config.width, color);
        item.attached = true; item.anchor = anchor; return item;
      };
      const below = (key, group, value) => { const item = text(key, group, 0, 0, value); item.below = true; return item; };
      const pos = (x, y) => ({ x: x * u, y: y * u });
      const segment = (key, group, x1, y1, x2, y2, color = 'normal', width = 2) =>
        line(key, group, pos(x1, y1), pos(x2, y2), color, false, width);
      const box = (key, group, x, y, width, height, fill = 'paper', opacity = 1) =>
        rect(key, group, x * u, y * u, width * u, height * u, fill, opacity);
      const narrowGraph = (left, top, maxX, maxY, xs, ys, titleX, titleY) => {
        const g = { x: left * u, y: (h - 44) * u, width: (w - left - 24) * u, height: (h - 44 - top) * u };
        p.graph = g;
        const xy = (x, y) => ({ x: g.x + x / maxX * g.width, y: g.y - y / maxY * g.height });
        poly('axes', 'graph', [xy(0, maxY), xy(0, 0), xy(maxX, 0)]);
        xs.forEach(([n, value]) => {
          const x = xy(n, 0).x / u, y = g.y / u;
          segment('graph-x-tick-' + n, 'graph', x, y, x, y + 6);
          Object.assign(text('graph-x-' + n, 'graph', x, y + 20, value, 'middle'), { tick: true });
        });
        ys.forEach(([n, value]) => {
          const y = xy(0, n).y / u;
          segment('graph-y-tick-' + n, 'graph', left - 6, y, left, y);
          Object.assign(text('graph-y-' + n, 'graph', left - 20, y - 9.6, value, 'end'), { tick: true });
        });
        below('graph-x', 'graph', titleX); below('graph-y', 'graph', titleY);
        return xy;
      };
      if (kind === 'chem-mass') {
        const r = C.metals[m.metal];
        below('masses', 'label:masses', r.name + ' ' + chem.tenthsText(m.massTenths) + ' g ＋ 酸素 ' +
          chem.tenthsText(m.oxygenTenths) + ' g → ' + r.oxide + ' ' + chem.tenthsText(m.oxideTenths) + ' g')
          .groups = ['el:metal', 'el:oxygen', 'el:oxide'];
        const xy = narrowGraph(54, 56, r.max, r.maxOxygen,
          Array.from({ length: 6 }, (_, i) => [i * r.step, chem.tenthsText(i * r.step)]),
          [0, 2, 5].map(i => [i * r.maxOxygen / 5, chem.tenthsText(i * r.maxOxygen / 5)]),
          r.name + 'の質量〔g〕', '結びついた酸素の質量〔g〕');
        line('ratio-line', 'graph-line', xy(0, 0), xy(r.max, r.maxOxygen), 'bluePen', false, 3);
        m.tried.forEach(n => { const t = xy(n, n / r.metalRatio * r.oxygenRatio); point('tried-' + n, 'graph-point', t.x, t.y); });
        guides(xy, m.massTenths, m.oxygenTenths);
        text('ratio', 'label:ratio', w / 2, 4, r.name + '：酸素 ＝ ' + r.metalRatio + '：' + r.oxygenRatio, 'middle', 'bluePen');
        p.handle = { ...p.current };
      } else if (kind === 'chem-decompose') {
        const centers = [w / 4, w * 3 / 4], top = 29, bottom = h - 102;
        const [left, right] = centers, tube = 26;
        poly('apparatus', 'el:apparatus', [[left - tube, top], [left - tube, bottom + 6], [right + tube, bottom + 6],
          [right + tube, top], [right - tube, top], [right - tube, bottom], [left + tube, bottom], [left + tube, top], [left - tube, top]].map(([x, y]) => pos(x, y)));
        box('connector-water', 'el:apparatus', left - tube + 2, bottom + 2, right - left + 2 * tube - 4, 2, 'bluePen', .15);
        [['hydrogen', m.hydrogenTenths, '水素', 'bluePen'], ['oxygen', m.oxygenTenths, '酸素', 'redPen']].forEach(([key, amount, name, color], i) => {
          const x = centers[i], height = amount / 80 * (bottom - top - 4);
          box(key + '-water', 'el:apparatus', x - tube + 2, top + 2 + height, tube * 2 - 4, bottom - top - 2 - height, 'bluePen', .15);
          if (amount) box(key, 'gas:' + key, x - tube + 2, top + 2, tube * 2 - 4, height, color, .25);
          for (let n = 1; n <= 8; n++) segment(key + '-tick-' + n, 'el:apparatus', x + tube - 7, top + 2 + n / 8 * (bottom - top - 4), x + tube, top + 2 + n / 8 * (bottom - top - 4));
          text(key, 'gas:' + key, x, 4, name + ' ' + chem.tenthsText(amount) + ' cm³', 'middle', color);
          segment(key + '-electrode', 'el:electrodes', x, bottom + 2, x, bottom + 8, 'text', 5);
        });
        below('electrodes', 'el:electrodes', '左の電極: 陰極（−）／右の電極: 陽極（＋）');
        poly('wires', 'el:apparatus', [[left, bottom + 8], [w / 2 - 22, bottom + 8], [w / 2 - 22, bottom - 36],
          [w / 2 + 22, bottom - 36], [w / 2 + 22, bottom + 8], [right, bottom + 8]].map(([x, y]) => pos(x, y)));
        box('power', 'el:apparatus', w / 2 - 15, bottom - 41, 30, 10);
        text('power', 'el:apparatus', w / 2, bottom - 25, '電源', 'middle');
        below('scale', 'el:apparatus', '1 目もり ＝ 1 cm³');
        const y = h - 44, x = 24, width = w - 48;
        p.control = { x: x * u, y: y * u, width: width * u };
        segment('timer-rail', 'handles', x, y, x + width, y);
        for (let n = 0; n <= 8; n++) segment('timer-tick-' + n, 'handles', x + n / 8 * width, y - 5, x + n / 8 * width, y + 5);
        below('timer-title', 'handles', '電流を流した時間');
        // 時間の両端は目盛りの下、現在値はつまみの上に置く。
        text('timer-min', 'handles', x, y + 19, '0 分', 'middle').tick = true;
        text('timer-max', 'handles', x + width, y + 19, '8 分', 'middle').tick = true;
        const here = x + m.minutes / 8 * width;
        text('timer-current', 'handles', here, y - 44, m.minutes + ' 分', 'middle', 'green');
        p.handle = pos(here, y);
        below('decompose', 'label:decompose', '分解: 水 → 水素 ＋ 酸素');
        if (m.model === 'show') below('model', 'model', 'モデル: 水分子 2 個 → 水素分子 2 個 ＋ 酸素分子 1 個');
        p.anchors.gases = { ...pos(w / 2, 14), labelKeys: ['hydrogen', 'oxygen'] };
      } else {
        const exo = m.reaction === 'exo', color = exo ? 'redPen' : 'bluePen', x = 50, top = 36, bottom = h - 52;
        below('mixture', 'el:beaker', 'まぜるもの: ' + (exo ? '鉄粉・活性炭 ＋ 食塩水' : '塩化アンモニウム ＋ 水酸化バリウム'));
        below('thermometer-title', 'el:thermometer', '温度計〔℃〕');
        box('thermometer', 'el:thermometer', x - 4, top - 5, 8, bottom - top + 5);
        box('thermometer-liquid', 'el:thermometer', x - 2, bottom - m.temp / 80 * (bottom - top), 4, m.temp / 80 * (bottom - top), color);
        point('thermometer-bulb', 'el:thermometer', x * u, (bottom + 4) * u, 6 * u, color);
        for (let n = 0; n <= 80; n += 20) {
          const y = bottom - n / 80 * (bottom - top);
          segment('thermometer-tick-' + n, 'el:thermometer', x - 6, y, x - 4, y);
          text('thermometer-scale-' + n, 'el:thermometer', x - 20, y - 9.6, String(n), 'end').tick = true;
        }
        text('heat-temperature', 'el:thermometer', x, bottom + 18, m.temp + ' ℃', 'middle', color);
        const xy = narrowGraph(126, top, 10, 80, [0, 2, 4, 6, 8, 10].map(n => [n, String(n)]),
          [0, 20, 40, 60, 80].map(n => [n, String(n)]), '時間〔分〕', '温度〔℃〕');
        poly('temperatures', 'graph-line', C.heat[m.reaction].map((temp, i) => xy(i, temp)), color, 3);
        guides(xy, m.minutes, m.temp); p.handle = { ...p.current };
        below('provisional', 'graph', '（暫定の値）');
        below('kind', 'label:kind', exo ? '発熱反応: 熱を出す' : '吸熱反応: 熱を吸収する');
        p.anchors.kind = { x: 0, y: 0, labelKeys: ['kind'] };
      }
      return;
    }
    if (kind === 'chem-equation') {
      const r = C.reactions[m.reaction], counts = [m.a, m.b, m.c], xs = [100, 290, 490];
      r.formulas.forEach((formula, i) => {
        label('coefficient-' + i, 'equation', xs[i] - 42, 58, String(counts[i]), 30, 'bluePen');
        label('formula-' + i, 'equation', xs[i] - 12, 58, formula, 100);
        for (let j = 0; j < counts[i]; j++) molecule('molecule-' + i + '-' + j, 'models', formula,
          xs[i] + (counts[i] === 1 ? 0 : j % 2 * 74 - 37), counts[i] <= 2 ? 145 : 120 + Math.floor(j / 2) * 62);
        label('name-' + i, 'models', xs[i] - 80, 234, r.names[i] + ' ' + counts[i] + ' 個', 170);
      });
      for (const [i, x] of [[1, 195], [2, 390]]) label('operator-' + i, 'equation', x - 10, 58, r.split === i ? '→' : '＋', 45);
      const atoms = Object.keys(m.left).filter(a => m.left[a] || m.right[a]);
      if (compact) {
        atoms.forEach((a, i) => label('row-' + a, 'table', 20, 290 + i * 42, C.atoms[a].name + ' ' + a + ': 左 ' + m.left[a] + ' 個・右 ' + m.right[a] + ' 個 ' +
          (m.left[a] === m.right[a] ? '○ 合う' : '× 合わない'), 560, m.left[a] === m.right[a] ? 'green' : 'redPen').below = true);
        legend('models', atoms);
      } else {
        const cols = [25, 215, 350, 475];
        for (const y of [284, 328, 370]) line('table-rule-' + y, 'table', { x: 20, y }, { x: 580, y }, 'normal', false, 1);
        ['原子の種類', '左（反応前）', '右（反応後）', 'くらべる'].forEach((text, i) => label('header-' + i, 'table', cols[i], 274, text, i ? 120 : 180));
        atoms.forEach((a, row) => {
          const y = 316 + row * 42, equal = m.left[a] === m.right[a];
          [C.atoms[a].name + ' ' + a, m.left[a] + ' 個', m.right[a] + ' 個', equal ? '○ 合う' : '× 合わない'].forEach((text, i) =>
            label('row-' + a + '-' + i, 'table', cols[i], y, text, i ? 120 : 180, i === 3 ? equal ? 'green' : 'redPen' : 'text'));
        });
      }
      label('result', 'table', 120, 403, chem.resultText(m), 460, m.balanced ? 'green' : 'redPen');
      p.anchors.coefficients = { x: 65, y: 58, labelKeys: ['coefficient-0', 'coefficient-1', 'coefficient-2'] };
      const mismatch = atoms.filter(a => m.left[a] !== m.right[a]);
      p.anchors.mismatch = { x: 500, y: 350, labelKeys: m.balanced ? ['result'] : mismatch.flatMap(a => compact ? ['row-' + a] : [0, 1, 2, 3].map(i => 'row-' + a + '-' + i)) };
    } else if (kind === 'chem-mass') {
      const r = C.metals[m.metal];
      label('masses-title', 'el:metal', 20, 40, '質量をくらべる', 250);
      [m.massTenths, m.oxygenTenths, m.oxideTenths].forEach((n, i) => {
        const x = [40, 120, 210][i], h = n * 9.6, key = ['metal', 'oxygen', 'oxide'][i], group = 'el:' + key;
        rect(key, group, x, 340 - h, 30, h, ['copper', 'bluePen', 'normal'][i]);
        label(key, group, x - 25, 380, [r.name, '酸素', r.oxide][i], i === 2 ? 90 : 100);
        label(key + '-mass', i ? 'label:masses' : group, x - 20, 326 - h, chem.tenthsText(n) + ' g', 100);
      });
      label('plus', 'el:oxygen', 86, 270, '＋', 40); label('arrow', 'el:oxide', 170, 270, '→', 40);
      const xy = graph(C.layout.mass, r.max, r.maxOxygen, r.name + 'の質量〔g〕', '結びついた酸素の質量〔g〕',
        Array.from({ length: 6 }, (_, i) => [i * r.step, chem.tenthsText(i * r.step)]),
        Array.from({ length: 6 }, (_, i) => [i * r.maxOxygen / 5, chem.tenthsText(i * r.maxOxygen / 5)]));
      line('ratio-line', 'graph-line', xy(0, 0), xy(r.max, r.maxOxygen), 'bluePen', false, 3);
      m.tried.forEach(n => { const t = xy(n, n / r.metalRatio * r.oxygenRatio); point('tried-' + n, 'graph-point', t.x, t.y); });
      guides(xy, m.massTenths, m.oxygenTenths);
      label('ratio', 'label:ratio', 320, 80, r.name + '：酸素 ＝ ' + r.metalRatio + '：' + r.oxygenRatio, 270, 'bluePen');
    } else if (kind === 'chem-decompose') {
      // 2本の管を下でつなぐ。目盛りは上から1 cm³ずつ。
      poly('apparatus', 'el:apparatus', [{ x: 100, y: 80 }, { x: 100, y: 310 }, { x: 290, y: 310 }, { x: 290, y: 80 },
        { x: 234, y: 80 }, { x: 234, y: 270 }, { x: 156, y: 270 }, { x: 156, y: 80 }, { x: 100, y: 80 }]);
      rect('connector-water', 'el:apparatus', 102, 272, 186, 36, 'bluePen', .15);
      [['hydrogen', 102, m.hydrogenTenths, '水素', 'bluePen'], ['oxygen', 236, m.oxygenTenths, '酸素', 'redPen']].forEach(([key, x, amount, name, color]) => {
        const height = amount * 2.25;
        rect(key + '-water', 'el:apparatus', x, 82 + height, 52, 188 - height, 'bluePen', .15);
        if (amount) rect(key, 'gas:' + key, x, 82, 52, height, color, .25);
        for (let n = 1; n <= 8; n++) line(key + '-tick-' + n, 'el:apparatus', { x: x + 40, y: 82 + n * 22.5 }, { x: x + 52, y: 82 + n * 22.5 });
        label(key, 'gas:' + key, x - 25, 50, name + ' ' + chem.tenthsText(amount) + ' cm³', 170, color);
        line(key + '-electrode', 'el:electrodes', { x: x + 26, y: 275 }, { x: x + 26, y: 320 }, 'text', false, 5);
      });
      label('cathode', 'el:electrodes', 8, 215, '陰極（−）', 90); label('anode', 'el:electrodes', 300, 215, '陽極（＋）', 85);
      poly('wires', 'el:apparatus', [{ x: 128, y: 320 }, { x: 128, y: 355 }, { x: 262, y: 355 }, { x: 262, y: 320 }]);
      rect('power', 'el:apparatus', 168, 338, 54, 35);
      label('power', 'el:apparatus', 168, 404, '電源', 100);
      label('scale', 'el:apparatus', 20, 410, '1 目もり ＝ 1 cm³', 280).below = true;
      const l = C.layout.timer;
      line('timer-rail', 'handles', l, { x: l.x + l.width, y: l.y });
      for (let n = 0; n <= 8; n++) line('timer-tick-' + n, 'handles', { x: l.x + n / 8 * l.width, y: l.y - 5 }, { x: l.x + n / 8 * l.width, y: l.y + 5 });
      label('timer-title', 'handles', 380, 40, '電流を流した時間', 210);
      label('timer-min', 'handles', 370, 145, '0 分', 70); label('timer-max', 'handles', 530, 145, '8 分', 70);
      label('timer-current', 'handles', 435, 180, m.minutes + ' 分', 90, 'green');
      label('decompose', 'label:decompose', 20, 410, '分解: 水 → 水素 ＋ 酸素', 560).below = true;
      if (m.model === 'show') {
        rect('model-frame', 'model', 365, 200, 220, 210);
        molecule('water-1', 'model', 'H₂O', 420, 236, .8); molecule('water-2', 'model', 'H₂O', 520, 236, .8);
        molecule('hydrogen-1', 'model', 'H₂', 400, 338, .8); molecule('hydrogen-2', 'model', 'H₂', 450, 338, .8); molecule('oxygen-1', 'model', 'O₂', 545, 338, .8);
        for (const [key, x, y, text, width] of [['water-model', 415, 280, '水 2 個', 150], ['model-arrow', 465, 310, '↓', 40],
          ['model-plus', 492, 345, '＋', 40], ['hydrogen-model', 380, 390, '水素 2 個', 115], ['oxygen-model', 495, 390, '酸素 1 個', 90]]) {
          const item = label(key, 'model', x, y, text, width); item.inside = ['model-frame']; item.below = compact;
        }
        legend('model', ['H', 'O']);
      }
      p.anchors.gases = { x: 190, y: 48, labelKeys: ['hydrogen', 'oxygen'] };
    } else {
      const exo = m.reaction === 'exo', color = exo ? 'redPen' : 'bluePen';
      poly('beaker', 'el:beaker', [{ x: 30, y: 140 }, { x: 30, y: 320 }, { x: 180, y: 320 }, { x: 180, y: 140 }]);
      p.vessels.push({ key: 'beaker', x: 30, y: 140, width: 150, height: 180 });
      rect('mixture', 'el:beaker', 32, 210, 146, 108, 'normal', .12);
      label('mixture', 'el:beaker', 20, 95, exo ? '鉄粉・活性炭 ＋ 食塩水' : '塩化アンモニウム ＋ 水酸化バリウム', 180);
      rect('thermometer', 'el:thermometer', 210, 80, 20, 220);
      rect('thermometer-liquid', 'el:thermometer', 216, 290 - m.temp * 2.5, 8, m.temp * 2.5, color);
      point('thermometer-bulb', 'el:thermometer', 220, 302, 12, color);
      for (let n = 0; n <= 80; n += 20) {
        line('thermometer-tick-' + n, 'el:thermometer', { x: 230, y: 290 - n * 2.5 }, { x: 238, y: 290 - n * 2.5 });
        label('thermometer-scale-' + n, 'el:thermometer', 244, 296 - n * 2.5, String(n), 50).tick = true;
      }
      label('thermometer-title', 'el:thermometer', 180, 40, '温度計〔℃〕', 140);
      label('heat-temperature', 'el:thermometer', 80, 355, m.temp + ' ℃', 130, color);
      const xy = graph(C.layout.heat, 10, 80, '時間〔分〕', '温度〔℃〕', [0, 2, 4, 6, 8, 10].map(n => [n, String(n)]), [0, 20, 40, 60, 80].map(n => [n, String(n)]));
      poly('temperatures', 'graph-line', C.heat[m.reaction].map((temp, i) => xy(i, temp)), color, 3);
      guides(xy, m.minutes, m.temp);
      label('provisional', 'graph', 390, 315, '（暫定の値）', 190);
      label('kind', 'label:kind', 20, 403, exo ? '発熱反応: 熱を出す' : '吸熱反応: 熱を吸収する', 300, color);
      p.anchors.kind = { x: 145, y: 398, labelKeys: ['kind'] };
    }
  }

  // 文字を16pxで読めるよう、イオンの盤は狭い画面でも高さを確保する。
  function traceIon(scene, result, layout = {}) {
    const m = result.measures = ionMeasures(scene), kind = scene.kind;
    const p = result.matter = { kind, rectangles: [], vessels: [], lines: [], polylines: [], points: [], labels: {}, anchors: {} };
    const w = Math.min(600, layout.widthPx > 0 ? layout.widthPx : 600), u = 600 / w;
    // 狭い幅は盤下へ移した文の領域を残さず、図・目もりの下までにする。
    const h = w < 420 ? { 'ion-atom': 300, 'ion-electrolysis': 440, 'ion-neutral': 358, 'ion-battery': 520 }[kind] : kind === 'ion-electrolysis' ? 440 : 420;
    p.boardHeight = h * u;
    const narrow = p.narrow = w < 420, pos = (x, y) => ({ x: x * u, y: y * u });
    const text = (key, group, x, top, value, anchor = 'start', color = 'text') => {
      const item = { key, group, ...pos(x, top + 16), text: value, width: 600, color, attached: true, anchor };
      p.labels[key] = item; result.marks.push(item); return item;
    };
    const note = (key, group, x, y, value, anchor = 'start', color = 'text') =>
      Object.assign(text(key, group, x, y, value, anchor, color), narrow ? { below: true } : {});
    const line = (key, group, x1, y1, x2, y2, color = 'normal', dashed = false, width = 2) => {
      const item = { key, group, from: pos(x1, y1), to: pos(x2, y2), color, dashed, width }; p.lines.push(item); return item;
    };
    const poly = (key, group, points, color = 'normal', dash = null) => {
      const item = { key, group, points: points.map(([x, y]) => pos(x, y)), color, width: 2, dash }; p.polylines.push(item); return item;
    };
    const rect = (key, group, x, y, width, height, fill = 'paper', opacity = 1) => {
      const item = { key, group, ...pos(x, y), width: width * u, height: height * u, fill, opacity }; p.rectangles.push(item); return item;
    };
    const circle = (key, group, x, y, radius, color = 'white', symbol = '') => {
      const item = { key, group, ...pos(x, y), radius: radius * u, color, symbol, outline: true }; p.points.push(item); return item;
    };
    const arrow = (key, group, x1, y1, x2, y2, color = 'bluePen') => {
      line(key, group, x1, y1, x2, y2, color, false, 3);
      const length = Math.hypot(x2 - x1, y2 - y1), dx = (x2 - x1) / length, dy = (y2 - y1) / length;
      poly(key + '-head', group, [[x2 - 7 * dx + 4 * dy, y2 - 7 * dy - 4 * dx], [x2, y2], [x2 - 7 * dx - 4 * dy, y2 - 7 * dy + 4 * dx]], color);
    };
    const vessel = (key, group, x, y, width, height, fill = 'bluePen', opacity = .14) => {
      p.vessels.push({ key, ...pos(x, y), width: width * u, height: height * u });
      rect(key + '-water', group, x + 2, y + 12, width - 4, height - 14, fill, opacity);
      poly(key, group, [[x, y], [x, y + height], [x + width, y + height], [x + width, y]], 'text');
    };
    const slider = (y, group = 'handles') => {
      const max = ionSpec(kind)[3], field = ionSpec(kind)[1], value = m[field], left = 35, right = w - 35;
      p.control = { ...pos(left, y), width: (right - left) * u }; p.handle = pos(left + value / max * (right - left), y);
      line('control', group, left, y, right, y);
      const title = kind === 'ion-neutral' ? '加えた水酸化ナトリウム水溶液' : '時間 ' + value + ' 分（0〜' + max + ' 分）';
      const label = text('control-title', group, w / 2, y - 42, title, 'middle');
      if (narrow && kind === 'ion-neutral') { label.lines = ['加えた水酸化ナトリウム', '水溶液']; label.y = 21 * u; }
      const ticks = kind === 'ion-neutral' ? [0, 4, 8] : Array.from({ length: max + 1 }, (_, i) => i);
      for (const n of ticks) {
        const x = left + n / max * (right - left);
        line('control-' + n + '-tick', group, x, y + 15, x, y + 19);
        text('control-' + n, group, x, y + 23, String(n), 'middle').tick = true;
      }
    };
    if (kind === 'ion-atom') {
      const cx = narrow ? w / 2 : w * .25, cy = narrow ? 155 : 220, r = narrow ? 95 : 90;
      poly('orbit', 'el:electrons', Array.from({ length: 97 }, (_, i) => [cx + r * Math.cos(i * Math.PI / 48), cy + r * Math.sin(i * Math.PI / 48)]));
      circle('nucleus', 'el:nucleus', cx, cy, 32, 'white', m.protons + '＋');
      for (let i = 0; i < m.electronCount; i++) {
        const a = i * Math.PI * 2 / m.electronCount;
        circle('electron-' + i, 'el:electrons', cx + r * Math.cos(a), cy + r * Math.sin(a), 6, 'bluePen');
      }
      text('nucleus', 'el:nucleus', cx, cy + r + 15, '原子核（陽子 ' + m.protons + ' 個）', 'middle');
      const lost = m.charge > 0 ? '電子 ' + m.charge + ' 個を失う' : m.charge < 0 ? '電子 1 個を受けとる' : '電子の数はそのまま';
      text('lost', 'label:lost', w / 2, 12, lost, 'middle', 'bluePen');
      if (m.charge) {
        const a = [cx + r * .72, cy - r * .72], b = [cx + r + 10, cy - r - 25];
        arrow('lost', 'label:lost', ...(m.charge > 0 ? [...a, ...b] : [...b, ...a]));
      }
      const x = w * .52;
      note('protons', 'label:counts', x, 100, '陽子 ' + m.protons + ' 個（＋の電気）');
      note('electrons', 'label:counts', x, 130, '電子 ' + m.electronCount + ' 個（−の電気）');
      if (!narrow && w < 500) {
        p.labels.protons.lines = ['陽子 ' + m.protons + ' 個', '（＋の電気）']; p.labels.protons.y = 110 * u;
        p.labels.electrons.lines = ['電子 ' + m.electronCount + ' 個', '（−の電気）']; p.labels.electrons.y = 160 * u;
      }
      const ionText = m.charge ? (m.charge > 0 ? '＋' : '−') + 'の電気が ' + Math.abs(m.charge) + ' 個ぶん多い → ' + (m.charge > 0 ? '陽' : '陰') + 'イオンになる' : '＋と−の電気が同じ数 → 電気をおびていない';
      const ionLabel = note('ion', 'label:ion', x, 206, ionText);
      if (!narrow) ionLabel.lines = m.charge ? [(m.charge > 0 ? '＋' : '−') + 'の電気が ' + Math.abs(m.charge) + ' 個ぶん多い ', '→ ' + (m.charge > 0 ? '陽' : '陰') + 'イオンになる'] : ['＋と−の電気が同じ数 ', '→ 電気をおびていない'];
      if (!narrow && w < 500 && m.charge) ionLabel.lines = [(m.charge > 0 ? '＋' : '−') + 'の電気が ', Math.abs(m.charge) + ' 個ぶん多い ', '→ ' + (m.charge > 0 ? '陽' : '陰') + 'イオンになる'];
      const formula = note('formula', 'label:formula', x, 302, m.usual ? m.formula + ' ' + m.name : '！ このイオンは、ふつうはできません');
      if (!narrow) formula.lines = m.usual ? [m.formula + ' ', m.name] : ['！ このイオンは、', 'ふつうはできません'];
      if (narrow && m.usual) formula.text = 'できた粒子: ' + formula.text;
      if (!narrow && w < 500 && m.name === 'マグネシウムイオン') formula.lines = [m.formula + ' ', 'マグネシウム', 'イオン'];
    } else if (kind === 'ion-electrolysis') {
      const left = 8, right = w - 8, top = 145, bottom = narrow ? 330 : 282, cLeft = m.cathodeSide === 'left';
      const electrodeX = narrow ? 26 : 55, cathode = cLeft ? electrodeX : w - electrodeX, anode = cLeft ? w - electrodeX : electrodeX;
      vessel('beaker', 'el:beaker', left, top, right - left, bottom - top);
      rect('source', 'el:source', w / 2 - 42, 14, 84, 32);
      text('source', 'el:source', w / 2, 20, '電源', 'middle').inside = ['source'];
      for (const x of [electrodeX, w - electrodeX]) {
        const negative = x === cathode;
        poly('wire-' + x, 'el:source', [[x, 167], [x, 30], [w / 2 + (x < w / 2 ? -42 : 42), 30]]);
        text('sign-' + x, 'el:source', w / 2 + (x < w / 2 ? -58 : 58), 5, negative ? '−' : '＋', 'middle');
        rect('electrode-' + x, 'el:beaker', x - 5, 155, 10, 110, 'normal');
        text('electrode-' + x, 'el:source', x < w / 2 ? electrodeX + 15 : w - electrodeX - 15, narrow && x < w / 2 ? 92 : 117, negative ? '陰極（−）' : '陽極（＋）', x < w / 2 ? 'start' : 'end');
        arrow('electron-' + x, 'el:source', x, negative ? 55 : 105, x, negative ? 105 : 55);
      }
      text('electron-direction', 'el:source', w / 2, 62, '電子の向き', 'middle', 'bluePen');
      // イオンを電極の内側に、生成物を電極の外側に置く。
      for (const [key, count, symbol, side] of [['cu', m.cuIons, 'Cu²⁺', cLeft], ['cl', m.clIons, 'Cl⁻', !cLeft]]) {
        const base = side ? electrodeX + 39 : w - electrodeX - 39, dir = side ? 1 : -1, cols = narrow ? 2 : 3, step = symbol === 'Cu²⁺' ? 40 : 32;
        for (let i = 0; i < count; i++) circle(key + '-' + i, 'el:ions', base + dir * (i % cols) * step, 168 + Math.floor(i / cols) * step, symbol === 'Cu²⁺' ? 19 : 15, 'white', symbol);
      }
      for (let i = 0; i < m.copperAtoms; i++) circle('copper-' + i, 'el:copper', cathode + (cLeft ? -12 : 12), 175 + i * 22, 7, 'copper');
      for (let i = 0; i < m.chlorineMolecules; i++) {
        const x = anode + (cLeft ? 15 : -15), y = 172 + i * 25;
        circle('chlorine-' + i + '-a', 'el:chlorine', x - 4, y, 5, 'btbGreen'); circle('chlorine-' + i + '-b', 'el:chlorine', x + 4, y, 5, 'btbGreen');
      }
      note('copper', 'el:copper', cLeft ? 75 : w - 75, 92, '銅が付く電極', cLeft ? 'start' : 'end', 'copper');
      note('chlorine', 'el:chlorine', cLeft ? w - 75 : 75, 92, '塩素が出る電極', cLeft ? 'end' : 'start', 'green');
      note('ions', 'label:ions', 10, 289, '銅イオン Cu²⁺・塩化物イオン Cl⁻');
      note('result', 'label:result', 10, 314, m.minutes ? '銅原子 ' + m.copperAtoms + ' 個・塩素分子 ' + m.chlorineMolecules + ' 個ができた' : 'まだ何もできていない');
      slider(392);
    } else if (kind === 'ion-neutral') {
      slider(61, 'el:added');
      const btb = 'BTB 溶液の色: ' + m.btb + '（' + ION.natures[m.nature] + '）';
      note('remain', 'label:remain', 10, 368, '残り H⁺ ' + m.h + ' 個・OH⁻ ' + m.oh + ' 個');
      note('btb', 'label:btb', 10, 394, btb);
      if (!narrow) {
        vessel('beaker', 'el:beaker', 12, 131, 174, 203, { acid: 'btbYellow', neutral: 'btbGreen', alkaline: 'btbBlue' }[m.nature], ION.btbOpacity);
        let index = 0;
        for (const [key, count, symbol, group] of [['h', m.h, 'H⁺', 'el:acid-ions'], ['cl', m.cl, 'Cl⁻', 'el:acid-ions'], ['na', m.na, 'Na⁺', 'el:added'], ['oh', m.oh, 'OH⁻', 'el:added'], ['water', m.water, 'H₂O', 'el:water']]) {
          for (let i = 0; i < count; i++, index++) circle(key + '-' + i, group, 36 + index % 4 * 42, 157 + Math.floor(index / 4) * 38, 17, 'white', symbol);
        }
      } else {
        const value = 'ビーカーの中: H⁺ ' + m.h + ' 個・Cl⁻ ' + m.cl + ' 個・Na⁺ ' + m.na + ' 個' + (m.oh ? '・OH⁻ ' + m.oh + ' 個' : '') + '・中和でできた水 ' + m.water + ' 個（BTB 溶液は' + m.btb + '）';
        const row = note('beaker-summary', 'el:beaker', 0, 0, value);
        row.groups = ['el:acid-ions', 'el:added', 'el:water'];
      }
      p.anchors.added = { ...p.handle, labelKeys: narrow ? ['beaker-summary'] : ['control-title'] };
      const gx = narrow ? 36 : 224, gy = 287, gw = w - gx - 57, gh = 154;
      p.graph = { ...pos(gx, gy), width: gw * u, height: gh * u };
      const xy = (x, y) => [gx + x / 8 * gw, gy - y / 8 * gh];
      poly('axes', 'graph', [[gx, gy - gh], [gx, gy], [gx + gw, gy]], 'text');
      text('graph-y', 'graph', gx, 109, 'イオンの数〔個〕');
      const axis = text('graph-x', 'graph', gx, 322, '加えた量〔OH⁻ の数〕');
      if (!narrow && w < 500) axis.lines = ['加えた量', '〔OH⁻ の数〕'];
      for (const n of [0, 4, 8]) {
        const [x] = xy(n, 0), [, y] = xy(0, n);
        line('graph-x-' + n + '-tick', 'graph', x, gy, x, gy + 5);
        text('graph-x-' + n, 'graph', x, gy + 10, String(n), 'middle').tick = true;
        line('graph-y-' + n + '-tick', 'graph', gx - 5, y, gx, y);
        text('graph-y-' + n, 'graph', gx - 10, y - 9.6, String(n), 'end').tick = true;
      }
      line('now', 'graph-point', ...xy(m.added, 0), ...xy(m.added, 8), 'normal', true);
      const graphs = [['h', 'H⁺', 'redPen', null], ['oh', 'OH⁻', 'bluePen', '.05 .03'], ...(m.graph === 'all' ? [['na', 'Na⁺', 'green', '.008 .025'], ['cl', 'Cl⁻', 'ray', '.06 .02 .008 .02']] : [])];
      for (const [key, symbol, color, dash] of graphs) {
        poly('graph-' + key, 'graph-line', Array.from({ length: 9 }, (_, i) => xy(i, ion.neutral(i, m.graph)[key])), color, dash);
        const [x, y] = xy(m.added, m[key]); circle('current-' + key, 'graph-point', x, y, 4, color);
        // OH⁻ と Cl⁻ の終点が同じでも、名前を別々の行に置く。
        const endY = key === 'h' ? gy - 8 : key === 'na' ? gy - gh - 8 : key === 'oh' ? gy - gh / 2 - 28 : gy - gh / 2 + 3;
        text('line-' + key, 'graph-line', gx + gw + 10, endY, symbol, 'start', color);
      }
    } else {
      const metal = ION.metals[m.metals], mid = w / 2, lx = 40, rx = w - 40;
      // 導線と二つの矢印は別々の高さに置き、向きの文と重ねない。
      poly('wire', 'el:motor', [[lx, 208], [lx, 45], [mid - 43, 45]], 'text');
      poly('wire-right', 'el:motor', [[mid + 43, 45], [rx, 45], [rx, 208]], 'text');
      rect('motor', 'el:motor', mid - 43, 30, 86, 30);
      text('motor', 'el:motor', mid, 35, 'モーター', 'middle').inside = ['motor'];
      if (m.flows) {
        arrow('electron', 'label:electron', 75, 90, w - 75, 90);
        text('electron', 'label:electron', mid, 65, '電子の向き →', 'middle', 'bluePen');
        arrow('current', 'label:current', w - 75, 132, 75, 132, 'redPen');
        text('current', 'label:current', mid, 107, '← 電流の向き', 'middle', 'redPen');
      } else text('no-current', 'label:current', mid, 85, '電流は流れない', 'middle');
      const top = 203, bottom = narrow ? 399 : 299;
      vessel('cell', 'el:cell', 10, top, w - 20, bottom - top);
      line('separator', 'el:cell', mid, top, mid, bottom, 'normal', true);
      text('separator', 'el:cell', mid, 174, 'セロハン', 'middle');
      rect('left-plate', 'el:cell', lx - 5, top + 4, 10, 86, m.metals === 'cu-cu' ? 'copper' : 'normal');
      rect('right-plate', 'el:cell', rx - 5, top + 4, 10, 86, 'copper');
      text('left-plate', 'el:cell', 60, 150, metal.plate);
      text('right-plate', 'el:cell', w - 60, 150, '銅板', 'end');
      const leftSolution = text('left-solution', 'el:cell', 8, bottom + 6, metal.solution);
      const rightSolution = text('right-solution', 'el:cell', w - 8, bottom + 6, '硫酸銅水溶液', 'end');
      if (narrow) {
        leftSolution.below = rightSolution.below = true;
        leftSolution.text = '左の水溶液: ' + metal.solution; rightSolution.text = '右の水溶液: 硫酸銅水溶液';
      }
      for (let i = 0; i < m.dissolved; i++) circle('dissolved-' + i, 'el:zinc-ion', lx + 38 + (narrow ? 0 : i % 2 * 44), 232 + (narrow ? i : Math.floor(i / 2)) * 46, 21, 'white', metal.ion);
      if (m.metals === 'cu-cu') for (let i = 0; i < ION.batteryMax; i++) circle('left-cu-' + i, 'el:zinc-ion', lx + 38 + (narrow ? 0 : i % 2 * 44), 232 + (narrow ? i : Math.floor(i / 2)) * 46, 21, 'white', 'Cu²⁺');
      for (let i = 0; i < m.cuIons; i++) circle('cu-' + i, 'el:copper-atom', rx - 38 - (narrow ? 0 : i % 2 * 44), 232 + (narrow ? i : Math.floor(i / 2)) * 46, 21, 'white', 'Cu²⁺');
      for (let i = 0; i < m.deposited; i++) circle('deposited-' + i, 'el:copper-atom', rx + 12, 221 + i * 23, 7, 'copper');
      if (m.flows) {
        note('negative', 'label:poles', 8, 5, '−極 ' + metal.plate);
        note('positive', 'label:poles', w - 8, 5, '＋極 銅板', 'end');
      }
      note('count', 'label:count', 8, 333, '動いた電子 ' + m.movedElectrons + ' 個');
      slider(narrow ? 472 : 372);
      if (!narrow) { p.labels['control-title'].x = (w - 8) * u; p.labels['control-title'].anchor = 'end'; }
    }
  }

  function traceWeather(scene, result, layout = {}) {
    const m = result.measures = weatherMeasures(scene), kind = scene.kind;
    const p = result.matter = { kind, rectangles: [], vessels: [], lines: [], polylines: [], points: [], labels: {}, anchors: {} };
    const w = Math.min(600, layout.widthPx > 0 ? layout.widthPx : 600), u = 600 / w, h = 420 / u;
    const narrow = p.narrow = w < 420, pos = (x, y) => ({ x: x * u, y: y * u });
    const text = (key, group, x, top, value, anchor = 'start', color = 'text') => {
      const item = { key, group, ...pos(x, top + 16), text: value, width: 600, color, attached: true, anchor };
      p.labels[key] = item; result.marks.push(item); return item;
    };
    const below = (key, group, value) => Object.assign(text(key, group, 0, 0, value), { below: true });
    const line = (key, group, x1, y1, x2, y2, color = 'text', dashed = false, width = 2) => {
      const item = { key, group, from: pos(x1, y1), to: pos(x2, y2), color, dashed, width }; p.lines.push(item); return item;
    };
    const poly = (key, group, points, color = 'text', dashed = false, width = 2) => {
      const item = { key, group, points: points.map(([x, y]) => pos(x, y)), color, dashed, width }; p.polylines.push(item); return item;
    };
    const rect = (key, group, x, y, width, height, fill = 'paper', opacity = 1) => {
      const item = { key, group, ...pos(x, y), width: width * u, height: height * u, fill, opacity }; p.rectangles.push(item); return item;
    };
    const point = (key, group, x, y, radius = 5, color = 'bluePen') => {
      const item = { key, group, ...pos(x, y), radius: radius * u, color }; p.points.push(item); return item;
    };
    const ellipse = (key, group, x, y, rx, ry, color, dashed = false) => poly(key, group,
      Array.from({ length: 49 }, (_, i) => [x + rx * Math.cos(i * Math.PI / 24), y + ry * Math.sin(i * Math.PI / 24)]), color, dashed);
    // 描く円弧と同じ点列を、文字の衝突判定と説明のペン先にも渡す。
    const cloudShape = (key, left, right, bottom, roof, bump = 4) => {
      const points = [[left, bottom(left)]], path = ['M' + left * u + ' ' + bottom(left) * u];
      const edge = (x, y) => { points.push([x, y]); path.push('L' + x * u + ' ' + y * u); };
      const arc = (x1, y1, x2, y2, bulge) => {
        const length = Math.hypot(x2 - x1, y2 - y1), dx = (x2 - x1) / length, dy = (y2 - y1) / length;
        const rx = length / 2, cx = (x1 + x2) / 2, cy = (y1 + y2) / 2;
        for (let i = 1; i <= 24; i++) {
          const angle = Math.PI + Math.PI * i / 24, along = rx * Math.cos(angle), across = bulge * Math.sin(angle);
          points.push([cx + along * dx - across * dy, cy + along * dy + across * dx]);
        }
        path.push('A' + rx * u + ' ' + bulge * u + ' ' + Math.atan2(dy, dx) * 180 / Math.PI + ' 0 1 ' + x2 * u + ' ' + y2 * u);
      };
      const inset = Math.min(3, (right - left) / 16), a = left + inset, b = right - inset;
      const gap = key === 'cloud-wide' ? 1 : 5;
      const leftBottom = Math.min(bottom(left), bottom(a)) - gap, rightBottom = Math.min(bottom(b), bottom(right)) - gap;
      const leftTop = roof(a) + bump, rightTop = roof(b) + bump;
      edge(a, leftBottom);
      for (let i = 0; i < 3; i++) {
        const y1 = leftBottom + (leftTop - leftBottom) * i / 3, y2 = leftBottom + (leftTop - leftBottom) * (i + 1) / 3;
        arc(a, y1, a, y2, inset);
      }
      const count = key === 'cloud-wide' ? 8 : 3;
      for (let i = 0; i < count; i++) {
        const x1 = a + (b - a) * i / count, x2 = a + (b - a) * (i + 1) / count;
        arc(x1, roof(x1) + bump, x2, roof(x2) + bump, bump);
      }
      for (let i = 0; i < 3; i++) {
        const y1 = rightTop + (rightBottom - rightTop) * i / 3, y2 = rightTop + (rightBottom - rightTop) * (i + 1) / 3;
        arc(b, y1, b, y2, inset);
      }
      edge(right, bottom(right)); edge(left, bottom(left)); path.push('Z');
      return Object.assign(poly(key, 'el:cloud', points, 'normal'), { path: path.join(' '), fill: 'cloud' });
    };
    const arrow = (key, group, x1, y1, x2, y2, color) => {
      line(key, group, x1, y1, x2, y2, color, false, 3);
      const n = Math.hypot(x2 - x1, y2 - y1), ax = (x2 - x1) / n, ay = (y2 - y1) / n;
      poly(key + '-head', group, [[x2 - 7 * ax + 4 * ay, y2 - 7 * ay - 4 * ax], [x2, y2], [x2 - 7 * ax - 4 * ay, y2 - 7 * ay + 4 * ax]], color);
    };
    const tick = (key, group, x, y, value, horizontal) => {
      line(key + '-tick', group, horizontal ? x : x - 4, y, x, horizontal ? y + 10 : y);
      Object.assign(text(key, group, horizontal ? x : x - (kind === 'weather-humidity' ? 10 : 11), horizontal ? y + 16 : y - 9.6, value, horizontal ? 'middle' : 'end'), { tick: true });
    };
    const note = (key, group, x, y, value, anchor = 'start', color = 'text') => narrow ? below(key, group, value) : text(key, group, x, y, value, anchor, color);
    if (kind === 'weather-pressure') {
      const left = 42, right = w - 42, cy = 44;
      p.control = { ...pos(left, cy), width: (right - left) * u };
      p.handle = pos(left + (m.newtons - 10) / 40 * (right - left), cy);
      line('control', 'handles', left, cy, right, cy, 'normal');
      text('control-value', 'handles', w / 2, 5, 'おもりが板をおす力 ' + m.newtons + ' N', 'middle');
      [10, 50].forEach(n => tick('control-' + n, 'handles', n === 10 ? left : right, cy, n + ' N', true));
      const top = 116, bottom = narrow ? h - 8 : h - 100;
      const depth = p.dentDepth = m.pascals / 5000 * (narrow ? Math.max(50, 75 * w / 420) : 75) * u;
      const bw = 76 + ({ '0.01': 0, '0.02': .10, '0.05': .24 })[m.area] * w, x = w * .48 - bw / 2, y = top + depth / u;
      p.sponge = { ...pos(16, top), width: (w - 32) * u, height: (bottom - top) * u };
      poly('sponge', 'el:sponge', [[16, top], [x, top], [x, y], [x + bw, y], [x + bw, top], [w - 16, top], [w - 16, bottom], [16, bottom], [16, top]], 'normal');
      p.plate = rect('plate', 'el:sponge', x, y - 6, bw, 6, 'normal');
      rect('weight', 'el:sponge', w * .48 - 32, y - 34, 64, 28, 'paper');
      text('sponge', 'el:sponge', 24, bottom - 24, 'スポンジ');
      text('plate', 'el:sponge', x - 26, top - 26, '板');
      text('weight', 'el:sponge', w * .48, y - 30, 'おもり', 'middle').inside = ['weight'];
      const fx = w * .48;
      arrow('force', 'label:force', fx, y - 68, fx, y - 34, 'redPen');
      note('force', 'label:force', w - 12, 88, '力 ' + m.newtons + ' N', 'end', 'redPen');
      line('dent', 'el:dent', w - 28, top, w - 28, y, 'green');
      [top, y].forEach((yy, i) => line('dent-end-' + i, 'el:dent', w - 33, yy, w - 23, yy, 'green'));
      note('dent', 'el:dent', w - 40, top + 7, 'へこみ', 'end');
      note('area', 'label:area', w / 2, bottom + 6, 'ふれる面積 ' + m.area + ' m²', 'middle', 'green');
      const formula = '圧力 ＝ 面を垂直におす力 ÷ 力がはたらく面積';
      const value = '圧力 ＝ ' + m.newtons + ' N ÷ ' + m.area + ' m² ＝ ' + m.pascals + ' Pa';
      note('formula', 'label:formula', 8, h - 69, formula);
      note('pressure', 'label:pressure', 8, h - 26, value, 'start', 'green');
      if (!narrow && w < 500) p.labels.formula.lines = ['圧力 ＝ 面を垂直におす力 ÷ ', '力がはたらく面積'];
      if (narrow) p.belowRows = [
        { key: 'force', keys: ['force', 'area', 'dent'], text: '力 ' + m.newtons + ' N で、ふれる面積 ' + m.area + ' m² の板をおす（スポンジがへこむ）' },
        { key: 'formula', text: formula }, { key: 'pressure', text: value },
      ];
      p.anchors.pressure = { ...pos(w / 2, h - 18), labelKeys: ['pressure'] };
    } else if (kind === 'weather-humidity') {
      const left = 35, right = w - 27.5, top = narrow ? 24 : 78, bottom = h - 58;
      p.graph = { ...pos(left, bottom), width: (right - left) * u, height: (bottom - top) * u };
      p.control = { ...p.graph };
      const xy = (temp, tenths) => [left + temp / 30 * (right - left), bottom - tenths / 320 * (bottom - top)];
      poly('axes', 'graph', [[left, top], [left, bottom], [right, bottom]]);
      [10, 20, 30].forEach(n => tick('graph-y-' + n, 'graph', left, xy(0, n * 10)[1], String(n), false));
      [0, 10, 20, 30].filter(n => n !== m.temp).forEach(n => tick('graph-x-' + n, 'graph', xy(n, 0)[0], bottom, String(n), true));
      const tempX = xy(m.temp, 0)[0];
      tick('temperature', 'graph-point', tempX, bottom, m.temp + ' ℃', true);
      note('graph-x', 'graph', (left + right) / 2, h - 25, '気温〔℃〕', 'middle');
      note('graph-y', 'graph', 8, 5, '空気 1 m³ 中の水蒸気量〔g/m³〕');
      poly('saturation', 'graph-line', WEATHER.saturationTenths.map((v, i) => xy(i * 5, v)), 'redPen', false, 3);
      note('saturation', 'graph-line', 8, 30, '飽和水蒸気量（暫定）', 'start', 'redPen');
      const v = WEATHER.vapors[m.vapor], [px, py] = xy(m.temp, Math.min(v, m.saturationTenths)), vy = xy(0, v)[1], sy = xy(m.temp, m.saturationTenths)[1];
      line('vapor', 'graph-point', left, vy, right, vy, 'bluePen', true);
      p.current = point('current', 'graph-point', px, py, 5); p.handle = pos(px, py);
      rect('room', 'label:room', px - 4, Math.min(vy, sy), 8, Math.abs(vy - sy), m.dropletTenths ? 'bluePen' : 'green', .25);
      const room = m.dropletTenths ? '水滴 ' + weather.tenthsText(m.dropletTenths) + ' g' : m.roomTenths ? 'あと ' + weather.tenthsText(m.roomTenths) + ' g' : 'あと 0 g（飽和）';
      note('room', 'label:room', w - 8, 30, room, 'end');
      note('vapor', 'graph-point', w - 8, 54, m.vapor + ' g/m³', 'end', 'bluePen');
      note('humidity', 'label:humidity', w - 8, 5, '湿度 ' + m.humidity + ' %', 'end');
      const [dx, dy] = xy(m.dewPoint, v);
      point('dew', 'label:dew', dx, dy, 4, 'green'); line('dew', 'label:dew', dx, dy, dx, bottom, 'green', true);
      note('dew', 'label:dew', 8, 54, '露点 ' + m.dewPoint + ' ℃', 'start', 'green');
      p.anchors.dew = { ...pos(dx, dy), labelKeys: ['dew'] };
      if (narrow) p.belowRows = [
        { key: 'saturation', keys: ['saturation', 'vapor'], text: '赤い線: 飽和水蒸気量（暫定）／青い破線: 今の水蒸気量 ' + m.vapor + ' g/m³' },
        { key: 'humidity', keys: ['humidity', 'dew', 'room'], text: '湿度 ' + m.humidity + ' %・露点 ' + m.dewPoint + ' ℃・' + room },
      ];
    } else if (kind === 'weather-cloud') {
      const left = 80, top = narrow ? 36 : 140, bottom = h - (narrow ? 38 : 62), x = w * (narrow ? .40 : .36);
      const yy = height => bottom - height / 2000 * (bottom - top), py = yy(m.height), base = yy(m.baseHeight), radius = 17 + m.height / 2000 * 9;
      p.control = { ...pos(x, bottom), height: (bottom - top) * u }; p.handle = pos(x, py);
      const mountainLeft = w * (narrow ? .76 : .88);
      rect('cloud-zone', 'el:cloud', left + 6, top, mountainLeft - left - 12, base - top, 'bluePen', .08);
      Object.assign(poly('mountain', 'el:mountain', [[mountainLeft, bottom + 28], [w - 16, top], [w - 8, top], [w - 8, bottom + 28], [mountainLeft, bottom + 28]], 'normal'), { fill: 'normal', opacity: .25 });
      text('mountain', 'el:mountain', w - 24, bottom - 4, '山', 'middle');
      line('ground', 'el:mountain', 12, bottom + 28, w - 12, bottom + 28);
      line('height', 'el:mountain', left, top, left, bottom, 'normal');
      [0, 1000, 2000].forEach(n => tick('height-' + n, 'el:mountain', left, yy(n), n + ' m', false));
      line('base', 'label:base', left + 6, base, x - radius - 6, base, 'green', true);
      line('base-right', 'label:base', x + radius + (m.cloud ? 48 : 6), base, Math.min(mountainLeft - 6, x + radius + 48), base, 'green', true);
      p.parcel = { ...pos(x, py), radius: radius * u };
      ellipse('parcel', 'el:parcel', x, py, radius, radius, 'bluePen', true);
      note('parcel', 'el:parcel', x + radius + 54, py - 24, '空気のかたまり');
      note('height', 'el:parcel', x + radius + 54, py + 2, m.height + ' m');
      note('temp', 'label:temp', 8, 5, '空気のかたまりの温度 ' + weather.tenthsText(m.tempTenths) + ' ℃', 'start', 'redPen');
      note('base', 'label:base', 8, 80, '雲ができる高さ ' + m.baseHeight + ' m', 'start', 'green');
      note('cloud-zone', 'el:cloud', w - 8, 80, '雲ができるところ', 'end');
      note('ground', 'el:mountain', 8, h - 25, '地上の気温 ' + m.ground + ' ℃・露点 ' + m.dew + ' ℃');
      note('rate', 'label:rate', 8, 30, m.height > m.baseHeight ? '雲の中では 100 m で 0.5 ℃ 下がる（暫定）' : '100 m で 1 ℃ 下がる（暫定）');
      if (!narrow && w < 500 && m.height > m.baseHeight) p.labels.rate.lines = ['雲の中では 100 m で 0.5 ℃ ', '下がる（暫定）'];
      if (m.cloud) {
        const cx = x + radius + 20, cy = py;
        cloudShape('cloud', cx - 22, cx + 22, () => cy + 18, () => cy - 18);
        text('cloud', 'el:cloud', cx, cy - 9.6, '雲', 'middle');
      }
      p.anchors.parcel = { ...pos(x, py), labelKeys: ['parcel', 'height'] };
      if (narrow) p.belowRows = [
        { key: 'parcel', keys: ['parcel', 'height', 'temp'], text: '空気のかたまり: 高さ ' + m.height + ' m・温度 ' + weather.tenthsText(m.tempTenths) + ' ℃' },
        { key: 'base', keys: ['base', 'cloud-zone'], text: '雲ができる高さ ' + m.baseHeight + ' m（緑の破線。その上が、雲ができるところ）' },
        { key: 'ground', text: p.labels.ground.text }, { key: 'rate', text: p.labels.rate.text },
      ];
    } else {
      const cold = m.front === 'cold', ground = h - (narrow ? 44 : 82), frontX = w * (cold ? .56 : .28);
      const top = cold ? (narrow ? 30 : 84) : ground - w * .14;
      const endX = cold ? frontX - w * .16 : w * .84;
      const rainLeft = cold ? frontX - w * .12 : frontX + w * .05, rainRight = cold ? frontX : w * .83;
      p.rain = { left: rainLeft * u, right: rainRight * u }; p.front = { x: frontX * u, topX: endX * u, top: top * u, bottom: ground * u };
      p.stations = { after: w * .13 * u, rain: (rainLeft + rainRight) / 2 * u, before: w * .92 * u };
      p.control = { ...pos(w * .13, ground), width: w * .79 * u };
      p.handle = { x: p.stations[m.position], y: ground * u };
      const surface = [[frontX, ground], [endX, top]];
      poly('cold-air', 'el:air', cold ? [[12, ground], [12, top], [endX, top], [frontX, ground], [12, ground]] : [[frontX, ground], [endX, top], [w - 12, top], [w - 12, ground], [frontX, ground]], 'bluePen');
      poly('front-surface', 'el:air', surface, 'bluePen', false, 3);
      line('ground', 'el:ground', 12, ground, w - 12, ground);
      text('west', 'el:ground', 8, ground + (narrow ? 18 : 44), '西'); text('east', 'el:ground', w - 8, ground + (narrow ? 18 : 44), '東', 'end');
      note('direction', 'el:ground', w - 8, 5, '前線の進む向き →', 'end', 'ray');
      note('front', 'label:front', 8, 30, cold ? '寒冷前線（前線面のかたむきは急）' : '温暖前線（前線面のかたむきはゆるやか）');
      text('west-air', 'el:air', w * .17, ground - 38, cold ? '寒気' : '暖気', 'middle', cold ? 'bluePen' : 'redPen');
      text('east-air', 'el:air', Math.min(w * .90, w - 34), ground - (cold ? 38 : w < 300 ? 33 : 34), cold ? '暖気' : '寒気', 'middle', cold ? 'redPen' : 'bluePen');
      note('surface', 'el:air', cold ? endX - 10 : 8, cold ? top - 26 : 58, '前線面', cold ? 'end' : 'start');
      const cx = (rainLeft + rainRight) / 2;
      const cloudBottom = x => ground + (top - ground) * (x - frontX) / (endX - frontX) - (cold ? 0 : 8);
      // 乱層雲は中央を厚くし、丸い両端へ細くする。前線面と雨域は動かさない。
      const cloudTop = x => cold ? top : cloudBottom(x) - h * .10 * Math.min(1, Math.sin(Math.PI * (x - rainLeft) / (rainRight - rainLeft)) / .95) - 4;
      const cloud = cloudShape(cold ? 'cloud-tall' : 'cloud-wide', rainLeft, rainRight, cloudBottom, cloudTop, cold ? 4 : Math.min(3, w * .005));
      text('cloud', 'el:cloud', cx, Math.min(...cloud.points.map(point => point.y)) / u - 24, cold ? '積乱雲' : '乱層雲', 'middle');
      for (let i = 0; i < (cold ? 4 : 8); i++) {
        const x = rainLeft + (i + .5) / (cold ? 4 : 8) * (rainRight - rainLeft);
        line('rain-' + i, 'el:rain', x, cloudBottom(x), x, ground, 'bluePen', true);
      }
      note('rain', 'el:rain', cold ? cx : w / 2, ground + 44, cold ? '強い雨（せまい範囲）' : '弱い雨（広い範囲）', 'middle', 'bluePen');
      point('station', 'label:station', p.handle.x / u, ground, 4, 'text');
      const position = { before: '通過前', rain: '雨の範囲', after: '通過後' }[m.position];
      note('station', 'label:station', p.handle.x / u, ground + 20, '観測地点（' + position + '）', m.position === 'before' ? 'end' : m.position === 'after' ? 'start' : 'middle');
      p.anchors.station = { ...p.handle, labelKeys: ['station'] };
      if (narrow) p.belowRows = [
        { key: 'front', keys: ['front', 'rain'], text: p.labels.front.text + ': ' + p.labels.cloud.text + 'ができ、' + p.labels.rain.text + 'がふる' },
        { key: 'station', text: '観測地点: ' + position },
        { key: 'surface', keys: ['surface', 'direction'], text: '青い線: 前線面／前線は西から東へ進む' },
      ];
    }
  }

  function traceElec(scene, result, layout = {}) {
    const m = result.measures = elecMeasures(scene), kind = scene.kind;
    const p = result.matter = { kind, rectangles: [], vessels: [], lines: [], polylines: [], points: [], labels: {}, anchors: {} };
    // 実表示の余白を確保し、目もりの文字は自分の軸に固定する。
    const w = Math.min(600, layout.widthPx > 0 ? layout.widthPx : 600), u = 600 / w, h = 420 / u;
    const narrow = p.narrow = w < 420, pos = (x, y) => ({ x: x * u, y: y * u });
    const text = (key, group, x, top, value, anchor = 'start', color = 'text') => {
      const item = { key, group, ...pos(x, top + 16), text: value, width: 600, color, attached: true, anchor };
      p.labels[key] = item; result.marks.push(item); return item;
    };
    const below = (key, group, value) => { const item = text(key, group, 0, 0, value); item.below = true; return item; };
    const line = (key, group, x1, y1, x2, y2, color = 'text', dashed = false, width = 2) => {
      const item = { key, group, from: pos(x1, y1), to: pos(x2, y2), color, dashed, width }; p.lines.push(item); return item;
    };
    const poly = (key, group, points, color = 'text', width = 2) => p.polylines.push({ key, group, points: points.map(([x, y]) => pos(x, y)), color, width });
    const rect = (key, group, x, y, width, height, fill = 'paper', opacity = 1) =>
      p.rectangles.push({ key, group, ...pos(x, y), width: width * u, height: height * u, fill, opacity });
    const point = (key, group, x, y, radius = 5, color = 'bluePen') => {
      const item = { key, group, ...pos(x, y), radius: radius * u, color }; p.points.push(item); return item;
    };
    const arrow = (key, group, x1, y1, x2, y2, color) => {
      line(key, group, x1, y1, x2, y2, color, false, 3);
      const dx = x2 - x1, dy = y2 - y1, n = Math.hypot(dx, dy), ax = dx / n, ay = dy / n;
      poly(key + '-head', group, [[x2 - 8 * ax + 5 * ay, y2 - 8 * ay - 5 * ax], [x2, y2], [x2 - 8 * ax - 5 * ay, y2 - 8 * ay + 5 * ax]], color, 3);
    };
    const source = (x, y, left, right, group) => {
      line('source-left', group, left, y, x - 6, y); line('source-right', group, x + 6, y, right, y);
      line('source-long', group, x - 6, y - 16, x - 6, y + 16); line('source-short', group, x + 6, y - 9, x + 6, y + 9, 'text', false, 4);
    };
    const graph = (maxX, maxY, xs, ys, xTitle, yTitle) => {
      const left = narrow ? 56 : w * .62, top = narrow ? 14 : 48, bottom = narrow ? h - 110 : h - 80, right = w - 20;
      p.graph = { ...pos(left, bottom), width: (right - left) * u, height: (bottom - top) * u };
      const xy = (x, y) => [left + x / maxX * (right - left), bottom - y / maxY * (bottom - top)];
      poly('axes', 'graph', [[left, top], [left, bottom], [right, bottom]]);
      xs.forEach(n => {
        const [x, y] = xy(n, 0); line('graph-x-tick-' + n, 'graph', x, y, x, y + 5);
        Object.assign(text('graph-x-' + n, 'graph', x, y + 12, String(n), 'middle'), { tick: true });
      });
      ys.forEach(n => {
        const [x, y] = xy(0, n); line('graph-y-tick-' + n, 'graph', x - 5, y, x, y);
        Object.assign(text('graph-y-' + n, 'graph', x - 12, y - 9.6, String(n), 'end'), { tick: true });
      });
      if (narrow) { below('graph-x', 'graph', xTitle); below('graph-y', 'graph', yTitle); }
      else { text('graph-x', 'graph', (left + right) / 2, bottom + 40, xTitle, 'middle'); text('graph-y', 'graph', left - 15, 8, yTitle); }
      return xy;
    };
    const guides = (xy, x, y) => {
      const [px, py] = xy(x, y), [xx, yy] = xy(x, 0), [zx] = xy(0, y);
      line('guide-x', 'graph-point', px, py, xx, yy, 'normal', true);
      line('guide-y', 'graph-point', px, py, zx, py, 'normal', true);
      p.current = point('current', 'graph-point', px, py, 6, 'redPen');
    };
    if (kind === 'elec-ohm' || kind === 'elec-power') {
      const ohm = kind === 'elec-ohm', value = ohm ? m.volts : m.minutes, range = ohm ? E.volts : E.minutes;
      const left = narrow ? 36 : 50 / u, right = narrow ? w - 36 : 250 / u, y = narrow ? h - 42 : Math.min(h - 42, E.control.y / u);
      p.control = { ...pos(left, y), width: (right - left) * u };
      p.handle = pos(left + (value - range.min) / (range.max - range.min) * (right - left), y);
      line('control', 'handles', left, y, right, y, 'normal', false, 3);
      for (let n = range.min; n <= range.max; n++) {
        const x = left + (n - range.min) / (range.max - range.min) * (right - left);
        line('control-tick-' + n, 'handles', x, y - 5, x, y + 9, 'normal');
      }
      text('control-value', 'handles', (left + right) / 2, y - 44, (ohm ? '電源の電圧 ' : '時間 ') + value + (ohm ? ' V' : ' 分'), 'middle');
      [range.min, range.max].forEach(n => Object.assign(text('control-label-' + n, 'handles', n === range.min ? left : right, y + 16, n + (ohm ? ' V' : ' 分'), 'middle'), { tick: true }));
      if (ohm) {
        const amps = elec.ampsText(m.milliAmps), xy = graph(6, 600, [0, 3, 6], [0, 300, 600], '電圧〔V〕', '電流〔mA〕');
        poly('relationship', 'graph-line', [xy(0, 0), xy(6, 6000 / Number(m.resistor))], 'bluePen', 3);
        m.tried.forEach(v => point('tried-' + v, 'graph-point', ...xy(v, v * 1000 / Number(m.resistor)))); guides(xy, m.volts, m.milliAmps);
        below('formula', 'label:formula', '電流 ＝ 電圧 ÷ 抵抗 ＝ ' + m.volts + ' V ÷ ' + m.resistor + ' Ω ＝ ' + amps + ' A');
        if (narrow) {
          below('circuit', 'el:circuit', '回路: 電源 ' + m.volts + ' V に抵抗 ' + m.resistor + ' Ω をつなぐ（電圧計 ' + m.volts + ' V・電流計 ' + amps + ' A）').groups = ['el:voltmeter', 'el:ammeter'];
        } else {
          const a = 40 / u, b = 250 / u, cx = (a + b) / 2, top = 90 / u, bottom = 285 / u, meterY = 190 / u;
          poly('circuit', 'el:circuit', [[cx - 30 / u, top], [a, top], [a, bottom]]);
          poly('circuit-right', 'el:circuit', [[cx + 30 / u, top], [b, top], [b, meterY - 20 / u]]);
          line('circuit-bottom', 'el:circuit', b, meterY + 20 / u, b, bottom);
          source(cx, bottom, a, b, 'el:circuit'); rect('resistor', 'el:circuit', cx - 30 / u, top - 12 / u, 60 / u, 24 / u, 'white');
          text('resistor', 'el:circuit', cx, top + 18, '抵抗 ' + m.resistor + ' Ω', 'middle');
          poly('voltmeter-wire', 'el:voltmeter', [[a + 25 / u, top], [a + 25 / u, 42 / u], [cx - 20 / u, 42 / u]]);
          poly('voltmeter-return', 'el:voltmeter', [[cx + 20 / u, 42 / u], [b - 25 / u, 42 / u], [b - 25 / u, top]]);
          // 計器の記号と測定値は、導線に重ならない位置に置く。
          Object.assign(point('voltmeter', 'el:voltmeter', cx, 42 / u, 20 / u, 'white'), { outline: true, symbol: 'V' });
          text('voltmeter', 'el:voltmeter', 212 / u, 10 / u, '電圧 ' + m.volts + ' V', 'start', 'bluePen');
          Object.assign(point('ammeter', 'el:ammeter', b, meterY, 20 / u, 'white'), { outline: true, symbol: 'A' });
          text('ammeter', 'el:ammeter', cx - 8, meterY - 9.6, '電流 ' + amps + ' A', 'middle', 'redPen');
        }
      } else {
        const amps = elec.ampsText(m.amps10 * 100), temp = elec.tenthsText(m.tempTenths), xy = graph(5, 12, [0, 5], [0, 4, 8, 12], '時間〔分〕', '水の上昇温度〔℃〕（暫定）');
        poly('relationship', 'graph-line', [xy(0, 0), xy(5, E.heaters[m.heater].riseTenths / 2)], 'bluePen', 3); guides(xy, m.minutes, m.riseTenths / 10);
        below('formula', 'label:formula', '電力 ＝ 電圧 × 電流 ＝ 6 V × ' + amps + ' A ＝ ' + m.heater + ' W');
        below('heat', 'label:heat', '熱量 ' + m.joules + ' J');
        below('heat-formula', 'label:heat-formula', '熱量 ＝ 電力 × 時間 ＝ ' + m.heater + ' W × ' + m.minutes * 60 + ' 秒 ＝ ' + m.joules + ' J');
        if (narrow) below('apparatus', 'el:apparatus', '装置: 水の中の電熱線 ' + m.heater + ' W に、電源 6 V をつなぐ（水の温度 ' + temp + ' ℃）').groups = ['el:thermometer', 'label:power'];
        else {
          const x = 60 / u, y = 130 / u, bw = 200 / u, bh = 150 / u;
          rect('water', 'el:apparatus', x + 2, y + 40 / u, bw - 4, bh - 42 / u, 'bluePen', .12);
          poly('beaker', 'el:apparatus', [[x, y], [x, y + bh], [x + bw, y + bh], [x + bw, y]]);
          poly('heater', 'el:apparatus', [[x + 30 / u, y - 30 / u], [x + 30 / u, y + 90 / u], [x + 50 / u, y + 105 / u], [x + 70 / u, y + 75 / u], [x + 90 / u, y + 105 / u], [x + 110 / u, y + 90 / u], [x + 110 / u, y - 30 / u]], 'redPen', 3);
          source(x + 70 / u, y - 30 / u, x + 30 / u, x + 110 / u, 'el:apparatus');
          text('source', 'el:apparatus', x + bw / 2, 34 / u, '電源 6 V', 'middle');
          text('power', 'label:power', x + bw / 2, y + bh + 8, '電熱線 ' + m.heater + ' W', 'middle');
          rect('thermometer', 'el:thermometer', x + 160 / u, y - 24 / u, 8 / u, 140 / u, 'white');
          rect('thermometer-liquid', 'el:thermometer', x + 162 / u, y + 114 / u - m.tempTenths / 4 / u, 4 / u, m.tempTenths / 4 / u, 'redPen');
          text('temperature', 'el:thermometer', 240 / u, 88 / u, temp + ' ℃', 'start', 'redPen');
        }
      }
    } else if (kind === 'elec-circuit') {
      const series = m.connection === 'series', a = 30, b = w - 30, center = w / 2, scale = w / 420;
      const top = narrow ? 64 : (series ? 65 : 60) * scale, bottom = narrow ? h - 54 : 207 * scale;
      text('connection', 'el:circuit', center, 4, series ? '直列回路' : '並列回路', 'middle');
      const resistor = (name, x, y, resistance, volts, milli) => {
        const halfHeight = narrow ? 10 : 6 * scale;
        rect('resistor-' + name, 'el:circuit', x - 22, y - halfHeight, 44, halfHeight * 2, 'white');
        if (narrow) below('resistor-' + name, 'el:circuit', '抵抗 ' + name + '（' + resistance + ' Ω）: 電圧 ' + volts + ' V・電流 ' + elec.ampsText(milli) + ' A').groups = ['label:current', 'label:voltage'];
        else {
          text('resistor-' + name, 'el:circuit', x, y - 30 * scale, '抵抗 ' + name + ' ' + resistance + ' Ω', 'middle');
          text('voltage-' + name, 'label:voltage', x - (series ? 0 : 50), y + (series ? 12 : 10) * scale, '電圧 ' + volts + ' V', 'middle', 'bluePen');
          text('current-' + name, 'label:current', x + (series ? 0 : 50), y + (series ? 36 : 10) * scale, '電流 ' + elec.ampsText(milli) + ' A', 'middle', 'redPen');
        }
        if (narrow) text('name-' + name, 'el:circuit', x, y - 34, '抵抗 ' + name, 'middle');
      };
      if (series) {
        const ax = w / 3, bx = w * 2 / 3;
        poly('circuit-left', 'el:circuit', [[a, bottom], [a, top], [ax - 22, top]]);
        line('circuit-middle', 'el:circuit', ax + 22, top, bx - 22, top);
        poly('circuit-right', 'el:circuit', [[bx + 22, top], [b, top], [b, bottom]]);
        resistor('A', ax, top, m.rA, m.vA, m.iAmilli); resistor('B', bx, top, m.rB, m.vB, m.iBmilli);
        if (!narrow) text('current-source', 'label:current', center, bottom - 32 * scale, '電流 0.2 A', 'middle', 'redPen');
      } else {
        const y2 = narrow ? top + 48 : 170 * scale;
        line('circuit-left', 'el:circuit', a, top, a, bottom); line('circuit-right', 'el:circuit', b, top, b, bottom);
        [top, y2].forEach((y, i) => {
          line('branch-left-' + i, 'el:circuit', a, y, center - 22, y); line('branch-right-' + i, 'el:circuit', center + 22, y, b, y);
          resistor(i ? 'B' : 'A', center, y, i ? m.rB : m.rA, 6, i ? m.iBmilli : m.iAmilli);
        });
      }
      source(center - (narrow ? 0 : 100 * scale), bottom, a, b, 'el:circuit');
      text('source', 'el:circuit', center, bottom + (narrow ? 24 : 10 * scale), '電源 6 V', 'middle');
      // 広い盤は回路の下にまとめを置く。並列の各枝は名前の下に抵抗と測定値をまとめる。
      (narrow ? below : (key, group, value) => text(key, group, center, 241 * scale, value, 'middle'))('current', 'label:current', series ? '電流はどこも同じ' : '電流は ' + elec.ampsText(m.iAmilli) + ' A ＋ ' + elec.ampsText(m.iBmilli) + ' A ＝ 0.9 A');
      (narrow ? below : (key, group, value) => text(key, group, 10 * scale, 265 * scale, value))('sum', 'label:sum', series ? '電圧は ' + m.vA + ' V ＋ ' + m.vB + ' V ＝ 6 V' : '電圧はどちらも 6 V');
      (narrow ? below : (key, group, value) => text(key, group, w - 10 * scale, 265 * scale, value, 'end'))('total', 'label:total', '全体の抵抗 ' + m.totalOhmsText);
    } else {
      const x = w / 2, y = h / 2, poleX = w * .3, poleWidth = w * .48, poleHeight = narrow ? 28 : 50;
      text('title', 'el:magnet', 12, 4, '横から見た図');
      const top = y - (narrow ? 52 : 100), bottom = y + (narrow ? 28 : 50);
      rect('magnet-back', 'el:magnet', poleX + poleWidth, top, 24, bottom + poleHeight - top);
      [['top', top, m.magnet === 'n-up' ? 'N 極' : 'S 極'], ['bottom', bottom, m.magnet === 'n-up' ? 'S 極' : 'N 極']].forEach(([key, py, name]) => {
        rect('pole-' + key, 'el:magnet', poleX, py, poleWidth, poleHeight, 'white');
        text('pole-' + key, 'el:magnet', poleX + 12, py + (poleHeight - 19.2) / 2, name).inside = ['pole-' + key];
      });
      [w * .68, w * .74].forEach((fx, i) => arrow('field-' + i, 'label:field', fx, m.field === 'down' ? top + poleHeight + 5 : bottom - 5,
        fx, m.field === 'down' ? bottom - 5 : top + poleHeight + 5, 'green'));
      (narrow ? below : (key, group, value) => text(key, group, x, bottom + poleHeight + 20, value, 'middle'))('field', 'label:field', '磁界の向き ' + (m.field === 'down' ? '上（N 極）→下（S 極）' : '下（N 極）→上（S 極）'));
      point('wire', 'el:wire', x, y, 12, 'white').outline = true;
      if (m.current === 'in') {
        const d = 12 * .6 / Math.SQRT2;
        line('wire-cross-1', 'el:wire', x - d, y - d, x + d, y + d).foreground = true;
        line('wire-cross-2', 'el:wire', x - d, y + d, x + d, y - d).foreground = true;
      }
      else point('wire-dot', 'el:wire', x, y, 3, 'text');
      if (narrow) below('wire', 'el:wire', '導線（ブランコ）: 電流 ' + (m.current === 'in' ? '手前→奥' : '奥→手前'));
      else {
        text('wire', 'el:wire', x, y + 20, '電流 ' + (m.current === 'in' ? '手前→奥' : '奥→手前'), 'middle');
        text('wire-name', 'el:wire', x + 50, 44, '導線（ブランコ）');
      }
      const sign = m.force === 'left' ? -1 : 1, length = E.forceLength / u * m.arrowScale, from = x + sign * 16;
      arrow('force', 'label:force', from, y, from + sign * length, y, 'ray');
      const forceLine = p.lines.find(l => l.key === 'force');
      forceLine.from.x = Math.round(forceLine.from.x); forceLine.to.x = forceLine.from.x + sign * E.forceLength * m.arrowScale;
      (narrow ? below : (key, group, value) => text(key, group, x + sign * 170, y - 40, value, 'middle'))('force', 'label:force', '力の向き ' + (m.force === 'left' ? '左' : '右'));
      p.anchors.force = { ...pos(from + sign * length / 2, y), radius: 20 * u, labelKeys: ['force'] };
    }
  }

  function traceQuake(scene, result) {
    const m = result.measures = matter.quake(part(scene, 'station').distance), g = config.earth.graph;
    const p = result.matter = { kind: scene.kind, graph: { ...g }, rectangles: [], vessels: [], lines: [], polylines: [], points: [], labels: {}, anchors: {} };
    const xy = (sec, km) => ({ x: g.x + sec / 80 * g.width, y: g.y - km / 240 * g.height });
    const line = (key, group, from, to, color = 'normal', dashed = false, width = 2) => p.lines.push({ key, group, from, to, color, dashed, width });
    const label = (key, group, x, y, text, width = 200, color = 'text') => {
      const item = { key, group, x, y, text, width, color }; p.labels[key] = item; result.marks.push(item); return item;
    };
    line('x-axis', 'graph', xy(0, 0), xy(80, 0), 'text');
    line('y-axis', 'graph', xy(0, 0), xy(0, 240), 'text');
    for (let n = 0; n <= 80; n += 20) label('graph-x-' + n, 'graph', xy(n, 0).x - 10, 352, String(n), 70).tick = true;
    for (let n = 0; n <= 240; n += 60) label('graph-y-' + n, 'graph', 12, xy(0, n).y + 7, String(n), 65).tick = true;
    label('graph-x', 'graph', 90, 408, '地震が起きてからの時間〔秒〕', 480);
    label('graph-y', 'graph', 12, 38, '震源からの距離〔km〕', 400);
    for (const [key, speed, color] of [['p', config.earth.pSpeed, 'bluePen'], ['s', config.earth.sSpeed, 'redPen']]) {
      line(key, 'graph-line:' + key, xy(0, 0), xy(240 / speed, 240), color, false, 3);
      label(key, 'graph-line:' + key, key === 'p' ? 230 : 440, 62, key.toUpperCase() + ' 波', 100, color);
      const sec = key === 'p' ? m.pSec : m.sSec, group = key === 'p' ? 'graph-point' : 'label:s-arrival', point = xy(sec, m.distance);
      p.points.push({ key: key + '-arrival', group, ...point, radius: 7, color });
      line(key + '-guide', group, point, xy(sec, 0), color, true);
      label(key + '-arrival', group, point.x - 12, 382, sec + ' 秒', 100, color);
    }
    line('distance', 'graph-point', xy(0, m.distance), { x: config.earth.handleX, y: xy(0, m.distance).y }, 'normal', true);
    line('duration', 'label:duration', xy(m.pSec, m.distance), xy(m.sSec, m.distance), 'ray', false, 6);
    label('duration', 'label:duration', 110, 185, '初期微動継続時間 ' + m.durationSec + ' 秒', 440, 'ray');
    p.anchors.duration = xy((m.pSec + m.sSec) / 2, m.distance);
    line('distance-rail', 'handles', { x: config.earth.handleX, y: g.y - g.height }, { x: config.earth.handleX, y: g.y });
    for (let n = 30; n <= 240; n += 30) line('distance-tick-' + n, 'handles',
      { x: config.earth.handleX - 5, y: xy(0, n).y }, { x: config.earth.handleX + 5, y: xy(0, n).y });
  }

  function trace(scene, layout) {
    const result = empty();
    const errors = validateScene(scene);
    if (errors.length) { result.notes.push('この図は表示できません', ...errors); return result; }
    if (spaceKind(scene.kind)) { traceSpace(scene, result, layout); return result; }
    if (motionKind(scene.kind)) { traceMotion(scene, result, layout); return result; }
    if (ionKind(scene.kind)) { traceIon(scene, result, layout); return result; }
    if (weatherKind(scene.kind)) { traceWeather(scene, result, layout); return result; }
    if (elecKind(scene.kind)) { traceElec(scene, result, layout); return result; }
    if (chemKind(scene.kind)) { traceChem(scene, result, layout); return result; }
    if (scene.kind === 'earth-quake') { traceQuake(scene, result); return result; }
    if (matterKind(scene.kind)) { traceMatter(scene, result, layout); return result; }
    if (picture.isKind(scene.kind)) { picture.trace(scene, result, layout); return result; }
    const tracers = { straight: traceStraight, reflect: traceReflect, 'mirror-image': traceMirrorImage,
      refract: traceRefract, lens: traceLens, 'lens-image': traceLensImage,
      'sound-wave': traceSoundWave, 'sound-string': traceSoundString, 'sound-speed': traceSoundSpeed,
      'force-spring': traceForceSpring, 'force-arrow': traceForceArrow, 'force-balance': traceForceBalance };
    tracers[scene.kind](scene, result);
    return result;
  }

  function handles(scene) {
    if (validateScene(scene).length) return [];
    if (spaceKind(scene.kind)) {
      const [elementId, handle, label] = spaceSpec(scene.kind), position = spacePositions(scene).find(v => v.value === scene.elements[0][handle]);
      return [{ elementId, handle, label, x: position.x, y: position.y }];
    }
    if (motionKind(scene.kind)) return trace(scene).matter.handles;
    if (ionKind(scene.kind)) return scene.kind === 'ion-atom' ? [] : [{ elementId: scene.elements[0].id, handle: ionSpec(scene.kind)[1], label: scene.kind === 'ion-neutral' ? '加えた量' : '時間', ...trace(scene).matter.handle }];
    if (weatherKind(scene.kind)) return [{ elementId: scene.elements[0].id, handle: weatherSpec(scene.kind)[1], label: weatherSpec(scene.kind)[3], ...trace(scene).matter.handle }];
    if (elecKind(scene.kind)) return ['elec-ohm', 'elec-power'].includes(scene.kind) ? [elecHandle(scene)] : [];
    if (chemKind(scene.kind)) return scene.kind === 'chem-equation' ? [] : [{ elementId: scene.elements[0].id, handle: scene.kind === 'chem-mass' ? 'mass' : 'minutes', label: scene.kind === 'chem-mass' ? '金属の質量' : '時間', ...chemPosition(scene) }];
    if (scene.kind === 'earth-quake') return [{ elementId: part(scene, 'station').id, handle: 'distance', label: '震源からの距離',
      x: config.earth.handleX, y: config.earth.graph.y - part(scene, 'station').distance / 240 * config.earth.graph.height }];
    if (matterKind(scene.kind)) return matterHandles(scene);
    const result = [];
    function push(e, handle, p, label) { result.push({ elementId: e.id, handle, x: p.x, y: p.y, label }); }
    for (const e of scene.elements) {
      if (e.type === 'force') {
        const l = F.layout.arrow;
        push(e, 'tip', forceArrow(forceOrigin(e.direction), e.newtons, e.direction, l.cell).to, '力の矢印');
      }
      if (e.type === 'pull') push(e, 'tip', pullArrow(e, scene.options.line).to, e.side === 'left' ? '左の力' : '右の力');
      if (e.type === 'wave') {
        const l = S.layout.wave, cellW = l.width / S.cells;
        push(e, 'amplitude', { x: l.x + l.amplitudeCol * cellW, y: l.axisY - e.amplitude * l.cellH }, '振幅');
        push(e, 'frequency', { x: l.x + cellW / (e.frequencyHz * S.cellSec), y: l.axisY }, '振動数');
      }
      if (e.type === 'string') {
        const l = S.layout.string, length = l.width * e.lengthPercent / 100;
        push(e, 'bridge', { x: l.x + length, y: l.stringY }, 'ことじ');
        push(e, 'pluck', { x: l.x + length / 2, y: l.stringY - l.pluckPx * e.pluck }, 'はじく強さ');
      }
      if (e.type === 'listener') push(e, 'move', { x: listenerX(e.distance), y: S.layout.speed.handleY }, '見る人');
      if (e.type === 'source') push(e, 'move', e, '光源');
      if (e.type === 'object') push(e, 'move', e, '物体');
      if (e.type === 'eye') push(e, 'move', e, '見る人');
      if (e.type === 'blocker') push(e, 'move', e, 'ついたて');
      if (e.type === 'mirror' && scene.kind === 'reflect') push(e, 'tilt', mirrorFrame(e).b, 'かたむける');
      if (e.type === 'lens' && scene.kind === 'lens') push(e, 'focus', { x: e.x + e.focalLength, y: e.y }, '焦点距離');
      if (e.type === 'screen' && scene.kind === 'lens-image') push(e, 'move', e, 'スクリーン');
    }
    return result;
  }

  // 盤の内側と、鏡の手前の半平面との共通範囲へ止める。
  function sourceBeforeMirror(point, mirror) {
    const { normal, tangent } = mirrorFrame(mirror);
    const p = { x: clamp(point.x, M, W - M), y: clamp(point.y, M, H - M) };
    if (dot(geometry.sub(p, mirror), normal) >= GAP) return p;
    const anchor = add(mirror, scale(normal, GAP));
    let low = -Infinity, high = Infinity;
    for (const [key, max] of [['x', W - M], ['y', H - M]]) {
      if (Math.abs(tangent[key]) <= EPS) continue;
      const a = (M - anchor[key]) / tangent[key], b = (max - anchor[key]) / tangent[key];
      low = Math.max(low, Math.min(a, b)); high = Math.min(high, Math.max(a, b));
    }
    return add(anchor, scale(tangent, clamp(dot(geometry.sub(p, anchor), tangent), low, high)));
  }

  // 音のキー操作は座標の丸めを通さず、隣の値へ一つだけ進める。
  function stepSoundHandle(scene, elementId, handle, key) {
    if (!scene.kind.startsWith('sound-') || !handles(scene).some(h => h.elementId === elementId && h.handle === handle)) return scene;
    const settings = {
      amplitude: ['amplitude', S.amplitude, 'ArrowUp', 'ArrowDown'],
      frequency: ['frequencyHz', S.frequency, 'ArrowLeft', 'ArrowRight'],
      bridge: ['lengthPercent', S.string.length, 'ArrowRight', 'ArrowLeft'],
      pluck: ['pluck', S.string.pluck, 'ArrowUp', 'ArrowDown'],
      move: ['distance', S.distance, 'ArrowRight', 'ArrowLeft'],
    };
    const [field, range, increase, decrease] = settings[handle];
    if (key !== increase && key !== decrease) return scene;
    const e = scene.elements.find(item => item.id === elementId);
    const value = clamp(e[field] + (key === increase ? range.step : -range.step), range.min, range.max);
    if (value === e[field]) return scene;
    const next = copy(scene);
    next.elements.find(item => item.id === elementId)[field] = value;
    return next;
  }

  function stepForceHandle(scene, elementId, handle, key) {
    if (!handles(scene).some(h => h.elementId === elementId && h.handle === handle) || !scene.kind.startsWith('force-')) return scene;
    const direction = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }[key];
    if (!['up', 'down', 'left', 'right'].includes(direction)) return scene;
    const e = scene.elements.find(item => item.id === elementId);
    if (e.type === 'pull' && !['left', 'right'].includes(direction)) return scene;
    const current = e.type === 'pull' ? e.side : e.direction;
    const opposite = { up: 'down', down: 'up', left: 'right', right: 'left' }[current];
    const next = copy(scene), target = next.elements.find(item => item.id === elementId);
    if (direction === current || direction === opposite) target.newtons = clamp(e.newtons + (direction === current ? 1 : -1), F.newtons.min, F.newtons.max);
    else target.direction = direction;
    return target.newtons === e.newtons && target.direction === e.direction ? scene : next;
  }

  function moveMotion(scene, elementId, handle, point, key) {
    const p = trace(scene).matter, current = p.handles.find(h => h.elementId === elementId && h.handle === handle);
    if (!current) return scene;
    const next = copy(scene), e = next.elements.find(e => e.id === elementId);
    if (scene.kind === 'motion-compose') {
      const range = elementId === 'f' ? config.motion.forceF : config.motion.forceA, maxX = range.dx, maxY = range.dy;
      const delta = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[key];
      if (key) {
        if (!delta) return scene;
        const v = { dx: e.dx + delta[0], dy: e.dy + delta[1] };
        if (!motion.vector(v, maxX, maxY)) return scene;
        Object.assign(e, v);
      } else {
        const rawX = (point.x - current.x) / p.grid.cell + e.dx, rawY = (current.y - point.y) / p.grid.cell + e.dy;
        const x = clamp(rawX, 0, maxX), y = clamp(rawY, 0, maxY);
        let best = Infinity;
        for (let dx = 0; dx <= maxX; dx++) for (let dy = 0; dy <= maxY; dy++) if (dx || dy) {
          const d = (dx - x) ** 2 + (dy - y) ** 2;
          if (d < best) { best = d; e.dx = dx; e.dy = dy; }
        }
        if (rawX <= 0 && rawY <= 0) Object.assign(e, rawX >= rawY ? { dx: 1, dy: 0 } : { dx: 0, dy: 1 });
      }
    } else {
      let at = p.positions.findIndex(v => v.side === e.side && v.height === e.height);
      if (key) {
        if (!['ArrowLeft', 'ArrowRight'].includes(key)) return scene;
        at = clamp(at + (key === 'ArrowRight' ? 1 : -1), 0, p.positions.length - 1);
      } else {
        const dx = point.x - p.pivot.x, dy = point.y - p.pivot.y, scale = Math.max(1, Math.abs(dx), Math.abs(dy));
        // 全候補は同じ円上。内積の最大値で最近傍を選び、巨大な座標でも精度を保つ。
        const score = v => (v.x - p.pivot.x) * (dx / scale) + (v.y - p.pivot.y) * (dy / scale);
        at = p.positions.reduce((best, v, i) => score(v) > score(p.positions[best]) ? i : best, 0);
      }
      e.side = p.positions[at].side; e.height = p.positions[at].height;
    }
    return JSON.stringify(next) === JSON.stringify(scene) ? scene : next;
  }

  function stepHandle(scene, elementId, handle, key) {
    if (!validateScene(scene).length && spaceKind(scene.kind)) return moveSpace(scene, elementId, handle, null, key);
    if (!validateScene(scene).length && motionKind(scene.kind)) return moveMotion(scene, elementId, handle, null, key);
    if (validateScene(scene).length) return scene;
    if (ionKind(scene.kind)) {
      if (!handles(scene).some(h => h.elementId === elementId && h.handle === handle) || !['ArrowLeft', 'ArrowRight'].includes(key)) return scene;
      return ionValue(scene, clamp(scene.elements[0][handle] + (key === 'ArrowRight' ? 1 : -1), 0, ionSpec(scene.kind)[3]));
    }
    if (weatherKind(scene.kind)) {
      if (!handles(scene).some(h => h.elementId === elementId && h.handle === handle)) return scene;
      const vertical = handle === 'height', increase = vertical ? 'ArrowUp' : 'ArrowRight', decrease = vertical ? 'ArrowDown' : 'ArrowLeft';
      if (![increase, decrease].includes(key)) return scene;
      const delta = key === increase ? 1 : -1, value = scene.elements[0][handle];
      if (handle === 'position') return weatherValue(scene, WEATHER.positions[clamp(WEATHER.positions.indexOf(value) + delta, 0, 2)]);
      const r = WEATHER[handle]; return weatherValue(scene, clamp(value + delta * r.step, r.min, r.max));
    }
    if (elecKind(scene.kind)) {
      if (!handles(scene).some(h => h.elementId === elementId && h.handle === handle) || !['ArrowLeft', 'ArrowRight'].includes(key)) return scene;
      const r = E[handle]; return elecSetValue(scene, clamp(scene.elements[0][handle] + (key === 'ArrowRight' ? 1 : -1), r.min, r.max));
    }
    if (chemKind(scene.kind)) {
      if (!handles(scene).some(h => h.elementId === elementId && h.handle === handle) || !['ArrowLeft', 'ArrowRight'].includes(key)) return scene;
      const r = chemRange(scene), e = scene.elements[0], value = handle === 'mass' ? e.massTenths : e.minutes;
      return chemSetValue(scene, clamp(value + (key === 'ArrowRight' ? r.step : -r.step), r.min, r.max));
    }
    if (scene.kind === 'earth-quake') {
      if (!handles(scene).some(h => h.elementId === elementId && h.handle === handle) || !['ArrowUp', 'ArrowDown'].includes(key)) return scene;
      const next = copy(scene), r = config.earth.distance;
      part(next, 'station').distance = clamp(part(scene, 'station').distance + (key === 'ArrowUp' ? r.step : -r.step), r.min, r.max);
      return next;
    }
    if (matterKind(scene.kind)) {
      const h = handles(scene).find(h => h.elementId === elementId && h.handle === handle);
      if (!h) return scene;
      const vertical = T.layout[handle].vertical;
      const increase = vertical ? 'ArrowUp' : 'ArrowRight', decrease = vertical ? 'ArrowDown' : 'ArrowLeft';
      if (![increase, decrease].includes(key)) return scene;
      const next = copy(scene), e = next.elements.find(e => e.id === elementId), r = T.ranges[handle];
      e[handle] = clamp(e[handle] + (key === increase ? r.step : -r.step), r.min, r.max);
      return next;
    }
    return scene.kind.startsWith('force-') ? stepForceHandle(scene, elementId, handle, key) : stepSoundHandle(scene, elementId, handle, key);
  }

  function moveElement(scene, elementId, handle, point) {
    if (!validateScene(scene).length && spaceKind(scene.kind)) return number(point?.x) && number(point?.y) ? moveSpace(scene, elementId, handle, point) : scene;
    if (!validateScene(scene).length && motionKind(scene.kind)) return number(point?.x) && number(point?.y) ? moveMotion(scene, elementId, handle, point) : scene;
    if (!record(point) || !number(point.x) || !number(point.y)) return scene;
    if (!handles(scene).some(h => h.elementId === elementId && h.handle === handle)) return scene;
    const next = copy(scene), e = next.elements.find(item => item.id === elementId);
    if (ionKind(scene.kind)) {
      const c = trace(scene).matter.control;
      return ionValue(scene, Math.round((clamp(point.x, c.x, c.x + c.width) - c.x) / c.width * ionSpec(scene.kind)[3] + EPS));
    }
    if (weatherKind(scene.kind)) {
      const p = trace(scene).matter, c = p.control;
      if (handle === 'position') {
        const x = clamp(point.x, p.stations.after, p.stations.before);
        return weatherValue(scene, WEATHER.positions.reduce((best, key) =>
          Math.abs(x - p.stations[key]) < Math.abs(x - p.stations[best]) ? key : best, 'after'));
      }
      const r = WEATHER[handle], f = handle === 'height' ? (c.y - clamp(point.y, c.y - c.height, c.y)) / c.height :
        (clamp(point.x, c.x, c.x + c.width) - c.x) / c.width;
      return weatherValue(scene, r.min + Math.round(f * (r.max - r.min) / r.step + EPS) * r.step);
    }
    if (elecKind(scene.kind)) {
      const r = E[handle], l = E.control;
      return elecSetValue(scene, r.min + Math.round((clamp(point.x, l.x, l.x + l.width) - l.x) / l.width * (r.max - r.min)));
    }
    if (chemKind(scene.kind)) {
      const r = chemRange(scene), l = C.layout[scene.kind === 'chem-mass' ? 'mass' : scene.kind === 'chem-decompose' ? 'timer' : 'heat'];
      return chemSetValue(scene, clamp(Math.round((clamp(point.x, l.x, l.x + l.width) - l.x) / l.width * r.max / r.step) * r.step, r.min, r.max));
    }
    if (scene.kind === 'earth-quake') {
      const g = config.earth.graph, r = config.earth.distance;
      e.distance = clamp(Math.round((g.y - clamp(point.y, g.y - g.height, g.y)) / g.height * r.max / r.step) * r.step, r.min, r.max);
      return next;
    }
    if (matterKind(scene.kind)) {
      const r = T.ranges[handle], l = T.layout[handle];
      const fraction = l.vertical ? (l.y - clamp(point.y, l.y - l.length, l.y)) / l.length : (clamp(point.x, l.x, l.x + l.length) - l.x) / l.length;
      e[handle] = r.min + Math.round(fraction * (r.max - r.min) / r.step) * r.step;
      return next;
    }
    if (scene.kind.startsWith('force-')) {
      let length;
      if (e.type === 'force') {
        const l = F.layout.arrow, origin = forceOrigin(e.direction), dx = point.x - origin.x, dy = point.y - origin.y;
        if (dx === 0 && dy === 0) return scene;
        if (Math.abs(dx) > Math.abs(dy)) e.direction = dx > 0 ? 'right' : 'left';
        else if (Math.abs(dy) > Math.abs(dx)) e.direction = dy > 0 ? 'down' : 'up';
        const target = forceOrigin(e.direction);
        length = (e.direction === 'left' || e.direction === 'right' ? Math.abs(point.x - target.x) : Math.abs(point.y - target.y)) / l.cell;
      } else {
        const from = pullArrow(e, scene.options.line).from;
        length = (point.x - from.x) * (e.side === 'left' ? -1 : 1) / F.layout.balance.cell;
      }
      e.newtons = Math.round(clamp(length, F.newtons.min, F.newtons.max));
      return next;
    }
    if (scene.kind.startsWith('sound-')) {
      const snap = (value, range) => range.min + Math.round((clamp(value, range.min, range.max) - range.min) / range.step) * range.step;
      if (e.type === 'wave') {
        const l = S.layout.wave;
        if (handle === 'amplitude') e.amplitude = snap((l.axisY - point.y) / l.cellH, S.amplitude);
        else {
          const target = clamp(point.x, l.x, l.x + l.width);
          let best = Infinity;
          for (let hz = S.frequency.min; hz <= S.frequency.max; hz += S.frequency.step) {
            const distance = Math.abs(l.x + l.width / S.cells / (hz * S.cellSec) - target);
            if (distance < best) { best = distance; e.frequencyHz = hz; }
          }
        }
      } else if (e.type === 'string') {
        const l = S.layout.string;
        if (handle === 'bridge') e.lengthPercent = snap((point.x - l.x) / l.width * 100, S.string.length);
        else e.pluck = snap((l.stringY - point.y) / l.pluckPx, S.string.pluck);
      } else {
        const l = S.layout.speed;
        const x = clamp(point.x, l.listenerMinX, l.listenerMaxX);
        e.distance = snap(S.distance.min + (x - l.listenerMinX) / (l.listenerMaxX - l.listenerMinX) *
          (S.distance.max - S.distance.min), S.distance);
      }
      return next;
    }
    const x = clamp(point.x, M, W - M), y = clamp(point.y, M, H - M);
    if (scene.kind === 'straight') {
      const src = part(next, 'source'), blocker = part(next, 'blocker'), screen = part(next, 'screen');
      if (e.type === 'source') { e.x = clamp(x, M, blocker.x - GAP); e.y = y; }
      else { e.x = clamp(x, src.x + GAP, screen.x - GAP); e.y = clamp(y, M + e.height / 2, H - M - e.height / 2); }
    } else if (scene.kind === 'reflect') {
      const mirror = part(next, 'mirror');
      if (e.type === 'source') Object.assign(e, sourceBeforeMirror(point, mirror));
      else {
        const desired = clamp(geometry.angleDeg(mirror, { x, y }), -config.motion.maxMirrorTiltDeg, config.motion.maxMirrorTiltDeg);
        const previous = mirror.tiltDeg;
        mirror.tiltDeg = desired;
        if (validateScene(next).length) {
          let low = 0, high = 1;
          for (let i = 0; i < 48; i++) {
            const mid = (low + high) / 2;
            mirror.tiltDeg = previous + (desired - previous) * mid;
            if (validateScene(next).length) high = mid; else low = mid;
          }
          mirror.tiltDeg = previous + (desired - previous) * low;
        }
      }
    } else if (scene.kind === 'mirror-image') {
      const mirror = part(next, 'mirror'), top = mirror.y - mirror.length / 2, bottom = mirror.y + mirror.length / 2;
      e.x = clamp(x, M, mirror.x - GAP);
      e.y = e.type === 'object' ? clamp(y, top + e.height, bottom) : clamp(y, top + config.motion.eyeSpread, bottom - config.motion.eyeSpread);
    } else if (scene.kind === 'refract') {
      const boundary = part(next, 'boundary');
      e.x = x;
      e.y = next.options.direction === 'air-to-medium' ? clamp(y, M, boundary.y - GAP) : clamp(y, boundary.y + GAP, H - M);
    } else if (scene.kind === 'lens') {
      const lens = part(next, 'lens');
      if (e.type === 'source') e.y = clamp(y, lens.y - Math.min(config.motion.maxBeamOffset, config.lensHalfHeight),
        lens.y - config.motion.minBeamOffset);
      else e.focalLength = clamp(x - lens.x, config.motion.minFocalLength, config.motion.maxFocalLength);
    } else {
      const lens = part(next, 'lens');
      e.x = e.type === 'object' ? clamp(x, M, lens.x - GAP) : clamp(x, lens.x + GAP, W - M);
    }
    return next;
  }

  function setOption(scene, key, value) {
    if (!validateScene(scene).length && spaceKind(scene.kind)) {
      if (!Object.hasOwn(scene.options || {}, key) || scene.options[key] === value) return scene;
      const next = copy(scene); next.options[key] = value;
      if (scene.kind === 'space-sun' && typeof value === 'string' && Object.hasOwn(config.space.seasons, value) && !space.sun(next.elements[0].hour, value)) next.elements[0].hour = 12;
      return validateScene(next).length ? scene : next;
    }
    if (!validateScene(scene).length && motionKind(scene.kind)) {
      if (!Object.hasOwn(scene.options, key) || scene.options[key] === value) return scene;
      const next = copy(scene); next.options[key] = value;
      if (scene.kind === 'motion-compose') next.elements.forEach(e => Object.assign(e, { a: { dx: 4, dy: 0 }, b: { dx: 0, dy: 3 }, f: { dx: 4, dy: 3 } }[e.id]));
      if (scene.kind === 'motion-energy') Object.assign(next.elements[0], { side: 'left', height: Number(value) });
      return validateScene(next).length ? scene : next;
    }
    if (!validateScene(scene).length && ionKind(scene.kind)) {
      if (!Object.hasOwn(scene.options, key)) return scene;
      const next = copy(scene); next.options[key] = value;
      if (scene.kind === 'ion-electrolysis' && value !== scene.options[key]) next.elements[0].minutes = 0;
      return validateScene(next).length ? scene : next;
    }
    if (!validateScene(scene).length && weatherKind(scene.kind)) {
      if (!Object.hasOwn(scene.options, key)) return scene;
      const next = copy(scene); next.options[key] = value; return validateScene(next).length ? scene : next;
    }
    if (!validateScene(scene).length && elecKind(scene.kind)) {
      if (!Object.hasOwn(scene.options, key)) return scene;
      const next = copy(scene); next.options[key] = value;
      if (scene.kind === 'elec-ohm' && value !== scene.options.resistor) next.elements[0].tried = [next.elements[0].volts];
      return validateScene(next).length ? scene : next;
    }
    if (!validateScene(scene).length && chemKind(scene.kind)) {
      if (!Object.hasOwn(scene.options, key)) return scene;
      const next = copy(scene); next.options[key] = value;
      if (scene.kind === 'chem-mass' && key === 'metal' && typeof value === 'string' && Object.hasOwn(C.metals, value) && value !== scene.options.metal) {
        next.elements[0].massTenths = C.metals[value].initial; next.elements[0].tried = [C.metals[value].initial];
      }
      return validateScene(next).length ? scene : next;
    }
    if (!validateScene(scene).length && matterKind(scene.kind)) {
      const choices = scene.kind === 'matter-density' ? Object.keys(T.densities) : scene.kind === 'matter-solubility' ? Object.keys(T.solubilities) : [];
      if (key !== 'substance' || !choices.includes(value)) return scene;
      const next = copy(scene); next.options.substance = value; return next;
    }
    if (!validateScene(scene).length && picture.isKind(scene.kind)) {
      const control = picture.controls(scene.kind, scene.options).find(c => c.key === key);
      if (!control?.enabled || !control.choices.some(c => c.value === value && c.enabled !== false) || scene.options[key] === value) return scene;
      const next = copy(scene); next.options[key] = value;
      if (scene.kind === 'eco-pyramid' && key === 'event') next.options.stage = 's1';
      return next;
    }
    if (!validateScene(scene).length && ['force-spring', 'force-balance'].includes(scene.kind)) {
      const choices = scene.kind === 'force-spring' ? { weights: [0, 1, 2, 3, 4, 5], spring: ['A', 'B'] } : { line: ['same', 'offset'] };
      if (!Object.hasOwn(choices, key) || !choices[key].includes(value)) return scene;
      const next = copy(scene);
      next.options[key] = value;
      return next;
    }
    if (!validateScene(scene).length && scene.kind === 'sound-string') {
      const choices = { thickness: ['thin', 'thick'], tension: ['weak', 'strong'] };
      if (!Object.hasOwn(choices, key) || !choices[key].includes(value)) return scene;
      const next = copy(scene);
      next.options[key] = value;
      return next;
    }
    if (validateScene(scene).length || scene.kind !== 'refract') return scene;
    if (key === 'medium' ? !['water', 'glass'].includes(value) : key === 'direction' ?
        !['air-to-medium', 'medium-to-air'].includes(value) : true) return scene;
    const next = copy(scene);
    if (key === 'direction' && value !== next.options.direction) {
      const src = part(next, 'source'), boundary = part(next, 'boundary');
      const side = value === 'air-to-medium' ? -1 : 1;
      const available = side < 0 ? boundary.y - M : H - M - boundary.y;
      const distance = Math.abs(src.y - boundary.y);
      const ratio = Math.min(1, available / distance);
      src.x = boundary.x + (src.x - boundary.x) * ratio;
      src.y = boundary.y + side * distance * ratio;
    }
    next.options[key] = value;
    return next;
  }

  const api = { KINDS, validateScene, trace, handles, moveElement, stepHandle, stepSoundHandle, stepForceHandle, setOption };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Hikari = Object.assign(root.Hikari || {}, { scene: api });
})(typeof globalThis !== 'undefined' ? globalThis : this);
