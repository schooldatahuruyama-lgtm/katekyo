// ホームと盤を切り替え、通信状態・課題の達成を表示する。
// 配置や達成は画面を開いている間だけ保持し、端末には保存しない。
(function (root) {
  'use strict';

  const node = typeof module === 'object' && module.exports;
  const boards = node ? require('./boards.js') : root.Hikari.boards;
  const scene = node ? require('./scene.js') : root.Hikari.scene;
  const entry = node ? require('./entry.js') : root.Hikari.entry;
  const boardView = node ? require('./board-view.js') : root.Hikari.boardView;
  const viewMath = node ? require('./view-math.js') : root.Hikari.viewMath;
  const scripts = node ? require('../content/scripts-light.js') : root.Hikari.scripts;
  const voiceData = node ? require('../content/voice-light.js') : root.Hikari.voiceData;
  const scriptsSound = node ? require('../content/scripts-sound.js') : root.Hikari.scriptsSound;
  const voiceDataSound = node ? require('../content/voice-sound.js') : root.Hikari.voiceDataSound;
  const scriptsForce = node ? require('../content/scripts-force.js') : root.Hikari.scriptsForce;
  const voiceDataForce = node ? require('../content/voice-force.js') : root.Hikari.voiceDataForce;
  const scriptsBio1 = node ? require('../content/scripts-bio1.js') : root.Hikari.scriptsBio1;
  const voiceDataBio1 = node ? require('../content/voice-bio1.js') : root.Hikari.voiceDataBio1;
  const scriptsEco3 = node ? require('../content/scripts-eco3.js') : root.Hikari.scriptsEco3;
  const voiceDataEco3 = node ? require('../content/voice-eco3.js') : root.Hikari.voiceDataEco3;
  const scriptsLife3 = node ? require('../content/scripts-life3.js') : root.Hikari.scriptsLife3;
  const voiceDataLife3 = node ? require('../content/voice-life3.js') : root.Hikari.voiceDataLife3;
  const scriptsBio2 = node ? require('../content/scripts-bio2.js') : root.Hikari.scriptsBio2;
  const voiceDataBio2 = node ? require('../content/voice-bio2.js') : root.Hikari.voiceDataBio2;
  const scriptsMatter1 = node ? require('../content/scripts-matter1.js') : root.Hikari.scriptsMatter1;
  const voiceDataMatter1 = node ? require('../content/voice-matter1.js') : root.Hikari.voiceDataMatter1;
  const scriptsEarth1 = node ? require('../content/scripts-earth1.js') : root.Hikari.scriptsEarth1;
  const scriptsChem2 = node ? require('../content/scripts-chem2.js') : root.Hikari.scriptsChem2;
  const voiceDataChem2 = node ? require('../content/voice-chem2.js') : root.Hikari.voiceDataChem2;
  const voiceDataEarth1 = node ? require('../content/voice-earth1.js') : root.Hikari.voiceDataEarth1;
  const scriptsElec2 = node ? require('../content/scripts-elec2.js') : root.Hikari.scriptsElec2;
  const voiceDataElec2 = node ? require('../content/voice-elec2.js') : root.Hikari.voiceDataElec2;
  const scriptsWeather2 = node ? require('../content/scripts-weather2.js') : root.Hikari.scriptsWeather2;
  const voiceDataWeather2 = node ? require('../content/voice-weather2.js') : root.Hikari.voiceDataWeather2;
  const scriptsIon3 = node ? require('../content/scripts-ion3.js') : root.Hikari.scriptsIon3;
  const voiceDataIon3 = node ? require('../content/voice-ion3.js') : root.Hikari.voiceDataIon3;
  const scriptsMotion3 = node ? require('../content/scripts-motion3.js') : root.Hikari.scriptsMotion3;
  const voiceDataMotion3 = node ? require('../content/voice-motion3.js') : root.Hikari.voiceDataMotion3;
  const scriptsSpace3 = node ? require('../content/scripts-space3.js') : root.Hikari.scriptsSpace3;
  const voiceDataSpace3 = node ? require('../content/voice-space3.js') : root.Hikari.voiceDataSpace3;
  const content = { space3: { scripts: scriptsSpace3, voiceData: voiceDataSpace3 }, motion3: { scripts: scriptsMotion3, voiceData: voiceDataMotion3 }, ion3: { scripts: scriptsIon3, voiceData: voiceDataIon3 }, weather2: { scripts: scriptsWeather2, voiceData: voiceDataWeather2 }, elec2: { scripts: scriptsElec2, voiceData: voiceDataElec2 }, chem2: { scripts: scriptsChem2, voiceData: voiceDataChem2 }, earth1: { scripts: scriptsEarth1, voiceData: voiceDataEarth1 }, matter1: { scripts: scriptsMatter1, voiceData: voiceDataMatter1 }, light: { scripts, voiceData }, sound: { scripts: scriptsSound, voiceData: voiceDataSound },
    force: { scripts: scriptsForce, voiceData: voiceDataForce }, bio1: { scripts: scriptsBio1, voiceData: voiceDataBio1 },
    bio2: { scripts: scriptsBio2, voiceData: voiceDataBio2 }, life3: { scripts: scriptsLife3, voiceData: voiceDataLife3 }, eco3: { scripts: scriptsEco3, voiceData: voiceDataEco3 } };
  const explain = node ? require('./explain.js') : root.Hikari.explain;
  const prefs = node ? require('./prefs.js') : root.Hikari.prefs;
  const voice = node ? require('./voice.js') : root.Hikari.voice;
  const config = node ? require('./config.js') : root.Hikari.config;
  const credit = '音声: VOICEVOX Nemo（女声 2・3・4、男声 1・2・3）';
  const instructions = {
    'space-sun': '太陽（白い丸）を引くと、時刻を変えられるよ。季節は下のボタンで。季節を替えて、その時刻に太陽が出ていないときは、12 時にもどるよ。',
    'space-stars': '地球（白い丸）を引くと、月を変えられるよ。下の切り替えもためそう。',
    'space-moon': '月（白い丸）を引くと、地球のまわりの位置を変えられるよ。',
    'space-venus': '金星（白い丸）を引くと、軌道の上の位置を変えられるよ。',
    'motion-compose': '矢印の先の白い丸を引くと、力の大きさと向きを変えられるよ。「合成」と「分解」を切り替えると、はじめの力にもどるよ。',
    'motion-slope': '下のボタンで、斜面のかたむきを変えられるよ。',
    'motion-work': '下のボタンで、引き上げ方とかかった時間を変えられるよ。',
    'motion-energy': 'おもり（白い丸）を引くと、ふりこの位置を変えられるよ。',
    'eco-pyramid': '下のボタンで、出来事と時間（段階）を変えられるよ。',
    'eco-carbon': '下のボタンで、はたらきをえらぶと、その矢印が太くなるよ。',
    'life-division': '下のボタンで、分裂の段階を ① から ⑤ まで進められるよ。',
    'life-reproduction': '下のボタンで、ふえ方と、見る所を切り替えられるよ。',
    'life-heredity': '下のボタンで、2 つの親の遺伝子の組を切り替えられるよ。',
    'life-generations': '下のボタンで、世代と表示を切り替えられるよ。',
    'bio-photosynthesis': '下のボタンで、葉のどこをしらべるかをえらべるよ。',
    'bio-digestion': '下のボタンで、栄養分と見る所を切り替えられるよ。',
    'bio-circulation': '下のボタンで、循環と血液の向きを切り替えられるよ。',
    'bio-reflex': '下のボタンで、反応の種類と、たどる所を切り替えられるよ。',
    'bio-flower': '下のボタンで、図と部分を切り替えられるよ。',
    'bio-plants': '下のボタンで、特徴をえらべるよ。',
    'bio-animals': '下のボタンで、3 つの特徴をえらべるよ。',
    straight: 'オレンジの丸（光源）と白い丸（ついたて）は指で動かせるよ。',
    reflect: 'オレンジの丸（光源）を動かしたり、白い丸で鏡をかたむけたりできるよ。',
    'mirror-image': '白い丸で物体や見る人を動かし、像の位置を確かめよう。',
    refract: 'オレンジの丸（光源）は指で動かせるよ。下の切り替えもためそう。',
    lens: 'オレンジの丸で光源の高さを、白い丸で焦点距離を変えられるよ。',
    'lens-image': '白い丸で物体やスクリーンを左右に動かせるよ。',
    'sound-wave': '白い丸で、振幅（上下）と振動数（左右）を変えられるよ。',
    'sound-string': '白い丸で、ことじとはじく強さを動かせるよ。下の切り替えもためそう。',
    'sound-speed': '白い丸で、見る人の位置を変えられるよ。',
    'earth-quake': '右の白い丸を上下に引くと、震源からの距離を変えられるよ。',
    'ion-atom': '下のボタンで、原子の種類と、電子を失う・受けとる数を変えられるよ。',
    'ion-electrolysis': '白い丸を左右に引くと、電流を流した時間を変えられるよ。下のボタンで電源の向きも変えられるよ。向きを入れかえると、時間は 0 分にもどるよ。',
    'ion-neutral': '白い丸を左右に引くと、加える水酸化ナトリウム水溶液の量を変えられるよ。',
    'ion-battery': '白い丸を左右に引くと、時間を変えられるよ。下のボタンで金属の組も変えられるよ。',
    'weather-pressure': '白い丸を左右に引くと、おもりが板をおす力を変えられるよ。面積は下のボタンで替えよう。',
    'weather-humidity': '白い丸を左右に引くと、気温を変えられるよ。水蒸気量は下のボタンで替えよう。',
    'weather-cloud': '白い丸を上下に引くと、空気のかたまりの高さを変えられるよ。下の切り替えもためそう。',
    'weather-front': '地面の白い丸を左右に引くと、観測地点を変えられるよ。前線は下のボタンで替えよう。',
    'elec-ohm': '白い丸を左右に引くと、電源の電圧を変えられるよ。抵抗は下のボタンで替えよう。抵抗を替えると、ためした点は消えるよ。',
    'elec-circuit': '下のボタンで、つなぎ方と抵抗のならびを変えられるよ。',
    'elec-power': '白い丸を左右に引くと、電流を流す時間を変えられるよ。電熱線は下のボタンで替えよう。',
    'elec-magnet': '下のボタンで、電流の向き・磁石の向き・電流の大きさを変えられるよ。',
    'chem-equation': '下のボタンで、化学式の前の数（係数）と反応を変えられるよ。',
    'chem-mass': 'グラフの白い丸を左右に引くと、金属の質量を変えられるよ。金属を切り替えると、質量ははじめの値にもどり、ためした点も消えるよ。',
    'chem-decompose': '右上の白い丸を左右に引くと、電流を流した時間を変えられるよ。モデルの小さい丸は水素原子、大きい丸は酸素原子。',
    'chem-heat': 'グラフの白い丸を左右に引くと、時間を変えられるよ。下の切り替えで反応を変えよう。',
    'earth-volcano': '下のボタンで、マグマのねばりけと、岩石の種類を切り替えられるよ。',
    'earth-strata': '下のボタンで、粒と、見るものを切り替えられるよ。',
    'matter-density': '白い丸を左右に引くと体積が、下のボタンで物質が変えられるよ。',
    'matter-solution': '左の白い丸で砂糖の量、右の白い丸で水の量を変えられるよ。',
    'matter-solubility': '白い丸を左右に引くと、水溶液の温度を変えられるよ。',
    'matter-state': '白い丸を左右に引くと、加熱した時間を変えられるよ。',
    'force-spring': '下のボタンで、おもりの数とばねを変えられるよ。',
    'force-arrow': '矢印の先の白い丸を引くと、力の大きさと向きを変えられるよ。',
    'force-balance': '白い丸で、左右の力の大きさを変えられるよ。下の切り替えもためそう。',
  };

  function registerWorker(win) {
    if (!win || !/^https?:$/.test(win.location.protocol)) return;
    if (!win.navigator.serviceWorker) {
      win.console.warn('Service Worker は使えません。盤はそのまま使えます。'); return;
    }
    try {
      win.navigator.serviceWorker.register('./sw.js').catch(error => {
        win.console.warn('オフラインの準備ができませんでした。', error);
      });
    } catch (error) { win.console.warn('オフラインの準備ができませんでした。', error); }
  }

  function start(host) {
    if (typeof document === 'undefined' || !host) return null;
    const doc = host.ownerDocument, win = doc.defaultView;
    const all = boards.list(), ids = all.map(board => board.id);
    let view = null, connection = null, heading = null, closeExplanation = () => {};
    let embedWatch = null, embedHeight = null;
    let storage;
    try { storage = win.localStorage; } catch (_) { /* 保存できなくても、その場で使える。 */ }
    const settings = prefs.load(storage, scripts.TEACHERS.map(teacher => teacher.id), scripts.DEFAULT_TEACHER);
    let chosenTeacher = false;
    try { chosenTeacher = scripts.TEACHERS.some(t => t.id === JSON.parse(storage.getItem(prefs.KEY))?.teacher); } catch (_) { /* 初めての端末。 */ }
    const save = () => prefs.save(storage, settings);
    function setText(el, text) {
      if (typeof text !== 'string' || !text.includes('Ω')) { el.textContent = text; return; }
      el.replaceChildren();
      // HTML として解釈せず、Ω だけ専用の書体で表示する。
      text.split(/(Ω)/u).filter(Boolean).forEach(part => {
        const span = doc.createElement('span');
        if (part === 'Ω') span.className = 'unit-ohm';
        span.textContent = part; el.appendChild(span);
      });
    }
    function element(tag, className, text, parent) {
      const el = doc.createElement(tag);
      if (className) el.className = className;
      if (text !== undefined) setText(el, text);
      if (parent) parent.appendChild(el);
      return el;
    }
    function button(className, text, parent, action) {
      const el = element('button', className, text, parent); el.type = 'button';
      el.addEventListener('click', action); return el;
    }
    function updateConnection() {
      if (!connection) return;
      connection.className = 'chip' + (win.navigator.onLine ? ' online' : '');
      connection.replaceChildren();
      const dot = element('span', 'dot', undefined, connection); dot.setAttribute('aria-hidden', 'true');
      element('span', '', win.navigator.onLine ? 'オンライン' : 'オフライン（このまま使えます）', connection);
    }
    function navigate(id) {
      closeExplanation();
      const url = new URL(win.location.href);
      url.searchParams.delete('board');
      if (id) url.searchParams.set('board', id);
      try { win.history.pushState(null, '', url.href); }
      catch (error) {
        // file:// の履歴変更を制限するブラウザでも、盤への移動は続ける。
        if (win.location.protocol !== 'file:') throw error;
        win.location.href = url.href; return;
      }
      render(true);
    }
    function stopEmbed() {
      if (embedWatch) { embedWatch.disconnect(); embedWatch = null; }
      embedHeight = null;
    }
    // うめこみのとき、親のページへ盤の id と高さだけを知らせる。失敗しても盤はそのまま使える。
    function postEmbed(type, id) {
      try {
        // 枠（iframe）の高さではなく、中身（#app）の下の端を測る。中身が低くなったときも小さい値が届く。
        const rect = typeof host.getBoundingClientRect === 'function' ? host.getBoundingClientRect() : null;
        const height = Math.ceil(rect && Number.isFinite(rect.bottom) ? rect.bottom + (win.scrollY || 0) : doc.documentElement.scrollHeight);
        if (type === 'size' && height === embedHeight) return;
        embedHeight = height;
        // 送るのは盤の id と高さだけなので、送り先はしぼらない。ほかの中身を足すときは、送り先をしぼる。
        win.parent.postMessage(entry.embedMessage(type, id, height), '*');
      } catch (_) { /* 親へ知らせられなくても続ける。 */ }
    }
    function header(frame, board, embed) {
      const bar = element('header', 'bar', undefined, frame);
      if (board && !embed) button('back', '← ボード一覧', bar, () => navigate(null));
      heading = element(board ? 'h1' : 'div', board ? 'board-title' : 'brand', board ? board.title : 'ひかりボード', bar);
      if (board) heading.tabIndex = -1;
      const statuses = element('div', 'statuses', undefined, bar);
      connection = element('span', 'chip', undefined, statuses);
      connection.setAttribute('role', 'status');
      element('span', 'chip wait', 'AI は準備中', statuses);
      updateConnection();
    }
    function home(frame, error) {
      const main = element('section', 'home', undefined, frame);
      heading = element('h1', 'hero', 'つまずいたら、', main); heading.tabIndex = -1;
      element('span', 'mark', '動かして確かめよう。', heading);
      element('p', 'lead', '盤の上の部品を指で動かすと、図や値がその場で変わります。', main);
      if (error) element('p', 'notice', '指定された盤が見つかりませんでした', main).setAttribute('role', 'status');
      boards.units().forEach(unit => {
        const list = element('section', 'list', undefined, main);
        element('h2', '', unit.title + ' ― ボードをえらぶ', list);
        all.filter(board => board.unit === unit.id).forEach(board => {
          const row = button('row', undefined, list, () => navigate(board.id));
          element('span', 'name', board.title, row);
          element('span', 'question', board.question, row);
          element('span', 'arrow', '→', row).setAttribute('aria-hidden', 'true');
        });
      });
      element('p', 'foot', '一度開けば、通信がなくても使えます。', main);
      element('p', 'foot', credit, main);
    }
    function openBoard(frame, board) {
      const unit = boards.units().find(unit => unit.id === all.find(item => item.id === board.id).unit);
      const { scripts, voiceData } = content[unit.id];
      if (!chosenTeacher) settings.teacher = unit.teacher;
      const completed = new Set(), promptNodes = new Map(), controlNodes = new Map();
      const steps = scripts.BOARDS[board.id];
      let mode = scene.validateScene(board.scene).length ? 'invalid' : 'start';
      let timeline, stepIndex = 0, elapsed = 0, lastTime = 0, paused = false, frameId = null;
      let voiceDone = true, voiceEndTime = 0, playVersion = 0, prepareVersion = 0, disposed = false;
      let preparation = 'idle', preparedTeacher = null, pendingPreparation = null;
      let soundVersion = 0, soundWaiting = false;
      let readoutKey = null, invalidScene = mode === 'invalid';
      let historyTeacher = null;
      let controlResult = null, controlHint = null, controlLive = null, controlRing = null, controlPointStep = null, hintTimer = null;
      const reduced = !!win.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      const now = () => win.performance.now();
      const player = voice.createPlayer({
        createAudio: () => new win.Audio(),
        fetchClip: async url => {
          const response = await win.fetch(url);
          if (!response.ok) throw new Error('音声を読みこめません');
          return win.URL.createObjectURL(await response.blob());
        },
        setTimer: (callback, delay) => win.setTimeout(callback, delay),
        clearTimer: id => win.clearTimeout(id), now,
        revoke: url => win.URL.revokeObjectURL(url),
        onProblem: problem => problemNotice(problem),
      });
      const learn = element('div', 'learn', undefined, frame);
      const paper = element('section', 'board', undefined, learn);
      const boardHeading = element('h2', 'board-heading', undefined, paper);
      element('span', '', board.heading, boardHeading);
      const speech = element('div', 'speech', undefined, paper); speech.setAttribute('aria-live', 'polite');
      const face = element('img', '', undefined, speech); face.width = 48; face.height = 48;
      const speechText = element('p', '', '', speech);
      const stage = element('div', 'board-stage', undefined, paper);
      if (board.id === 'sound-speed') element('p', 'legend', '点線（‥‥）＝ 光（すぐに届く）／ 破線（－ －）＝ 音の波', paper);
      const cap = element('div', 'cap', undefined, paper);
      const readout = element('div', 'readout', undefined, cap);
      const instruction = element('span', '', instructions[board.id], cap);
      const notes = element('div', 'notes', undefined, cap); notes.setAttribute('role', 'status');
      const controls = element('div', 'controls', undefined, paper);
      controls.hidden = true; controls.setAttribute('role', 'group');
      const message = element('div', 'voice-message', '', paper); message.setAttribute('role', 'status'); message.hidden = true;
      const transport = element('div', 'explain-controls', undefined, paper);
      const back = button('btn', '◀ もどる', transport, () => enterStep(explain.backTarget(stepIndex)));
      const play = button('btn main', '⏸ 止める', transport, () => setPaused(!paused));
      button('btn', '次へ ▶', transport, next);
      const dots = element('span', 'dots', undefined, transport); dots.setAttribute('aria-hidden', 'true');
      const dotNodes = steps.map(() => element('i', '', undefined, dots));
      const speed = element('span', 'speed', undefined, transport); speed.setAttribute('role', 'group'); speed.setAttribute('aria-label', '速さ');
      element('span', '', '速さ', speed);
      const slower = button('btn', '−', speed, () => changeRate(-1)); slower.setAttribute('aria-label', 'おそくする');
      const rateText = element('b', '', '', speed);
      const faster = button('btn', '＋', speed, () => changeRate(1)); faster.setAttribute('aria-label', 'はやくする');
      const sound = button('btn', '', transport, toggleSound);
      button('btn', '先生をかえる', transport, restart);
      button('btn', 'とばして自分で動かす', transport, explore);
      const panel = element('aside', 'panel', undefined, learn); panel.setAttribute('aria-label', '先生の案内とためしてみよう');
      const history = element('div', 'explain-history', undefined, panel);
      element('h2', 'crumb', 'ここまでの説明', history);
      const lines = element('ol', 'talk', undefined, history);
      const after = element('div', 'after', undefined, panel);
      element('h2', 'crumb', 'ためしてみよう', after);
      const prompts = element('ul', 'prompts', undefined, after); prompts.setAttribute('aria-live', 'polite');
      board.prompts.forEach(prompt => {
        const row = element('li', 'try', undefined, prompts);
        const check = element('span', 'box', '□', row);
        const text = element('span', '', prompt.text, row);
        promptNodes.set(prompt.id, { row, check, text });
      });
      element('div', 'ask', '先生への質問は準備中です（今は使えません）', after);
      button('reset', 'はじめの配置にもどす', after, () => {
        const initial = boards.get(board.id).scene;
        view.setScene(board.id === 'chem-mass' ? scene.setOption(initial, 'metal', board.scene?.options?.metal) : initial);
      });
      const replay = button('btn replay', '▶ もう一度、説明を見る', panel, restart);
      const startScreen = element('div', 'start', undefined, paper);
      element('p', '', 'だれに教えてもらう？', startScreen);
      const pick = element('div', 'pick', undefined, startScreen);
      pick.setAttribute('role', 'radiogroup'); pick.setAttribute('aria-label', '教えてもらう先生');
      const teacherNodes = scripts.TEACHERS.map((teacher, index) => {
        const choice = button('', undefined, pick, () => chooseTeacher(teacher.id));
        choice.setAttribute('role', 'radio');
        const img = element('img', '', undefined, choice); img.src = teacher.image; img.alt = ''; img.width = 64; img.height = 64;
        element('span', '', teacher.name, choice); element('small', '', teacher.tone, choice);
        choice.addEventListener('keydown', event => {
          const offset = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -3, ArrowDown: 3 }[event.key];
          if (offset === undefined && !['Home', 'End'].includes(event.key)) return;
          event.preventDefault();
          const next = event.key === 'Home' ? 0 : event.key === 'End' ? 5 : (index + offset + 6) % 6;
          chooseTeacher(scripts.TEACHERS[next].id); teacherNodes[next].focus();
        });
        return choice;
      });
      const chosen = element('p', '', '', startScreen);
      const withVoice = button('btn', '🔊 音声ありで見る', startScreen, () => begin(true));
      const withoutVoice = button('btn', '音声なしで見る', startScreen, () => begin(false));
      button('start-skip', '説明をとばして、すぐ動かす', startScreen, explore);
      element('p', 'start-note', credit, startScreen);

      function clips() { return voiceData.CLIPS[board.id][settings.teacher]; }
      function stepSeconds(index) {
        return explain.clipSeconds(clips()[index][1], Array.from(steps[index].lines[settings.teacher]).length);
      }
      function buildTimeline(preserve = false) {
        const old = timeline?.steps[stepIndex]?.drawDuration || 0;
        const fraction = old ? Math.min(1, elapsed / old) : 0, rest = Math.max(0, elapsed - old);
        // 時計は1倍の時間を持ち、速さを掛けた経過を足す。速さを変えても進み具合は変わらない。
        timeline = explain.buildTimeline(steps, board.scene, scene.trace(board.scene), scene.handles(board.scene), {
          rate: 1, ...(settings.voice ? { clipSeconds: steps.map((_, index) => stepSeconds(index)) } :
            { readMs: steps.map(step => explain.readMs(step.lines[settings.teacher])) }),
        });
        if (reduced) {
          let total = 0;
          timeline.steps.forEach((step, index) => {
            const voiceDuration = step.duration - config.explain.gapMs;
            step.parts.forEach((part, index) => { part.start = index; part.duration = 1; });
            step.drawDuration = step.parts.length;
            step.duration = Math.max(step.drawDuration, settings.voice ? voiceDuration : explain.readMs(steps[index].lines[settings.teacher])) + config.explain.gapMs;
            step.start = total; total += step.duration;
          });
          timeline.total = total;
        }
        if (preserve) {
          const next = timeline.steps[stepIndex].drawDuration * fraction + rest;
          voiceEndTime += next - elapsed; elapsed = next;
        }
      }
      function syncTime() {
        const time = now();
        if (mode === 'explain' && !paused) elapsed += Math.max(0, time - lastTime) * settings.rate;
        lastTime = time;
      }
      function cancelSoundWait() { soundVersion++; soundWaiting = false; }
      function stopVoice() { cancelSoundWait(); playVersion++; player.stop(); voiceDone = true; voiceEndTime = elapsed; }
      function stopFrame() { if (frameId !== null) win.cancelAnimationFrame(frameId); frameId = null; }
      function schedule() {
        if (!disposed && mode === 'explain' && !paused && frameId === null) frameId = win.requestAnimationFrame(tick);
      }
      function updateDrawing(hidePen = false) {
        updateControlPoint();
        const state = { ...explain.stateAt(timeline, stepIndex, elapsed), paused, hidePen, controlsVisible: !controls.hidden };
        view.setState(state);
        return state;
      }
      function tick() {
        frameId = null;
        if (disposed || mode !== 'explain' || paused) return;
        syncTime();
        const state = updateDrawing();
        const reading = settings.voice ? 0 : explain.readMs(steps[stepIndex].lines[settings.teacher]);
        if (state.stepDone && voiceDone && elapsed >= Math.max(timeline.steps[stepIndex].drawDuration, voiceEndTime, reading) + config.explain.gapMs) {
          if (stepIndex + 1 === steps.length) explore(); else enterStep(stepIndex + 1);
        }
        schedule();
      }
      function playStep() {
        stopVoice();
        if (!settings.voice) { voiceEndTime = 0; return; }
        voiceDone = false;
        const version = playVersion;
        player.play(stepIndex, stepSeconds(stepIndex), settings.rate, () => {
          if (disposed || mode !== 'explain' || version !== playVersion) return;
          syncTime(); voiceDone = true; voiceEndTime = elapsed;
        });
        if (paused) player.pause();
      }
      function updateButtons() {
        back.disabled = stepIndex === 0;
        play.textContent = paused ? '▶ 再生' : '⏸ 止める';
        rateText.textContent = settings.rate + ' 倍';
        slower.disabled = settings.rate === voice.RATES[0]; faster.disabled = settings.rate === voice.RATES[voice.RATES.length - 1];
        sound.textContent = soundWaiting ? '🔊 準備中…' : settings.voice ? '🔊 音声オン' : '🔇 音声オフ';
        sound.disabled = soundWaiting; sound.setAttribute('aria-pressed', String(settings.voice));
        withVoice.className = 'btn' + (settings.voice ? ' main' : '');
        withoutVoice.className = 'btn' + (settings.voice ? '' : ' main');
        withVoice.disabled = preparation === 'loading';
        withVoice.textContent = preparation === 'loading' ? '🔊 準備中…' : '🔊 音声ありで見る';
      }
      function updateMode() {
        paper.className = 'board' + (mode === 'start' ? ' choosing' : '');
        startScreen.hidden = mode !== 'start'; speech.hidden = mode === 'invalid';
        transport.hidden = mode !== 'explain'; history.hidden = mode !== 'explain';
        after.hidden = mode !== 'explore' && mode !== 'invalid'; replay.hidden = mode !== 'explore';
        instruction.hidden = mode !== 'explore'; notes.hidden = mode !== 'explore';
        updateControls(); updateControlPoint();
        updateReadoutVisibility();
        updateButtons();
      }
      function showWords() {
        const teacher = scripts.TEACHERS.find(teacher => teacher.id === settings.teacher);
        face.src = teacher.image; face.alt = teacher.name;
        const words = steps[stepIndex].lines[settings.teacher];
        const sentence = element('span', 'sentence');
        let end = 0;
        for (const match of words.matchAll(/「([^「」]*)」/g)) {
          element('span', '', words.slice(end, match.index) + '「', sentence);
          element('mark', 'term', match[1], sentence);
          element('span', '', '」', sentence);
          end = match.index + match[0].length;
        }
        element('span', '', words.slice(end), sentence);
        speechText.replaceChildren(sentence);
        if (historyTeacher !== settings.teacher) { lines.replaceChildren(); historyTeacher = settings.teacher; }
        while (lines.children.length > stepIndex + 1) lines.children[lines.children.length - 1].remove();
        for (let index = lines.children.length; index <= stepIndex; index++) {
          element('li', '', steps[index].lines[settings.teacher], lines);
        }
        Array.from(lines.children).forEach((line, index) => { line.className = index === stepIndex ? 'current' : ''; });
        dotNodes.forEach((dot, index) => { dot.className = index < stepIndex ? 'done' : index === stepIndex ? 'now' : ''; });
        updateReadoutVisibility();
      }
      function enterStep(index) {
        if (mode !== 'explain') return;
        stopVoice(); stepIndex = index; elapsed = 0; voiceEndTime = 0; lastTime = now();
        showWords(); updateButtons(); updateDrawing(paused);
        if (preparation === 'ready') playStep(); else voiceDone = !settings.voice;
        schedule();
      }
      function problemNotice(problem) {
        if (disposed || mode !== 'explain') return;
        syncTime(); stopVoice(); settings.voice = false; save();
        buildTimeline(true);
        message.textContent = problem === 'blocked' ? 'この画面では音を出せませんでした。文字だけで続けます。' :
          '音声を読みこめませんでした。文字だけで続けます。';
        message.hidden = false; updateButtons();
      }
      function prepare() {
        const version = ++prepareVersion, soundRequest = soundVersion, teacher = settings.teacher;
        preparation = 'loading'; preparedTeacher = teacher; updateButtons();
        pendingPreparation = player.prepare(clips().map(clip => voiceData.BASE + clip[0])).then(result => {
          if (disposed || version !== prepareVersion || teacher !== settings.teacher) return false;
          // 準備の結果は同じ盤・先生で共有し、古い操作から画面は更新しない。
          preparation = result.ok ? 'ready' : 'failed';
          if (soundRequest === soundVersion) updateButtons();
          return result.ok;
        });
        return pendingPreparation;
      }
      function chooseTeacher(id) {
        if (mode !== 'start') return;
        const changed = settings.teacher !== id;
        if (changed) cancelSoundWait();
        settings.teacher = id; chosenTeacher = true; save();
        const teacher = scripts.TEACHERS.find(teacher => teacher.id === id);
        teacherNodes.forEach((choice, index) => {
          const checked = scripts.TEACHERS[index].id === id;
          choice.setAttribute('aria-checked', String(checked)); choice.tabIndex = checked ? 0 : -1;
        });
        chosen.textContent = teacher.name + 'が、描きながら説明するよ。';
        showWords();
        if (changed || preparation === 'idle' || preparedTeacher !== id) prepare();
      }
      function begin(useVoice) {
        if (mode !== 'start' || (useVoice && preparation === 'loading')) return;
        settings.voice = useVoice; save(); message.hidden = true;
        mode = 'explain'; paused = false; stepIndex = 0; elapsed = 0;
        buildTimeline(); updateMode();
        // 音声なしでも開始画面で始めた準備は続ける。再生はこのクリックの中で行う。
        enterStep(0);
        if (useVoice && preparation !== 'ready') problemNotice('load');
        play.focus({ preventScroll: true });
      }
      function setPaused(value) {
        if (mode !== 'explain') return;
        syncTime(); paused = value;
        if (paused) { cancelSoundWait(); stopFrame(); player.pause(); } else { lastTime = now(); player.resume(); schedule(); }
        updateDrawing();
        updateButtons();
      }
      function changeRate(direction) {
        syncTime(); settings.rate = voice.stepRate(settings.rate, direction); save();
        player.setRate(settings.rate); updateButtons();
      }
      function toggleSound() {
        if (mode !== 'explain' || soundWaiting) return;
        syncTime(); stopVoice();
        if (settings.voice) {
          settings.voice = false; save(); buildTimeline(true); updateButtons(); return;
        }
        message.hidden = true;
        if (preparation === 'ready') {
          settings.voice = true; save(); buildTimeline(true); updateButtons(); playStep(); return;
        }
        if (preparation === 'failed') { problemNotice('load'); return; }
        const pending = preparation === 'loading' ? pendingPreparation : prepare(), version = soundVersion;
        soundWaiting = true; updateButtons();
        pending.then(ok => {
          if (disposed || mode !== 'explain' || version !== soundVersion) return;
          soundWaiting = false;
          if (ok) updateButtons(); else problemNotice('load');
        });
      }
      function next() {
        if (mode !== 'explain') return;
        syncTime();
        const target = explain.nextTarget(stepIndex, elapsed >= timeline.steps[stepIndex].drawDuration, steps.length);
        stopVoice();
        updateButtons();
        if (target.action === 'end') explore();
        else if (target.action === 'go') enterStep(target.stepIndex);
        else {
          elapsed = timeline.steps[stepIndex].drawDuration; voiceEndTime = elapsed;
          updateDrawing();
        }
      }
      function explore() {
        if (disposed || mode === 'invalid') return;
        stopFrame(); stopVoice(); mode = 'explore'; stepIndex = steps.length - 1;
        showWords(); updateMode(); view.setState(null); replay.focus({ preventScroll: true });
      }
      function restart() {
        stopFrame(); stopVoice(); prepareVersion++; player.release(); preparation = 'idle';
        mode = 'start'; paused = false; stepIndex = 0; elapsed = 0; message.hidden = true;
        // 向き・物質も初期配置に戻してから時間割を作り直す。
        board.scene = boards.get(board.id).scene;
        if (scene.validateScene(board.scene).length) mode = 'invalid';
        if (mode === 'start') { buildTimeline(); view.setState({ ...explain.finalState(timeline), hidePen: true }); chooseTeacher(settings.teacher); }
        else view.setState(null);
        updateMode();
        if (mode === 'start') teacherNodes[scripts.TEACHERS.findIndex(teacher => teacher.id === settings.teacher)].focus();
      }
      const visibility = () => { if (doc.hidden && mode === 'explain') setPaused(true); };
      doc.addEventListener('visibilitychange', visibility);
      closeExplanation = () => {
        if (disposed) return;
        clearControlHint();
        disposed = true; stopFrame(); stopVoice(); prepareVersion++; player.release();
        doc.removeEventListener('visibilitychange', visibility);
      };
      function updateReadoutVisibility() {
        const angleStep = steps.findIndex(step => step.draw.some(token => token.startsWith('angle:')));
        const labelStep = steps.findIndex(step => step.draw.some(token => token.startsWith('label:') || token === 'distance'));
        const forceToken = { 'space-sun': 'label:time', 'space-stars': 'label:south', 'space-moon': 'label:phase', 'space-venus': 'label:position', 'motion-compose': 'el:force-a', 'motion-slope': 'label:parallel', 'motion-work': 'label:force', 'motion-energy': 'label:height', 'ion-atom': 'label:counts', 'ion-electrolysis': 'label:result', 'ion-neutral': 'label:remain', 'ion-battery': 'label:poles', 'weather-pressure': 'label:pressure', 'weather-humidity': 'label:humidity', 'weather-cloud': 'label:temp', 'weather-front': 'label:station', 'elec-ohm': 'el:ammeter', 'elec-circuit': 'label:current', 'elec-power': 'label:power', 'elec-magnet': 'label:field', 'chem-equation': 'table', 'chem-mass': 'label:masses', 'chem-decompose': 'gas:hydrogen', 'chem-heat': 'el:thermometer', 'earth-quake': 'graph-point', 'matter-density': 'el:scale', 'matter-solution': 'label:formula', 'matter-solubility': 'graph-point', 'matter-state': 'graph-point', 'force-spring': 'label:force', 'force-arrow': 'magnitude', 'force-balance': 'label:state' }[board.id];
        const first = (board.id.startsWith('bio-') || board.id.startsWith('life-') || board.id.startsWith('eco-')) ? steps.length - 2 : forceToken ? steps.findIndex(step => step.draw.includes(forceToken)) :
          angleStep >= 0 ? angleStep : labelStep >= 0 ? labelStep : steps.length - 1;
        const hidden = invalidScene || mode === 'start' || (mode === 'explain' && stepIndex < first);
        if (readout.hidden !== hidden) readout.hidden = hidden;
      }
      // 初回も操作・サイズ変更のたびも、表示や判定に先立って検査する。
      function validate(current) {
        const errors = scene.validateScene(current);
        invalidScene = errors.length > 0; updateReadoutVisibility();
        if (errors.length) {
          readout.replaceChildren(); readoutKey = null; notes.replaceChildren();
          controls.hidden = true; controls.replaceChildren(); controlNodes.clear();
          controls.className = 'controls'; controlResult = null;
          clearControlHint(); controlHint = null; controlLive = null; controlRing = null; controlPointStep = null;
        }
        return errors;
      }
      function update(result) {
        const values = boards.readout(board.id, result.measures, board.scene);
        const key = JSON.stringify(values);
        if (readoutKey !== key) {
          readout.replaceChildren();
          values.forEach((item, index) => {
            const row = element('span', board.id === 'force-balance' && index === 2 ?
              (result.measures.state === 'balanced' ? 'balanced' : 'out') : item.tone, undefined, readout);
            viewMath.pictureTextChunks(item.text).forEach((chunk, i) => {
              if (i) element('wbr', '', undefined, row);
              element('span', 'picture-phrase', chunk, row);
            });
          });
          readoutKey = key;
        }
        const visibleNotes = result.notes.filter(note => !values.some(item => item.text === note));
        if (notes.textContent !== visibleNotes.join('')) {
          notes.replaceChildren(); visibleNotes.forEach(note => element('p', '', note, notes));
        }
        controlResult = result; updateControls();
        if (mode !== 'explore' && mode !== 'invalid') return;
        board.prompts.forEach(prompt => {
          if (completed.has(prompt.id) || !boards.checkPrompt(prompt, result.measures, board.scene)) return;
          completed.add(prompt.id);
          const item = promptNodes.get(prompt.id);
          item.row.classList.add('done'); item.check.textContent = '✓'; setText(item.text, prompt.text + ' できた！');
        });
      }
      function clearControlHint() {
        if (hintTimer !== null) win.clearTimeout(hintTimer);
        hintTimer = null;
        if (controlHint) controlHint.className = 'controls-hint';
        if (controlLive) controlLive.textContent = '';
      }
      function remindControls() {
        if (!controlHint || hintTimer !== null) return;
        controlHint.className = 'controls-hint attention';
        controlLive.textContent = '説明がおわると押せるよ';
        hintTimer = win.setTimeout(clearControlHint, 1000);
      }
      function updateControlPoint() {
        const pointStep = mode === 'explain' && !controls.hidden && steps[stepIndex].draw.includes('point:controls') ? stepIndex : null;
        if (pointStep === controlPointStep) return;
        if (controlRing) { controlRing.remove(); controlRing = null; }
        controlPointStep = pointStep;
        if (pointStep !== null) {
          // 同じ指示が続いても、手ごとに光り始める。
          controlRing = element('span', 'controls-ring', undefined, controls);
          controlRing.setAttribute('aria-hidden', 'true');
        }
      }
      function updateControls() {
        if (invalidScene || !controlResult) return;
        const rawControls = board.controls;
        const currentControls = (Array.isArray(rawControls) ? rawControls : []).filter(control =>
          control && Array.isArray(control.choices)).map(control => ({ ...control,
          choices: control.choices.filter(choice => choice && typeof choice === 'object'),
        })).filter(control => control.choices.length);
        const locked = mode === 'explain';
        controls.hidden = !currentControls.length;
        if (mode === 'start') controls.hidden = true;
        controls.className = 'controls' + (locked ? ' look' : '');
        controls.setAttribute('aria-label', locked ? '切り替え（説明がおわると押せます）' : '切り替え');
        if (!controlNodes.size) currentControls.forEach(control => {
          const group = element('div', 'seg', undefined, controls);
          group.setAttribute('role', 'group');
          group.setAttribute('aria-label', control.label || { direction: '光の進む向き', medium: '物質', thickness: '弦の太さ', tension: '弦の張り',
            weights: 'おもりの数', spring: 'ばね', line: '2 つの力' }[control.key]);
          if (control.label) {
            controlNodes.set(control.key + ':group', group);
            controlNodes.set(control.key + ':label', element('span', 'seg-name', group.getAttribute('aria-label'), group));
          }
          if ((board.id.startsWith('bio-') || board.id.startsWith('life-') || board.id.startsWith('eco-'))) {
            const reason = element('span', 'seg-reason', '', group);
            reason.id = board.id + '-' + control.key + '-reason';
            controlNodes.set(control.key + ':reason', reason);
          }
          control.choices.forEach((choice, index) => {
            const el = button('', choice.label, group, () => {
              if (mode === 'explain') { remindControls(); return; }
              view.setScene(scene.setOption(board.scene, control.key, choice.value));
            });
            el.addEventListener('keydown', event => {
              if (mode !== 'explain' || !['Enter', ' '].includes(event.key)) return;
              event.preventDefault(); remindControls();
            });
            controlNodes.set(control.key + ':choice:' + index, el);
          });
        });
        if (currentControls.length && !controlHint) {
          controlHint = element('p', 'controls-hint', '説明がおわると押せるよ', controls);
          controlLive = element('span', 'controls-live', '', controls);
          controlLive.setAttribute('aria-live', 'polite');
        }
        if (controlHint) controlHint.hidden = !locked || controls.hidden;
        if (!locked) clearControlHint();
        currentControls.forEach(control => {
          const name = controlNodes.get(control.key + ':label');
          if (name && name.textContent !== control.label) {
            setText(name, control.label); controlNodes.get(control.key + ':group').setAttribute('aria-label', control.label);
          }
          const reason = controlNodes.get(control.key + ':reason');
          if (reason) { reason.textContent = control.reason; reason.hidden = !control.reason; }
          control.choices.forEach((choice, index) => {
          const el = controlNodes.get(control.key + ':choice:' + index);
          const selectedValue = board.id === 'bio-reflex' && control.key === 'spot' ? controlResult.measures.spot : board.scene.options?.[control.key];
          const selected = selectedValue === choice.value;
          setText(el, (control.label && selected ? '✓ ' : '') + choice.label);
          el.setAttribute('aria-pressed', String(selected));
          el.disabled = !locked && (control.enabled === false || choice.enabled === false);
          if (locked) el.setAttribute('aria-disabled', 'true');
          else el.removeAttribute('aria-disabled');
          if (reason && control.reason) el.setAttribute('aria-describedby', reason.id);
          else el.removeAttribute('aria-describedby');
        }); });
      }
      if (mode === 'start') buildTimeline();
      view = boardView.create(stage, board, update, validate, mode === 'start' ? explain.finalState(timeline) : null);
      updateMode();
      if (mode === 'start') chooseTeacher(settings.teacher);
    }
    function render(focus = false) {
      closeExplanation(); stopEmbed();
      if (view) { view.destroy(); view = null; }
      host.replaceChildren();
      const parsed = entry.parseBoardParam(win.location.search, ids);
      const embed = entry.parseEmbedParam(win.location.search);
      const board = parsed.boardId ? boards.get(parsed.boardId) : null;
      const frame = element('div', embed ? 'frame embed' : 'frame', undefined, host);
      header(frame, board, embed);
      doc.title = board ? board.title + ' | ひかりボード' : 'ひかりボード';
      if (board) openBoard(frame, board);
      else if (embed) element('p', 'notice', '指定された盤が見つかりませんでした', frame).setAttribute('role', 'status');
      else home(frame, parsed.error);
      if (focus) { heading.focus({ preventScroll: true }); win.scrollTo(0, 0); }
      if (embed && win.parent && win.parent !== win) {
        const id = board ? board.id : null;
        postEmbed(board ? 'ready' : 'error', id);
        if (typeof win.ResizeObserver === 'function') {
          try {
            embedWatch = new win.ResizeObserver(() => postEmbed('size', id));
            embedWatch.observe(host);
          } catch (_) { embedWatch = null; }
        }
      }
    }
    const popstate = () => render(true);
    win.addEventListener('popstate', popstate);
    win.addEventListener('online', updateConnection);
    win.addEventListener('offline', updateConnection);
    render(); registerWorker(win);
    return { destroy() {
      closeExplanation(); stopEmbed();
      if (view) view.destroy();
      win.removeEventListener('popstate', popstate);
      win.removeEventListener('online', updateConnection);
      win.removeEventListener('offline', updateConnection);
      host.replaceChildren();
    } };
  }

  const api = { start, registerWorker };
  if (node) module.exports = api;
  else {
    root.Hikari = Object.assign(root.Hikari || {}, { app: api });
    if (typeof document !== 'undefined') {
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => start(document.getElementById('app')), { once: true });
      else start(document.getElementById('app'));
    }
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
