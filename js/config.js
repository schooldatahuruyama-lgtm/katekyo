// 盤の座標、暫定の数値、画面で共通に使う色。
(function (root) {
  'use strict';

  const api = {
    width: 600,
    height: 420,
    refractiveIndex: Object.freeze({ air: 1.00, water: 1.33, glass: 1.50 }),
    criticalEpsilon: 1e-9,
    focalTolerance: 1,
    lensHalfHeight: 150,
    angleTolerance: 2,
    positionTolerance: 6,
    minTextPx: 16,
    minAnglePx: 19,
    minHitRadiusPx: 24,
    minKnobRadiusPx: 13,
    singleColumnWidthPx: 900,
    angleNamesWidthPx: 360,
    boardParamMaxLength: 40,
    sound: Object.freeze({
      speed: 340, windowSec: .01, cells: 10, cellSec: .001,
      frequency: Object.freeze({ min: 100, max: 1000, step: 50, initial: 250 }),
      amplitude: Object.freeze({ min: 1, max: 4, step: 1, initial: 2 }),
      string: Object.freeze({
        length: Object.freeze({ min: 50, max: 100, step: 5, initial: 80 }),
        pluck: Object.freeze({ min: 1, max: 4, step: 1, initial: 2 }),
        base: 200, weight: Object.freeze({ thin: 1, thick: 4 }), tension: Object.freeze({ weak: 1, strong: 2 }),
        initial: Object.freeze({ thickness: 'thin', tension: 'weak' }),
      }),
      distance: Object.freeze({ min: 170, max: 1700, step: 34, initial: 680 }),
      layout: Object.freeze({
        wave: Object.freeze({ x: 130, width: 440, axisY: 210, cellH: 40, amplitudeCol: 9, forkX: 60 }),
        string: Object.freeze({ x: 80, width: 440, axisY: 290, cellH: 25,
          boxX: 60, boxY: 90, boxWidth: 480, boxHeight: 50, stringY: 90, pluckPx: 12 }),
        speed: Object.freeze({ groundY: 360, fireworkX: 70, fireworkY: 80,
          listenerMinX: 128, listenerMaxX: 560, earY: 300, eyeY: 294, handleY: 330, arrowOffset: 24 }),
      }),
    }),
    force: Object.freeze({
      gramsPerNewton: 100, weightGrams: 20, weightTenths: 2,
      weights: Object.freeze({ min: 0, max: 5, initial: 3 }),
      newtons: Object.freeze({ min: 1, max: 5, initial: 3 }),
      stretchMm: Object.freeze({ A: 10, B: 20 }),
      layout: Object.freeze({
        spring: Object.freeze({ x: 150, y: 50, naturalLength: 100, cmPx: 10,
          halfWidth: 15, turns: 10, weightWidth: 32, weightHeight: 14, forceStep: 13,
          graphX: 370, graphY: 326, graphStepX: 36, graphCmPx: 22 }),
        arrow: Object.freeze({ x: 300, y: 210, cell: 32, boxSize: 64, magnitudeOffset: 40, verticalOffset: 16 }),
        balance: Object.freeze({ x: 300, y: 210, cell: 32, cardSize: 100, offset: 30 }),
      }),
    }),
    matter: Object.freeze({
      ranges: Object.freeze({
        volume: Object.freeze({ min: 10, max: 50, step: 10 }),
        sugar: Object.freeze({ min: 10, max: 50, step: 10 }),
        water: Object.freeze({ min: 50, max: 190, step: 10 }),
        temperature: Object.freeze({ min: 0, max: 80, step: 20 }),
        minutes: Object.freeze({ min: 0, max: 30, step: 1 }),
      }),
      densities: Object.freeze({ aluminum: 270, iron: 787, ice: 92, wood: 50 }),
      names: Object.freeze({ aluminum: 'アルミニウム', iron: '鉄', ice: '氷', wood: '木', kno3: '硝酸カリウム', nacl: '食塩' }),
      states: Object.freeze({ solid: '固体', melting: '固体と液体', liquid: '液体', boiling: '液体と気体' }),
      solubilities: Object.freeze({ kno3: Object.freeze([13, 32, 64, 109, 169]), nacl: Object.freeze([36, 36, 36, 37, 38]) }),
      added: Object.freeze({ kno3: 100, nacl: 36 }),
      layout: Object.freeze({
        volume: Object.freeze({ x: 65, y: 100, length: 210, vertical: false }),
        sugar: Object.freeze({ x: 115, y: 305, length: 170, vertical: true }),
        water: Object.freeze({ x: 485, y: 305, length: 170, vertical: true }),
        temperature: Object.freeze({ x: 80, y: 355, length: 280, vertical: false }),
        minutes: Object.freeze({ x: 80, y: 355, length: 280, vertical: false }),
        graph: Object.freeze({ x: 80, y: 270, width: 280, height: 160, compactY: 240, compactHeight: 130 }),
        tank: Object.freeze({ x: 365, y: 150, width: 200, height: 220, surfaceY: 210 }),
        beaker: Object.freeze({ x: 205, y: 100, width: 190, height: 220 }),
        solution: Object.freeze({ x: 425, y: 145, width: 150, height: 165 }),
        model: Object.freeze({ x: 410, y: 125, width: 170, height: 155 }),
      }),
    }),
    chem: Object.freeze({
      coefficient: Object.freeze({ min: 1, max: 4, step: 1 }),
      reactions: Object.freeze({
        water: Object.freeze({ label: '水素と酸素から水', formulas: ['H₂', 'O₂', 'H₂O'], names: ['水素分子', '酸素分子', '水分子'], atoms: [{ H: 2 }, { O: 2 }, { H: 2, O: 1 }], split: 2, simplest: [2, 1, 2] }),
        copper: Object.freeze({ label: '銅の酸化', formulas: ['Cu', 'O₂', 'CuO'], names: ['銅原子', '酸素分子', '酸化銅'], atoms: [{ Cu: 1 }, { O: 2 }, { Cu: 1, O: 1 }], split: 2, simplest: [2, 1, 2] }),
        electrolysis: Object.freeze({ label: '水の電気分解', formulas: ['H₂O', 'H₂', 'O₂'], names: ['水分子', '水素分子', '酸素分子'], atoms: [{ H: 2, O: 1 }, { H: 2 }, { O: 2 }], split: 1, simplest: [2, 2, 1] }),
      }),
      metals: Object.freeze({
        copper: Object.freeze({ name: '銅', min: 4, max: 20, step: 4, initial: 12, metalRatio: 4, oxygenRatio: 1, oxide: '酸化銅', maxOxygen: 5 }),
        magnesium: Object.freeze({ name: 'マグネシウム', min: 3, max: 15, step: 3, initial: 9, metalRatio: 3, oxygenRatio: 2, oxide: '酸化マグネシウム', maxOxygen: 10 }),
      }),
      decompose: Object.freeze({ min: 0, max: 8, step: 1, hydrogenPerMinute: 10, oxygenPerMinute: 5 }),
      heat: Object.freeze({ min: 0, max: 10, step: 1,
        exo: Object.freeze([20, 32, 42, 50, 58, 63, 67, 69, 71, 72, 72]),
        endo: Object.freeze([20, 13, 9, 7, 5, 4, 4, 3, 3, 3, 3]),
      }),
      atoms: Object.freeze({ H: { name: '水素原子', color: 'white', radius: 10 }, O: { name: '酸素原子', color: 'redPen', radius: 14 }, Cu: { name: '銅原子', color: 'copper', radius: 14 } }),
      layout: Object.freeze({
        mass: Object.freeze({ x: 310, y: 340, width: 250, height: 250 }),
        heat: Object.freeze({ x: 330, y: 340, width: 220, height: 240 }),
        timer: Object.freeze({ x: 380, y: 90, width: 180 }),
      }),
    }),
    elec: Object.freeze({
      volts: Object.freeze({ min: 1, max: 6 }), minutes: Object.freeze({ min: 0, max: 5 }),
      resistors: Object.freeze({ '10': 10, '20': 20, '40': 40 }), supply: 6, initialTempTenths: 200,
      circuit: Object.freeze({ small: 10, large: 20 }),
      heaters: Object.freeze({ '6': { watts: 6, riseTenths: 8 }, '9': { watts: 9, riseTenths: 12 }, '18': { watts: 18, riseTenths: 24 } }),
      control: Object.freeze({ x: 50, y: 365, width: 200 }), forceLength: 70,
    }),
    earth: Object.freeze({
      pSpeed: 6, sSpeed: 3,
      distance: Object.freeze({ min: 30, max: 240, step: 30 }),
      graph: Object.freeze({ x: 80, y: 320, width: 400, height: 240 }),
      handleX: 550,
    }),
    picture: Object.freeze({
      compactBelowPx: 420,
      sourceWidth: 640, sourceHeight: 480,
      full: Object.freeze({ x: 20, y: 0, width: 560, height: 420 }),
      triple: Object.freeze({ x: 20, y: 84, width: 176, height: 250 }), tripleStep: 192,
      double: Object.freeze({ x: 20, y: 84, width: 272, height: 250 }), doubleStep: 288,
      single: Object.freeze({ x: 60, y: 60, width: 480, height: 300 }),
      animals: Object.freeze({ x: 10, y: 60, width: 360, height: 270 }),
    }),
    explain: Object.freeze({
      elementMs: 350, lineMs: 800, textCharMs: 90, textMinMs: 300, textFadeMs: 400, arcMs: 600, pointMs: 600,
      penSizePx: 36, penTransferMs: 150, penFadeMs: 200, penMaxDeltaMs: 1000,
      gapMs: 1500, stretchRatio: .8, voiceCharMs: 180, voiceExtraMs: 1000, voiceWaitMs: 4000,
      readCharMs: 150, readMinMs: 2500,
      rates: Object.freeze([.5, .75, 1, 1.25, 1.5, 1.75, 2]), defaultRate: 1, maxTextLength: 75,
    }),
    motion: Object.freeze({
      margin: 20, gap: 20, minFocalLength: 60, maxFocalLength: 160,
      maxMirrorTiltDeg: 40, minLength: 40, minObjectHeight: 10, maxObjectHeight: 100,
      minBeamOffset: 20, maxBeamOffset: 100, eyeSpread: 12,
    }),
    colors: Object.freeze({
      ray: '#B45C00', bluePen: '#176AA3', redPen: '#B23A36', normal: '#67748B',
      green: '#216E43', paper: '#FAF7EE', blue: '#1A5CFF', background: '#EEF3FF',
      text: '#1B2430', mutedText: '#5B6676', white: '#FFFFFF', copper: '#B87333',
    }),
  };
  Object.freeze(api);

  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Hikari = Object.assign(root.Hikari || {}, { config: api });
})(typeof globalThis !== 'undefined' ? globalThis : this);
