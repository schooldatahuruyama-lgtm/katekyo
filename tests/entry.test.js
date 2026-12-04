// URL の盤指定だけを読み、不正な値では盤を開かない。
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { parseBoardParam, parseEmbedParam, embedMessage } = require('../js/entry.js');
const ids = ['straight', 'reflect', 'mirror-image', 'refract', 'lens', 'lens-image'];

for (const id of ids) {
  test(`盤を指定する: ${id}`, () => {
    assert.deepEqual(parseBoardParam(`?board=${id}`, ids), { boardId: id, error: null });
  });
}
for (const search of ['', '?x=1', null, undefined, 120, {}, [], true]) {
  test(`盤指定なし: ${JSON.stringify(search)}`, () => {
    assert.deepEqual(parseBoardParam(search, ids), { boardId: null, error: null });
  });
}
for (const [search, error] of [
  ['?board=', 'empty'], ['?board=nope', 'unknown'], ['?board=<script>', 'unknown'],
  ['?board=' + 'x'.repeat(40), 'unknown'], ['?board=' + 'x'.repeat(41), 'too-long'],
  ['?board=reflect&board=lens', 'duplicate'], ['?board=reflect&board=reflect', 'duplicate'],
  ['?board=&board=', 'duplicate'], ['?board=%3Cscript%3E', 'unknown'],
]) {
  test(`不正な盤指定: ${search}`, () => {
    assert.deepEqual(parseBoardParam(search, ids), { boardId: null, error });
  });
}
test('指定された許可リストだけを使う', () => {
  assert.deepEqual(parseBoardParam('?board=reflect', ['lens']), { boardId: null, error: 'unknown' });
});

test('うめこみの指定: embed=1 がちょうど 1 つのときだけ真', () => {
  assert.equal(parseEmbedParam('?board=reflect&embed=1'), true);
  assert.equal(parseEmbedParam('?embed=1'), true);
});
for (const search of ['?embed=1&embed=1', '?embed=', '?embed=0', '?embed=true', '?board=reflect', '', undefined, null, 1, {}, true]) {
  test(`うめこみの指定なし: ${JSON.stringify(search)}`, () => {
    assert.equal(parseEmbedParam(search), false);
  });
}
for (const type of ['ready', 'size', 'error']) {
  test(`親への知らせを作る: ${type}`, () => {
    assert.deepEqual(embedMessage(type, 'reflect', 480), { source: 'hikari-board', type, board: 'reflect', height: 480 });
  });
}
for (const type of ['close', '', undefined, null, 1]) {
  test(`知らない種類の知らせは作らない: ${JSON.stringify(type)}`, () => {
    assert.equal(embedMessage(type, 'reflect', 480), null);
  });
}
for (const height of [NaN, -1, 0, Infinity, -Infinity, '480', null, undefined]) {
  test(`高さが正しくなければ null: ${String(height)}`, () => {
    assert.equal(embedMessage('size', 'lens', height).height, null);
  });
}
test('高さの小数は切り上げ、盤が文字列でなければ null', () => {
  assert.equal(embedMessage('size', 'lens', 480.2).height, 481);
  assert.equal(embedMessage('size', 'lens', 0.1).height, 1);
  for (const board of [null, undefined, 3, {}, ['lens']]) {
    assert.deepEqual(embedMessage('error', board, 120), { source: 'hikari-board', type: 'error', board: null, height: 120 });
  }
});
