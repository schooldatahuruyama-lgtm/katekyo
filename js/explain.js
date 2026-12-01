// 台本の描画対象を参照に直し、時間割と途中の状態を求める。DOM には依存しない。
(function (root) {
  'use strict';

  const config = typeof module === 'object' && module.exports ? require('./config.js') : root.Hikari.config;
  const C = config.explain;
  const DRAW_KINDS = Object.freeze(['el', 'normal', 'axis', 'focus', 'shadow', 'image', 'image-label',
    'ray', 'angle', 'point', 'handles', 'controls', 'grid', 'wave', 'amplitude', 'period', 'vibration', 'sound-waves', 'distance', 'label',
    'stretch', 'graph', 'graph-point', 'graph-line', 'application', 'force', 'direction', 'magnitude', 'pull', 'line', 'panel', 'title', 'side', 'ring', 'float', 'particles', 'crystals']);
  const ELEMENTS = ['source', 'blocker', 'screen', 'object', 'eye', 'mirror', 'boundary', 'lens',
    'tuning-fork', 'string', 'bridge', 'firework', 'listener', 'stand', 'spring', 'weights', 'box', 'card', 'block', 'scale', 'tank', 'beaker', 'sugar'];
  const ARGS = {
    el: ELEMENTS,
    ray: ['edge', 'incident', 'reflected', 'refracted', 'to-mirror', 'to-eye', 'extension',
      'to-lens', 'to-focus', 'beyond-focus', 'ray1', 'ray2', 'ray3', 'light'],
    angle: ['in', 'out'], point: ['chain', 'bars', 'air', 'photosynthesis', 'eat', 'respiration', 'decompose', 's1', 's2', 's3', 's4', 's5', 'egg', 'two', 'four', 'many', 'tadpole', 'parents', 'gametes', 'cells', 'summary', 'child', 'grand', 'fu', 'foil', 'iodine', 'under', 'result', 'mouth', 'esophagus', 'stomach', 'liver', 'gall', 'pancreas', 'small', 'large', 'villus', 'capillary', 'lymph', 'wall', 'ra', 'rv', 'la', 'lv', 'vena', 'pa', 'pv', 'aorta', 'skin', 'sensory', 'spinal', 'brain', 'motor', 'muscle', ...ELEMENTS, 'focus', 'controls', 'wave', 'distance', 'graph', 'force', 'pulls', 'state',
      'title', 'stigma', 'ovary', 'ovule', 'sepal', 'petal', 'stamen', 'pistil', 'female', 'male', 'cone', 'female-scale', 'male-scale', 'pollen',
      'leaf', 'stem', 'root', 'fish', 'amphibian', 'reptile', 'bird', 'mammal'],
    label: ['chain', 'bars', 'air', 'photosynthesis', 'eat', 'respiration', 'decompose', 's1', 's2', 's3', 's4', 's5', 'egg', 'two', 'four', 'many', 'tadpole', 'parents', 'gametes', 'cells', 'summary', 'child', 'grand', 'fu', 'foil', 'iodine', 'under', 'result', 'mouth', 'esophagus', 'stomach', 'liver', 'gall', 'pancreas', 'small', 'large', 'villus', 'capillary', 'lymph', 'wall', 'ra', 'rv', 'la', 'lv', 'vena', 'pa', 'pv', 'aorta', 'skin', 'sensory', 'spinal', 'brain', 'motor', 'muscle', 'chambers', 'frequency', 'time', 'speed', 'force', 'scale', 'state', 'classes', 'stigma', 'ovary', 'ovule', 'sepal', 'petal', 'stamen', 'pistil',
      'female', 'male', 'cone', 'female-scale', 'male-scale', 'pollen', 'leaf', 'stem', 'root', 'fish', 'amphibian', 'reptile', 'bird', 'mammal'],
    panel: ['1', '2', '3'], side: ['breath', 'skin', 'birth', 'counts'], pull: ['left', 'right'],
  };

  function parseDraw(token) {
    if (typeof token !== 'string') return null;
    if (['el:dome', 'el:directions', 'el:path', 'el:sun', 'label:altitude', 'point:path', 'el:other-paths', 'el:orbit', 'el:constellations', 'el:earth', 'label:south', 'label:hidden', 'point:earth', 'el:sunlight', 'el:moon', 'el:view', 'label:phase', 'label:when', 'point:moon', 'point:orbit', 'el:orbits', 'el:venus', 'label:position', 'label:left-side', 'label:right-side', 'point:venus', 'point:orbits'].includes(token)) {
      const [kind, arg] = token.split(':'); return { kind, arg };
    }
    if (['el:grid', 'el:force-a', 'el:force-b', 'el:parallelogram', 'el:resultant', 'label:resultant', 'el:slope', 'label:gravity', 'el:components', 'label:parallel', 'label:normal', 'label:tape', 'point:tape', 'el:setup', 'label:distance', 'el:area', 'label:work', 'el:direct', 'point:work', 'el:pendulum', 'el:bob', 'label:height', 'label:pe', 'label:ke', 'point:sum', 'point:bottom', 'point:ends'].includes(token)) {
      const [kind, arg] = token.split(':'); return { kind, arg };
    }
    if (['el:nucleus', 'el:electrons', 'label:lost', 'label:counts', 'label:ion', 'el:ions', 'label:ions', 'el:copper', 'el:chlorine',
      'el:acid-ions', 'el:added', 'point:added', 'el:water', 'label:remain', 'label:btb', 'el:cell', 'el:motor', 'el:zinc-ion',
      'label:electron', 'el:copper-atom', 'label:poles', 'label:count'].includes(token)) {
      const [kind, arg] = token.split(':'); return { kind, arg };
    }
    if (['el:sponge', 'el:dent', 'el:mountain', 'el:parcel', 'el:cloud', 'el:ground', 'el:air', 'el:rain',
      'label:area', 'label:pressure', 'label:room', 'label:humidity', 'label:dew', 'label:temp', 'label:rate', 'label:base', 'label:front', 'label:station',
      'point:pressure', 'point:dew', 'point:parcel', 'point:station'].includes(token)) {
      const [kind, arg] = token.split(':'); return { kind, arg };
    }
    if (['el:circuit', 'el:voltmeter', 'el:ammeter', 'el:magnet', 'el:wire', 'label:current', 'label:voltage', 'label:sum', 'label:power', 'label:heat', 'label:heat-formula', 'label:field'].includes(token)) {
      const [kind, arg] = token.split(':'); return { kind, arg };
    }
    if (['equation', 'models', 'table', 'model'].includes(token)) return { kind: token, arg: null };
    if (['el:metal', 'el:oxygen', 'el:oxide', 'el:apparatus', 'el:electrodes', 'el:thermometer', 'label:masses', 'label:ratio', 'label:kind',
      'gas:hydrogen', 'gas:oxygen', 'point:gases', 'point:kind', 'point:mismatch', 'point:coefficients'].includes(token)) {
      const [kind, arg] = token.split(':'); return { kind, arg };
    }
    const earth = /^(graph-line|label|point):(p|s|s-arrival|duration|shape|rock|color|river|sea|gravel|sand|mud)$/.exec(token);
    if (earth && (earth[1] === 'graph-line' ? ['p', 's'].includes(earth[2]) : earth[1] === 'point' ? ['duration', 'shape', 'rock'].includes(earth[2]) : !['p', 's'].includes(earth[2]))) return { kind: earth[1], arg: earth[2] };
    const matter = /^(graph-line|label|point):(kno3|nacl|rise1|flat1|rise2|flat2|volume|formula|total|melting|boiling|model)$/.exec(token);
    if (matter && (matter[1] === 'graph-line' ? ['kno3', 'nacl', 'rise1', 'flat1', 'rise2', 'flat2'].includes(matter[2]) :
      matter[1] === 'label' ? ['volume', 'formula', 'total', 'melting', 'boiling'].includes(matter[2]) : ['formula', 'model', 'melting'].includes(matter[2]))) return { kind: matter[1], arg: matter[2] };
    const caption = /^(point|label):(caption:[1-3])$/.exec(token);
    if (caption) return { kind: caption[1], arg: caption[2] };
    const [kind, arg, extra] = token.split(':');
    if (!DRAW_KINDS.includes(kind) || extra !== undefined) return null;
    if (Object.hasOwn(ARGS, kind)) return ARGS[kind].includes(arg) ? { kind, arg } : null;
    return arg === undefined ? { kind, arg: null } : null;
  }

  // ref.source は elements / rays / marks / angles / images / handles / options / sound / force。
  // id・key・index、または elementId と handle で相手を選ぶ。
  // part は形の部分（body / normal / axis / dot / shadow / highlight）、field は文字の項目。
  function resolve(token, scene, traceResult, handles) {
    const parsed = parseDraw(token), items = [];
    if (!parsed) return { kind: null, arg: null, items };
    const { kind, arg } = parsed;
    const elements = scene?.elements || [], result = traceResult || {}, knobs = handles || [];
    const marks = result.marks || [], angles = result.angles || [], images = result.images || [];
    const focus = marks.filter(m => m.key === 'focus-left' || m.key === 'focus-right');
    const options = scene?.options ? scene.kind === 'refract' ? ['direction', 'medium'] :
      scene.kind === 'sound-string' ? ['thickness', 'tension'] :
      scene.kind === 'force-spring' && result.force ? ['weights', 'spring'] :
      scene.kind === 'force-balance' && result.force ? ['line'] : result.picture ? Object.keys(scene.options) : [] : [];
    const add = (type, ref) => items.push({ type, ref });
    const markText = m => add('text', { source: 'marks', key: m.key, field: 'text' });
    const handleRef = h => ({ source: 'handles', elementId: h.elementId, handle: h.handle });

    if (result.matter) {
      const p = result.matter;
      if (kind === 'handles') knobs.forEach(h => add('handles', handleRef(h)));
      if (kind === 'controls' || kind === 'point' && arg === 'controls') Object.keys(scene.options || {}).forEach(key =>
        add(kind === 'controls' ? 'controls' : 'point', { source: 'options', key, ...(kind === 'point' ? { part: 'highlight' } : {}) }));
      if (kind === 'point' && p.anchors[arg]) add('point', { source: 'matter', key: 'anchors', part: arg });
      for (const [key, type] of [['rectangles', 'element'], ['lines', 'line'], ['polylines', 'line'], ['points', 'point']])
        p[key].forEach((item, index) => { if (item.group === token) add(type, { source: 'matter', key, index }); });
      marks.filter(m => m.group === token || m.groups?.includes(token)).forEach(markText);
      return { kind, arg, items };
    }

    if (result.picture) {
      const p = result.picture;
      const shape = (list, type, predicate = () => true) => p[list].forEach((item, index) => {
        if (predicate(item, index)) add(type, { source: 'picture', key: list, index });
      });
      const matches = (mark, key) => mark.key === key || p.kind === 'earth-volcano' && key === 'rock' && mark.key === 'cooling' ||
        (p.kind.startsWith('life-') || p.kind.startsWith('eco-')) && mark.key.startsWith(key + '-');
      const label = key => marks.filter(m => matches(m, key)).forEach(markText);
      if (kind === 'image') {
        shape('images', 'picture', item => !item.reveal);
        if (p.kind === 'earth-volcano') ['heading:1', 'heading:2'].forEach(label);
        if (p.kind === 'bio-flower') shape('rings', 'arc');
        if (p.kind === 'bio-animals') ['side-heading', 'legend', 'examples'].forEach(label);
        if (p.kind === 'bio-photosynthesis') label('under');
        if (p.kind === 'bio-circulation') ['title', 'venous', 'arterial', 'orientation'].forEach(label);
        if (p.kind === 'bio-reflex' || p.kind.startsWith('life-')) shape('rings', 'arc');
        if (p.kind === 'life-heredity') { label('round'); label('wrinkled'); }
        if (p.kind === 'life-generations') { label('cross'); label('self'); }
        if (p.kind === 'eco-carbon') ['producer', 'consumer', 'decomposer'].forEach(label);
      }
      if (kind === 'panel') {
        shape('images', 'picture', (_, i) => i === Number(arg) - 1);
        label('heading:' + arg); label('caption:' + arg);
      }
      if (kind === 'label') {
        if (p.kind === 'earth-volcano' && arg === 'shape') ['title', 'eruption'].forEach(label);
        if (p.kind === 'earth-volcano' && arg === 'color') label('examples');
        shape('images', 'picture', item => item.reveal === arg);
        const keys = arg === 'chambers' ? ['ra', 'rv', 'la', 'lv'] : arg === 'classes' ? marks.filter(m => ['fish', 'amphibian', 'reptile', 'bird', 'mammal'].includes(m.key)).map(m => m.key) : [arg];
        shape('pins', 'line', item => keys.includes(item.key));
        marks.filter(t => keys.some(key => matches(t, key))).forEach(markText);
      }
      if (kind === 'label' && p.kind === 'bio-digestion' && arg === 'liver') {
        label('gall'); shape('pins', 'line', item => item.key === 'gall');
      }
      if (kind === 'title') {
        label('title'); label('examples');
        if (p.kind === 'bio-digestion') { label('enzyme'); label('bile'); }
        if (p.kind === 'bio-reflex') label('order');
        if (p.kind === 'life-division' || p.kind.startsWith('eco-')) label('legend');
      }
      if (kind === 'side') {
        label('side-' + arg);
        if (arg === 'counts') marks.filter(m => m.key.startsWith('count')).forEach(markText);
      }
      if (kind === 'ring') { shape('rings', 'arc'); label('title'); if (p.kind === 'bio-photosynthesis') label('result'); }
      if (kind === 'point' && arg !== 'controls') marks.filter(m => matches(m, arg)).forEach(m =>
        add('point', { source: 'marks', key: m.key, part: 'highlight' }));
      if (kind === 'point' && arg === 'controls') options.forEach(key => add('point', { source: 'options', key, part: 'highlight' }));
      if (kind === 'controls') options.forEach(key => add('controls', { source: 'options', key }));
      return { kind, arg, items };
    }

    if (result.force) {
      const shapes = result.force;
      const shape = (key, type = 'element', part, index) => {
        if (shapes[key]) add(type, { source: 'force', key, ...(part ? { part } : {}), ...(index !== undefined ? { index } : {}) });
      };
      const label = key => marks.filter(m => m.key === key).forEach(markText);
      if (kind === 'el' && ['stand', 'spring', 'weights', 'box', 'card'].includes(arg)) {
        if (arg === 'box' || arg === 'card') shape('grid');
        if (arg === 'card') label('scale');
        shape(arg, arg === 'spring' ? 'line' : 'element'); label(arg);
        return { kind, arg, items };
      }
      if (['grid', 'stretch', 'application', 'force', 'direction', 'magnitude'].includes(kind)) {
        if (kind !== 'direction') shape(kind === 'force' ? 'arrow' : kind,
          kind === 'application' ? 'point' : kind === 'grid' ? 'element' : 'line');
        label(kind);
        return { kind, arg, items };
      }
      if (kind === 'graph') {
        shape('graph', 'element', 'axes'); label('graph-x'); label('graph-y');
        return { kind, arg, items };
      }
      if (kind === 'graph-point' || kind === 'graph-line') {
        if (kind === 'graph-line') shape('graph', 'line', 'line');
        (shapes.graph?.points || []).forEach((p, index) => {
          if (p.current === (kind === 'graph-point')) shape('graph', 'point', 'points', index);
        });
        return { kind, arg, items };
      }
      if (kind === 'pull') {
        shape('pulls', 'line', arg); label(arg);
        return { kind, arg, items };
      }
      if (kind === 'line') {
        (shapes.lines || []).forEach((line, index) => shape('lines', 'line', undefined, index));
        return { kind, arg, items };
      }
      if (kind === 'label') {
        if (arg === 'force') shape('forceArrow', 'line');
        label(arg);
        return { kind, arg, items };
      }
      if (kind === 'point' && ['spring', 'weights', 'graph', 'force', 'pulls', 'card', 'state'].includes(arg)) {
        if (arg === 'state') marks.filter(m => m.key === 'state').forEach(m => add('point', { source: 'marks', key: m.key, part: 'highlight' }));
        else shape(arg === 'force' ? 'arrow' : arg, 'point', 'highlight');
        return { kind, arg, items };
      }
    }

    if (result.sound) {
      const shapes = result.sound;
      const shape = (key, type = 'element', part) => {
        if (shapes[key]) add(type, { source: 'sound', key, ...(part ? { part } : {}) });
      };
      const label = key => marks.filter(m => m.key === key).forEach(markText);
      if (kind === 'el') {
        const keys = { 'tuning-fork': ['fork'], string: ['box', 'string'], bridge: ['bridge'],
          firework: ['firework'], listener: ['ground', 'listener'] };
        if (Object.hasOwn(keys, arg)) {
          keys[arg].forEach(key => shape(key));
          label(arg);
          return { kind, arg, items };
        }
      }
      const keys = { grid: 'grid', wave: 'wave', amplitude: 'amplitude', period: 'period',
        vibration: 'vibration', distance: 'distanceArrow' };
      if (Object.hasOwn(keys, kind)) {
        shape(keys[kind], kind === 'grid' ? 'element' : 'line');
        label(kind);
        return { kind, arg, items };
      }
      if (kind === 'sound-waves') {
        (shapes.waves || []).forEach((wave, index) => add('arc', { source: 'sound', key: 'waves', index }));
        return { kind, arg, items };
      }
      if (kind === 'label') { label(arg); return { kind, arg, items }; }
      if (kind === 'point' && ['tuning-fork', 'wave', 'bridge', 'distance'].includes(arg)) {
        shape(arg === 'tuning-fork' ? 'fork' : arg === 'distance' ? 'distanceArrow' : arg, 'point', 'highlight');
        return { kind, arg, items };
      }
    }

    if (kind === 'el') {
      for (const e of elements.filter(e => e.type === arg)) {
        add('element', { source: 'elements', id: e.id, part: 'body' });
        if (arg === 'boundary') marks.filter(m => ['air', 'medium'].includes(m.key)).forEach(markText);
        else if (arg !== 'lens') {
          const mark = marks.find(m => m.key === arg), handle = knobs.find(h => h.elementId === e.id);
          if (mark) markText(mark);
          else if (handle) add('text', { ...handleRef(handle), field: 'label' });
        }
      }
    } else if (kind === 'ray') {
      (result.rays || []).forEach((ray, index) => {
        if (ray.role === arg) add('line', { source: 'rays', index });
      });
    } else if (kind === 'normal') {
      const angle = angles.find(a => a.key === 'in');
      if (angle) {
        add('line', { source: 'angles', key: angle.key, part: 'normal' });
        marks.filter(m => m.key === 'normal').forEach(markText);
      }
    } else if (kind === 'axis') {
      elements.filter(e => e.type === 'lens').forEach(e => add('line', { source: 'elements', id: e.id, part: 'axis' }));
      if (items.length) marks.filter(m => m.key === 'axis').forEach(markText);
    } else if (kind === 'focus') {
      focus.forEach(m => add('point', { source: 'marks', key: m.key, part: 'dot' }));
      focus.forEach(markText);
    } else if (kind === 'shadow') {
      const screen = elements.find(e => e.type === 'screen');
      if (screen && result.measures?.shadowBottom > result.measures?.shadowTop) {
        add('shadow', { source: 'elements', id: screen.id, part: 'shadow' });
        marks.filter(m => m.key === 'shadow').forEach(markText);
      }
    } else if (kind === 'image' || kind === 'image-label') {
      images.forEach((image, index) => {
        if (kind === 'image') add('image', { source: 'images', index });
        else if (!image.offBoard) add('text', { source: 'images', index, field: 'kind' });
      });
    } else if (kind === 'angle') {
      if (angles.some(a => a.key === arg)) {
        add('arc', { source: 'angles', key: arg });
        add('text', { source: 'angles', key: arg, field: 'name' });
        add('text', { source: 'angles', key: arg, field: 'valueDeg' });
      }
    } else if (kind === 'point') {
      if (arg === 'focus') focus.forEach(m => add('point', { source: 'marks', key: m.key, part: 'highlight' }));
      else if (arg === 'controls') options.forEach(key => add('point', { source: 'options', key, part: 'highlight' }));
      else elements.filter(e => e.type === arg).forEach(e => add('point', { source: 'elements', id: e.id, part: 'highlight' }));
    } else if (kind === 'handles') knobs.forEach(h => add('handles', handleRef(h)));
    else if (kind === 'controls') options.forEach(key => add('controls', { source: 'options', key }));
    return { kind, arg, items };
  }

  function itemText(item, result, handles) {
    const ref = item.ref;
    let text = '';
    if (ref.source === 'marks') text = result.marks.find(m => m.key === ref.key).text;
    if (ref.source === 'handles') text = handles.find(h => h.elementId === ref.elementId && h.handle === ref.handle).label;
    if (ref.source === 'images') {
      const kind = result.images[ref.index].kind;
      text = kind === 'real' ? '実像' : kind === 'virtual' ? '虚像' : '像';
    }
    if (ref.source === 'angles') {
      const angle = result.angles.find(a => a.key === ref.key);
      text = ref.field === 'name' ? angle.name : Math.round(angle.valueDeg) + '°';
    }
    return text;
  }

  function itemDuration(item, result, handles) {
    if (item.type === 'picture') return C.textFadeMs;
    if (item.type === 'text') {
      return item.key ? Math.max(C.textMinMs, Array.from(itemText(item, result, handles)).length * C.textCharMs) : C.textFadeMs;
    }
    if (['line', 'image', 'shadow'].includes(item.type)) return C.lineMs;
    if (item.type === 'arc') return C.arcMs;
    if (item.type === 'point') return C.pointMs;
    return C.elementMs;
  }

  function clipSeconds(value, textLength) {
    if (typeof value === 'number' && Number.isFinite(value) && value > 0) return value;
    const length = Number.isFinite(textLength) && textLength > 0 ? textLength : 0;
    return (length * C.voiceCharMs + C.voiceExtraMs) / 1000;
  }

  function buildTimeline(steps, scene, traceResult, handles, options = {}) {
    const rate = C.rates.includes(options.rate) ? options.rate : C.defaultRate;
    let total = 0;
    const timed = steps.map((step, index) => {
      const parts = [];
      const words = Object.values(step.lines || {})[0] || '';
      const terms = new Set(Array.from(words.matchAll(/「([^「」]*)」/g), match => match[1]));
      for (const token of step.draw) {
        const resolved = resolve(token, scene, traceResult, handles), groups = [];
        // 同じ種類の形は同時に描き、そのあとで文字を出す。角の名前と数字は別々に出す。
        for (const item of resolved.items) {
          if (item.type === 'text') item.key = item.ref.field !== 'valueDeg' && terms.has(itemText(item, traceResult, handles));
          const previous = groups[groups.length - 1];
          // 導線の断面と向きのしるしは、同じタイミングで出す。
          if (previous && (previous[0].type === item.type || token === 'el:wire' && previous[0].type !== 'text' && item.type !== 'text') && previous[0].ref.field === item.ref.field &&
              !(item.ref.source === 'sound' && item.ref.key === 'waves')) previous.push(item);
          else groups.push([item]);
        }
        if (!groups.length) groups.push([]);
        for (const items of groups) parts.push({ token, kind: resolved.kind, arg: resolved.arg, items,
          start: 0, duration: Math.max(0, ...items.map(item => itemDuration(item, traceResult, handles))) });
      }
      const draw = parts.reduce((sum, part) => sum + part.duration, 0);
      let voice = 0;
      if (Array.isArray(options.clipSeconds)) {
        voice = clipSeconds(options.clipSeconds[index], options.textLengths?.[index]) * 1000;
      }
      const stretch = draw > 0 ? Math.max(1, voice * C.stretchRatio / draw) : 1;
      let drawDuration = 0;
      for (const part of parts) {
        part.start = drawDuration;
        part.duration *= (part.items.some(item => item.type === 'picture') ? 1 : stretch) / rate;
        drawDuration += part.duration;
      }
      const reading = Array.isArray(options.readMs) && options.readMs.length === steps.length &&
        Number.isFinite(options.readMs[index]) && options.readMs[index] >= 0 ? options.readMs[index] : 0;
      const duration = Math.max(drawDuration, voice / rate, reading / rate) + C.gapMs / rate;
      const entry = { index, start: total, drawDuration, duration, parts };
      total += duration;
      return entry;
    });
    return { steps: timed, total, ...(traceResult?.matter?.narrow ? { chemNarrow: true } : {}) };
  }

  function clamp(value, low, high) { return Math.max(low, Math.min(high, value)); }
  function position(value, max) {
    return clamp(typeof value === 'number' && !Number.isNaN(value) ? Math.round(value) : 0, 0, Math.max(0, max));
  }

  function stateAt(timeline, stepIndex, localMs) {
    const steps = timeline.steps, index = position(stepIndex, steps.length - 1), current = steps[index];
    if (!current) return { stepIndex: 0, parts: [], stepDone: true };
    const elapsed = clamp(typeof localMs === 'number' && !Number.isNaN(localMs) ? localMs : 0, 0, current.duration);
    const parts = [];
    for (let i = 0; i <= index; i++) {
      for (const part of steps[i].parts) {
        // 指す印は今の手だけで出す。図や文字は済んだ手の分も残す。
        if (i < index && part.kind === 'point') continue;
        const progress = i < index ? 1 : part.duration === 0 ? (elapsed >= part.start ? 1 : 0) :
          clamp((elapsed - part.start) / part.duration, 0, 1);
        const { token, kind, arg, items } = part;
        parts.push({ token, kind, arg, items, progress });
      }
    }
    return { stepIndex: index, parts, stepDone: elapsed >= current.drawDuration, ...(timeline.chemNarrow ? { chemNarrow: true } : {}) };
  }

  function finalState(timeline) { return stateAt(timeline, timeline.steps.length - 1, Infinity); }

  function nextTarget(stepIndex, stepDone, count) {
    const index = position(stepIndex, count - 1);
    if (count <= 0) return { action: 'end', stepIndex: 0 };
    if (!stepDone) return { action: 'finish-step', stepIndex: index };
    return index + 1 < count ? { action: 'go', stepIndex: index + 1 } : { action: 'end', stepIndex: index };
  }

  function backTarget(stepIndex) { return Math.max(0, position(stepIndex, Number.MAX_SAFE_INTEGER) - 1); }

  function readMs(text) {
    return Math.max(C.readMinMs, (typeof text === 'string' ? Array.from(text).length : 0) * C.readCharMs);
  }

  const api = { DRAW_KINDS, parseDraw, resolve, clipSeconds, readMs, buildTimeline, stateAt, finalState, nextTarget, backTarget };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Hikari = Object.assign(root.Hikari || {}, { explain: api });
})(typeof globalThis !== 'undefined' ? globalThis : this);
