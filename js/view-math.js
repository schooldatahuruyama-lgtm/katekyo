// 盤の表示倍率、角度の文字の位置、指の座標を求める。DOM には依存しない。
(function (root) {
  'use strict';

  const config = typeof module === 'object' && module.exports ? require('./config.js') : root.Hikari.config;
  const geometry = typeof module === 'object' && module.exports ? require('./geometry.js') : root.Hikari.geometry;

  function sizes(boardWidthPx) {
    const width = Number.isFinite(boardWidthPx) && boardWidthPx > 0 ? boardWidthPx : config.width;
    const unitPerPx = config.width / width;
    return {
      unitPerPx,
      textSize: Math.max(16, config.minTextPx * unitPerPx),
      angleSize: Math.max(21, config.minAnglePx * unitPerPx),
      hitRadius: Math.max(30, config.minHitRadiusPx * unitPerPx),
      knobRadius: Math.max(14, config.minKnobRadiusPx * unitPerPx),
      showAngleNames: width >= config.angleNamesWidthPx,
      rayWidth: width < 420 ? 3.5 : 4.5,
      surfaceWidth: width < 420 ? 3 : 4,
      thinWidth: width < 420 ? 2 : 2.5,
    };
  }

  function angleValue(value) { return Number.isFinite(value) && value >= .5 ? value : 0; }

  // 宇宙の盤は、天体の計算を保ったまま名前と説明の行だけを配置する。
  function layoutSpace(result, size) {
    const p = result.matter;
    if (!p?.kind.startsWith('space-') || p.layoutAdjusted) return result;
    p.layoutAdjusted = true;
    const u = Math.max(1, size.unitPerPx), font = 16 * u, gap = 5 * u;
    const width = config.width, occupied = [], deferred = [];
    const boxOf = mark => labelBox({ ...mark, fontSize: font,
      textLength: Math.max(...mark.lines.map(t => pictureTextWidth(t, font))) });
    const distance = (a, b) => Math.hypot(Math.max(0, a.left - b.right, b.left - a.right), Math.max(0, a.top - b.bottom, b.top - a.bottom));
    const circleDistance = (box, c) => Math.hypot(Math.max(box.left - c.x, 0, c.x - box.right), Math.max(box.top - c.y, 0, c.y - box.bottom));
    let segments;
    const fits = (mark, box, labelGap = gap) => box.left >= 6 * u && box.right <= width - 6 * u && box.top >= 6 * u &&
      !occupied.some(other => distance(box, other.box) < ((mark.key === 'sun' || other.key === 'sun') && p.kind === 'space-sun' ? 12 * u : labelGap)) &&
      !p.rectangles.some(r => !mark.inside?.includes(r.key) && distance(box, { left: r.x, right: r.x + r.width, top: r.y, bottom: r.y + r.height }) < gap) &&
      !p.disks.some(d => circleDistance(box, d) < (d.radius || 0) + (p.kind === 'space-sun' && mark.key === 'sun' ? 4*u : gap)) &&
      !p.handles.some(h => circleDistance(box, h) < size.knobRadius + gap) &&
      !segments.some(l => crossesBox(l, box, (l.width / 2 + (l.revolve || p.kind === 'space-sun' ? 4.1 : 3)) * u));
    const put = (mark, x, top) => {
      mark.x = x; mark.y = top + font; mark.anchor = 'start';
      occupied.push({ key: mark.key, box: boxOf(mark) });
    };
    const single = mark => { mark.lines = [mark.text]; mark.width = pictureTextWidth(mark.text, font); };
    const bottomOfArt = () => Math.max(...p.polylines.flatMap(l => l.points.map(v => v.y)),
      ...p.handles.map(h => h.y + size.knobRadius), ...p.rectangles.map(r => r.y + r.height));
    const rows = p.kind === 'space-sun' ? ['path', 'time', 'altitude'] : p.kind === 'space-stars' ? ['revolve', 'south', 'light'] :
      p.kind === 'space-moon' ? ['side', 'light'] : ['position', 'when', 'light'];
    const captions = p.kind === 'space-venus' ? ['left-side', 'right-side'] : p.kind === 'space-moon' ? ['phase', 'when'] : [];

    if (p.kind === 'space-stars') {
      // 矢印の中心は停止位置の中間。円弧と矢じりの全体で地球・見る方向を避ける。
      const old = p.lines.find(l => l.key === 'revolve'), head = p.polylines.find(l => l.key === 'revolve-head');
      p.lines = p.lines.filter(l => l !== old);
      const at = (radius, angle) => ({ x: p.origin.x + radius * Math.cos(angle), y: p.origin.y - radius * Math.sin(angle) });
      const others = [...p.lines, ...p.polylines.filter(l => l.key === 'south-head').flatMap(l => l.points.slice(1).map((to, i) => ({ from: l.points[i], to })))];
      for (const degrees of [45, 135, 225, 315, 15, 75, 105, 165, 195, 255, 285, 345]) {
        const r = p.radius + 22 * u, a = degrees * Math.PI / 180;
        const points = Array.from({ length: 17 }, (_, i) => at(r, a + (i / 16 - .5) * 12 * Math.PI / 180));
        const tip = points.at(-1), tangent = a + 6 * Math.PI / 180;
        const arrow = [{ x: tip.x + 7 * u * Math.sin(tangent) + 3 * u * Math.cos(tangent), y: tip.y + 7 * u * Math.cos(tangent) - 3 * u * Math.sin(tangent) }, tip,
          { x: tip.x + 7 * u * Math.sin(tangent) - 3 * u * Math.cos(tangent), y: tip.y + 7 * u * Math.cos(tangent) + 3 * u * Math.sin(tangent) }];
        const samples = [...points, ...arrow];
        const nearLine = (v, l) => {
          const dx = l.to.x - l.from.x, dy = l.to.y - l.from.y;
          const t = Math.max(0, Math.min(1, ((v.x-l.from.x)*dx+(v.y-l.from.y)*dy)/(dx*dx+dy*dy)));
          return Math.hypot(v.x-l.from.x-t*dx, v.y-l.from.y-t*dy) < 10 * u;
        };
        if (samples.some(v => v.x < 8*u || v.x > width-8*u || v.y < 8*u ||
          p.handles.some(h => Math.hypot(v.x-h.x,v.y-h.y) < Math.max(21*u,size.knobRadius)+8*u) || others.some(l => nearLine(v,l)))) continue;
        head.points = arrow;
        p.polylines.push({ ...old, points, from: undefined, to: undefined });
        break;
      }
    }

    segments = [...p.lines, ...p.polylines.flatMap(l => l.points.slice(1).map((to, i) => ({ from: l.points[i], to, width: l.width, key:l.key })))]
      .map(l => ({ x1:l.from.x, y1:l.from.y, x2:l.to.x, y2:l.to.y, width:l.width, revolve:l.key.startsWith('revolve') }));
    const priority = mark => p.kind === 'space-sun' && mark.key === 'angle' ? 5 : mark.key === 'sun' ? 0 : ['earth','moon','venus'].includes(mark.key) ? 1 : mark.key.startsWith('star-') ? 2 : mark.key === 'hidden' ? 3 : 4;
    const marks = result.marks.filter(mark => !rows.includes(mark.key) && !captions.includes(mark.key)).sort((a,b) => priority(a)-priority(b));
    for (const mark of marks) {
      const original = { x: mark.x, y: mark.y - font };
      if (mark.key.startsWith('star-') || mark.text === '（見えない）' || mark.key.startsWith('path-') || mark.key === 'sun') single(mark);
      const tw = Math.max(...mark.lines.map(t => pictureTextWidth(t, font))), th = mark.lines.length * font * 1.2;
      let candidates = [], restrict = () => true;
      if (p.kind === 'space-sun' && mark.key === 'angle') {
        // 高度は弧のそばだけで探す。季節名を先に置き、遠くへの退避はしない。
        const arc = p.polylines.find(l => l.key === 'angle'), reach = 12 * size.unitPerPx;
        for (const v of arc.points) for (const offset of [6,8,10,12]) for (const ratio of [0,.25,.5,.75,1]) {
          const gap = offset * size.unitPerPx;
          candidates.push({ x:v.x-tw*ratio,y:v.y-th-gap }, { x:v.x-tw*ratio,y:v.y+gap },
            { x:v.x-tw-gap,y:v.y-th*ratio }, { x:v.x+gap,y:v.y-th*ratio });
        }
        const middle = arc.points[Math.floor(arc.points.length/2)];
        candidates.sort((a,b)=>Math.hypot(a.x+tw/2-middle.x,a.y+th/2-middle.y)-Math.hypot(b.x+tw/2-middle.x,b.y+th/2-middle.y));
        const bottom = bottomOfArt();
        restrict = box => box.bottom <= bottom && arc.points.some(v => circleDistance(box,v) <= reach) &&
          !occupied.some(other => other.key.startsWith('path-') && distance(box,other.box) <= reach);
      } else if (p.kind === 'space-sun' && mark.key === 'sun') {
        const h = p.handles[0], r = Math.max(15*u,size.knobRadius);
        for (let degrees = 0; degrees < 360; degrees += 3) {
          const a = degrees * Math.PI / 180, dx = Math.cos(a), dy = Math.sin(a);
          for (let clearance=4.1*u;clearance<=size.knobRadius+12*size.unitPerPx-r;clearance+=u) {
            let lo=r,hi=r+tw+th+12*u;
            for(let i=0;i<24;i++){
              const reach=(lo+hi)/2,box={left:h.x+dx*reach-tw/2,right:h.x+dx*reach+tw/2,top:h.y+dy*reach-th/2,bottom:h.y+dy*reach+th/2};
              if(circleDistance(box,h)<r+clearance)lo=reach;else hi=reach;
            }
            candidates.push({ x:h.x+dx*hi-tw/2,y:h.y+dy*hi-th/2 });
          }
        }
        restrict = box => circleDistance(box,h) <= size.knobRadius+12*size.unitPerPx;
      } else if (p.kind === 'space-sun' && mark.key.startsWith('path-')) {
        const path = p.polylines.find(l => l.key === mark.key);
        candidates = path.points.flatMap(v => [8,16,24,32].flatMap(offset => [{ x:v.x-tw/2,y:v.y-th-offset*u }, { x:v.x-tw/2,y:v.y+offset*u }]));
        candidates.sort((a,b)=>Math.hypot(a.x-original.x,a.y-original.y)-Math.hypot(b.x-original.x,b.y-original.y));
      } else {
        let target = original;
        if (mark.key.startsWith('star-') || p.kind === 'space-stars' && mark.text === '（見えない）') {
          const i = mark.key.startsWith('star-') ? Number(mark.key.slice(5)) : Math.round(((result.measures.theta+180)%360+360)%360/90)%4;
          target = { x: i===0 ? width-6*u-tw : i===2 ? 6*u : p.origin.x-tw/2,
            y: i===1 ? p.origin.y-p.radius-60*u : i===3 ? p.origin.y+p.radius+45*u : p.origin.y-65*u };
          if (mark.key === 'hidden') target.y += 26*u;
          restrict = box => circleDistance(box,p.origin) >= p.radius+6*u &&
            (i===0 ? box.left+tw/2 > p.origin.x+p.radius*.6 : i===2 ? box.left+tw/2 < p.origin.x-p.radius*.6 :
              i===1 ? box.bottom < p.origin.y-p.radius : box.top > p.origin.y+p.radius);
        }
        if (p.kind === 'space-moon' && mark.key === 'sunlight') {
          single(mark); target = { x:8*u, y:p.origin.y-p.radius-30*u };
        }
        candidates.push(target);
        const own = {left:target.x,right:target.x+tw,top:target.y,bottom:target.y+th};
        if (restrict(own) && fits(mark,own)) { put(mark,target.x,target.y); continue; }
        const limit = Math.max(bottomOfArt()+100*u, p.origin.y+p.radius+100*u);
        for (let y=6*u;y+th<=limit;y+=4*u) for (let x=6*u;x+tw<=width-6*u;x+=4*u) candidates.push({x,y});
        candidates.sort((a,b)=>Math.hypot(a.x-target.x,a.y-target.y)-Math.hypot(b.x-target.x,b.y-target.y));
      }
      const candidate = candidates.find(v => {
        const box = {left:v.x,right:v.x+tw,top:v.y,bottom:v.y+th};
        return restrict(box) && fits(mark,box);
      });
      if (candidate) put(mark,candidate.x,candidate.y);
      else if (p.kind === 'space-sun' && mark.key === 'angle') {
        // label:altitude の説明は、既存の下段の高度の行を参照する。
        result.marks = result.marks.filter(other => other !== mark);
        delete p.labels.angle;
      } else deferred.push(mark);
    }
    // 四角の下の説明と、盤の下の文は、行の高さと一定の間隔で積む。
    let bottom = Math.max(bottomOfArt(), ...occupied.map(v=>v.box.bottom));
    if (captions.length) {
      const frame = p.rectangles[0];
      let top = p.kind === 'space-moon' ? frame.y+frame.height+12*u : p.origin.y+p.radius+60*u;
      for (const key of captions) {
        const mark = p.labels[key]; single(mark);
        const x = p.kind === 'space-venus' ? 8*u : Math.min(frame.x,width-mark.width-8*u);
        while (!fits(mark,{left:x,right:x+mark.width,top,bottom:top+font*1.2})) top+=4*u;
        put(mark,x,top); top+=28*u;
      }
      bottom = Math.max(bottom,...occupied.map(v=>v.box.bottom));
    }
    for (const mark of [...deferred,...rows.map(key=>p.labels[key])]) {
      if (deferred.includes(mark)) {
        mark.text = mark.key === 'sun' ? '白い丸は太陽です。' : mark.key === 'sunlight' ? '左の矢印は太陽の光を表しています。' : mark.key.startsWith('path-') ? mark.text+'の通り道を細い線で示しています。' : mark.text+'を図で示しています。';
        mark.lines = []; let line = '';
        for (const token of mark.text.match(/\d+(?:\.\d+)?\s*(?:°|時|月)|./gu) || []) {
          if (line && pictureTextWidth(line+token,font)>width-16*u) { mark.lines.push(line); line=''; }
          line+=token;
        }
        if (line) mark.lines.push(line);
      }
      put(mark,8*u,bottom+12*u); bottom=boxOf(mark).bottom;
    }
    p.boardHeight = bottom+12*u;
    return result;
  }

  // 運動の盤だけ、計算結果を表示用の余白と凡例に整える。
  function layoutMotion(result, size) {
    const p = result.matter;
    if (!p || !p.kind.startsWith('motion-') || p.layoutAdjusted) return result;
    p.layoutAdjusted = true;
    const u = Math.max(1, size.unitPerPx);
    if (p.kind === 'motion-compose') {
      const top = Math.min(...p.lines.flatMap(l => [l.from.y, l.to.y]),
        ...p.polylines.flatMap(l => l.points.map(v => v.y)),
        ...result.marks.map(mark => labelBox({ ...mark, fontSize: size.textSize }).top),
        ...p.handles.map(h => h.y - size.knobRadius));
      const shift = 24 * size.unitPerPx - top;
      const points = new Set([p.grid, ...result.marks, ...p.points, ...p.handles, ...Object.values(p.anchors),
        ...p.lines.flatMap(l => [l.from, l.to]), ...p.polylines.flatMap(l => l.points)]);
      points.forEach(point => { point.y += shift; });
      p.boardHeight += shift;
    }
    if (!p.narrow && ['motion-slope', 'motion-work'].includes(p.kind)) {
      if (p.kind === 'motion-work') {
        const gravity = p.labels.gravity, [weight, rise] = gravity.text.split('・');
        const extra = 28 * u;
        result.marks.filter(mark => mark.y > gravity.y).forEach(mark => { mark.y += extra; });
        gravity.text = weight; gravity.lines = [weight];
        const height = { ...gravity, key: 'rise', text: rise, lines: [rise], y: gravity.y + extra, textKey: 'gravity' };
        p.labels.rise = height; result.marks.splice(result.marks.indexOf(gravity) + 1, 0, height);
        p.boardHeight += extra;
      }
      const keys = p.kind === 'motion-slope' ? ['gravity', 'parallel', 'normal'] : ['force', 'gravity'];
      for (const key of keys) {
        const mark = p.labels[key], arrow = p.lines.find(l => l.key === key);
        if (!arrow || !config.colors[arrow.color]) { mark.color = 'text'; continue; }
        mark.legendColor = arrow.color; mark.color = arrow.color;
        mark.x += 26 * size.unitPerPx; mark.width -= 26 * size.unitPerPx;
        mark.lines = wrapPictureText(mark.text, mark.width, size.textSize);
      }
    }
    return result;
  }

  // せまい化学のつまみを表示位置へ移す。力のつまみは矢じりの先へ離す。
  function forceHandles(handles, result, size) {
    if (result.matter?.handles) return result.matter.handles;
    if (result.matter?.handle) return handles.map(handle => ({ ...handle, x: result.matter.handle.x, y: result.matter.handle.y }));
    if (!result.force) return handles;
    return handles.map(handle => {
      const vector = result.force.arrow || result.force.pulls?.[handle.elementId];
      if (!vector) return handle;
      const length = Math.hypot(vector.to.x - vector.from.x, vector.to.y - vector.from.y);
      const gap = size.knobRadius + 3 * size.unitPerPx;
      const offset = { x: (vector.to.x - vector.from.x) / length * gap, y: (vector.to.y - vector.from.y) / length * gap };
      return { ...handle, x: handle.x + offset.x, y: handle.y + offset.y, offset };
    });
  }

  function overlaps(a, b) {
    return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  }

  function angleLabel(angle, size, incoming) {
    const value = angleValue(angle.valueDeg), zero = value === 0;
    const delta = zero ? 0 : geometry.normalizeDeg(angle.toDeg - angle.fromDeg);
    const side = zero || delta === 0 ? (angle.key === 'in' ? -1 : 1) : Math.sign(delta);
    const inside = value >= 45;
    const offset = inside ? delta / 2 : delta + side * 14;
    let radius = (inside ? 92 : 100) * size.textSize / 16;
    function position(sign) {
      const radians = (angle.fromDeg + sign * offset) * Math.PI / 180;
      const dx = Math.cos(radians) * radius;
      return { x: angle.vertex.x + dx, y: angle.vertex.y + Math.sin(radians) * radius,
        anchor: inside ? 'middle' : dx < 0 ? 'end' : 'start' };
    }
    let placed = position(1);
    if (angle.key === 'out' && incoming) {
      const other = labelBox(incoming);
      const collides = p => overlaps(labelBox({ ...p, text: Math.round(value) + '°', fontSize: size.angleSize }), other);
      if (collides(placed)) {
        // 0° は key の側を保つ。それ以外は法線の反対側へ移す。
        const sign = zero ? 1 : -1;
        placed = position(sign);
        while (collides(placed)) { radius *= 1.5; placed = position(sign); }
      }
    }
    return placed;
  }

  // 収まった文字を保ち、残りだけ範囲を横に広げる。入らない文は below へ渡す。
  function packPictureLabels(labels, obstacles, fallback) {
    const occupied = fallback.flatMap((p, i) => p.hidden ? [] : [labelBox({ ...labels[i], ...p })]);
    labels.forEach((label, index) => {
      if (!fallback[index].hidden || label.spaced) return;
      const b = label.bounds || { x: 0, y: 0, width: config.width, height: config.height };
      for (const width of (label.keepBounds ? [b.width] : [b.width, config.width])) {
        const lines = label.maxRows === 1 ? [label.text] : wrapPictureText(label.text, width, label.fontSize);
        const w = Math.max(...lines.map(t => pictureTextWidth(t, label.fontSize))), h = lines.length * label.fontSize * 1.2;
        const left = width === b.width ? b.x : 0, right = left + width;
        if (w > width || h > b.height) continue;
        const own = labelBox({ ...label, lines, textLength: w });
        const xs = [Math.max(left, Math.min(right - w, own.left)), left, right - w,
          ...occupied.flatMap(box => [box.left - w - 1, box.right + 1])];
        const ys = [Math.max(b.y, Math.min(b.y + b.height - h, own.top)), b.y, b.y + b.height - h];
        const candidates = xs.flatMap(x => ys.map(y => ({ left: x, right: x + w, top: y, bottom: y + h })))
          .filter(box => box.left >= left && box.right <= right && box.top >= b.y && box.bottom <= b.y + b.height &&
            ![...occupied, ...obstacles].some(other => overlaps(box, other)))
          .sort((a, c) => Math.hypot(a.left - own.left, a.top - own.top) - Math.hypot(c.left - own.left, c.top - own.top));
        if (!candidates.length) continue;
        const box = candidates[0];
        fallback[index] = { id: label.id, x: box.left + (label.anchor === 'end' ? w : label.anchor === 'middle' ? w / 2 : 0),
          y: box.top + label.fontSize, anchor: label.anchor || 'start', lines, textLength: w, hidden: false };
        occupied.push(box); break;
      }
    });
    return fallback;
  }

  function markBox(mark, size) {
    if (!mark || typeof mark.text !== 'string' || !mark.text.trim() ||
        ![mark.x, mark.y].every(Number.isFinite)) return null;
    const width = Array.from(mark.text).length * size.textSize, height = size.textSize * 1.2;
    const fallback = { x: mark.x, y: mark.y - size.textSize, width, height };
    if (!mark.away || ![mark.away.x, mark.away.y].every(Number.isFinite)) return fallback;
    const magnitude = Math.max(Math.abs(mark.away.x), Math.abs(mark.away.y));
    if (magnitude === 0) return fallback;
    const x = mark.away.x / magnitude, y = mark.away.y / magnitude, length = Math.hypot(x, y);
    const dx = x / length, dy = y / length, gap = 6 * size.unitPerPx;
    const distance = dx === 0 ? gap + height / 2 : dy === 0 ? gap + width / 2 : gap + Math.hypot(width, height) / 2;
    return { x: mark.x + dx * distance - width / 2,
      y: mark.y + dy * distance - height / 2, width, height };
  }

  function toBoardPoint(clientX, clientY, rect, boardHeight) {
    if (!rect || !Number.isFinite(rect.width) || !Number.isFinite(rect.height) ||
        rect.width <= 0 || rect.height <= 0 || !Number.isFinite(clientX) || !Number.isFinite(clientY)) return null;
    const height = Number.isFinite(boardHeight) && boardHeight > 0 ? boardHeight : config.height;
    return { x: (clientX - rect.left) * config.width / rect.width,
      y: (clientY - rect.top) * height / rect.height };
  }

  function pictureTextWidth(text, fontSize) {
    return Array.from(text).reduce((n, c) => n + (/^[\x20-\x7e]$/.test(c) ? .6 : 1), 0) * fontSize;
  }
  // 物質の盤は単位を含む長い式も折り返し、文字を省略しない。
  function matterTextLines(text, width, fontSize) {
    const rows = []; let row = '';
    for (const token of pictureTextChunks(text)) {
      if (row && pictureTextWidth(row + token, fontSize) > width) { rows.push(row); row = ''; }
      row += token;
    }
    if (row) rows.push(row);
    return rows;
  }
  function polylinePoint(points, fraction) {
    const lengths = points.slice(1).map((p, i) => Math.hypot(p.x - points[i].x, p.y - points[i].y));
    let distance = lengths.reduce((a, b) => a + b, 0) * Math.max(0, Math.min(1, fraction));
    for (let i = 0; i < lengths.length; i++) {
      if (distance <= lengths[i] && lengths[i] > 0) {
        const t = distance / lengths[i];
        return { x: points[i].x + (points[i + 1].x - points[i].x) * t, y: points[i].y + (points[i + 1].y - points[i].y) * t };
      }
      distance -= lengths[i];
    }
    return points[points.length - 1];
  }
  // 数と単位だけを一続きに保ち、それ以外の文はブラウザで折り返す。
  const unitTextPattern = /([−+\-]?\d+(?:\.\d+)?\s*(?:g\/m³|cm³|m²|m³|mA|Pa|N|A|V|Ω|W|J|g|m|℃|%|秒|分|個))/gu;
  const motionUnitTextPattern = /([−+\-]?\d+(?:\.\d+)?\s*(?:cm|目もり|°|N|W|J|m|秒))/gu;
  const spaceUnitTextPattern = /(\d+(?:\.\d+)?\s*(?:°|時|月))/gu;
  function unitTextChunks(text, motion = false) { return text.split(motion === 'space' ? spaceUnitTextPattern : motion ? motionUnitTextPattern : unitTextPattern).filter(Boolean); }
  function isUnitText(text, motion = false) { return text.match(motion === 'space' ? spaceUnitTextPattern : motion ? motionUnitTextPattern : unitTextPattern)?.[0] === text; }

  function pictureTextChunks(text) {
    const chunks = [];
    let start = 0;
    for (let i = 1; i < text.length; i++) {
      if (textBreak(text, i) && text.slice(start, i).trim().length > 2) {
        chunks.push(text.slice(start, i)); start = i;
      }
    }
    const rest = text.slice(start);
    if (rest.trim().length <= 2 && chunks.length) chunks[chunks.length - 1] += rest;
    else if (rest) chunks.push(rest);
    return chunks;
  }
  // 数の直後の空白は単位とつなぐ。単位や語の途中には切れ目を作らない。
  function textBreak(text, i) {
    if (/\d\s+$/u.test(text.slice(0, i))) return false;
    return /[\s・。、]/u.test(text[i - 1]) || text[i] === '（';
  }
  function wrapPictureText(text, width, fontSize) {
    if (pictureTextWidth(text, fontSize) <= width) return [text];
    const candidates = [];
    for (let i = 1; i < text.length; i++) {
      if (!textBreak(text, i)) continue;
      const rows = [text.slice(0, i), text.slice(i)];
      if (rows.some(row => Array.from(row.trim()).length <= 2)) continue;
      const widest = Math.max(...rows.map(row => pictureTextWidth(row, fontSize)));
      if (widest <= width) candidates.push({ rows, widest });
    }
    candidates.sort((a, b) => a.widest - b.widest);
    // 切れる所がなければ幅を超えたまま返し、配置側で拡幅・below を選ぶ。
    return candidates[0]?.rows || [text];
  }

  function labelBox(label) {
    const rows = label.lines || [label.text];
    const width = label.textLength || Math.max(...rows.map(text => Array.from(text).length)) * label.fontSize;
    const left = label.x - (label.anchor === 'end' ? width : label.anchor === 'middle' ? width / 2 : 0);
    return { left, right: left + width, top: label.y - label.fontSize,
      bottom: label.y + label.fontSize * (.2 + (rows.length - 1) * 1.2) };
  }

  // 線分を箱の各軸で切り詰める。辺や端に触れる場合も交わるとみなす。
  function crossesBox(line, box, padding) {
    let start = 0, end = 1;
    for (const [a, b, low, high] of [
      [line.x1, line.x2, box.left - padding, box.right + padding],
      [line.y1, line.y2, box.top - padding, box.bottom + padding],
    ]) {
      const delta = b - a;
      if (delta === 0) {
        if (a < low || a > high) return false;
      } else {
        const t1 = (low - a) / delta, t2 = (high - a) / delta;
        start = Math.max(start, Math.min(t1, t2));
        end = Math.min(end, Math.max(t1, t2));
        if (start > end) return false;
      }
    }
    return true;
  }

  function placeLabels(labels, obstacles, size, lines) {
    if (!Array.isArray(labels)) return [];
    const circles = (Array.isArray(obstacles) ? obstacles : []).filter(circle => circle &&
      [circle.x, circle.y, circle.r].every(Number.isFinite) && circle.r >= 0);
    const boxes = (Array.isArray(obstacles) ? obstacles : []).filter(box => box &&
      [box.left, box.right, box.top, box.bottom].every(Number.isFinite));
    const segments = (Array.isArray(lines) ? lines : []).filter(line => line &&
      [line.x1, line.y1, line.x2, line.y2].every(Number.isFinite) &&
      (line.x1 !== line.x2 || line.y1 !== line.y2));
    const occupied = [], placed = new Array(labels.length);
    const order = labels.map((label, index) => ({ label, index })).sort((a, b) =>
      a.label?.picture && b.label?.picture && a.label.tag !== b.label.tag ? Number(b.label.tag) - Number(a.label.tag) :
      a.label?.searchBoard && b.label?.searchBoard ?
        Array.from(b.label.text).length - Array.from(a.label.text).length || a.index - b.index :
        (a.label?.priority ?? 3) - (b.label?.priority ?? 3) || a.index - b.index);
    function withinBoard(box) {
      return box.left >= 0 && box.right <= config.width && box.top >= 0 && box.bottom <= (size.boardHeight || config.height);
    }
    function fits(box, label) {
      const b = label?.bounds;
      // 実表示で0.01pxまでの小数誤差だけ許容する。配置座標や文字の箱は変えない。
      const gap = label?.matter || label?.spaced ? (4 - .01) * size.unitPerPx : 0;
      const spaced = { left: box.left - gap, right: box.right + gap, top: box.top - gap, bottom: box.bottom + gap };
      return withinBoard(spaced) && !occupied.some(other => overlaps(spaced, other)) &&
        (!b || box.left >= b.x && box.right <= b.x + b.width && box.top >= b.y && box.bottom <= b.y + b.height) &&
        !(label?.avoidBoxes || []).some(other => overlaps(box, other)) &&
        !boxes.some(other => overlaps(box, other)) &&
        !segments.some(line => crossesBox(line, box, (line.width ? line.width / 2 + 2 : 3) * size.unitPerPx)) &&
        !circles.some(circle => {
          const x = Math.max(box.left, Math.min(box.right, circle.x));
          const y = Math.max(box.top, Math.min(box.bottom, circle.y));
          return Math.hypot(x - circle.x, y - circle.y) < circle.r;
        });
    }
    for (const { label, index } of order) {
      placed[index] = { id: label?.id, x: label?.x, y: label?.y, anchor: label?.anchor || 'start', hidden: true };
      if (!label || typeof label.text !== 'string' || !label.text.trim() ||
          ![label.x, label.y, label.fontSize].every(Number.isFinite) || label.fontSize <= 0) continue;
      if (label.below) continue;
      if (label.attached) {
        if (fits(labelBox(label), label)) { occupied.push(labelBox(label)); placed[index].hidden = false; }
        continue;
      }
      // 液の中を先に探し、収まらなければ水面より上、それもだめなら盤の下へ渡す。
      if (label.matter && label.regions) {
        const own = labelBox(label), width = own.right - own.left, height = own.bottom - own.top;
        for (const bounds of label.regions) {
          if (width > bounds.width || height > bounds.height) continue;
          const right = bounds.x + bounds.width - width, bottom = bounds.y + bounds.height - height;
          const x = Math.max(bounds.x, Math.min(right, own.left)), y = Math.max(bounds.y, Math.min(bottom, own.top));
          const xs = new Set([x, right]), ys = new Set([y, bottom]);
          for (let left = bounds.x; left <= right; left += 8) xs.add(left);
          for (let top = bounds.y; top <= bottom; top += 8) ys.add(top);
          const candidates = [...xs].flatMap(left => [...ys].map(top => ({ x: left, y: top + label.fontSize, anchor: 'start' })))
            .sort((a, b) => Math.hypot(a.x - x, a.y - y - label.fontSize) - Math.hypot(b.x - x, b.y - y - label.fontSize));
          const candidate = candidates.find(p => fits(labelBox({ ...label, ...p }), { ...label, bounds }));
          if (!candidate) continue;
          occupied.push(labelBox({ ...label, ...candidate })); placed[index] = { id: label.id, ...candidate, hidden: false }; break;
        }
        continue;
      }
      if (label.matter && fits(labelBox(label), label)) {
        occupied.push(labelBox(label)); placed[index].hidden = false; continue;
      }
      // 角度の数字は隠さない。端へ寄せて数字同士が重なる場合は、空いている辺へずらす。
      if (label.fixed) {
        const box = labelBox({ ...label, ...placed[index] });
        const width = box.right - box.left, height = box.bottom - box.top;
        // 従来どおり、盤の端では文字を内側に収める。
        const dx = Math.max(0, Math.min(config.width - width, box.left)) - box.left;
        const dy = Math.max(0, Math.min(config.height - height, box.top)) - box.top;
        if (width <= config.width && height <= config.height) {
          placed[index].x += dx; placed[index].y += dy;
        }
        const reserved = labelBox({ ...label, ...placed[index] });
        if (occupied.some(other => overlaps(reserved, other))) {
          const candidates = occupied.flatMap(other => [
            { dx: other.left - reserved.right - 1e-7, dy: 0 }, { dx: other.right - reserved.left + 1e-7, dy: 0 },
            { dx: 0, dy: other.top - reserved.bottom - 1e-7 }, { dx: 0, dy: other.bottom - reserved.top + 1e-7 },
          ]).sort((a, b) => Math.hypot(a.dx, a.dy) - Math.hypot(b.dx, b.dy));
          const shiftedBox = p => labelBox({ ...label, ...placed[index],
            x: placed[index].x + p.dx, y: placed[index].y + p.dy });
          const free = candidates.filter(p => !occupied.some(other => overlaps(shiftedBox(p), other)));
          const shift = free.find(p => withinBoard(shiftedBox(p))) || free[0];
          if (shift) { placed[index].x += shift.dx; placed[index].y += shift.dy; }
        }
        occupied.push(labelBox({ ...label, ...placed[index] }));
        placed[index].hidden = false;
        continue;
      }
      if (label.picture) {
        const box = labelBox(label), b = label.bounds;
        if (fits(box, label.spaced ? label : undefined) && (!label.maxRows || label.lines.length <= label.maxRows) &&
          (!b || box.left >= b.x && box.right <= b.x + b.width && box.top >= b.y && box.bottom <= b.y + b.height)) {
          occupied.push(box); placed[index].hidden = false; continue;
        }
      }
      const radius = Math.max(0, ...circles.filter(c => c.x === label.x && c.y === label.y).map(c => c.r));
      const candidates = [1, 2].flatMap(distance => {
        const gap = (label.fontSize * .9 + radius) * distance, middle = label.y + label.fontSize * .4;
        const below = label.y + gap + label.fontSize, above = label.y - gap - label.fontSize * .2;
        const directions = [
          { x: label.x + gap, y: middle, anchor: 'start' },
          { x: label.x - gap, y: middle, anchor: 'end' },
          { x: label.x, y: below, anchor: 'middle' },
          { x: label.x, y: above, anchor: 'middle' },
          { x: label.x + gap, y: below, anchor: 'start' },
          { x: label.x - gap, y: below, anchor: 'end' },
          { x: label.x + gap, y: above, anchor: 'start' },
          { x: label.x - gap, y: above, anchor: 'end' },
        ];
        if (label.prefer === 'below') directions.unshift(...directions.splice(2, 2));
        return directions;
      });
      if (label.alternatives) candidates.unshift(...label.alternatives);
      if (label.preferOwn) candidates.unshift({ x: label.x, y: label.y, anchor: label.anchor || 'start' });
      if (label.matter) {
        const own = labelBox(label), width = own.right - own.left, height = own.bottom - own.top;
        const gap = 4 * size.unitPerPx + 1e-7;
        const x = Math.max(gap, Math.min(config.width - width - gap, own.left));
        const y = Math.max(gap, Math.min(config.height - height - gap, own.top));
        const xs = [x, gap, config.width - width - gap, ...occupied.flatMap(b => [b.left - width - gap, b.right + gap])];
        const ys = [y, gap, config.height - height - gap, ...occupied.flatMap(b => [b.top - height - gap, b.bottom + gap])];
        const local = xs.flatMap(left => ys.map(top => ({ x: left, y: top + label.fontSize, anchor: 'start' })))
          .sort((a, b) => Math.hypot(a.x - x, a.y - y - label.fontSize) - Math.hypot(b.x - x, b.y - y - label.fontSize));
        const candidate = local.find(p => fits(labelBox({ ...label, ...p }), label));
        if (candidate) {
          occupied.push(labelBox({ ...label, ...candidate })); placed[index] = { id: label.id, ...candidate, hidden: false }; continue;
        }
      }
      if (label.picture && label.bounds) {
        const box = labelBox(label), b = label.bounds;
        const dx = Math.max(b.x, Math.min(b.x + b.width - (box.right - box.left), box.left)) - box.left;
        const dy = Math.max(b.y, Math.min(b.y + b.height - (box.bottom - box.top), box.top)) - box.top;
        candidates.unshift({ x: label.x + dx, y: label.y + dy, anchor: label.anchor || 'start' });
      }
      // 音の波形が候補をふさぐときは、盤全体の空いている場所も探す。
      if (label.searchBoard) {
        const extra = [];
        const box = labelBox(label), width = box.right - box.left;
        const b = label.matter && label.bounds || { x: 0, y: 0, width: config.width, height: size.boardHeight || config.height };
        const height = label.matter ? box.bottom - box.top : label.fontSize * 1.2;
        for (let y = b.y + label.fontSize; y <= b.y + b.height - height + label.fontSize; y += 8) {
          for (let x = b.x; x <= b.x + b.width - width; x += 8) extra.push({ x, y, anchor: 'start' });
        }
        extra.sort((a, b) => Math.hypot(a.x - label.x, a.y - label.y) - Math.hypot(b.x - label.x, b.y - label.y));
        candidates.push(...extra);
      }
      if (label.picture) {
        const own = labelBox(label);
        // 接している文字・輪のすぐ外を候補にし、元の位置から近い順に試す。
        for (const box of [...occupied, ...boxes]) {
          candidates.push(
            { x: label.x + box.left - own.right - 1, y: label.y, anchor: label.anchor },
            { x: label.x + box.right - own.left + 1, y: label.y, anchor: label.anchor },
            { x: label.x, y: label.y + box.top - own.bottom - 1, anchor: label.anchor },
            { x: label.x, y: label.y + box.bottom - own.top + 1, anchor: label.anchor });
        }
        const distance = candidate => {
          const box = labelBox({ ...label, ...candidate });
          return Math.hypot(box.left - own.left, box.top - own.top);
        };
        const sorted = candidates.map(candidate => ({ candidate, distance: distance(candidate) })).sort((a, b) => a.distance - b.distance);
        candidates.splice(0, candidates.length, ...sorted.map(item => item.candidate));
      }
      for (const candidate of candidates) {
        const box = labelBox({ ...label, ...candidate });
        const b = label.bounds;
        if (label.maxRows && label.lines?.length > label.maxRows || !fits(box, label) ||
          b && (box.left < b.x || box.right > b.x + b.width || box.top < b.y || box.bottom > b.y + b.height)) continue;
        occupied.push(box);
        placed[index] = { id: label.id, x: candidate.x, y: candidate.y, anchor: candidate.anchor, hidden: false };
        break;
      }
    }
    // モデルの見出しと説明は、どれかが収まらなければ一緒に盤の下へ渡す。
    if (labels.some((label, i) => label?.modelGroup && placed[i].hidden))
      labels.forEach((label, i) => { if (label?.modelGroup) placed[i].hidden = true; });
    if (labels.every(label => label?.picture) && placed.some(p => p.hidden)) {
      return packPictureLabels(labels, boxes, placed);
    }
    return placed;
  }

  // 他の名前を横切るときだけ、文字の四隅を経由する最短の引き出し線を探す。
  function pictureLeader(from, to, boxes, padding = 2) {
    const blocked = boxes.map(b => ({ left: b.left - padding, right: b.right + padding,
      top: b.top - padding, bottom: b.bottom + padding }));
    const clear = (a, b) => !blocked.some(box => crossesBox({ x1: a.x, y1: a.y, x2: b.x, y2: b.y }, box, 0));
    if (clear(from, to)) return [from, to];
    const nodes = [from, to, ...blocked.flatMap(b => [
      { x: b.left - .1, y: b.top - .1 }, { x: b.right + .1, y: b.top - .1 },
      { x: b.left - .1, y: b.bottom + .1 }, { x: b.right + .1, y: b.bottom + .1 },
    ]).filter(p => p.x >= 0 && p.x <= config.width && p.y >= 0 && p.y <= config.height)];
    const distances = nodes.map(() => Infinity), previous = [], visited = new Set(); distances[0] = 0;
    while (visited.size < nodes.length) {
      let next = -1;
      nodes.forEach((_, i) => { if (!visited.has(i) && (next < 0 || distances[i] < distances[next])) next = i; });
      if (!Number.isFinite(distances[next])) break;
      if (next === 1) {
        const route = []; for (let i = 1; i !== undefined; i = previous[i]) route.unshift(nodes[i]);
        return route;
      }
      visited.add(next);
      nodes.forEach((p, i) => {
        const distance = distances[next] + Math.hypot(p.x - nodes[next].x, p.y - nodes[next].y);
        if (!visited.has(i) && distance < distances[i] && clear(nodes[next], p)) {
          distances[i] = distance; previous[i] = next;
        }
      });
    }
    return [];
  }

  function arrowAt(ray, size) {
    if (!ray || !ray.arrow || ray.style === 'dashed' || !Number.isFinite(size?.unitPerPx) || size.unitPerPx <= 0 ||
        ![ray.x1, ray.y1, ray.x2, ray.y2].every(Number.isFinite)) return null;
    const dx = ray.x2 - ray.x1, dy = ray.y2 - ray.y1, distance = Math.hypot(dx, dy);
    if (distance === 0 || distance / size.unitPerPx < 40) return null;
    const small = config.width / size.unitPerPx < 420;
    return { x: ray.x1 + dx * .45, y: ray.y1 + dy * .45,
      dx: dx / distance, dy: dy / distance,
      length: size.unitPerPx * (small ? 14 : 16), width: size.unitPerPx * (small ? 11 : 13) };
  }

  function ease(p) {
    p = typeof p === 'number' && !Number.isNaN(p) ? Math.max(0, Math.min(1, p)) : 0;
    return p * p * (3 - 2 * p);
  }

  function easeOut(p) {
    p = typeof p === 'number' && !Number.isNaN(p) ? Math.max(0, Math.min(1, p)) : 0;
    return 1 - (1 - p) * (1 - p);
  }

  const api = { crossesBox, sizes, layoutSpace, layoutMotion, forceHandles, angleValue, angleLabel, markBox, labelBox, placeLabels, arrowAt, toBoardPoint, ease, easeOut,
    pictureTextWidth, pictureTextChunks, unitTextChunks, isUnitText, wrapPictureText, pictureLeader, matterTextLines, polylinePoint };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Hikari = Object.assign(root.Hikari || {}, { viewMath: api });
})(typeof globalThis !== 'undefined' ? globalThis : this);
