import test from 'node:test';
import assert from 'node:assert/strict';
import { detectDelimiter, parseCsv } from './csv.js';

test('parses simple rows with LF and CRLF endings', () => {
  assert.deepEqual(parseCsv('a,b\n1,2\r\n3,4'), [['a', 'b'], ['1', '2'], ['3', '4']]);
});

test('commas, quotes and line breaks inside quoted fields', () => {
  assert.deepEqual(parseCsv('a,b\n"1,5","say ""hi"""\n"line1\nline2",x'), [
    ['a', 'b'],
    ['1,5', 'say "hi"'],
    ['line1\nline2', 'x'],
  ]);
});

test('ignores a leading byte-order mark and keeps empty fields', () => {
  assert.deepEqual(parseCsv('\uFEFFa,b,c\n1,,3\n'), [['a', 'b', 'c'], ['1', '', '3']]);
});

test('an unterminated quote is an error', () => {
  assert.throws(() => parseCsv('a,b\n"oops,2'), /closing one/);
});

test('detects comma, semicolon and tab delimiters', () => {
  assert.equal(detectDelimiter('a,b,c'), ',');
  assert.equal(detectDelimiter('a;b;c'), ';');
  assert.equal(detectDelimiter('a\tb\tc'), '\t');
  assert.equal(detectDelimiter('"a,b";c;d'), ';'); // the comma is inside quotes
});