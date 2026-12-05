// URL の board・embed パラメーターを検査する。値を画面には書き出さない。
(function (root) {
  'use strict';

  const config = typeof module === 'object' && module.exports ? require('./config.js') : root.Hikari.config;

  function parseBoardParam(search, validIds) {
    const result = { boardId: null, error: null };
    if (typeof search !== 'string') return result;
    const values = new URLSearchParams(search).getAll('board');
    if (!values.length) return result;
    if (values.length > 1) result.error = 'duplicate';
    else if (!values[0]) result.error = 'empty';
    else if (values[0].length > config.boardParamMaxLength) result.error = 'too-long';
    else if (!Array.isArray(validIds) || !validIds.includes(values[0])) result.error = 'unknown';
    else result.boardId = values[0];
    return result;
  }

  // うめこみ（ほかのアプリの中で開く）の指定。embed=1 がちょうど 1 つのときだけ真。
  function parseEmbedParam(search) {
    if (typeof search !== 'string') return false;
    const values = new URLSearchParams(search).getAll('embed');
    return values.length === 1 && values[0] === '1';
  }

  // 親のページへ送る知らせ。盤の id と高さだけを入れる。
  function embedMessage(type, boardId, height) {
    if (!['ready', 'size', 'error'].includes(type)) return null;
    return { source: 'hikari-board', type,
      board: typeof boardId === 'string' ? boardId : null,
      height: typeof height === 'number' && Number.isFinite(height) && height > 0 ? Math.ceil(height) : null };
  }

  const api = { parseBoardParam, parseEmbedParam, embedMessage };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Hikari = Object.assign(root.Hikari || {}, { entry: api });
})(typeof globalThis !== 'undefined' ? globalThis : this);
