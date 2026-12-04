# 実装報告: うめこみの開き方（`?board=<id>&embed=1`）

実装は Claude Code のサブエージェントが代行した（クラウドの環境では Codex を動かせないため）。

## 変更したファイル

| ファイル | 内容 |
|---|---|
| `js/entry.js` | `parseEmbedParam(search)` と `embedMessage(type, boardId, height)` を足し、`api` に入れた。先頭のコメントに embed を足した |
| `js/app.js`（`start` の中） | `render` で `embed` を読む。真のとき `frame` の class を `'frame embed'` にし、`header` は「← ボード一覧」を出さない。盤が null なら `home` を出さず、知らせ（`p.notice`・`role="status"`）だけを出す。親があるときだけ `ready`／`error` を `postMessage` し、`ResizeObserver` で `host` を見て `size` を送る（`stopEmbed`・`postEmbed` を足した）。`render` のやり直しと `destroy` で `disconnect` する |
| `css/app.css` | 1 行: `#app:has(> .frame.embed) { padding: 0; }` |
| `sw.js` | `VERSION` を `'2026-12-04-1'` にした。ほかは変えていない |
| `README.md` | 「公開版」の節に、理科クエストの中から開く指定の 1 行を足した |
| `tests/entry.test.js` | `parseEmbedParam`・`embedMessage` のテストを 29 件足した（このファイルは 24 件 → 53 件） |

git の状態を変える操作はしていない。パッケージも足していない。

## テスト結果

`npm test`: **4378 件すべて成功**（失敗 0、取り消し 0、スキップ 0）。所要は約 21 分（ほとんどが `tests/view-math.test.js`）。

## `sw.js` のクエリ付きのページの扱い

- 読んで確かめた: fetch の処理は、`request.mode === 'navigate'` で、`url.pathname` が入口（`…/` か `…/index.html`）のとき、クエリを見ずに、キャッシュの `index.html` を返す。だから `?board=…&embed=1` でも今のままで開ける。`ignoreSearch` などの変更はしていない。
- 動かして確かめた: スクラッチパッドの一時スクリプトで、`tests/offline.test.js` と同じやり方（`vm` で `sw.js` を読み、`fetch` は必ず失敗させる）で、次の 3 つがキャッシュの `index.html` で返ることを見た。
  - `/app/?board=reflect&embed=1`
  - `/app/index.html?board=reflect&embed=1`
  - `/app/?embed=1`
- 注意: これは「移動（navigate）」の要求のときの話。`<iframe>` の読み込みは navigate なので当てはまる。実機のブラウザでの確認はしていない（下の「行えなかったこと」）。

## `js/app.js` の動きをどう確かめたか

指示書のテストは `tests/entry.test.js` だけなので、`start` の動きは、スクラッチパッドの一時スクリプト（`tests/view-math.test.js` の模擬 DOM の `screen` を借りる。リポジトリには置いていない）で確かめた。すべて成功。

- `?board=reflect&embed=1`: class が `frame embed`、「← ボード一覧」がない、状態の表示はある、`ready`（`board: 'reflect'`、高さ）を `'*'` へ 1 回送る。
- 高さが同じなら `size` を送らない。変わったら 1 回だけ送る（小数は切り上げ）。
- `popstate` での描き直しと `destroy` で、前の `ResizeObserver` が `disconnect` される。
- `?board=nope&embed=1`・`?embed=1`・`board` が 2 つ・`<script>`: 知らせだけが出て、ボード一覧は出ない。`error`（`board: null`）を送る。URL の値は画面に出ない。
- 親がない（`win.parent === win`）: 送らない、見張らない。`ResizeObserver` がない: `ready` だけ送り、例外にならない。`postMessage` が例外: 盤はそのまま開く。
- `embed` なし・`embed=0`・`embed=1` が 2 つ: class は `frame` のまま、送らない、見張らない、「← ボード一覧」とボード一覧は今までどおり。
- `navigate` は `board` だけを消して付け直すので、`embed` は残る（読んで確かめた。変更なし）。

## 指示書と違う点・自分で決めた点

1. **CSS は `#app:has(> .frame.embed)` で書いた。** 余白（`24px 16px 48px`）は `.frame` ではなく外側の `#app` に付いているので、`.frame.embed` だけでは消せない。`:has()` が使えない古いブラウザでは、余白が残るだけで、こわれない。角の丸みと影は変えていない。
2. **`embed=1` だけで `board` がないときも「盤の指定が正しくない」として扱った**（指示書の「`board` が null」のとおり）。知らせと `error` を出す。
3. **うめこみで盤が null のとき、上の帯には「ひかりボード」と状態の表示が出る**（`header` をそのまま使った）。
4. **`size` の `board`** には、開いている盤の id（盤がなければ null）を入れた。
5. **同じ高さを続けて送らない判定は `size` だけ**にかけた。`ready`・`error` は描き直しのたびに必ず送る。`ready` の直後の同じ高さの `size` は送らない。
6. `embedMessage` の `height` は、`0` も `null` にした（「有限の正の数」でないため）。

## 気づいた点（変更していない）

- 高さは指示どおり `doc.documentElement.scrollHeight`。これは `<iframe>` の今の高さより小さくならないので、親が高さを合わせたあと、中身が低くなっても、小さい値は届かない（大きくなる向きは届く）。理科クエストの側で困るなら、別の指示書で測り方を変える必要がある。
- `tests/view-math.test.js` は 1 回に約 20 分かかる。

## 行えなかったこと

- **実際のブラウザでの確認**（`<iframe>` の中で開く、`postMessage` が親に届く、`:has()` の余白、通信を切って開く）。ヘッドレスの Chrome での確認を試みたが、この環境の権限で実行が止められたので、行っていない。上の確認は、模擬 DOM と `vm` によるもの。

## Claude Code による追記（2026-12-04）

- 高さの測り方を直した（`js/app.js` の `postEmbed`）。`doc.documentElement.scrollHeight` は枠の高さより小さくならないので、中身（`#app`）の下の端（`getBoundingClientRect().bottom + scrollY`）を送る。Codex はクラウドから動かせないため、Claude Code が直接直した。
