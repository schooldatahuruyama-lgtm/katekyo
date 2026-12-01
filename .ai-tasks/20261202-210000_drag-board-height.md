# 実装指示書: 高さが変わる盤で、ドラッグの縦の位置がずれるのを直す

## 目的

レビュー `.ai-review/20261201-215148_round1.md` の指摘 1（High）。盤の SVG は `viewBox="0 0 600 <boardHeight>"` で高さが盤ごと・幅ごとに変わるのに、`js/view-math.js` の `toBoardPoint()` は縦をいつも `config.height`（420）で換算している。そのため、高さが 420 でない盤では、指の位置とつまみの位置が縦にずれる。

## 変更するファイル

- `js/view-math.js`: `toBoardPoint(clientX, clientY, rect, boardHeight)` に 4 つ目の引数を足す。`boardHeight` が正の有限の数ならそれを、そうでなければ `config.height` を縦の換算に使う。
- `js/board-view.js`: `toBoardPoint` を呼んでいる 2 か所（つまみを押した所・動かした所）で、いま描いている SVG の `viewBox` の高さ（描画時に決めた `boardHeight`）を渡す。押した所と動かした所で同じ高さを使う。
- `tests/view-math.test.js`（必要なら `tests/motion.test.js`）: 下のテスト。模擬 DOM の `getBoundingClientRect()` の高さが `width × 420 / 600` に固定されている所は、実際の `viewBox` の縦横比（`width × boardHeight / 600`）を返すように直す。
- `sw.js` の `VERSION`（1 つ進める）

## 守ること

- 高さが 420 の盤の動きを変えない。
- つまみのある全部の盤（光・音・力・電流・気象・イオン・運動 など）で、今のテストが通ること。
- 見た目・数値・台本・声は変えない。git の状態を変えない。パッケージを足さない。

## 端の場合

- 不正な入力: `boardHeight` が数でない・0 以下・無限大・NaN・数字の文字列のときは `config.height` を使う（例外を出さない）。`rect` や座標が不正なときは、今までどおり `null`。
- 重複と境界の値: `boardHeight` がちょうど 420 のときは今までと同じ結果。とても大きい値（例 5000）でも、そのまま比例で換算する。
- 違反や失敗の見せ方: 換算できないとき（`null`）は、今までどおり、つまみを動かさない。

## テスト

- `toBoardPoint` の単体: `boardHeight` 300・420・640、不正な値（上の一覧）で、縦の結果が期待どおり。
- 高さが 420 でない状態の `motion-compose`（合成・分解）と `motion-energy` を、幅 375・560・1240px の模擬 DOM（実際の縦横比）で描く。
  - つまみのまん中を押して、動かさずに離すと、値が変わらない。
  - 画面の上で方眼 1 目もりぶん（`motion-energy` は表示されているほかの位置のおもりの所）へ動かすと、値がちょうどその 1 目もりぶん（その位置）になる。縦方向・横方向の両方。
- 高さが 420 でないほかの単元の、つまみのある盤を少なくとも 1 つ選び、同じ「押して離すと変わらない」を調べる。
- 完了の条件: `npm test -- --test-concurrency=1` がすべて成功する。
