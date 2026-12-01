// 単元と盤の初期配置、先生の案内、ためしてみようと現在の値。
(function (root) {
  'use strict';

  const config = typeof module === 'object' && module.exports ? require('./config.js') : root.Hikari.config;
  const scene = typeof module === 'object' && module.exports ? require('./scene.js') : root.Hikari.scene;
  const force = typeof module === 'object' && module.exports ? require('./force.js') : root.Hikari.force;
  const matter = typeof module === 'object' && module.exports ? require('./matter.js') : root.Hikari.matter;
  const motion = typeof module === 'object' && module.exports ? require('./motion.js') : root.Hikari.motion;
  const space = typeof module === 'object' && module.exports ? require('./space.js') : root.Hikari.space;
  const S = config.sound;
  const elec = typeof module === 'object' && module.exports ? require('./elec.js') : root.Hikari.elec;
  const ion = typeof module === 'object' && module.exports ? require('./ion.js') : root.Hikari.ion;
  const weather = typeof module === 'object' && module.exports ? require('./weather.js') : root.Hikari.weather;
  const chem = typeof module === 'object' && module.exports ? require('./chem.js') : root.Hikari.chem;
  const picture = typeof module === 'object' && module.exports ? require('./picture.js') : root.Hikari.picture;
  const UNITS = [
    { id: 'light', title: '中 1 光の世界', teacher: 'E',
      boards: ['straight', 'reflect', 'mirror-image', 'refract', 'lens', 'lens-image'] },
    { id: 'sound', title: '中 1 音の世界', teacher: 'E', boards: ['sound-wave', 'sound-string', 'sound-speed'] },
    { id: 'force', title: '中 1 力の世界', teacher: 'E', boards: ['force-spring', 'force-arrow', 'force-balance'] },
    { id: 'bio1', title: '中 1 生物の観察と分類', teacher: 'E', boards: ['bio-flower', 'bio-plants', 'bio-animals'] },
    { id: 'matter1', title: '中 1 身のまわりの物質', teacher: 'E', boards: ['matter-density', 'matter-solution', 'matter-solubility', 'matter-state'] },
    { id: 'earth1', title: '中 1 大地の成り立ちと変化', teacher: 'E', boards: ['earth-quake', 'earth-volcano', 'earth-strata'] },
    { id: 'chem2', title: '中 2 化学変化と原子・分子', teacher: 'E', boards: ['chem-equation', 'chem-mass', 'chem-decompose', 'chem-heat'] },
    { id: 'elec2', title: '中 2 電流とその利用', teacher: 'E', boards: ['elec-ohm', 'elec-circuit', 'elec-power', 'elec-magnet'] },
    { id: 'weather2', title: '中 2 気象とそのはたらき', teacher: 'E', boards: ['weather-pressure', 'weather-humidity', 'weather-cloud', 'weather-front'] },
    { id: 'bio2', title: '中 2 生物の体のつくりとはたらき', teacher: 'E', boards: ['bio-photosynthesis', 'bio-digestion', 'bio-circulation', 'bio-reflex'] },
    { id: 'ion3', title: '中 3 化学変化とイオン', teacher: 'E', boards: ['ion-atom', 'ion-electrolysis', 'ion-neutral', 'ion-battery'] },
    { id: 'life3', title: '中 3 生命の連続性', teacher: 'E', boards: ['life-division', 'life-reproduction', 'life-heredity', 'life-generations'] },
    { id: 'motion3', title: '中 3 運動とエネルギー', teacher: 'E', boards: ['motion-compose', 'motion-slope', 'motion-work', 'motion-energy'] },
    { id: 'space3', title: '中 3 地球と宇宙', teacher: 'E', boards: ['space-sun', 'space-stars', 'space-moon', 'space-venus'] },
    { id: 'eco3', title: '中 3 自然と人間', teacher: 'E', boards: ['eco-pyramid', 'eco-carbon'] },
  ];

  function record(value) { return value !== null && typeof value === 'object' && !Array.isArray(value); }

  function prompt(id, text, measure, op, value, tol) {
    const when = { measure, op, value };
    if (tol !== undefined) when.tol = tol;
    return { id, text, when };
  }

  const data = [
    {
      id: 'space-sun', title: '太陽の動きと季節', question: '夏と冬で、太陽の通り道はどうちがう？', heading: '季節ごとの太陽の通り道をくらべよう',
      intro: '透明半球の上に、太陽の 1 日の通り道をかきます。季節を切り替えて、通り道と南中高度をくらべましょう。',
      scene: { id: 'space-sun-basic', kind: 'space-sun', elements: [{ id: 'sun', type: 'sun', hour: 12 }], options: { season: 'spring' } },
      controls: [{ key: 'season', label: '季節', choices: Object.entries(config.space.seasons).map(([value, data]) => ({ value, label: data[0] })) }],
      prompts: [prompt('space-sun-1', '夏至にして、南中高度が 78.4° になるのをたしかめよう。', 'season', 'is', 'summer'),
        prompt('space-sun-2', '冬至にして、南中高度が 31.6° で、日の出が真東より南寄りになるのをたしかめよう。', 'season', 'is', 'winter'),
        { id: 'space-sun-3', text: '春分で時刻を 18 時にして、太陽が真西にしずむのをたしかめよう。', when: { all: [{ measure: 'season', op: 'is', value: 'spring' }, { measure: 'hour', op: 'is', value: 18 }] } }],
    },
    {
      id: 'space-stars', title: '星の動き', question: '同じ時刻に見える星座は、なぜ季節で変わる？', heading: '地球の位置と見える星座の関係をしらべよう',
      intro: '地球は、太陽のまわりを 1 年で 1 回まわります。地球の位置と見る時刻を変えて、南に見える星座をしらべましょう。',
      scene: { id: 'space-stars-basic', kind: 'space-stars', elements: [{ id: 'earth', type: 'earth', month: 6 }], options: { time: 'midnight' } },
      controls: [{ key: 'time', label: '見る時刻', choices: Object.entries(config.space.times).map(([value, data]) => ({ value, label: data[0] })) }],
      prompts: [{ id: 'space-stars-1', text: '地球を 12 月の位置に動かして、真夜中に南に見える星座をオリオン座にしよう。', when: { all: [{ measure: 'month', op: 'is', value: 12 }, { measure: 'time', op: 'is', value: 'midnight' }] } },
        prompt('space-stars-2', '地球を 9 月の位置に動かして、しし座が太陽の方向にあって見えなくなるのをたしかめよう。', 'month', 'is', 9),
        { id: 'space-stars-3', text: '6 月のまま、見る時刻を「夕方」にして、南に見える星座がしし座になるのをたしかめよう。', when: { all: [{ measure: 'month', op: 'is', value: 6 }, { measure: 'time', op: 'is', value: 'evening' }] } }],
    },
    {
      id: 'space-moon', title: '月の満ち欠け', question: '月の形は、なぜ変わって見える？', heading: '月の位置と見える形の関係をしらべよう',
      intro: '月は、太陽の光が当たっている半分だけが光っています。月の位置を変えて、地球から見える形をしらべましょう。',
      scene: { id: 'space-moon-basic', kind: 'space-moon', elements: [{ id: 'moon', type: 'moon', position: 2 }] }, controls: [],
      prompts: [prompt('space-moon-1', '月を地球の右（太陽と反対の側）に動かして、満月にしよう。', 'position', 'is', 4),
        prompt('space-moon-2', '月を地球の上に動かして、左半分が光る下弦の月にしよう。', 'position', 'is', 6),
        prompt('space-moon-3', '月を地球の左（太陽の側）に動かして、新月（見えない）になるのをたしかめよう。', 'position', 'is', 0)],
    },
    {
      id: 'space-venus', title: '金星の見え方', question: '金星は、なぜ真夜中に見えない？', heading: '金星の位置と見える形・時をしらべよう',
      intro: '金星は、地球より内がわを回っています。金星の位置を変えて、地球から見える形・大きさ・見える時をしらべましょう。',
      scene: { id: 'space-venus-basic', kind: 'space-venus', elements: [{ id: 'venus', type: 'venus', position: 2 }] }, controls: [],
      prompts: [{ id: 'space-venus-1', text: '金星を 1 つ（30°）地球に近づけて、「大きく欠けた形・大きい」にしよう。', when: { any: [{ measure: 'position', op: 'is', value: 1 }, { measure: 'position', op: 'is', value: 11 }] } },
        prompt('space-venus-2', '金星を太陽の右がわに動かして、「明け方、東の空」に見えるようにしよう。', 'when', 'is', '明け方、東の空'),
        prompt('space-venus-3', '金星を太陽の向こうがわ（地球からいちばん遠い位置）に動かして、「見えない」になるのをたしかめよう。', 'position', 'is', 6)],
    },
    {
      id: 'straight', title: '直進', heading: '光の道をたどろう',
      question: '光はどう進む？ 影はなぜできる？',
      intro: '光源から出た光は、まっすぐ進みます。ついたてや光源を動かして、光がさえぎられる範囲を見てみましょう。',
      scene: { id: 'straight-basic', kind: 'straight', elements: [
        { id: 'src', type: 'source', x: 80, y: 210 },
        { id: 'blocker', type: 'blocker', x: 280, y: 210, height: 60 },
        { id: 'screen', type: 'screen', x: 550, y: 210, height: 380 },
      ] },
      prompts: [
        prompt('shadow-large', 'ついたてを光源に近づけて、影を大きくしてみよう。', 'shadowSize', 'gte', 200),
        prompt('shadow-small', 'ついたてをスクリーンに近づけて、影を小さくしてみよう。', 'shadowSize', 'lte', 100),
      ], controls: [],
    },
    {
      id: 'reflect', title: '反射', heading: 'はね返る角度をくらべよう',
      question: '鏡ではね返る光のきまりは？',
      intro: '鏡に垂直な線を「法線」といいます。光源や鏡の傾きを変えて、法線から測る2つの角度をくらべましょう。',
      scene: { id: 'reflect-basic', kind: 'reflect', elements: [
        { id: 'src', type: 'source', x: 170, y: 100 },
        { id: 'mirror', type: 'mirror', x: 300, y: 270, length: 360, tiltDeg: 0 },
      ] },
      prompts: [
        prompt('angle-sixty', '入射角を60°にして、反射角を見てみよう。', 'incidenceDeg', 'near', 60, config.angleTolerance),
        prompt('angle-zero', '光を鏡に垂直に当てて、来た道を戻してみよう。', 'incidenceDeg', 'near', 0, config.angleTolerance),
      ], controls: [],
    },
    {
      id: 'mirror-image', title: '鏡の像', heading: '鏡の奥に見える位置をさがそう',
      question: '鏡の奥に見えるものは、どこにある？',
      intro: '目に届く光を鏡の奥へまっすぐのばすと、像の位置がわかります。物体や見る人を動かして、鏡からの距離をくらべましょう。',
      scene: { id: 'mirror-image-basic', kind: 'mirror-image', elements: [
        { id: 'object', type: 'object', x: 140, y: 180, height: 40 },
        { id: 'eye', type: 'eye', x: 120, y: 290 },
        { id: 'mirror', type: 'mirror', x: 340, y: 210, length: 380, tiltDeg: 90 },
      ] },
      prompts: [
        prompt('object-near', '物体を鏡に近づけて、像も近づくか見てみよう。', 'objectDistance', 'near', 80, config.positionTolerance),
        prompt('object-far', '物体を鏡から遠ざけて、像も遠ざかるか見てみよう。', 'objectDistance', 'near', 240, config.positionTolerance),
      ], controls: [],
    },
    {
      id: 'refract', title: '屈折・全反射', heading: '境目で変わる光の道を見よう',
      question: '水に入ると、光はなぜ曲がる？ 出られなくなるのはいつ？',
      intro: '光は物質の境目で進む向きが変わります。水やガラスから空気へ出る向きに切り替えて、出ていく光がなくなる角度もさがしましょう。',
      scene: { id: 'refract-basic', kind: 'refract', elements: [
        { id: 'src', type: 'source', x: 180, y: 70 },
        { id: 'boundary', type: 'boundary', x: 300, y: 210 },
      ], options: { direction: 'air-to-medium', medium: 'water' } },
      prompts: [
        prompt('total-reflection', '水やガラスから空気へ進む向きにして、全反射を起こしてみよう。', 'totalReflection', 'is', true),
        prompt('straight-through', '境目に垂直に光を当てて、曲がらずに進ませてみよう。', 'incidenceDeg', 'near', 0, config.angleTolerance),
        prompt('try-glass', '物質をガラスに替えて、光の曲がり方を見てみよう。', 'medium', 'is', 'glass'),
      ], controls: [],
    },
    {
      id: 'lens', title: '凸レンズ', heading: '平行な光が集まる所をさがそう',
      question: '虫めがねは、なぜ光を集める？',
      intro: '光軸に平行な光は、凸レンズを通ると焦点に集まります。光源の高さや焦点距離を動かして、光の道を見てみましょう。',
      scene: { id: 'lens-basic', kind: 'lens', elements: [
        { id: 'src', type: 'source', x: 60, y: 150 },
        { id: 'lens', type: 'lens', x: 300, y: 210, focalLength: 100 },
      ] },
      prompts: [
        prompt('focus-far', '焦点距離を長くして、光が集まる位置がどう動くか見てみよう。', 'focalLength', 'near', 140, config.positionTolerance),
        prompt('beam-high', '光源を光軸から大きく離して、光が集まる位置を見てみよう。', 'beamOffset', 'near', 100, config.positionTolerance),
      ], controls: [],
    },
    {
      id: 'lens-image', title: '実像と虚像', heading: '物体を動かして像を調べよう',
      question: 'スクリーンに映る像と、映らない像のちがいは？',
      intro: '物体を動かすと、像の位置や大きさが変わります。物体が焦点の内側にあるときは、出てきた光を後ろへのばして像をさがしましょう。',
      scene: { id: 'lens-image-basic', kind: 'lens-image', elements: [
        { id: 'object', type: 'object', x: 100, y: 210, height: 50 },
        { id: 'lens', type: 'lens', x: 300, y: 210, focalLength: 100 },
        { id: 'screen', type: 'screen', x: 450, y: 210, height: 360 },
      ] },
      prompts: [
        prompt('virtual-image', '物体を焦点の内側へ動かして、虚像をつくってみよう。', 'imageKind', 'is', 'virtual'),
        prompt('double-image', '物体を、焦点の少し外側に置いて、像が物体より大きくなるのを見よう。', 'objectDistance', 'near', 150, config.positionTolerance),
        prompt('sharp-screen', 'スクリーンを動かして、実像がはっきり映る位置をさがそう。', 'screenSharp', 'is', true),
      ], controls: [],
    },
  ];

  data.push(
    {
      id: 'sound-wave', title: '音の大きさと高さ', heading: '波の形で音をくらべよう',
      question: '大きい音と高い音は、波の形のどこがちがう？',
      intro: '波の形は、音源の振動のようすを表します。つまみで振幅と振動数を変えて、波の形と音のちがいをくらべましょう。',
      scene: { id: 'sound-wave-basic', kind: 'sound-wave', elements: [
        { id: 'fork', type: 'tuning-fork' },
        { id: 'wave', type: 'wave', frequencyHz: S.frequency.initial, amplitude: S.amplitude.initial },
      ] },
      prompts: [
        prompt('amplitude-large', '振幅を目もり 4 つ分にして、大きい音にしてみよう。', 'amplitude', 'is', 4),
        prompt('frequency-double', '振動数を 500 Hz にして、波の数が 2 倍になるのを見よう。', 'frequencyHz', 'is', 500),
        prompt('frequency-low', '振動数を 100 Hz にして、いちばん低い音にしてみよう。', 'frequencyHz', 'is', 100),
      ], controls: [],
    },
    {
      id: 'sound-string', title: '弦の音', heading: '弦をかえて音をくらべよう',
      question: '弦をどうすると、音は高くなる？',
      intro: '弦の長さ・太さ・張りと、はじく強さを変えて、音の高さと大きさがどう変わるか、波の形でくらべましょう。',
      scene: { id: 'sound-string-basic', kind: 'sound-string', elements: [
        { id: 'string', type: 'string', lengthPercent: S.string.length.initial, pluck: S.string.pluck.initial },
      ], options: { ...S.string.initial } },
      prompts: [
        prompt('pitch-high', '弦を短くしたり張りを強くしたりして、はじめより高い音にしてみよう。', 'pitch', 'is', 'higher'),
        prompt('string-thick', '弦を太いものに替えて、音の高さをくらべよう。', 'thickness', 'is', 'thick'),
        prompt('pluck-strong', '強くはじいて、はじめより大きい音にしてみよう。', 'loudness', 'is', 'louder'),
      ], controls: [],
    },
    {
      id: 'sound-speed', title: '音の速さ', heading: '音がとどくまでの時間をはかろう',
      question: '花火は、なぜ光ってから音が聞こえる？',
      intro: '音は空気の振動として伝わるので、届くまでに時間がかかります。見る人を動かして、距離と時間の関係を見てみましょう。',
      scene: { id: 'sound-speed-basic', kind: 'sound-speed', elements: [
        { id: 'firework', type: 'firework' }, { id: 'listener', type: 'listener', distance: S.distance.initial },
      ] },
      prompts: [
        prompt('time-near', '花火にいちばん近づいて、聞こえるまで 0.5 秒にしてみよう。', 'delayTenths', 'is', 5),
        prompt('time-one', '聞こえるまでが 1.0 秒になる所に立ってみよう。', 'delayTenths', 'is', 10),
        prompt('time-far', '花火からいちばん遠くへ行って、何秒かかるか見よう。', 'delayTenths', 'is', 50),
      ], controls: [],
    }
  );

  data.push(
    {
      id: 'force-spring', title: 'ばねののび', heading: '力の大きさとばねののびをしらべよう',
      question: 'おもりをふやすと、ばねはどれだけのびる？',
      intro: 'ばねにおもりをつるして、力の大きさとばねののびの関係をしらべましょう。',
      scene: { id: 'force-spring-basic', kind: 'force-spring', elements: [
        { id: 'stand', type: 'stand' }, { id: 'spring', type: 'spring' }, { id: 'weights', type: 'weights' },
      ], options: { weights: 3, spring: 'A' } },
      prompts: [
        { id: 'spring-five', text: 'おもりを 5 個にして、ばねののびを 5.0 cm にしてみよう。', when: { all: [
          { measure: 'weights', op: 'is', value: 5 }, { measure: 'spring', op: 'is', value: 'A' },
        ] } },
        prompt('spring-b', 'ばね B に替えて、同じ力でののびをくらべよう。', 'spring', 'is', 'B'),
        { id: 'spring-four', text: 'ばね B で、のびを 4.0 cm にしてみよう。', when: { all: [
          { measure: 'weights', op: 'is', value: 2 }, { measure: 'spring', op: 'is', value: 'B' },
        ] } },
      ], controls: [],
    },
    {
      id: 'force-arrow', title: '力の表し方', heading: '力を矢印で表そう',
      question: '力は、矢印でどう表す？',
      intro: '力は、作用点・向き・大きさを矢印で表します。矢印の先を動かして、いろいろな力を表しましょう。',
      scene: { id: 'force-arrow-basic', kind: 'force-arrow', elements: [
        { id: 'box', type: 'box' }, { id: 'force', type: 'force', newtons: 3, direction: 'right' },
      ] },
      prompts: [
        ['right', 5, '右'], ['up', 2, '上'], ['left', 4, '左'],
      ].map(([direction, newtons, name]) => ({ id: 'arrow-' + direction,
        text: name + '向きに ' + newtons + ' N の力を、矢印で表そう。', when: { all: [
          { measure: 'direction', op: 'is', value: direction }, { measure: 'newtons', op: 'is', value: newtons },
        ] } })), controls: [],
    },
    {
      id: 'force-balance', title: '力のつり合い', heading: '2 つの力がつり合う条件をさがそう',
      question: '2 つの力がつり合うのは、どんなとき？',
      intro: '厚紙を左右から引きます。力の大きさや力の線を変えて、2 つの力がつり合う条件をさがしましょう。',
      scene: { id: 'force-balance-basic', kind: 'force-balance', elements: [
        { id: 'card', type: 'card' }, { id: 'left', type: 'pull', side: 'left', newtons: 3 },
        { id: 'right', type: 'pull', side: 'right', newtons: 3 },
      ], options: { line: 'same' } },
      prompts: [
        { id: 'balance-five', text: '左右の力を両方 5 N にして、つり合わせてみよう。', when: { all: [
          { measure: 'left', op: 'is', value: 5 }, { measure: 'right', op: 'is', value: 5 }, { measure: 'state', op: 'is', value: 'balanced' },
        ] } },
        prompt('balance-right', '右の力を左の力より大きくして、厚紙が右へ動くのを見よう。', 'state', 'is', 'moves-right'),
        { id: 'balance-offset', text: '大きさが同じでも、力をずらすとつり合わないことをたしかめよう。', when: { all: [
          { measure: 'left', op: 'equal', other: 'right' }, { measure: 'line', op: 'is', value: 'offset' },
        ] } },
      ], controls: [],
    }
  );

  data.push(
    { id: 'bio-flower', title: '花のつくり', question: '花は、どんな部分からできている？', heading: '花のつくりをしらべよう',
      intro: '花は、外側から がく・花弁・おしべ・めしべ の順についています。部分や図を切り替えて、つくりをしらべましょう。',
      scene: { id: 'bio-flower-basic', kind: 'bio-flower', elements: [{ id: 'picture', type: 'picture' }],
        options: { figure: 'abrana-section', part: 'pistil' } }, controls: [],
      prompts: [
        prompt('flower-stamen', '部分を「おしべ」にして、花粉をつくる所を見つけよう。', 'part', 'is', 'stamen'),
        prompt('flower-parts', '図を「アブラナ（分けてならべる）」にして、花の部分を外側から順に見よう。', 'figure', 'is', 'abrana-parts'),
        { id: 'flower-naked', text: '図を「マツ（りん片）」、部分を「めしべ」にして、胚珠がむき出しであることをたしかめよう。', when: { all: [
          { measure: 'figure', op: 'is', value: 'matsu-scale' }, { measure: 'part', op: 'is', value: 'pistil' },
        ] } },
      ] },
    { id: 'bio-plants', title: '植物のなかま分け', question: '植物は、どこを見ればなかま分けできる？', heading: '特徴をえらんで、植物をなかま分けしよう',
      intro: '植物は、ふえ方や体のつくりで 5 つのなかまに分けられます。特徴を切り替えて、どのなかまになるか見てみましょう。',
      scene: { id: 'bio-plants-basic', kind: 'bio-plants', elements: [{ id: 'picture', type: 'picture' }],
        options: { reproduce: 'seed', ovule: 'in', cotyledon: 'two', organs: 'yes' } }, controls: [],
      prompts: [
        prompt('plant-monocot', '子葉を 1 枚にして、単子葉類の葉脈と根を見よう。', 'group', 'is', 'monocot'),
        prompt('plant-gymnosperm', '胚珠を「むき出し」にして、裸子植物を見つけよう。', 'group', 'is', 'gymnosperm'),
        prompt('plant-moss', '胞子でふえて、根・茎・葉の区別がないなかまを見つけよう。', 'group', 'is', 'moss'),
      ] },
    { id: 'bio-animals', title: '動物のなかま分け', question: '背骨のある動物は、どう分けられる？', heading: '特徴をえらんで、動物をなかま分けしよう',
      intro: '背骨のある動物（脊椎動物）は、呼吸のしかた・体の表面・子のうまれ方で 5 つのなかまに分けられます。',
      scene: { id: 'bio-animals-basic', kind: 'bio-animals', elements: [{ id: 'picture', type: 'picture' }],
        options: { breath: 'gill', skin: 'scale', birth: 'egg-water' } }, controls: [],
      prompts: [
        prompt('animal-bird', '肺・羽毛・卵生（殻あり）をえらんで、鳥類を見つけよう。', 'group', 'is', 'bird'),
        prompt('animal-mammal', '胎生のなかまを見つけよう。', 'group', 'is', 'mammal'),
        prompt('animal-amphibian', '子はえら・親は肺で呼吸するなかまを見つけよう。', 'group', 'is', 'amphibian'),
      ] }
  );

  data.push(
    { id: 'bio-photosynthesis', title: '光合成', question: '植物は、何を使って何をつくる？', heading: '光合成に必要なものをしらべよう',
      intro: 'ふ入りの葉の一部をアルミニウムはくでおおい、光を当ててから、ヨウ素液でデンプンがあるかをしらべます。',
      scene: { id: 'bio-photosynthesis-basic', kind: 'bio-photosynthesis', elements: [{ id: 'picture', type: 'picture' }],
        options: { light: 'on', part: 'green' } }, controls: [],
      prompts: [
        { id: 'photosynthesis-dark', text: '光を「はくでおおった所」にして、色が変わらないことをたしかめよう。', when: { all: [
          { measure: 'light', op: 'is', value: 'off' }, { measure: 'part', op: 'is', value: 'green' },
        ] } },
        { id: 'photosynthesis-white', text: '葉の部分を「ふ」にして、光が当たっても色が変わらないことをたしかめよう。', when: { all: [
          { measure: 'light', op: 'is', value: 'on' }, { measure: 'part', op: 'is', value: 'white' },
        ] } },
        { id: 'photosynthesis-both', text: 'はくでおおった「ふ」の所もしらべよう。', when: { all: [
          { measure: 'light', op: 'is', value: 'off' }, { measure: 'part', op: 'is', value: 'white' },
        ] } },
      ] },
    { id: 'bio-digestion', title: '消化と吸収', question: '食べ物は、体の中でどう変わる？', heading: '栄養分が分解されるようすをたどろう',
      intro: '食べ物の栄養分は、消化液にふくまれる消化酵素のはたらきで、吸収されやすい物質に分解されます。',
      scene: { id: 'bio-digestion-basic', kind: 'bio-digestion', elements: [{ id: 'picture', type: 'picture' }],
        options: { nutrient: 'starch', stage: 'digest' } }, controls: [],
      prompts: [
        { id: 'digestion-protein', text: '栄養分を「タンパク質」にして、胃液がはたらくことを見よう。', when: { all: [
          { measure: 'nutrient', op: 'is', value: 'protein' }, { measure: 'stage', op: 'is', value: 'digest' },
        ] } },
        { id: 'digestion-fat', text: '栄養分を「脂肪」にして、胆汁をつくる所を見つけよう。', when: { all: [
          { measure: 'nutrient', op: 'is', value: 'fat' }, { measure: 'stage', op: 'is', value: 'digest' },
        ] } },
        { id: 'digestion-absorb', text: '見る所を「吸収」にして、脂肪がリンパ管に入ることをたしかめよう。', when: { all: [
          { measure: 'nutrient', op: 'is', value: 'fat' }, { measure: 'stage', op: 'is', value: 'absorb' },
        ] } },
      ] },
    { id: 'bio-circulation', title: '血液の循環', question: '血液は、体の中をどうめぐる？', heading: '血液の通り道をたどろう',
      intro: '血液は、心臓から出て肺や全身をめぐり、また心臓にもどります。心臓の 4 つの部屋と血管をたどりましょう。',
      scene: { id: 'bio-circulation-basic', kind: 'bio-circulation', elements: [{ id: 'picture', type: 'picture' }],
        options: { route: 'body', flow: 'out' } }, controls: [],
      prompts: [
        { id: 'circulation-pa', text: '「肺循環」の「心臓から出る」にして、肺動脈に静脈血が流れることをたしかめよう。', when: { all: [
          { measure: 'route', op: 'is', value: 'lung' }, { measure: 'flow', op: 'is', value: 'out' },
        ] } },
        { id: 'circulation-pv', text: '「肺循環」の「心臓にもどる」にして、肺静脈に動脈血が流れることをたしかめよう。', when: { all: [
          { measure: 'route', op: 'is', value: 'lung' }, { measure: 'flow', op: 'is', value: 'back' },
        ] } },
        { id: 'circulation-back', text: '「体循環」の「心臓にもどる」にして、血液がもどる部屋を見つけよう。', when: { all: [
          { measure: 'route', op: 'is', value: 'body' }, { measure: 'flow', op: 'is', value: 'back' },
        ] } },
      ] },
    { id: 'bio-reflex', title: '刺激と反応', question: '熱いものにふれると、なぜすぐ手を引っこめる？', heading: '信号が伝わる道すじをたどろう',
      intro: '刺激の信号は、神経を通って伝わります。意識して起こる反応と反射で、信号の通り道をくらべましょう。',
      scene: { id: 'bio-reflex-basic', kind: 'bio-reflex', elements: [{ id: 'picture', type: 'picture' }],
        options: { kind: 'reflex', spot: 'skin' } }, controls: [],
      prompts: [
        prompt('reflex-conscious', '反応を「意識して起こる反応」にして、通り道のちがいを見よう。', 'kind', 'is', 'conscious'),
        { id: 'reflex-brain', text: '意識して起こる反応で「脳」をえらんで、命令を出す所をたしかめよう。', when: { all: [
          { measure: 'kind', op: 'is', value: 'conscious' }, { measure: 'spot', op: 'is', value: 'brain' },
        ] } },
        { id: 'reflex-spinal', text: '反射で「せきずい」をえらんで、命令を出す所をたしかめよう。', when: { options: { spot: 'spinal' }, all: [
          { measure: 'kind', op: 'is', value: 'reflex' }, { measure: 'spot', op: 'is', value: 'spinal' },
        ] } },
      ] }
  );

  data.push(
    { id: 'life-division', title: '細胞分裂', question: '細胞は、どうやって 2 つになる？', heading: '細胞が 2 つになるようすを順に見よう',
      intro: 'タマネギの根の先の細胞を染色した画像です。分裂の段階を順にたどりましょう。',
      scene: { id: 'life-division-basic', kind: 'life-division', elements: [{ id: 'picture', type: 'picture' }], options: { stage: 's1' } }, controls: [],
      prompts: [
        prompt('division-center', '段階を ③ にして、染色体が中央にならぶ細胞を見つけよう。', 'stage', 'is', 's3'),
        prompt('division-ends', '段階を ④ にして、染色体が両はしに分かれる細胞を見つけよう。', 'stage', 'is', 's4'),
        prompt('division-two', '段階を ⑤ まで進めて、細胞が 2 つになるのを見よう。', 'stage', 'is', 's5'),
      ] },
    { id: 'life-reproduction', title: '生物のふえ方', question: '子の特徴は、親と同じになる？', heading: '生物のふえ方をくらべよう',
      intro: '生物のふえ方には、受精による有性生殖と、受精によらない無性生殖があります。画像でくらべましょう。',
      scene: { id: 'life-reproduction-basic', kind: 'life-reproduction', elements: [{ id: 'picture', type: 'picture' }],
        options: { way: 'sexual', stage: 'egg', example: 'division' } }, controls: [],
      prompts: [
        { id: 'reproduction-tadpole', text: '育つ順を『おたまじゃくし』まで進めよう。', when: { all: [
          { measure: 'way', op: 'is', value: 'sexual' }, { measure: 'spot', op: 'is', value: 'tadpole' },
        ] } },
        prompt('reproduction-asexual', 'ふえ方を『無性生殖』にして、子の遺伝子が親と同じになることをたしかめよう。', 'way', 'is', 'asexual'),
        { id: 'reproduction-budding', text: '無性生殖の例を『出芽』にして、ヒドラのふえ方を見よう。', when: { all: [
          { measure: 'way', op: 'is', value: 'asexual' }, { measure: 'spot', op: 'is', value: 'budding' },
        ] } },
      ] },
    { id: 'life-heredity', title: '遺伝の規則性', question: '丸い種子としわの種子は、どんな割合で現れる？', heading: 'かけ合わせの表で、子の形質をしらべよう',
      intro: 'エンドウの種子の形（丸・しわ）で、遺伝の規則性をしらべます。A は丸にする遺伝子、a はしわにする遺伝子です。',
      scene: { id: 'life-heredity-basic', kind: 'life-heredity', elements: [{ id: 'picture', type: 'picture' }], options: { p1: 'Aa', p2: 'aa' } }, controls: [],
      prompts: [
        { id: 'heredity-three', text: '親 1 と親 2 を両方 Aa にして、丸としわの数の比をたしかめよう。', when: { all: [
          { measure: 'p1', op: 'is', value: 'Aa' }, { measure: 'p2', op: 'is', value: 'Aa' },
        ] } },
        { id: 'heredity-pure', text: 'AA と aa をかけ合わせて、子がすべて丸になることをたしかめよう。', when: { any: [
          { all: [{ measure: 'p1', op: 'is', value: 'AA' }, { measure: 'p2', op: 'is', value: 'aa' }] },
          { all: [{ measure: 'p1', op: 'is', value: 'aa' }, { measure: 'p2', op: 'is', value: 'AA' }] },
        ] } },
        prompt('heredity-wrinkled', '子がすべてしわになる組み合わせを見つけよう。', 'wrinkled', 'is', 4),
      ] },
    { id: 'life-generations', title: '親から子・孫へ', question: '子に現れなかった形質が、孫に現れるのはなぜ？', heading: '親 → 子 → 孫と、遺伝子を追いかけよう',
      intro: '丸の純系としわの純系をかけ合わせ、できた子どうしをさらにかけ合わせます。世代ごとの形質と遺伝子の組を見ましょう。',
      scene: { id: 'life-generations-basic', kind: 'life-generations', elements: [{ id: 'picture', type: 'picture' }], options: { generation: 'child', show: 'genes' } }, controls: [],
      prompts: [
        prompt('generations-grand', '世代を『孫』にして、丸としわの数の比をたしかめよう。', 'generation', 'is', 'grand'),
        { id: 'generations-parent', text: '世代を『親』にして、純系の遺伝子の組をたしかめよう。', when: { all: [
          { measure: 'generation', op: 'is', value: 'parent' }, { measure: 'show', op: 'is', value: 'genes' },
        ] } },
        { id: 'generations-traits', text: '表示を『形質だけ』にして、孫を見よう。', when: { all: [
          { measure: 'generation', op: 'is', value: 'grand' }, { measure: 'show', op: 'is', value: 'traits' },
        ] } },
      ] }
  );

  data.push(
    {
      id: 'motion-compose',
      title: '力の合成と分解',
      question: '2 つの力を 1 つにまとめると、どうなる？',
      heading: '2 つの力を 1 つの力にまとめよう',
      intro: '1 つの点にはたらく 2 つの力は、同じはたらきをする 1 つの力（合力）にまとめられます。矢印を動かして、合力をしらべましょう。',
      scene: {
        id: 'motion-compose-basic',
        kind: 'motion-compose',
        elements: [
          { id: 'a', type: 'force', dx: 4, dy: 0 },
          { id: 'b', type: 'force', dx: 0, dy: 3 },
          { id: 'f', type: 'force', dx: 4, dy: 3 }
        ],
        options: { view: 'compose' }
      },
      controls: [
        { key: 'view', label: '見るもの', choices: [ { value: 'compose', label: '合成' }, { value: 'decompose', label: '分解' } ] }
      ],
      prompts: [
        {
          id: 'motion-compose-1',
          text: '力 A を右へ 5 N、力 B を右へ 3 N にして、合力が 8 N になるのをたしかめよう。',
          when: { motion: { view: 'compose', a: [ 5, 0 ], b: [ 3, 0 ] } }
        },
        {
          id: 'motion-compose-2',
          text: '力 A を「右へ 1・上へ 2」、力 B を「右へ 2・上へ 2」にして、合力を 5 N にしよう。',
          when: { motion: { view: 'compose', a: [ 1, 2 ], b: [ 2, 2 ], swap: true } }
        },
        {
          id: 'motion-compose-3',
          text: '「分解」にして、5 N の力（右へ 4・上へ 3）を、右へ 4 N と上へ 3 N の分力に分けよう。',
          when: { motion: { view: 'decompose', f: [ 4, 3 ] } }
        }
      ]
    },
    {
      id: 'motion-slope',
      title: '斜面を下る運動',
      question: '斜面のかたむきを大きくすると、速さの変わり方はどうなる？',
      heading: '斜面のかたむきと速さのふえ方をしらべよう',
      intro: '斜面の上の台車には、重力の分力がはたらき続けます。かたむきを変えて、分力の大きさと、速さのふえ方をくらべましょう。',
      scene: { id: 'motion-slope-basic', kind: 'motion-slope', elements: [ { id: 'cart', type: 'cart' } ], options: { angle: '20' } },
      controls: [
        {
          key: 'angle',
          label: '斜面のかたむき',
          choices: [ { value: '10', label: '10°' }, { value: '20', label: '20°' }, { value: '30', label: '30°' } ]
        }
      ],
      prompts: [
        {
          id: 'motion-slope-1',
          text: 'かたむきを 30° にして、斜面に平行な分力が 5.0 N になるのをたしかめよう。',
          when: { measure: 'angle', op: 'is', value: '30' }
        },
        {
          id: 'motion-slope-2',
          text: 'かたむきを 10° にして、テープが 1.7 cm ずつ長くなるのをたしかめよう。',
          when: { measure: 'angle', op: 'is', value: '10' }
        },
        { id: 'motion-slope-3', text: '5 本目のテープが 22.5 cm になるかたむきを見つけよう。', when: { measure: 'angle', op: 'is', value: '30' } }
      ]
    },
    {
      id: 'motion-work',
      title: '仕事と仕事の原理',
      question: '道具を使うと、仕事は小さくなる？',
      heading: '道具を使ったときの仕事をくらべよう',
      intro: '重力 20 N の物体を、1 m の高さまでゆっくり引き上げます。引き上げ方を変えて、力・距離・仕事をくらべましょう。滑車やひもの重さ、まさつは考えません。',
      scene: {
        id: 'motion-work-basic',
        kind: 'motion-work',
        elements: [ { id: 'load', type: 'load' } ],
        options: { method: 'pulley', seconds: '4' }
      },
      controls: [
        {
          key: 'method',
          label: '引き上げ方',
          choices: [ { value: 'direct', label: 'そのまま' }, { value: 'pulley', label: '動滑車 1 個' }, { value: 'slope', label: '斜面（長さ 2 m）' } ]
        },
        {
          key: 'seconds',
          label: 'かかった時間',
          choices: [ { value: '2', label: '2 秒' }, { value: '4', label: '4 秒' }, { value: '5', label: '5 秒' } ]
        }
      ],
      prompts: [
        {
          id: 'motion-work-1',
          text: '「そのまま」にして、力 20 N・距離 1 m・仕事 20 J をたしかめよう。',
          when: { measure: 'method', op: 'is', value: 'direct' }
        },
        {
          id: 'motion-work-2',
          text: '「斜面」にして、力が 10 N、引く距離が 2 m で、仕事が 20 J のままなのをたしかめよう。',
          when: { measure: 'method', op: 'is', value: 'slope' }
        },
        { id: 'motion-work-3', text: 'かかった時間を 2 秒にして、仕事率を 10 W にしよう。', when: { measure: 'seconds', op: 'is', value: '2' } }
      ]
    },
    {
      id: 'motion-energy',
      title: '力学的エネルギーの保存',
      question: 'ふりこの速さは、どこでいちばん速い？',
      heading: 'ふりこの高さと速さの関係をしらべよう',
      intro: 'ふりこのおもりは、高い所では位置エネルギーが大きく、低い所では運動エネルギーが大きくなります。おもりを動かして、2 つのエネルギーをくらべましょう。まさつや空気の抵抗は考えません。',
      scene: {
        id: 'motion-energy-basic',
        kind: 'motion-energy',
        elements: [ { id: 'bob', type: 'bob', side: 'left', height: 5 } ],
        options: { start: '20' }
      },
      controls: [
        {
          key: 'start',
          label: 'はじめの高さ',
          choices: [ { value: '10', label: '10 cm' }, { value: '15', label: '15 cm' }, { value: '20', label: '20 cm' } ]
        }
      ],
      prompts: [
        {
          id: 'motion-energy-1',
          text: 'おもりをいちばん下に動かして、運動エネルギーを 4 目もり（速さが最大）にしよう。',
          when: { all: [ { measure: 'start', op: 'is', value: '20' }, { measure: 'height', op: 'is', value: 0 } ] }
        },
        {
          id: 'motion-energy-2',
          text: 'おもりを右のはしに動かして、位置エネルギー 4 目もり・運動エネルギー 0 をたしかめよう。',
          when: {
            all: [
              { measure: 'start', op: 'is', value: '20' },
              { measure: 'side', op: 'is', value: 'right' },
              { measure: 'height', op: 'is', value: 20 }
            ]
          }
        },
        {
          id: 'motion-energy-3',
          text: 'はじめの高さを 10 cm にして、和が 2 目もりになるのをたしかめよう。',
          when: { measure: 'start', op: 'is', value: '10' }
        }
      ]
    },
    { id: 'eco-pyramid', title: '数量のつり合い', question: 'ある生物がふえると、ほかの生物はどうなる？', heading: '数量の変化が伝わるようすを見よう',
      intro: '生物どうしは、食べる・食べられるの関係でつながっています。ある生物の数量が変わると、ほかの生物にどう伝わるかを見ましょう。',
      scene: { id: 'eco-pyramid-basic', kind: 'eco-pyramid', elements: [{ id: 'picture', type: 'picture' }], options: { event: 'herb', stage: 's1' } }, controls: [],
      prompts: [
        { id: 'pyramid-next', text: '時間を『2』に進めて、植物と肉食動物の変化を見よう。', when: { all: [
          { measure: 'event', op: 'is', value: 'herb' }, { measure: 'stage', op: 'is', value: 's2' },
        ] } },
        prompt('pyramid-return', '時間を『4』まで進めて、もとの数量にもどるのを見よう。', 'stage', 'is', 's4'),
        prompt('pyramid-carn', '出来事を『肉食動物がへった』にして、変化の伝わり方をくらべよう。', 'event', 'is', 'carn'),
      ] },
    { id: 'eco-carbon', title: '炭素の循環', question: '炭素は、自然の中をどうめぐる？', heading: '炭素のめぐり方をたどろう',
      intro: '炭素は、光合成・呼吸・食べる・分解のはたらきで、生物と大気の間をめぐっています。はたらきを 1 つずつたどりましょう。',
      scene: { id: 'eco-carbon-basic', kind: 'eco-carbon', elements: [{ id: 'picture', type: 'picture' }], options: { mode: 'photosynthesis' } }, controls: [],
      prompts: [
        prompt('carbon-respiration', 'はたらきを『呼吸』にして、二酸化炭素を出す生物をたしかめよう。', 'mode', 'is', 'respiration'),
        prompt('carbon-decompose', 'はたらきを『分解』にして、分解者に移る炭素を見よう。', 'mode', 'is', 'decompose'),
        prompt('carbon-all', '『すべて』にして、炭素がめぐるようすを見よう。', 'mode', 'is', 'all'),
      ] }
  );

  data.push(
    { id: 'matter-density', title: '密度', question: '同じ体積でも、重さがちがうのはなぜ？', heading: '体積と質量から、密度を考えよう',
      intro: '物質 1 cm³ あたりの質量を密度といいます。体積と物質を変えて、質量と、水に浮くか沈むかをしらべましょう。',
      scene: { id: 'matter-density-basic', kind: 'matter-density', elements: [{ id: 'block', type: 'block', volume: 20 }, { id: 'tank', type: 'tank' }], options: { substance: 'aluminum' }},
      controls: [{ key: 'substance', label: '物質', choices: [{ value: 'aluminum', label: 'アルミニウム' }, { value: 'iron', label: '鉄' }, { value: 'ice', label: '氷' }, { value: 'wood', label: '木' }] }],
      prompts: [
        { id: 'density-1', text: '物質を鉄、体積を 10 cm³ にして、質量をたしかめよう。', when: { all: [{ measure: 'substance', op: 'is', value: 'iron' }, { measure: 'volume', op: 'is', value: 10 }] } },
        { id: 'density-2', text: '物質を氷にして、水に浮くことをたしかめよう。', when: { all: [{ measure: 'substance', op: 'is', value: 'ice' }] } },
        { id: 'density-3', text: '木の体積を 50 cm³ にして、質量を 25.0 g にしよう。', when: { all: [{ measure: 'substance', op: 'is', value: 'wood' }, { measure: 'volume', op: 'is', value: 50 }] } }
      ] },
    { id: 'matter-solution', title: '水溶液の濃さ', question: '水溶液の濃さは、どう表す？', heading: '砂糖と水の量から、濃さをもとめよう',
      intro: '水溶液の濃さは、質量パーセント濃度で表します。砂糖（溶質）と水（溶媒）の量を変えて、濃度をしらべましょう。',
      scene: { id: 'matter-solution-basic', kind: 'matter-solution', elements: [{ id: 'beaker', type: 'beaker', sugar: 20, water: 80 }] },
      controls: [],
      prompts: [
        { id: 'solution-1', text: '砂糖 10 g、水 90 g にして、濃度を 10 % にしよう。', when: { all: [{ measure: 'sugar', op: 'is', value: 10 }, { measure: 'water', op: 'is', value: 90 }] } },
        { id: 'solution-2', text: '濃度がちょうど 25 % になる組み合わせを見つけよう。', when: { all: [{ measure: 'percentTenths', op: 'is', value: 250 }, { measure: 'exact', op: 'is', value: true }] } },
        { id: 'solution-3', text: '砂糖 30 g で、濃度を 15 % にしよう。', when: { all: [{ measure: 'sugar', op: 'is', value: 30 }, { measure: 'percentTenths', op: 'is', value: 150 }, { measure: 'exact', op: 'is', value: true }] } }
      ] },
    { id: 'matter-solubility', title: '溶解度と再結晶', question: '冷やすと、とけていた物質が出てくるのはなぜ？', heading: '冷やして、結晶をとり出そう',
      intro: '水 100 g にとける物質の量（溶解度）は、温度で変わります。熱い水にとかした水溶液を冷やして、出てくる結晶の量をしらべましょう。',
      scene: { id: 'matter-solubility-basic', kind: 'matter-solubility', elements: [{ id: 'solution', type: 'solution', temperature: 40 }], options: { substance: 'kno3' }},
      controls: [{ key: 'substance', label: '物質', choices: [{ value: 'kno3', label: '硝酸カリウム' }, { value: 'nacl', label: '食塩' }] }],
      prompts: [
        { id: 'solubility-1', text: '硝酸カリウムを 0 ℃ まで冷やして、結晶の量をたしかめよう。', when: { all: [{ measure: 'substance', op: 'is', value: 'kno3' }, { measure: 'temperature', op: 'is', value: 0 }] } },
        { id: 'solubility-2', text: '硝酸カリウムの結晶が出ない温度を見つけよう。', when: { all: [{ measure: 'substance', op: 'is', value: 'kno3' }, { measure: 'crystals', op: 'is', value: 0 }] } },
        { id: 'solubility-3', text: '物質を食塩にして、冷やしても結晶が出ないことをたしかめよう。', when: { all: [{ measure: 'substance', op: 'is', value: 'nacl' }, { measure: 'temperature', op: 'is', value: 0 }] } }
      ] },
    { id: 'matter-state', title: '状態変化と温度', question: '氷を熱し続けると、温度はどう変わる？', heading: '氷を熱して、温度の変わり方を見よう',
      intro: '氷を同じ強さで熱し続けたときの温度の変化です。温度が変わらない所で、何が起きているかを見ましょう。',
      scene: { id: 'matter-state-basic', kind: 'matter-state', elements: [{ id: 'heating', type: 'heating', minutes: 5 }] },
      controls: [],
      prompts: [
        { id: 'state-1', text: '加熱した時間を 14 分にして、水の温度をたしかめよう。', when: { all: [{ measure: 'minutes', op: 'is', value: 14 }] } },
        { id: 'state-2', text: '沸とうして、温度が変わらなくなる所を見つけよう。', when: { all: [{ measure: 'state', op: 'is', value: 'boiling' }] } },
        { id: 'state-3', text: '0 分にもどして、氷の温度をたしかめよう。', when: { all: [{ measure: 'minutes', op: 'is', value: 0 }] } }
      ] }
  );

  data.push(
    { id: 'earth-quake', title: '地震のゆれの伝わり方', question: 'はじめの小さなゆれと、あとの大きなゆれは、なぜずれる？', heading: 'P 波と S 波がとどく時刻をくらべよう',
      intro: '地震のゆれは、速い P 波とおそい S 波で伝わります。震源からの距離を変えて、2 つの波がとどく時刻の差をしらべましょう。',
      scene: { id: 'earth-quake-basic', kind: 'earth-quake', elements: [{ id: 'station', type: 'station', distance: 120 }] }, controls: [],
      prompts: [
        { id: 'quake-1', text: '距離を 240 km にして、初期微動継続時間をたしかめよう。', when: { all: [{ measure: 'distance', op: 'is', value: 240 }] } },
        { id: 'quake-2', text: '初期微動継続時間が 5 秒になる地点を見つけよう。', when: { all: [{ measure: 'durationSec', op: 'is', value: 5 }] } },
        { id: 'quake-3', text: 'S 波が 60 秒後にとどく地点を見つけよう。', when: { all: [{ measure: 'sSec', op: 'is', value: 60 }] } },
      ] },
    { id: 'earth-volcano', title: '火山の形とマグマ', question: '火山の形は、何で決まる？', heading: 'マグマのねばりけと火山の形をくらべよう',
      intro: '火山の形や噴火のようす、できる岩石の色は、マグマのねばりけで変わります。ねばりけを切り替えてくらべましょう。',
      scene: { id: 'earth-volcano-basic', kind: 'earth-volcano', elements: [{ id: 'picture', type: 'picture' }], options: { viscosity: 'medium', rock: 'volcanic' } }, controls: [],
      prompts: [
        { id: 'volcano-1', text: 'ねばりけを『弱い』にして、火山の形と岩石の色をたしかめよう。', when: { all: [{ measure: 'viscosity', op: 'is', value: 'weak' }] } },
        { id: 'volcano-2', text: 'ねばりけを『強い』、岩石を『深成岩』にして、花こう岩を見つけよう。', when: { all: [{ measure: 'viscosity', op: 'is', value: 'strong' }, { measure: 'rock', op: 'is', value: 'plutonic' }] } },
        { id: 'volcano-3', text: '黒っぽい深成岩（斑れい岩）を見つけよう。', when: { all: [{ measure: 'viscosity', op: 'is', value: 'weak' }, { measure: 'rock', op: 'is', value: 'plutonic' }] } },
      ] },
    { id: 'earth-strata', title: '地層のでき方', question: '地層のしま模様は、どうやってできる？', heading: '粒の大きさと、積もる場所をくらべよう',
      intro: '川が運んだ土砂は、海で積もって地層になります。粒の大きさで、積もる場所がどう変わるかを見ましょう。',
      scene: { id: 'earth-strata-basic', kind: 'earth-strata', elements: [{ id: 'picture', type: 'picture' }], options: { grain: 'sand', view: 'deposit' } }, controls: [],
      prompts: [
        { id: 'strata-1', text: '粒を『泥』にして、積もる場所をたしかめよう。', when: { all: [{ measure: 'grain', op: 'is', value: 'mud' }, { measure: 'view', op: 'is', value: 'deposit' }] } },
        { id: 'strata-2', text: '見るものを『粒と岩石』にして、れき岩を見つけよう。', when: { all: [{ measure: 'grain', op: 'is', value: 'gravel' }, { measure: 'view', op: 'is', value: 'rock' }] } },
        { id: 'strata-3', text: '泥がおし固められてできる岩石を見つけよう。', when: { all: [{ measure: 'grain', op: 'is', value: 'mud' }, { measure: 'view', op: 'is', value: 'rock' }] } },
      ] }
  );

  data.push(
    { id: 'weather-pressure', title: '圧力', question: '同じ力でも、へこみ方がちがうのはなぜ？', heading: '力と面積とへこみ方をしらべよう',
      intro: 'スポンジの上の板におもりをのせます。おす力と、ふれる面積を変えて、圧力とへこみ方をくらべましょう。',
      scene: { id: 'weather-pressure-basic', kind: 'weather-pressure', elements: [{ id: 'weight', type: 'weight', newtons: 20 }], options: { area: '0.02' } },
      controls: [ { key: 'area', label: 'ふれる面積', choices: [ { value: '0.01', label: '0.01 m²' }, { value: '0.02', label: '0.02 m²' }, { value: '0.05', label: '0.05 m²' } ] } ],
      prompts: [
        { id: 'pressure-1', text: '力を 50 N にして、圧力を 2500 Pa にしてみよう。', when: { all: [ { measure: 'newtons', op: 'is', value: 50 }, { measure: 'area', op: 'is', value: '0.02' } ] } },
        { id: 'pressure-2', text: '力は 20 N のまま面積を 0.01 m² に替えて、圧力を 2000 Pa にしてみよう。', when: { all: [ { measure: 'newtons', op: 'is', value: 20 }, { measure: 'area', op: 'is', value: '0.01' } ] } },
        { id: 'pressure-3', text: '面積を 0.05 m² に替えて、圧力を 1000 Pa にしてみよう（力は何 N？）。', when: { all: [ { measure: 'newtons', op: 'is', value: 50 }, { measure: 'area', op: 'is', value: '0.05' } ] } },
      ],
    },
    { id: 'weather-humidity', title: '湿度と露点', question: '空気を冷やすと、なぜ水滴ができる？', heading: '空気を冷やして水滴ができる温度をさがそう',
      intro: '空気がふくむことのできる水蒸気の量は、気温で決まります。気温を下げて、水滴ができはじめる温度（露点）をさがしましょう。',
      scene: { id: 'weather-humidity-basic', kind: 'weather-humidity', elements: [{ id: 'air', type: 'air', temp: 25 }], options: { vapor: '12.8' } },
      controls: [ { key: 'vapor', label: '水蒸気量', choices: [ { value: '6.8', label: '6.8 g/m³' }, { value: '9.4', label: '9.4 g/m³' }, { value: '12.8', label: '12.8 g/m³' }, { value: '17.3', label: '17.3 g/m³' } ] } ],
      prompts: [
        { id: 'humidity-1', text: '気温を 15 ℃ まで下げて、湿度を 100 % にしてみよう。', when: { all: [ { measure: 'vapor', op: 'is', value: '12.8' }, { measure: 'temp', op: 'is', value: 15 } ] } },
        { id: 'humidity-2', text: '気温を 10 ℃ まで下げて、空気 1 m³ あたり 3.4 g の水滴をつくろう。', when: { all: [ { measure: 'vapor', op: 'is', value: '12.8' }, { measure: 'temp', op: 'is', value: 10 } ] } },
        { id: 'humidity-3', text: '水蒸気量を 17.3 g/m³ に替えて、露点が 20 ℃ になることをたしかめよう。', when: { all: [ { measure: 'vapor', op: 'is', value: '17.3' } ] } },
      ],
    },
    { id: 'weather-cloud', title: '雲のでき方', question: '空気が上がると、なぜ雲ができる？', heading: '空気のかたまりを上げて雲をつくろう',
      intro: '空気のかたまりが上がると、膨張して温度が下がります。温度が露点まで下がると、雲ができます。高さを変えてたしかめましょう。',
      scene: { id: 'weather-cloud-basic', kind: 'weather-cloud', elements: [{ id: 'parcel', type: 'parcel', height: 400 }], options: { ground: '25', dew: '15' } },
      controls: [ { key: 'ground', label: '地上の気温', choices: [ { value: '20', label: '20 ℃' }, { value: '25', label: '25 ℃' }, { value: '30', label: '30 ℃' } ] }, { key: 'dew', label: '露点', choices: [ { value: '10', label: '10 ℃' }, { value: '15', label: '15 ℃' } ] } ],
      prompts: [
        { id: 'cloud-1', text: '高さを 1000 m にして、空気の温度を露点の 15 ℃ まで下げ、雲をつくろう。', when: { all: [ { measure: 'ground', op: 'is', value: '25' }, { measure: 'dew', op: 'is', value: '15' }, { measure: 'height', op: 'is', value: 1000 } ] } },
        { id: 'cloud-2', text: '地上の気温を 30 ℃ に替えて、雲ができる高さが 1500 m になることをたしかめよう。', when: { all: [ { measure: 'ground', op: 'is', value: '30' }, { measure: 'dew', op: 'is', value: '15' } ] } },
        { id: 'cloud-3', text: '地上の気温 20 ℃・露点 15 ℃ にして、高さ 500 m で雲をつくろう。', when: { all: [ { measure: 'ground', op: 'is', value: '20' }, { measure: 'dew', op: 'is', value: '15' }, { measure: 'height', op: 'is', value: 500 } ] } },
      ],
    },
    { id: 'weather-front', title: '前線と天気の変化', question: '前線が通ると、天気はどう変わる？', heading: '前線が通るときの天気の変化をしらべよう',
      intro: '寒気と暖気の境目が前線です。前線の種類と観測地点を変えて、雲・雨・気温・風の変化をくらべましょう。',
      scene: { id: 'weather-front-basic', kind: 'weather-front', elements: [{ id: 'station', type: 'station', position: 'before' }], options: { front: 'cold' } },
      controls: [ { key: 'front', label: '前線', choices: [ { value: 'cold', label: '寒冷前線' }, { value: 'warm', label: '温暖前線' } ] } ],
      prompts: [
        { id: 'front-1', text: '寒冷前線で観測地点を通過後にして、気温が 14 ℃ に下がり、風が北寄りに変わることをたしかめよう。', when: { all: [ { measure: 'front', op: 'is', value: 'cold' }, { measure: 'position', op: 'is', value: 'after' } ] } },
        { id: 'front-2', text: '温暖前線に替えて、観測地点を雨の範囲にして、弱い雨をたしかめよう。', when: { all: [ { measure: 'front', op: 'is', value: 'warm' }, { measure: 'position', op: 'is', value: 'rain' } ] } },
        { id: 'front-3', text: '温暖前線で観測地点を通過後にして、気温を 20 ℃ にしてみよう。', when: { all: [ { measure: 'front', op: 'is', value: 'warm' }, { measure: 'position', op: 'is', value: 'after' } ] } },
      ],
    },
    { id: 'elec-ohm', title: 'オームの法則', question: '電圧を大きくすると、電流はどうなる？', heading: '電圧と電流の関係をしらべよう',
      intro: '抵抗に加える電圧を変えて、流れる電流をしらべましょう。電流は、電圧 ÷ 抵抗で求められます。',
      scene: {id: 'elec-ohm-basic',kind: 'elec-ohm',elements: [{id: 'source',type: 'source',volts: 3,tried: [3]}],options: {resistor: '10'}},
      controls: [{key: 'resistor',label: '抵抗',choices: [{value: '10',label: '10 Ω'},{value: '20',label: '20 Ω'},{value: '40',label: '40 Ω'}]}],
      prompts: [
        {id: 'ohm-1',text: '10 Ω のまま電圧を 6 V にして、電流を 0.6 A にしてみよう。',when: {all: [{measure: 'resistor',op: 'is',value: '10'},{measure: 'volts',op: 'is',value: 6}]}},
        {id: 'ohm-2',text: '抵抗を 20 Ω に替えて、電流を 0.3 A にしてみよう（電圧は何 V？）。',when: {all: [{measure: 'resistor',op: 'is',value: '20'},{measure: 'volts',op: 'is',value: 6}]}},
        {id: 'ohm-3',text: '抵抗を 40 Ω に替えて、電流を 0.1 A にしてみよう。',when: {all: [{measure: 'resistor',op: 'is',value: '40'},{measure: 'volts',op: 'is',value: 4}]}}
      ] },
    { id: 'elec-circuit', title: '直列回路と並列回路', question: '直列と並列で、電流と電圧はどうちがう？', heading: '電流と電圧のきまりをくらべよう',
      intro: '2 つの抵抗を、直列と並列でつなぎます。それぞれの抵抗の電流と電圧をくらべましょう。',
      scene: {id: 'elec-circuit-basic',kind: 'elec-circuit',elements: [{id: 'circuit',type: 'circuit'}],options: {connection: 'series',order: 'a10'}},
      controls: [{key: 'connection',label: 'つなぎ方',choices: [{value: 'series',label: '直列'},{value: 'parallel',label: '並列'}]},{key: 'order',label: '抵抗のならび',choices: [{value: 'a10',label: 'A 10 Ω・B 20 Ω'},{value: 'a20',label: 'A 20 Ω・B 10 Ω'}]}],
      prompts: [
        {id: 'circuit-1',text: '並列に切り替えて、全体の電流を 0.9 A にしてみよう。',when: {all: [{measure: 'connection',op: 'is',value: 'parallel'}]}},
        {id: 'circuit-2',text: '直列で抵抗を入れ替えて、抵抗 A の電圧を 4 V にしてみよう。',when: {all: [{measure: 'connection',op: 'is',value: 'series'},{measure: 'order',op: 'is',value: 'a20'}]}},
        {id: 'circuit-3',text: '並列で、抵抗 A に流れる電流を 0.3 A にしてみよう。',when: {all: [{measure: 'connection',op: 'is',value: 'parallel'},{measure: 'order',op: 'is',value: 'a20'}]}}
      ] },
    { id: 'elec-power', title: '電力と発熱', question: '電力が大きいと、水の温度はどうなる？', heading: '電力と水の温度の上がり方をしらべよう',
      intro: '水の中の電熱線に電流を流すと、熱が出て水の温度が上がります。電力と時間を変えて、熱量と温度の上がり方をしらべましょう。',
      scene: {id: 'elec-power-basic',kind: 'elec-power',elements: [{id: 'timer',type: 'timer',minutes: 3}],options: {heater: '6'}},
      controls: [{key: 'heater',label: '電熱線',choices: [{value: '6',label: '6 W'},{value: '9',label: '9 W'},{value: '18',label: '18 W'}]}],
      prompts: [
        {id: 'power-1',text: '6 W のまま時間を 5 分にして、熱量を 1800 J にしてみよう。',when: {all: [{measure: 'heater',op: 'is',value: '6'},{measure: 'minutes',op: 'is',value: 5}]}},
        {id: 'power-2',text: '18 W に替えて、熱量が 1080 J になる時間をさがそう。',when: {all: [{measure: 'heater',op: 'is',value: '18'},{measure: 'minutes',op: 'is',value: 1}]}},
        {id: 'power-3',text: '9 W に替えて、水の上昇温度を 6.0 ℃ にしてみよう。',when: {all: [{measure: 'heater',op: 'is',value: '9'},{measure: 'minutes',op: 'is',value: 5}]}}
      ] },
    { id: 'elec-magnet', title: '電流と磁界', question: '電流が磁界から受ける力の向きは、何で決まる？', heading: '電流が磁界から受ける力の向きをしらべよう',
      intro: '磁石の間の導線に電流を流すと、導線は力を受けます。電流の向きと磁石の向きを変えて、力の向きをしらべましょう。',
      scene: {id: 'elec-magnet-basic',kind: 'elec-magnet',elements: [{id: 'wire',type: 'wire'}],options: {current: 'in',magnet: 'n-up',amps: '1'}},
      controls: [{key: 'current',label: '電流の向き',choices: [{value: 'in',label: '手前→奥'},{value: 'out',label: '奥→手前'}]},{key: 'magnet',label: '磁石の向き',choices: [{value: 'n-up',label: 'N 極が上'},{value: 's-up',label: 'S 極が上'}]},{key: 'amps',label: '電流の大きさ',choices: [{value: '1',label: '1 A'},{value: '2',label: '2 A'}]}],
      prompts: [
        {id: 'magnet-1',text: '電流の向きだけを逆にして、力の向きを右にしてみよう。',when: {all: [{measure: 'current',op: 'is',value: 'out'},{measure: 'magnet',op: 'is',value: 'n-up'}]}},
        {id: 'magnet-2',text: '電流と磁石の向きを両方逆にして、力の向きが左にもどることをたしかめよう。',when: {all: [{measure: 'current',op: 'is',value: 'out'},{measure: 'magnet',op: 'is',value: 's-up'}]}},
        {id: 'magnet-3',text: '電流を 2 A にして、力の矢印が 2 倍の長さになることをたしかめよう。',when: {all: [{measure: 'amps',op: 'is',value: '2'}]}}
      ] },
    { id: 'chem-equation', title: '化学反応式', question: '化学反応式の数は、どう合わせる？', heading: '左と右で、原子の数を合わせよう',
      intro: '化学変化の前と後で、原子の種類と数は変わりません。化学式の前の数（係数）を変えて、左と右の原子の数を合わせましょう。',
      scene: { id: 'chem-equation-basic', kind: 'chem-equation', elements: [{ id: 'equation', type: 'equation' }], options: { reaction: 'water', a: 1, b: 1, c: 1 } }, controls: [],
      prompts: [
        { id: 'equation-1', text: '水素原子を左右とも 4 個、酸素原子を左右とも 2 個にして、数を合わせよう。', when: { all: [{ measure: 'reaction', op: 'is', value: 'water' }, { measure: 'simplest', op: 'is', value: true }] } },
        { id: 'equation-2', text: '「銅の酸化」に切り替えて、銅原子を左右とも 2 個にして数を合わせよう。', when: { all: [{ measure: 'reaction', op: 'is', value: 'copper' }, { measure: 'simplest', op: 'is', value: true }] } },
        { id: 'equation-3', text: '「水の電気分解」に切り替えて、酸素原子を左右とも 2 個にして数を合わせよう。', when: { all: [{ measure: 'reaction', op: 'is', value: 'electrolysis' }, { measure: 'simplest', op: 'is', value: true }] } },
      ] },
    { id: 'chem-mass', title: '化合する質量の割合', question: '銅と酸素は、どんな割合で結びつく？', heading: '金属と結びつく酸素の質量をしらべよう',
      intro: '金属を空気中でじゅうぶんに加熱すると、決まった質量の比で酸素と結びつきます。金属の質量を変えて、結びつく酸素の質量をしらべましょう。',
      scene: { id: 'chem-mass-basic', kind: 'chem-mass', elements: [{ id: 'metal', type: 'metal', massTenths: 12, tried: [12] }], options: { metal: 'copper' } }, controls: [],
      prompts: [
        { id: 'mass-1', text: '銅を 2.0 g にして、酸化銅を 2.5 g つくろう。', when: { all: [{ measure: 'metal', op: 'is', value: 'copper' }, { measure: 'massTenths', op: 'is', value: 20 }] } },
        { id: 'mass-2', text: '結びつく酸素が 0.2 g になる銅の質量をさがそう。', when: { all: [{ measure: 'metal', op: 'is', value: 'copper' }, { measure: 'massTenths', op: 'is', value: 8 }] } },
        { id: 'mass-3', text: 'マグネシウムに切り替えて、1.2 g のマグネシウムと結びつく酸素が 0.8 g になることをたしかめよう。', when: { all: [{ measure: 'metal', op: 'is', value: 'magnesium' }, { measure: 'massTenths', op: 'is', value: 12 }] } },
      ] },
    { id: 'chem-decompose', title: '水の電気分解', question: '水を分解すると、何がどれだけ出る？', heading: '水を分解して出る気体をしらべよう',
      intro: '水に電流を流すと、水素と酸素に分解します。電流を流す時間を変えて、たまる気体の体積をくらべましょう。',
      scene: { id: 'chem-decompose-basic', kind: 'chem-decompose', elements: [{ id: 'timer', type: 'timer', minutes: 4 }], options: { model: 'show' } }, controls: [],
      prompts: [
        { id: 'decompose-1', text: '時間を 8 分にして、水素を 8.0 cm³ ためよう。', when: { measure: 'minutes', op: 'is', value: 8 } },
        { id: 'decompose-2', text: '酸素が 3.0 cm³ たまる時間をさがそう。', when: { measure: 'minutes', op: 'is', value: 6 } },
        { id: 'decompose-3', text: '水素が 5.0 cm³、酸素が 2.5 cm³ になる時間をさがそう。', when: { measure: 'minutes', op: 'is', value: 5 } },
      ] },
    { id: 'chem-heat', title: '化学変化と熱', question: '化学変化で、温度はどう変わる？', heading: '化学変化のときの温度の変化をしらべよう',
      intro: '化学変化には、熱を出すものと、熱を吸収するものがあります。時間を変えて、温度の変わり方をくらべましょう。',
      scene: { id: 'chem-heat-basic', kind: 'chem-heat', elements: [{ id: 'timer', type: 'timer', minutes: 4 }], options: { reaction: 'exo' } }, controls: [],
      prompts: [
        { id: 'heat-1', text: '発熱反応で、時間を 10 分にして温度を 72 ℃ にしよう。', when: { all: [{ measure: 'reaction', op: 'is', value: 'exo' }, { measure: 'minutes', op: 'is', value: 10 }] } },
        { id: 'heat-2', text: '吸熱反応に切り替えて、5 分後の温度が 4 ℃ になることをたしかめよう。', when: { all: [{ measure: 'reaction', op: 'is', value: 'endo' }, { measure: 'minutes', op: 'is', value: 5 }] } },
        { id: 'heat-3', text: '吸熱反応で、温度がはじめより 13 ℃ 下がる時間をさがそう。', when: { all: [{ measure: 'reaction', op: 'is', value: 'endo' }, { measure: 'minutes', op: 'is', value: 3 }] } },
      ] }
  );

  function chemControls(current) {
    const choice = (key, label, pairs) => ({ key, label, choices: pairs.map(([value, label]) => ({ value, label })) });
    if (current.kind === 'chem-equation') return [
      ...['a', 'b', 'c'].map((key, i) => choice(key, config.chem.reactions[current.options.reaction].formulas[i] + ' の数', [1, 2, 3, 4].map(n => [n, String(n)]))),
      choice('reaction', '反応', Object.entries(config.chem.reactions).map(([key, r]) => [key, r.label])),
    ];
    if (current.kind === 'chem-mass') return [choice('metal', '金属', Object.entries(config.chem.metals).map(([key, r]) => [key, r.name]))];
    if (current.kind === 'chem-decompose') return [choice('model', '分子のモデル', [['show', '出す'], ['hide', 'かくす']])];
    return [choice('reaction', '反応', [['exo', '鉄粉と活性炭と食塩水（発熱）'], ['endo', '塩化アンモニウムと水酸化バリウム（吸熱）']])];
  }

  data.push(
    { id: 'ion-atom',
      title: '原子とイオン',
      question: '原子は、どうやってイオンになる？',
      heading: '陽子の数と電子の数をくらべよう',
      intro: '原子は、＋の電気をもつ陽子と、−の電気をもつ電子でできています。電子を失ったり受けとったりすると、イオンになります。',
      scene: { id: 'ion-atom-basic', kind: 'ion-atom', elements: [ { id: 'atom', type: 'atom' } ], options: { atom: 'na', electrons: 'lose1' } },
      controls:
       [ { key: 'atom',
           label: '原子',
           choices:
            [ { value: 'na', label: 'ナトリウム' }, { value: 'cl', label: '塩素' }, { value: 'mg', label: 'マグネシウム' }, { value: 'cu', label: '銅' } ] },
         { key: 'electrons',
           label: '電子',
           choices:
            [ { value: 'lose2', label: '2 個失う' }, { value: 'lose1', label: '1 個失う' }, { value: 'keep', label: 'そのまま' }, { value: 'gain1', label: '1 個受けとる' } ] } ],
      prompts:
       [ { id: 'ion-atom-1',
           text: '塩素にして電子を 1 個受けとらせ、陽子 17 個・電子 18 個の塩化物イオン Cl⁻ をつくろう。',
           when: { all: [ { measure: 'atom', op: 'is', value: 'cl' }, { measure: 'electrons', op: 'is', value: 'gain1' } ] } },
         { id: 'ion-atom-2',
           text: 'マグネシウムにして電子を 2 個失わせ、陽子 12 個・電子 10 個のマグネシウムイオン Mg²⁺ をつくろう。',
           when: { all: [ { measure: 'atom', op: 'is', value: 'mg' }, { measure: 'electrons', op: 'is', value: 'lose2' } ] } },
         { id: 'ion-atom-3',
           text: '銅にして電子を 2 個失わせ、陽子 29 個・電子 27 個の銅イオン Cu²⁺ をつくろう。',
           when: { all: [ { measure: 'atom', op: 'is', value: 'cu' }, { measure: 'electrons', op: 'is', value: 'lose2' } ] } } ] },
    { id: 'ion-electrolysis',
      title: '電離と電気分解',
      question: '塩化銅水溶液に電流を流すと、何が起こる？',
      heading: '塩化銅水溶液に電流を流してみよう',
      intro: '塩化銅は、水の中で銅イオンと塩化物イオンに分かれています。電流を流す時間を変えて、電極で起こることを見ましょう。',
      scene:
       { id: 'ion-electrolysis-basic',
         kind: 'ion-electrolysis',
         elements: [ { id: 'timer', type: 'timer', minutes: 3 } ],
         options: { source: 'left-cathode' } },
      controls:
       [ { key: 'source', label: '電源の向き', choices: [ { value: 'left-cathode', label: '左が陰極' }, { value: 'right-cathode', label: '右が陰極' } ] } ],
      prompts:
       [ { id: 'ion-electrolysis-1', text: '時間を 5 分にして、陰極に付く銅原子を 5 個にしてみよう。', when: { all: [ { measure: 'minutes', op: 'is', value: 5 } ] } },
         { id: 'ion-electrolysis-2',
           text: '時間を 2 分にして、水溶液に残るイオンを Cu²⁺ 3 個・Cl⁻ 6 個にしてみよう。',
           when: { all: [ { measure: 'minutes', op: 'is', value: 2 } ] } },
         { id: 'ion-electrolysis-3',
           text: '電源の向きを入れかえて、時間を 3 分にし、銅原子 3 個が右の電極に付くのをたしかめよう。',
           when: { all: [ { measure: 'source', op: 'is', value: 'right-cathode' }, { measure: 'minutes', op: 'is', value: 3 } ] } } ] },
    { id: 'ion-neutral',
      title: '酸・アルカリと中和',
      question: '酸にアルカリを加えると、何が起こる？',
      heading: '塩酸に水酸化ナトリウム水溶液を加えよう',
      intro: 'うすい塩酸に、うすい水酸化ナトリウム水溶液を少しずつ加えます。イオンの数と、BTB 溶液の色の変化を見ましょう。',
      scene: { id: 'ion-neutral-basic', kind: 'ion-neutral', elements: [ { id: 'dropper', type: 'dropper', added: 2 } ], options: { graph: 'h-oh' } },
      controls: [ { key: 'graph', label: 'グラフ', choices: [ { value: 'h-oh', label: 'H⁺ と OH⁻' }, { value: 'all', label: 'すべてのイオン' } ] } ],
      prompts:
       [ { id: 'ion-neutral-1', text: 'OH⁻ を 4 個ぶん加えて、H⁺ も OH⁻ も 0 個の中性（緑色）にしてみよう。', when: { all: [ { measure: 'added', op: 'is', value: 4 } ] } },
         { id: 'ion-neutral-2', text: 'OH⁻ を 6 個ぶん加えて、OH⁻ が 2 個残るアルカリ性（青色）にしてみよう。', when: { all: [ { measure: 'added', op: 'is', value: 6 } ] } },
         { id: 'ion-neutral-3', text: '加えた量を 0 にもどして、H⁺ が 4 個ある酸性（黄色）をたしかめよう。', when: { all: [ { measure: 'added', op: 'is', value: 0 } ] } } ] },
    { id: 'ion-battery',
      title: '電池のしくみ',
      question: '電池の中で、電子はどう動く？',
      heading: '電子の動く向きをしらべよう',
      intro: '2 種類の金属板を、それぞれの水溶液に入れて導線でつなぐと、電池になります。電子がどちらへ動くかを見ましょう。',
      scene: { id: 'ion-battery-basic', kind: 'ion-battery', elements: [ { id: 'timer', type: 'timer', minutes: 2 } ], options: { metals: 'zn-cu' } },
      controls:
       [ { key: 'metals',
           label: '金属の組',
           choices: [ { value: 'zn-cu', label: '亜鉛と銅' }, { value: 'mg-cu', label: 'マグネシウムと銅' }, { value: 'cu-cu', label: '銅と銅' } ] } ],
      prompts:
       [ { id: 'ion-battery-1',
           text: '時間を 4 分にして、動いた電子を 8 個（銅板に付いた銅原子 4 個）にしてみよう。',
           when: { all: [ { measure: 'minutes', op: 'is', value: 4 }, { measure: 'flows', op: 'is', value: true } ] } },
         { id: 'ion-battery-2', text: '『マグネシウムと銅』に替えて、−極がマグネシウム板になるのをたしかめよう。', when: { all: [ { measure: 'metals', op: 'is', value: 'mg-cu' } ] } },
         { id: 'ion-battery-3', text: '『銅と銅』に替えて、動いた電子が 0 個（電流が流れない）のをたしかめよう。', when: { all: [ { measure: 'metals', op: 'is', value: 'cu-cu' } ] } } ] }
  );

  const order = UNITS.flatMap(unit => unit.boards);
  data.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));

  function list() {
    return UNITS.flatMap(unit => unit.boards.map(id => data.find(board => board.id === id)).filter(Boolean)
      .map(({ id, title, question }) => ({ id, title, question, unit: unit.id })));
  }
  function units() {
    const all = list();
    return UNITS.map(({ id, title, teacher }) => ({ id, title, teacher,
      boards: all.filter(board => board.unit === id).map(({ id, title, question }) => ({ id, title, question }))
    })).filter(unit => unit.boards.length);
  }

  function stringControls() {
    return [
      { key: 'thickness', label: '弦の太さ', choices: [{ value: 'thin', label: '細い' }, { value: 'thick', label: '太い' }] },
      { key: 'tension', label: '弦の張り', choices: [{ value: 'weak', label: '弱い' }, { value: 'strong', label: '強い' }] },
    ];
  }

  function forceControls(kind) {
    return kind === 'force-spring' ? [
      { key: 'weights', label: 'おもりの数', choices: [0, 1, 2, 3, 4, 5].map(value => ({ value, label: String(value) })) },
      { key: 'spring', label: 'ばね', choices: ['A', 'B'].map(value => ({ value, label: 'ばね ' + value })) },
    ] : [{ key: 'line', label: '2 つの力', choices: [{ value: 'same', label: '一直線上' }, { value: 'offset', label: 'ずれている' }] }];
  }

  function controls(medium) {
    const name = medium === 'glass' ? 'ガラス' : '水';
    return [
      { key: 'direction', choices: [{ value: 'air-to-medium', label: '空気 → ' + name },
        { value: 'medium-to-air', label: name + ' → 空気' }] },
      { key: 'medium', choices: [{ value: 'water', label: '水' }, { value: 'glass', label: 'ガラス' }] },
    ];
  }

  function get(id) {
    const original = data.find(board => board.id === id);
    if (!original) return null;
    const board = JSON.parse(JSON.stringify(original));
    if (id.startsWith('space-') || id.startsWith('motion-') || id.startsWith('ion-') || id.startsWith('elec-') || id.startsWith('weather-')) {
      const choices = board.controls;
      Object.defineProperty(board, 'controls', { enumerable: true, configurable: true,
        get() { return scene.validateScene(board.scene).length || board.scene.kind !== id ? [] : choices; } });
    }
    if (picture.isKind(id)) Object.defineProperty(board, 'controls', {
      enumerable: true, configurable: true, get() {
        return scene.validateScene(board.scene).length || board.scene.kind !== id ? [] : picture.controls(id, board.scene.options);
      },
    });
    // board.scene を操作結果に置き換えると、次に読む controls の文も切り替わる。
    if (id === 'refract') Object.defineProperty(board, 'controls', {
      enumerable: true, configurable: true, get() {
        return scene.validateScene(board.scene).length || board.scene.kind !== 'refract' ? [] : controls(board.scene.options.medium);
      },
    });
    if (id === 'sound-string') Object.defineProperty(board, 'controls', {
      enumerable: true, configurable: true, get() {
        return scene.validateScene(board.scene).length || board.scene.kind !== 'sound-string' ? [] : stringControls();
      },
    });
    if (['force-spring', 'force-balance'].includes(id)) Object.defineProperty(board, 'controls', {
      enumerable: true, configurable: true, get() {
        return scene.validateScene(board.scene).length || board.scene.kind !== id ? [] : forceControls(id);
      },
    });
    if (id.startsWith('matter-')) Object.defineProperty(board, 'controls', {
      enumerable: true, configurable: true, get() {
        return scene.validateScene(board.scene).length || board.scene.kind !== id ? [] : JSON.parse(JSON.stringify(original.controls));
      },
    });
    if (id.startsWith('chem-')) Object.defineProperty(board, 'controls', {
      enumerable: true, configurable: true, get() {
        return scene.validateScene(board.scene).length || board.scene.kind !== id ? [] : chemControls(board.scene);
      },
    });
    return board;
  }

  function checkPrompt(prompt, measures, currentScene) {
    if (!record(prompt) || !record(prompt.when) || !record(measures) ||
        (currentScene !== undefined && scene.validateScene(currentScene).length)) return false;
    if (prompt.when.motion) {
      const target = prompt.when.motion, m = measures;
      if (!motion.compose(m.a, m.b, m.f, m.view) || m.view !== target.view) return false;
      const matches = (v, pair) => v.dx === pair[0] && v.dy === pair[1];
      return target.f ? matches(m.f, target.f) : matches(m.a, target.a) && matches(m.b, target.b) || !!target.swap && matches(m.a, target.b) && matches(m.b, target.a);
    }
    if (Object.hasOwn(prompt.when, 'options') && (!record(prompt.when.options) || !record(currentScene?.options) ||
        !Object.entries(prompt.when.options).every(([key, value]) => currentScene.options[key] === value))) return false;
    if (Object.hasOwn(prompt.when, 'any')) return Array.isArray(prompt.when.any) && prompt.when.any.length > 0 &&
      prompt.when.any.some(when => checkPrompt({ when }, measures));
    if (Object.hasOwn(prompt.when, 'all')) return Array.isArray(prompt.when.all) && prompt.when.all.length > 0 &&
      prompt.when.all.every(when => checkPrompt({ when }, measures));
    const { measure, op, value, tol = 0 } = prompt.when;
    if (typeof measure !== 'string' || !Object.hasOwn(measures, measure)) return false;
    const actual = measures[measure];
    if (actual === null || actual === undefined) return false;
    if (op === 'equal') return Object.hasOwn(measures, prompt.when.other) &&
      Number.isFinite(actual) && actual === measures[prompt.when.other];
    if (op === 'is') {
      return ['string', 'boolean', 'number'].includes(typeof actual) &&
        (typeof actual !== 'number' || Number.isFinite(actual)) && actual === value;
    }
    if (!Number.isFinite(actual) || !Number.isFinite(value)) return false;
    if (op === 'near') return Number.isFinite(tol) && tol >= 0 && Math.abs(actual - value) <= tol;
    if (op === 'gte') return actual >= value;
    if (op === 'lte') return actual <= value;
    return false;
  }

  function readout(id, measures, currentScene) {
    if (!scene.KINDS.includes(id) || !record(measures) ||
        (currentScene !== undefined && (scene.validateScene(currentScene).length || currentScene.kind !== id))) return [];
    const lines = [];
    function text(value, tone = 'plain') { lines.push({ text: value, tone }); }
    function measured(name, value, suffix = '', tone = 'plain') {
      if (Number.isFinite(value)) text(name + ' ' + Math.round(value) + suffix, tone);
    }
    function ratio(value, base) {
      if (!Number.isFinite(value) || !Number.isFinite(base) || base <= 0) return null;
      const result = value / base;
      return Number.isFinite(result) ? result : null;
    }
    if (id.startsWith('space-')) {
      const m = measures, expected = id === 'space-sun' ? space.sun(m.hour, m.season) : id === 'space-stars' ? space.stars(m.month, m.time) : id === 'space-moon' ? space.moon(m.position) : space.venus(m.position);
      if (!expected || Object.keys(expected).some(k => JSON.stringify(expected[k]) !== JSON.stringify(m[k]))) return [];
      if (id === 'space-sun') { text(config.space.seasons[m.season][0] + '・' + m.hour + ' 時'); text('南中高度 ' + Number(m.altitudeNoon.toFixed(1)) + '°'); text(m.riseSet); }
      else if (id === 'space-stars') { text(m.month + ' 月・' + config.space.times[m.time][0]); text('南に見える星座 ' + m.southText); text('太陽の方向で見えない星座 ' + m.hiddenText); }
      else if (id === 'space-moon') { text('月の形 ' + m.phase); text('光って見える側 ' + m.sideText); text('見える時 ' + m.when); }
      else { text('金星の位置 ' + m.placeText); text('見える時 ' + m.when); text('形 ' + (m.visible ? m.shapeText + '・大きさ ' + m.sizeText : '見えない')); }
      return lines;
    }
    if (id.startsWith('motion-')) {
      const m = measures, expected = id === 'motion-compose' ? motion.compose(m.a, m.b, m.f, m.view) : id === 'motion-slope' ? motion.slope(m.angle) : id === 'motion-work' ? motion.work(m.method, m.seconds) : motion.energy(m.start, m.side, m.height);
      if (!expected || Object.keys(expected).some(k => JSON.stringify(expected[k]) !== JSON.stringify(m[k]))) return [];
      if (id === 'motion-compose') {
        const item = (name, key) => text(name + ' ' + m.texts[key] + (m.newtons[key] === null ? '' : '（' + motion.direction(m[key]) + '）'));
        if (m.view === 'compose') { item('力 A', 'a'); item('力 B', 'b'); item('合力', 'resultant'); }
        else { item('もとの力', 'f'); text('分力（右へ）' + m.texts.fx); text('分力（上へ）' + m.texts.fy); }
      } else if (id === 'motion-slope') {
        text('斜面のかたむき ' + m.angle + '°'); text('斜面に平行な分力 ' + motion.tenthsText(m.parallelTenths) + ' N（暫定）'); text('テープは 0.1 秒ごとに ' + motion.tenthsText(m.stepTenths) + ' cm ずつ長くなる（暫定）');
      } else if (id === 'motion-work') {
        text('力 ' + m.force + ' N × 距離 ' + m.distance + ' m'); text('仕事 ' + m.work + ' J'); text('仕事率 ' + m.power + ' W（' + m.seconds + ' 秒）');
      } else { text('高さ ' + m.height + ' cm'); text('位置エネルギー ' + m.pe + ' 目もり'); text('運動エネルギー ' + m.ke + ' 目もり（' + m.speedText + '）'); }
      return lines;
    }
    if (id.startsWith('ion-')) {
      const m = measures, expected = id === 'ion-atom' ? ion.atom(m.atom, m.electrons) : id === 'ion-electrolysis' ?
        ion.electrolysis(m.minutes, m.source) : id === 'ion-neutral' ? ion.neutral(m.added, m.graph) : ion.battery(m.minutes, m.metals);
      if (!expected || Object.keys(expected).some(key => expected[key] !== m[key])) return [];
      if (id === 'ion-atom') {
        text('陽子 ' + m.protons + ' 個'); text('電子 ' + m.electronCount + ' 個');
        text(m.usual ? m.name + ' ' + m.formula + '（' + ({ atom: '電気をおびていない', cation: '陽イオン', anion: '陰イオン' })[m.kind] + '）' : 'ふつうはできないイオン');
      } else if (id === 'ion-electrolysis') {
        text('陰極に付いた銅原子 ' + m.copperAtoms + ' 個'); text('陽極から出た塩素分子 ' + m.chlorineMolecules + ' 個');
        text('残りのイオン Cu²⁺ ' + m.cuIons + ' 個・Cl⁻ ' + m.clIons + ' 個');
      } else if (id === 'ion-neutral') {
        text('加えた量 OH⁻ ' + m.added + ' 個ぶん'); text('残り H⁺ ' + m.h + ' 個・OH⁻ ' + m.oh + ' 個');
        text(({ acid: '酸性', neutral: '中性', alkaline: 'アルカリ性' })[m.nature] + '（BTB 溶液は' + m.btb + '）');
      } else {
        text(m.flows ? '−極 ' + m.negative : '−極・＋極 なし'); text(m.flows ? '＋極 銅板' : '電流は流れない'); text('動いた電子 ' + m.movedElectrons + ' 個');
      }
      return lines;
    }
    if (id.startsWith('weather-')) {
      const m = measures, expected = id === 'weather-pressure' ? weather.pressure(m.newtons, m.area) : id === 'weather-humidity' ?
        weather.humidity(m.temp, m.vapor) : id === 'weather-cloud' ? weather.cloud(m.height, m.ground, m.dew) : weather.front(m.front, m.position);
      if (!expected || Object.keys(expected).some(key => expected[key] !== m[key])) return [];
      if (id === 'weather-pressure') { text('力 ' + m.newtons + ' N'); text('面積 ' + m.area + ' m²'); text('圧力 ' + m.pascals + ' Pa'); }
      else if (id === 'weather-humidity') { text('湿度 ' + m.humidity + ' %'); text('露点 ' + m.dewPoint + ' ℃'); text('水滴になる量 ' + weather.tenthsText(m.dropletTenths) + ' g'); }
      else if (id === 'weather-cloud') { text('高さ ' + m.height + ' m'); text('空気の温度 ' + weather.tenthsText(m.tempTenths) + ' ℃'); text('雲 ' + (m.cloud ? 'できている' : 'まだできない')); }
      else { text('気温 ' + m.temp + ' ℃（暫定）'); text('風向 ' + m.wind); text('雨 ' + m.rain); }
      return lines;
    }
    if (id.startsWith('elec-')) {
      const m = measures, expected = id === 'elec-ohm' ? elec.ohm(m.resistor, m.volts, m.tried) : id === 'elec-circuit' ?
        elec.circuit(m.connection, m.order) : id === 'elec-power' ? elec.power(m.heater, m.minutes) : elec.magnet(m.current, m.magnet, m.amps);
      if (!expected || Object.keys(expected).some(key => JSON.stringify(expected[key]) !== JSON.stringify(m[key]))) return [];
      if (id === 'elec-ohm') {
        text('電圧 ' + m.volts + ' V'); text('電流 ' + elec.ampsText(m.milliAmps) + ' A（' + m.milliAmps + ' mA）'); text('抵抗 ' + m.resistor + ' Ω');
      } else if (id === 'elec-circuit') {
        text('全体の電圧 6 V'); text('全体の電流 ' + elec.ampsText(m.totalMilli) + ' A'); text('全体の抵抗 ' + m.totalOhmsText);
      } else if (id === 'elec-power') {
        text('電力 ' + m.heater + ' W'); text('熱量 ' + m.joules + ' J'); text('水の上昇温度 ' + elec.tenthsText(m.riseTenths) + ' ℃（暫定）');
      } else {
        text('電流の向き ' + (m.current === 'in' ? '手前→奥' : '奥→手前')); text('磁界の向き ' + (m.field === 'down' ? '上→下' : '下→上'));
        text('力の向き ' + (m.force === 'left' ? '左' : '右')); text('電流の大きさ ' + m.amps + ' A');
      }
      return lines;
    }
    if (id.startsWith('chem-')) {
      const m = measures, expected = id === 'chem-equation' ? chem.equation(m.reaction, m.a, m.b, m.c) : id === 'chem-mass' ?
        chem.mass(m.metal, m.massTenths, m.tried) : id === 'chem-decompose' ? chem.decompose(m.minutes, m.model) : chem.heat(m.reaction, m.minutes);
      if (!expected || Object.keys(expected).some(key => JSON.stringify(expected[key]) !== JSON.stringify(m[key]))) return [];
      if (id === 'chem-equation') {
        Object.keys(m.left).filter(a => m.left[a] || m.right[a]).forEach(a => text(config.chem.atoms[a].name + ' 左 ' + m.left[a] + ' 個・右 ' + m.right[a] + ' 個'));
        text(chem.resultText(m));
      } else if (id === 'chem-mass') {
        const r = config.chem.metals[m.metal];
        text(r.name + ' ' + chem.tenthsText(m.massTenths) + ' g'); text('結びついた酸素 ' + chem.tenthsText(m.oxygenTenths) + ' g'); text(r.oxide + ' ' + chem.tenthsText(m.oxideTenths) + ' g');
      } else {
        text('時間 ' + m.minutes + ' 分');
        if (id === 'chem-decompose') { text('水素 ' + chem.tenthsText(m.hydrogenTenths) + ' cm³'); text('酸素 ' + chem.tenthsText(m.oxygenTenths) + ' cm³'); }
        else { text('温度 ' + m.temp + ' ℃'); text(chem.deltaText(m.delta)); }
      }
      return lines;
    }
    if (id.startsWith('matter-')) {
      const expected = id === 'matter-density' ? matter.density(measures.substance, measures.volume) :
        id === 'matter-solution' ? matter.solution(measures.sugar, measures.water) :
          id === 'matter-solubility' ? matter.solubility(measures.substance, measures.temperature) : matter.heating(measures.minutes);
      if (!expected || Object.keys(expected).some(key => measures[key] !== expected[key])) return [];
    }
    if (id === 'earth-quake') {
      const expected = matter.quake(measures.distance);
      if (!expected || Object.keys(expected).some(key => expected[key] !== measures[key])) return [];
      text('震源からの距離 ' + measures.distance + ' km');
      text('P 波 ' + measures.pSec + ' 秒後・S 波 ' + measures.sSec + ' 秒後');
      text('初期微動継続時間 ' + measures.durationSec + ' 秒');
    }
    if (id === 'earth-volcano') {
      text('火山の形 ' + measures.shape); text('噴火 ' + measures.eruption); text('岩石 ' + measures.rockName + '（' + measures.color + '）');
    }
    if (id === 'earth-strata') {
      text('粒 ' + { gravel: 'れき', sand: '砂', mud: '泥' }[measures.grain]);
      if (measures.view === 'deposit') text('積もる所 ' + measures.place);
      text('粒の大きさ ' + measures.size);
      if (measures.view === 'rock') text('堆積岩 ' + measures.rockName);
    }
    if (id === 'matter-density') {
      text('密度 ' + matter.densityText(measures.density100) + ' g/cm³');
      text('質量 ' + matter.tenthsText(measures.massTenths) + ' g'); text(measures.floats ? '水に浮く' : '水に沈む');
    }
    if (id === 'matter-solution') {
      text('砂糖 ' + measures.sugar + ' g'); text('砂糖水 ' + measures.total + ' g');
      text('濃度 ' + matter.percentText(measures.percentTenths, measures.exact) + ' %');
    }
    if (id === 'matter-solubility') {
      text('温度 ' + measures.temperature + ' ℃'); text('とけている量 ' + measures.dissolved + ' g'); text('出てきた結晶 ' + measures.crystals + ' g');
    }
    if (id === 'matter-state') {
      text('加熱した時間 ' + measures.minutes + ' 分'); text('温度 ' + measures.temperature + ' ℃'); text('状態 ' + config.matter.states[measures.state]);
    }
    const elements = currentScene?.elements || [];
    if (id === 'eco-pyramid' && record(measures.changed)) {
      [['plant', '植物'], ['herb', '草食動物'], ['carn', '肉食動物']].forEach(([key, name]) =>
        text(name + ' ' + measures[key] + (measures.changed[key] === 'same' ? '' : measures.changed[key] === 'up' ? '（ふえた）' : '（へった）')));
    }
    if (id === 'eco-carbon' && Object.hasOwn(picture.carbonModes, measures.mode)) {
      const mode = picture.carbonModes[measures.mode];
      text('はたらき ' + mode[0]); text('炭素の動き ' + measures.from + ' → ' + measures.to); text(mode[5]);
    }
    if (id === 'life-division' && Number.isInteger(measures.order) && measures.order >= 1 && measures.order <= 5) {
      text('段階 ' + picture.divisionNames[measures.order - 1]);
      text('ようす ' + picture.divisionStates[measures.order - 1]); text('細胞の数 ' + measures.cells + ' 個');
    }
    if (id === 'life-reproduction' && ['sexual', 'asexual'].includes(measures.way)) {
      const sexual = measures.way === 'sexual';
      text('ふえ方 ' + (sexual ? '有性生殖' : '無性生殖'));
      text((sexual ? '見ている所 ' : '見ている例 ') + picture.reproductionNames[measures.spot]);
      text('子の遺伝子 ' + (sexual ? '両親から半分ずつ受けつぐ（親と同じとはかぎらない）' : '親とまったく同じ'));
    }
    if (id === 'life-heredity' && record(measures.counts)) {
      text('子の遺伝子の組 AA ' + measures.counts.AA + '・Aa ' + measures.counts.Aa + '・aa ' + measures.counts.aa);
      text(picture.offspringRatio(measures.round));
    }
    if (id === 'life-generations' && ['parent', 'child', 'grand'].includes(measures.generation)) {
      text('世代 ' + { parent: '親', child: '子', grand: '孫' }[measures.generation]);
      text('遺伝子の組 ' + (measures.show === 'genes' ? measures.genes : '（表示を『遺伝子の組も』にすると出ます）'));
      text('形質 ' + { parent: '丸としわ', child: 'すべて丸', grand: '丸：しわ ＝ 3：1' }[measures.generation]);
    }
    if (id === 'bio-photosynthesis' && typeof measures.starch === 'boolean') {
      const m = measures, reason = { 'no-light': '光が当たらない', 'no-chloroplast': '葉緑体がない', both: '光が当たらず、葉緑体もない' }[m.reason];
      text('しらべた所 ' + (m.part === 'green' ? '緑色で' : 'ふで') + (m.light === 'on' ? '光が当たった所' : 'はくの下'));
      text('ヨウ素液 ' + (m.starch ? '青紫色になる' : '色が変わらない'));
      text('デンプン ' + (m.starch ? 'できている' : 'できていない（' + reason + '）'));
    }
    if (id === 'bio-digestion' && ['starch', 'protein', 'fat'].includes(measures.nutrient)) {
      text('栄養分 ' + { starch: 'デンプン', protein: 'タンパク質', fat: '脂肪' }[measures.nutrient]);
      text('できる物質 ' + measures.product);
      text('吸収される所 柔毛の' + (measures.into === 'lymph' ? 'リンパ管' : '毛細血管'));
    }
    if (id === 'bio-circulation' && ['arterial', 'venous'].includes(measures.blood)) {
      const names = { ra: '右心房', rv: '右心室', la: '左心房', lv: '左心室', vena: '大静脈', aorta: '大動脈', pa: '肺動脈', pv: '肺静脈' };
      text((measures.route === 'body' ? '体循環' : '肺循環') + ' ' + (measures.flow === 'out' ? '心臓から出る' : '心臓にもどる'));
      const path = [names[measures.chamber], names[measures.vessel]];
      text('通る所 ' + (measures.flow === 'out' ? path : path.reverse()).join(' → '));
      text('流れる血液 ' + (measures.blood === 'arterial' ? '動脈血（酸素が多い）' : '静脈血（酸素が少ない）'));
    }
    if (id === 'bio-reflex' && ['reflex', 'conscious'].includes(measures.kind)) {
      const names = { skin: '皮ふ', sensory: '感覚神経', spinal: 'せきずい', brain: '脳', motor: '運動神経', muscle: '筋肉' };
      const work = { skin: '刺激を受けとる', sensory: '信号を、せきずいへ伝える',
        spinal: measures.kind === 'reflex' ? '命令を出す' : '信号を、脳へ伝える', brain: '判断して、命令を出す',
        motor: '命令を、筋肉へ伝える', muscle: 'ちぢんで、手を動かす' };
      text(measures.kind === 'reflex' ? '反射' : '意識して起こる反応');
      text('えらんだ所 ' + names[measures.spot] + '（' + measures.order + ' 番目）');
      text('はたらき ' + work[measures.spot]);
    }
    if (id === 'bio-flower') {
      const m = measures, names = { pistil: 'めしべ', stamen: 'おしべ', petal: '花弁', sepal: 'がく' };
      if (Object.hasOwn(names, m.part) && ['abrana', 'matsu'].includes(m.plant)) {
        const pine = m.plant === 'matsu';
        text('えらんだ部分 ' + (pine && m.part === 'pistil' ? '雌花' : pine && m.part === 'stamen' ? '雄花' : names[m.part]));
        const work = pine ? { pistil: 'りん片に胚珠がついている', stamen: 'りん片の花粉のうで花粉をつくる', petal: 'マツの花にはない', sepal: 'マツの花にはない' } :
          { pistil: '受粉すると、子房は果実に、胚珠は種子になる', stamen: 'やくの中で花粉をつくる', petal: 'めしべとおしべを守る', sepal: 'つぼみのとき、内側を守る' };
        text((pine ? '' : 'はたらき ') + work[m.part]);
        text('胚珠 ' + (pine ? 'むき出し（子房がない）' : '子房の中にある'));
      }
    }
    if (id === 'bio-plants') {
      const values = {
        dicot: ['なかま 被子植物の双子葉類', '葉脈 網状脈', '根 主根と側根'],
        monocot: ['なかま 被子植物の単子葉類', '葉脈 平行脈', '根 ひげ根'],
        gymnosperm: ['なかま 裸子植物', '胚珠 むき出し', 'ふえ方 種子'],
        fern: ['なかま シダ植物', 'ふえ方 胞子', '根・茎・葉の区別 ある'],
        moss: ['なかま コケ植物', 'ふえ方 胞子', '根・茎・葉の区別 ない'],
      };
      if (Object.hasOwn(values, measures.group)) values[measures.group].forEach(value => text(value));
    }
    if (id === 'bio-animals') {
      const match = picture.animals.find(a => a[0] === measures.group);
      if (match) { text('あてはまるなかま ' + match[1]); text('合った特徴 3 つ'); text('例 ' + match[5]); }
      else if (measures.group === 'none' && record(measures.matches) && Array.isArray(measures.best)) {
        text('あてはまるなかま なし');
        const best = picture.animals.filter(a => measures.best.includes(a[0]));
        const count = Math.max(0, ...Object.values(measures.matches));
        text('いちばん近いなかま ' + (count > 0 ? best.map(a => a[1]).join('・') + '（' + count + ' つ合う）' : 'なし'));
      }
    }
    if (id === 'force-spring') {
      const n = force.tenthsText(measures.forceTenths), cm = force.tenthsText(measures.stretchMm);
      if (n !== null) text('力の大きさ ' + n + ' N');
      if (cm !== null) text('ばねののび ' + cm + ' cm');
    }
    if (id === 'force-arrow') {
      const names = { up: '上', down: '下', left: '左', right: '右' };
      if (Number.isInteger(measures.newtons)) text('力の大きさ ' + measures.newtons + ' N');
      if (Object.hasOwn(names, measures.direction)) text('力の向き ' + names[measures.direction]);
    }
    if (id === 'force-balance') {
      if (Number.isInteger(measures.left)) text('左の力 ' + measures.left + ' N');
      if (Number.isInteger(measures.right)) text('右の力 ' + measures.right + ' N');
      const states = { balanced: 'つり合っている', 'moves-right': 'つり合わない（右へ動く）',
        'moves-left': 'つり合わない（左へ動く）', turns: 'つり合わない（回って動く）' };
      if (Object.hasOwn(states, measures.state)) text(states[measures.state]);
    }
    if (id === 'sound-wave') {
      if (Number.isFinite(measures.frequencyHz)) text('振動数 ' + measures.frequencyHz + ' Hz');
      if (Number.isFinite(measures.amplitude)) text('振幅 目もり ' + measures.amplitude + ' つ分');
    }
    if (id === 'sound-string') {
      const pitch = { higher: 'はじめより高い', same: 'はじめと同じ', lower: 'はじめより低い' };
      const loudness = { louder: 'はじめより大きい', same: 'はじめと同じ', softer: 'はじめより小さい' };
      if (Object.hasOwn(pitch, measures.pitch)) text('音の高さ ' + pitch[measures.pitch]);
      if (Object.hasOwn(loudness, measures.loudness)) text('音の大きさ ' + loudness[measures.loudness]);
    }
    if (id === 'sound-speed') {
      if (Number.isFinite(measures.distance)) text('花火まで ' + measures.distance + ' m');
      if (Number.isInteger(measures.delayTenths)) text('聞こえるまで ' + (measures.delayTenths / 10).toFixed(1) + ' 秒');
      if (Number.isFinite(measures.speed)) text('音の速さ 約 ' + measures.speed + ' m/s');
    }
    if (id === 'straight') {
      const scale = ratio(measures.shadowSize, elements.find(e => e.type === 'blocker')?.height);
      if (scale !== null) text('影の大きさ ついたての ' + scale.toFixed(1) + ' 倍');
    }
    if (id === 'reflect') {
      measured('入射角', measures.incidenceDeg, '°', 'in');
      measured('反射角', measures.reflectionDeg, '°', 'out');
      if (Number.isFinite(measures.mirrorTiltDeg)) measured('鏡の傾き', Math.abs(measures.mirrorTiltDeg), '°');
    }
    if (id === 'mirror-image') {
      text('物体から鏡まで ＝ 鏡から像まで');
      text('像は鏡の奥、物体と同じ距離の所にあります');
    }
    if (id === 'refract') {
      measured('入射角', measures.incidenceDeg, '°', 'in');
      if (measures.totalReflection === true) text('全反射', 'out');
      else measured('屈折角', measures.refractionDeg, '°', 'out');
      if (['water', 'glass'].includes(measures.medium)) {
        const choice = controls(measures.medium)[0].choices.find(c => c.value === measures.direction);
        if (choice) text(choice.label);
      }
    }
    if (id === 'lens') {
      text('焦点は、レンズの中心から左右に同じ距離の所にあります');
    }
    if (id === 'lens-image') {
      const position = ratio(measures.objectDistance, elements.find(e => e.type === 'lens')?.focalLength);
      if (position !== null) text('物体の位置 焦点距離の ' + position.toFixed(1) + ' 倍');
      if (measures.imageKind === 'none') text('像はできません');
      else if (['real', 'virtual'].includes(measures.imageKind)) {
        text(measures.imageKind === 'real' ? '実像（上下が逆）' : '虚像（スクリーンには映りません）');
        if (Number.isFinite(measures.magnification)) text('像の大きさ 物体の ' +
          (measures.magnification >= 50 ? '50 倍以上' : measures.magnification.toFixed(1) + ' 倍'));
        if (measures.imageKind === 'real' && typeof measures.screenSharp === 'boolean') {
          text(measures.screenSharp ? 'スクリーンにはっきり映っています ✓' : 'スクリーンを像の所へ動かそう');
        }
      }
    }
    return lines;
  }

  const api = { units, list, get, checkPrompt, readout };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Hikari = Object.assign(root.Hikari || {}, { boards: api });
})(typeof globalThis !== 'undefined' ? globalThis : this);
