// イオンの説明用モデル。数は実際の粒子数ではない。DOM には依存しない。
(function (root) {
  'use strict';
  const config = typeof module === 'object' && module.exports ? require('./config.js') : root.Hikari.config;
  const C = config.ion;
  const owns = (object, key) => typeof key === 'string' && Object.hasOwn(object, key);
  const valid = (value, max) => Number.isInteger(value) && value >= 0 && value <= max;
  function atom(atom, electrons) {
    if (!owns(C.atoms, atom) || !owns(C.electrons, electrons)) return null;
    const a = C.atoms[atom], charge = C.electrons[electrons], usual = charge === 0 || charge === a.charge;
    return { atom, electrons, protons: a.protons, electronCount: a.protons - charge, charge,
      kind: charge === 0 ? 'atom' : charge > 0 ? 'cation' : 'anion', usual,
      name: !usual ? 'ふつうはできないイオン' : charge === 0 ? a.name + '原子' : a.ion,
      formula: !usual ? null : charge === 0 ? a.symbol : a.formula };
  }
  function electrolysis(minutes, source) {
    if (!valid(minutes, C.electrolysisMax) || !C.sources.includes(source)) return null;
    return { minutes, source, copperAtoms: minutes, chlorineMolecules: minutes,
      cuIons: C.electrolysisMax - minutes, clIons: 2 * (C.electrolysisMax - minutes),
      cathodeSide: source === 'left-cathode' ? 'left' : 'right' };
  }
  function neutral(added, graph) {
    if (!valid(added, C.addedMax) || !C.graphs.includes(graph)) return null;
    const h = Math.max(0, C.acid - added), oh = Math.max(0, added - C.acid);
    const nature = h ? 'acid' : oh ? 'alkaline' : 'neutral';
    return { added, graph, h, oh, na: added, cl: C.acid, water: Math.min(added, C.acid), nature, btb: C.btb[nature] };
  }
  function battery(minutes, metals) {
    if (!valid(minutes, C.batteryMax) || !owns(C.metals, metals)) return null;
    const flows = metals !== 'cu-cu', n = flows ? minutes : 0;
    return { minutes, metals, movedElectrons: 2 * n, dissolved: n, deposited: n,
      cuIons: C.batteryMax - n, negative: flows ? C.metals[metals].plate : null, flows };
  }
  const api = { atom, electrolysis, neutral, battery };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Hikari = Object.assign(root.Hikari || {}, { ion: api });
})(typeof globalThis !== 'undefined' ? globalThis : this);
